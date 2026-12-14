from fastapi import BackgroundTasks, Depends, FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from pydantic import BaseModel, EmailStr, Field

from bson import ObjectId
from pymongo import MongoClient

from jose import jwt

from passlib.context import CryptContext

from groq import Groq

from dotenv import load_dotenv

from datetime import datetime, timedelta
from email.message import EmailMessage
import hashlib
import hmac
import re
import smtplib
import secrets

import os
import json
import urllib.parse
import urllib.request
import threading
import time


# ============================================================
# LOAD ENVIRONMENT VARIABLES
# ============================================================

load_dotenv()

GROQ_API_KEY = os.getenv("GROQ_API_KEY")
MAPTILER_API_KEY = os.getenv("MAPTILER_API_KEY")
MONGODB_URI = os.getenv("MONGODB_URI")
SECRET_KEY = os.getenv("SECRET_KEY")
AVIATIONSTACK_API_KEY = os.getenv("AVIATIONSTACK_API_KEY")
SMTP_HOST = os.getenv("SMTP_HOST")
SMTP_PORT = int(os.getenv("SMTP_PORT", "587"))
SMTP_USERNAME = os.getenv("SMTP_USERNAME")
SMTP_PASSWORD = os.getenv("SMTP_PASSWORD")
SMTP_FROM_EMAIL = os.getenv("SMTP_FROM_EMAIL") or SMTP_USERNAME
SMTP_USE_TLS = os.getenv("SMTP_USE_TLS", "true").lower() == "true"


# ============================================================
# FASTAPI APP
# ============================================================

app = FastAPI(
    title="SmartTour API",
    description="AI-powered personalized tourism platform",
    version="1.0.0"
)


# ============================================================
# CORS
# ============================================================

app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin.strip().rstrip("/") for origin in os.getenv("FRONTEND_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",") if origin.strip()],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ============================================================
# MONGODB
# ============================================================

if not MONGODB_URI:
    raise Exception("MONGODB_URI is not configured in .env")

mongo_client = MongoClient(MONGODB_URI)

db = mongo_client["SmartTour"]

users_collection = db["users"]

trips_collection = db["trips"]
pending_signups_collection = db["pending_signups"]
password_resets_collection = db["password_resets"]

place_cache = {}
geocode_cache = {}
place_cache_lock = threading.Lock()
overpass_lock = threading.Lock()
last_overpass_request = 0.0


# ============================================================
# PASSWORD HASHING
# ============================================================

pwd_context = CryptContext(
    schemes=["bcrypt_sha256", "bcrypt"],
    deprecated=["bcrypt"]
)


# ============================================================
# GROQ CLIENT
# ============================================================

if not GROQ_API_KEY:
    raise Exception("GROQ_API_KEY is not configured in .env")

groq_client = Groq(
    api_key=GROQ_API_KEY
)


# ============================================================
# JWT SETTINGS
# ============================================================

if not SECRET_KEY:
    raise Exception("SECRET_KEY is not configured in .env")

ALGORITHM = "HS256"

ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24
bearer_scheme = HTTPBearer(auto_error=False)


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
):
    if credentials is None:
        raise HTTPException(status_code=401, detail="Please log in to continue.")

    try:
        payload = jwt.decode(
            credentials.credentials,
            SECRET_KEY,
            algorithms=[ALGORITHM],
        )
        user_id = payload.get("user_id")
        if not user_id:
            raise ValueError("Token is missing a user id")
    except Exception as error:
        raise HTTPException(status_code=401, detail="Your session has expired. Please log in again.") from error

    try:
        user = users_collection.find_one({"_id": ObjectId(user_id)})
    except Exception as error:
        raise HTTPException(status_code=401, detail="Invalid login session.") from error
    if not user:
        raise HTTPException(status_code=401, detail="Account not found. Please log in again.")
    return user


# ============================================================
# ROOT
# ============================================================

@app.get("/")
def root():

    return {
        "message": "SmartTour Backend is running!"
    }


# ============================================================
# PYDANTIC MODELS
# ============================================================


# ----------------------------
# SIGNUP
# ----------------------------

class SignupRequest(BaseModel):

    name: str = Field(min_length=1, max_length=100)
    email: EmailStr
    phone: str = Field(min_length=8, max_length=24)
    password: str = Field(min_length=6, max_length=256)


class EmailCodeRequest(BaseModel):
    email: EmailStr
    code: str = Field(pattern=r"^\d{6}$")


class PasswordResetRequest(BaseModel):
    email: EmailStr


class PasswordResetConfirmRequest(EmailCodeRequest):
    new_password: str = Field(min_length=8, max_length=256)


class ChatMessage(BaseModel):
    role: str = Field(pattern=r"^(user|assistant)$")
    content: str = Field(min_length=1, max_length=2000)


class ChatRequest(BaseModel):
    messages: list[ChatMessage] = Field(min_length=1, max_length=20)


# ----------------------------
# LOGIN
# ----------------------------

class LoginRequest(BaseModel):

    email: EmailStr
    password: str


def email_is_configured() -> bool:
    return bool(SMTP_HOST and SMTP_FROM_EMAIL)


def send_email(to_email: str, subject: str, body: str) -> None:
    if not email_is_configured():
        raise RuntimeError("Email delivery is not configured. Add SMTP settings to backend/.env.")
    message = EmailMessage()
    message["Subject"] = subject
    message["From"] = SMTP_FROM_EMAIL
    message["To"] = to_email
    message.set_content(body)
    with smtplib.SMTP(SMTP_HOST, SMTP_PORT, timeout=15) as smtp:
        if SMTP_USE_TLS:
            smtp.starttls()
        if SMTP_USERNAME:
            smtp.login(SMTP_USERNAME, SMTP_PASSWORD or "")
        smtp.send_message(message)


def code_digest(email: str, code: str, purpose: str) -> str:
    payload = f"{purpose}:{email.lower()}:{code}".encode("utf-8")
    return hmac.new(SECRET_KEY.encode("utf-8"), payload, hashlib.sha256).hexdigest()


def issue_email_code(collection, email: str, purpose: str, details: dict | None = None) -> None:
    now = datetime.utcnow()
    previous = collection.find_one({"email": email})
    if previous and previous.get("created_at") and now - previous["created_at"] < timedelta(seconds=60):
        raise HTTPException(status_code=429, detail="Please wait a minute before requesting another code.")
    code = f"{secrets.randbelow(1_000_000):06d}"
    document = {
        "email": email,
        "code_hash": code_digest(email, code, purpose),
        "created_at": now,
        "expires_at": now + timedelta(minutes=10),
        "attempts": 0,
        **(details or {}),
    }
    collection.replace_one({"email": email}, document, upsert=True)
    try:
        send_email(email, f"SmartTour {purpose.replace('_', ' ').title()} code", f"Your SmartTour verification code is {code}. It expires in 10 minutes. If you did not request this, you can ignore this email.")
    except Exception as error:
        collection.delete_one({"email": email})
        raise HTTPException(status_code=503, detail="Email could not be sent. Check the SMTP settings in backend/.env and try again.") from error


def verify_email_code(collection, email: str, code: str, purpose: str) -> dict:
    pending = collection.find_one({"email": email})
    if not pending or pending.get("expires_at", datetime.min) <= datetime.utcnow():
        if pending:
            collection.delete_one({"_id": pending["_id"]})
        raise HTTPException(status_code=400, detail="That code is invalid or expired. Request a new one.")
    if pending.get("attempts", 0) >= 5:
        collection.delete_one({"_id": pending["_id"]})
        raise HTTPException(status_code=429, detail="Too many incorrect attempts. Request a new code.")
    expected = code_digest(email, code, purpose)
    if not hmac.compare_digest(pending["code_hash"], expected):
        collection.update_one({"_id": pending["_id"]}, {"$inc": {"attempts": 1}})
        raise HTTPException(status_code=400, detail="That code is invalid or expired. Request a new one.")
    return pending


def send_login_notice(email: str, name: str) -> None:
    try:
        send_email(email, "New login to your SmartTour account", f"Hello {name},\n\nYour SmartTour account was just used to log in at {datetime.utcnow().strftime('%Y-%m-%d %H:%M UTC')}. If this was not you, reset your password from the login page.")
    except Exception as error:
        print(f"Could not send login notification email: {error}")


def send_password_changed_notice(email: str, name: str) -> None:
    try:
        send_email(email, "Your SmartTour password was changed", f"Hello {name},\n\nThe password for your SmartTour account was just changed. If you did not make this change, reset your password again and secure your email account.")
    except Exception as error:
        print(f"Could not send password change notification email: {error}")


# ----------------------------
# TRIP PLANNING
# ----------------------------

class TripRequest(BaseModel):

    startingPoint: str
    destination: str

    startDate: str
    endDate: str

    numberOfPeople: int = Field(ge=1, le=50)

    budget: float = Field(gt=0)

    duration: int = Field(ge=1, le=60)

    interests: list[str]

    preferences: str


# ----------------------------
# FLIGHT SEARCH
# ----------------------------

class FlightSearchRequest(BaseModel):

    from_iata: str = Field(pattern=r"^[A-Za-z]{3}$")

    to_iata: str = Field(pattern=r"^[A-Za-z]{3}$")

    departure: str

    return_date: str | None = None

    trip_type: str = "round"

    travellers: int = Field(default=1, ge=1, le=20)


# ============================================================
# PASSWORD FUNCTIONS
# ============================================================

def hash_password(password: str):

    return pwd_context.hash(password)


def verify_password(
    plain_password: str,
    hashed_password: str
):

    return pwd_context.verify(
        plain_password,
        hashed_password
    )


# ============================================================
# JWT FUNCTION
# ============================================================

def create_access_token(data: dict):

    to_encode = data.copy()

    expire = datetime.utcnow() + timedelta(
        minutes=ACCESS_TOKEN_EXPIRE_MINUTES
    )

    to_encode.update({
        "exp": expire
    })

    encoded_jwt = jwt.encode(
        to_encode,
        SECRET_KEY,
        algorithm=ALGORITHM
    )

    return encoded_jwt


# ============================================================
# SIGNUP
# ============================================================

@app.post("/signup")
def signup(user: SignupRequest):
    email = str(user.email).lower()
    if users_collection.find_one({"email": email}):
        raise HTTPException(status_code=400, detail="Email already registered.")
    phone = re.sub(r"[\s().-]", "", user.phone)
    if not re.fullmatch(r"\+?[1-9]\d{7,14}", phone):
        raise HTTPException(status_code=422, detail="Enter a valid phone number with country code, for example +919876543210.")
    if not email_is_configured():
        raise HTTPException(status_code=503, detail="Email verification is not configured yet. Add SMTP settings to backend/.env.")
    issue_email_code(pending_signups_collection, email, "signup_verification", {
        "name": user.name.strip(),
        "phone": phone,
        "password": hash_password(user.password),
    })
    return {"message": "A verification code was sent to your email."}


@app.post("/signup/verify-otp")
def verify_signup_code(payload: EmailCodeRequest):
    email = str(payload.email).lower()
    pending = verify_email_code(pending_signups_collection, email, payload.code, "signup_verification")
    if users_collection.find_one({"email": email}):
        pending_signups_collection.delete_one({"_id": pending["_id"]})
        raise HTTPException(status_code=400, detail="Email already registered.")
    result = users_collection.insert_one({
        "name": pending["name"],
        "email": email,
        "phone": pending["phone"],
        "password": pending["password"],
        "email_verified": True,
        "created_at": datetime.utcnow(),
    })
    pending_signups_collection.delete_one({"_id": pending["_id"]})
    token = create_access_token({"user_id": str(result.inserted_id), "email": email})
    return {
        "message": "Email verified and account created.",
        "access_token": token,
        "token_type": "bearer",
        "user": {"name": pending["name"], "email": email},
    }


# ============================================================
# LOGIN
# ============================================================

@app.post("/login")
def login(user: LoginRequest, background_tasks: BackgroundTasks):

    # Find user

    existing_user = users_collection.find_one({
        "email": user.email
    })


    if not existing_user:

        raise HTTPException(
            status_code=401,
            detail="Invalid email or password."
        )


    # Verify password

    password_correct = verify_password(
        user.password,
        existing_user["password"]
    )


    if not password_correct:

        raise HTTPException(
            status_code=401,
            detail="Invalid email or password."
        )


    # Send a security notice without delaying a successful login.
    background_tasks.add_task(send_login_notice, existing_user["email"], existing_user.get("name", "there"))

    # Create token

    access_token = create_access_token({

        "user_id": str(existing_user["_id"]),

        "email": existing_user["email"]
    })


    return {

        "message": "Login successful.",

        "access_token": access_token,

        "token_type": "bearer",

        "user": {

            "name": existing_user["name"],

            "email": existing_user["email"]
        }
    }


@app.post("/password-reset/request")
def request_password_reset(payload: PasswordResetRequest):
    email = str(payload.email).lower()
    if not email_is_configured():
        raise HTTPException(status_code=503, detail="Password reset email is not configured yet. Add SMTP settings to backend/.env.")
    if users_collection.find_one({"email": email}):
        try:
            issue_email_code(password_resets_collection, email, "password_reset")
        except HTTPException as error:
            # Keep reset responses indistinguishable for existing and unknown accounts.
            if error.status_code not in (429, 503):
                raise
    return {"message": "If an account exists for that email, a password reset code has been sent."}


@app.post("/password-reset/confirm")
def confirm_password_reset(payload: PasswordResetConfirmRequest, background_tasks: BackgroundTasks):
    email = str(payload.email).lower()
    pending = verify_email_code(password_resets_collection, email, payload.code, "password_reset")
    result = users_collection.update_one(
        {"email": email},
        {"$set": {"password": hash_password(payload.new_password), "password_updated_at": datetime.utcnow()}},
    )
    password_resets_collection.delete_one({"_id": pending["_id"]})
    if not result.matched_count:
        raise HTTPException(status_code=400, detail="That code is invalid or expired. Request a new one.")
    user = users_collection.find_one({"email": email}, {"name": 1})
    background_tasks.add_task(send_password_changed_notice, email, (user or {}).get("name", "there"))
    return {"message": "Password reset successfully. You can now log in with your new password."}


# ============================================================
# AI TRIP PLANNER
# ============================================================

@app.post("/plan-trip")
def plan_trip(trip: TripRequest, current_user: dict = Depends(get_current_user)):

    try:

        prompt = f"""
You are SmartTour, an AI travel planning assistant.

Create a personalized travel itinerary using the information below.

Starting Point:
{trip.startingPoint}

Destination:
{trip.destination}

Start Date:
{trip.startDate}

End Date:
{trip.endDate}

Number of People:
{trip.numberOfPeople}

Budget:
₹{trip.budget}

Duration:
{trip.duration} days

Interests:
{", ".join(trip.interests)}

Preferences:
{trip.preferences}

Create a practical day-wise itinerary.

For each day provide:

1. Places to visit
2. Suggested activities
3. Approximate time required
4. Food suggestions
5. Estimated activity cost

Also provide:

- Estimated transportation cost
- Estimated hotel cost
- Estimated food cost
- Estimated activity cost
- Total estimated trip cost
- Money-saving suggestions

IMPORTANT:

Do not invent exact live flight, train, bus or hotel availability.

Do not claim that a particular hotel or transport service is currently available.

Return the answer as valid JSON using exactly this structure:

{{
    "destination": "...",
    "summary": "...",
    "days": [
        {{
            "day": 1,
            "title": "...",
            "activities": [
                {{
                    "time": "...",
                    "place": "...",
                    "activity": "...",
                    "estimated_cost": 0
                }}
            ]
        }}
    ],
    "budget_breakdown": {{
        "transportation": 0,
        "hotel": 0,
        "food": 0,
        "activities": 0,
        "total": 0
    }},
    "tips": []
}}
"""


        # Call Groq

        completion = groq_client.chat.completions.create(

            model="openai/gpt-oss-120b",

            messages=[

                {
                    "role": "system",

                    "content": (
                        "You are a professional travel "
                        "planning assistant."
                    )
                },

                {
                    "role": "user",

                    "content": prompt
                }

            ],

            temperature=0.7,
            # Ask Groq to enforce JSON syntax instead of relying on prompt
            # instructions alone. The prompt above still defines the shape.
            response_format={"type": "json_object"}
        )


        # Get AI response

        ai_response = completion.choices[0].message.content or ""


        # Remove markdown code fences if present

        ai_response = ai_response.strip()

        if ai_response.startswith("```json"):

            ai_response = ai_response[
                len("```json"):
            :]

        elif ai_response.startswith("```"):

            ai_response = ai_response[
                len("```"):
            :]

        if ai_response.endswith("```"):

            ai_response = ai_response[:-3]


        ai_response = ai_response.strip()


        # Convert JSON text to Python dictionary

        itinerary = json.loads(
            ai_response
        )

        if not isinstance(itinerary, dict):
            raise HTTPException(
                status_code=502,
                detail="The itinerary response was not a JSON object. Please try again."
            )


        # Save trip in MongoDB

        trip_document = {

            "user_id": str(current_user["_id"]),

            "startingPoint": trip.startingPoint,

            "destination": trip.destination,

            "startDate": trip.startDate,

            "endDate": trip.endDate,

            "numberOfPeople": trip.numberOfPeople,

            "budget": trip.budget,

            "duration": trip.duration,

            "interests": trip.interests,

            "preferences": trip.preferences,

            "itinerary": itinerary,

            "created_at": datetime.utcnow()
        }


        trips_collection.insert_one(
            trip_document
        )


        return {

            "success": True,

            "itinerary": itinerary
        }


    except json.JSONDecodeError as error:

        raise HTTPException(

            status_code=502,

            detail=(
                "Groq did not return a complete JSON itinerary. "
                "Please try again."
            )
        ) from error


    except HTTPException:
        raise


    except Exception as error:

        raise HTTPException(

            status_code=500,

            detail=f"Trip planning failed: {str(error)}"
        )


@app.get("/my-trips")
def get_my_trips(current_user: dict = Depends(get_current_user)):
    trips = trips_collection.find(
        {"user_id": str(current_user["_id"])}
    ).sort("created_at", -1)

    results = []
    for trip in trips:
        trip["id"] = str(trip.pop("_id"))
        created_at = trip.get("created_at")
        if created_at:
            trip["created_at"] = created_at.isoformat()
        results.append(trip)

    return {"trips": results}


@app.post("/chat")
def chat_with_assistant(
    request: ChatRequest,
    current_user: dict = Depends(get_current_user),
):
    messages = [message.model_dump() for message in request.messages[-12:]]
    if messages[-1]["role"] != "user":
        raise HTTPException(status_code=422, detail="The last chat message must be from you.")

    saved_trips = trips_collection.find(
        {"user_id": str(current_user["_id"])},
        {"destination": 1, "startingPoint": 1, "startDate": 1, "endDate": 1, "duration": 1, "budget": 1, "interests": 1},
    ).sort("created_at", -1).limit(3)
    trip_context = [
        {
            "destination": trip.get("destination"),
            "starting_point": trip.get("startingPoint"),
            "dates": f"{trip.get('startDate', '')} to {trip.get('endDate', '')}",
            "duration_days": trip.get("duration"),
            "budget": trip.get("budget"),
            "interests": trip.get("interests", []),
        }
        for trip in saved_trips
    ]

    system_prompt = (
        "You are SmartTour's helpful travel planning assistant. Give practical, concise, friendly answers. "
        "Use the traveler's saved trip details only when relevant. Do not claim live prices, schedules, room availability, "
        "or booking confirmations; this chat cannot place bookings. Encourage checking official providers for current details. "
        "Ask a short follow-up question when key information is missing. Avoid providing unsafe or illegal travel advice. "
        f"Traveler name: {current_user.get('name', 'traveler')}. Recent saved trip summaries: {json.dumps(trip_context, ensure_ascii=False, default=str)}"
    )

    try:
        completion = groq_client.chat.completions.create(
            model="openai/gpt-oss-120b",
            messages=[{"role": "system", "content": system_prompt}, *messages],
            temperature=0.6,
            max_completion_tokens=800,
        )
        answer = (completion.choices[0].message.content or "").strip()
        if not answer:
            raise ValueError("The assistant returned an empty response.")
        return {"reply": answer}
    except Exception as error:
        raise HTTPException(
            status_code=502,
            detail="The travel assistant is unavailable right now. Please try again in a moment.",
        ) from error


# ============================================================
# PLACE AND ROUTE SEARCH
# ============================================================

def fetch_external_json(url: str, *, data: bytes | None = None) -> dict:
    request = urllib.request.Request(
        url,
        data=data,
        headers={
            "User-Agent": "SmartTour/1.0 (travel planning application)",
            "Accept": "application/json",
            **({"Content-Type": "application/x-www-form-urlencoded"} if data else {}),
        },
    )
    with urllib.request.urlopen(request, timeout=25) as response:
        return json.loads(response.read().decode("utf-8"))


def resolve_place(query: str) -> dict:
    if not MAPTILER_API_KEY:
        raise HTTPException(status_code=503, detail="Place search is not configured. Add MAPTILER_API_KEY to backend/.env.")

    cache_key = query.strip().casefold()
    with place_cache_lock:
        cached = geocode_cache.get(cache_key)
        if cached and cached[0] > time.time():
            return cached[1]

    encoded_query = urllib.parse.quote(query.strip(), safe="")
    params = urllib.parse.urlencode({"key": MAPTILER_API_KEY, "limit": 1, "language": "en"})
    geocoding_data = fetch_external_json(
        f"https://api.maptiler.com/geocoding/{encoded_query}.json?{params}"
    )
    results = geocoding_data.get("features", [])
    if not results:
        raise HTTPException(status_code=404, detail=f"Could not find a location for ‘{query}’. Try adding the country or region.")

    feature = results[0]
    longitude, latitude = feature["geometry"]["coordinates"][:2]
    place = {
        "name": feature.get("place_name") or feature.get("text") or query,
        "longitude": longitude,
        "latitude": latitude,
        "attribution": geocoding_data.get("attribution", "Location search powered by MapTiler"),
    }
    with place_cache_lock:
        geocode_cache[cache_key] = (time.time() + 3600, place)
    return place


@app.get("/search-stays")
def search_stays(
    location: str = Query(min_length=2, max_length=120),
    stay_type: str = Query(default="hotel", pattern="^(hotel|villa)$"),
    _current_user: dict = Depends(get_current_user),
):
    cache_key = f"stays:{stay_type}:{location.strip().casefold()}"
    with place_cache_lock:
        cached = place_cache.get(cache_key)
        if cached and cached[0] > time.time():
            return cached[1]

    try:
        place = resolve_place(location)
        lat, lon = place["latitude"], place["longitude"]
        if stay_type == "villa":
            filter_query = 'nwr(around:5000,{lat},{lon})["tourism"~"guest_house|chalet|apartment|alpine_hut"];'
        else:
            filter_query = 'nwr(around:5000,{lat},{lon})["tourism"~"hotel|motel|hostel|guest_house|apartment|resort"];'

        overpass_query = f"[out:json][timeout:20];({filter_query.format(lat=lat, lon=lon)});out center tags 60;"
        encoded_query = urllib.parse.urlencode({"data": overpass_query}).encode("utf-8")

        global last_overpass_request
        with overpass_lock:
            delay = 1.0 - (time.monotonic() - last_overpass_request)
            if delay > 0:
                time.sleep(delay)
            last_overpass_request = time.monotonic()

        overpass_data = fetch_external_json(
            "https://overpass-api.de/api/interpreter",
            data=encoded_query,
        )
        results = []
        for element in overpass_data.get("elements", []):
            tags = element.get("tags", {})
            center = element.get("center", {})
            latitude = element.get("lat", center.get("lat"))
            longitude = element.get("lon", center.get("lon"))
            name = tags.get("name") or tags.get("brand") or tags.get("operator")
            if not name or latitude is None or longitude is None:
                continue
            address = ", ".join(filter(None, [
                tags.get("addr:street"),
                tags.get("addr:city") or tags.get("addr:town"),
            ]))
            results.append({
                "name": name,
                "category": tags.get("tourism", "stay").replace("_", " ").title(),
                "address": address or place["name"],
                "latitude": latitude,
                "longitude": longitude,
                "map_url": f"https://www.openstreetmap.org/{element['type']}/{element['id']}",
            })

        result = {
            "location": place["name"],
            "stay_type": stay_type,
            "count": len(results),
            "stays": results,
            "attribution": "Place listings © OpenStreetMap contributors",
            "geocoding_attribution": place["attribution"],
        }
        with place_cache_lock:
            place_cache[cache_key] = (time.time() + 900, result)
        return result
    except HTTPException:
        raise
    except Exception as error:
        raise HTTPException(
            status_code=502,
            detail="Could not search nearby stays right now. Please try again shortly.",
        ) from error


@app.get("/route-estimate")
def route_estimate(
    origin: str = Query(min_length=2, max_length=120),
    destination: str = Query(min_length=2, max_length=120),
    _current_user: dict = Depends(get_current_user),
):
    try:
        start = resolve_place(origin)
        end = resolve_place(destination)
        coordinates = (
            f"{start['longitude']},{start['latitude']};"
            f"{end['longitude']},{end['latitude']}"
        )
        route = fetch_external_json(
            f"https://router.project-osrm.org/route/v1/driving/{coordinates}?overview=false"
        )
        if route.get("code") != "Ok" or not route.get("routes"):
            raise HTTPException(status_code=404, detail="No driving route was found for those locations.")

        best_route = route["routes"][0]
        return {
            "origin": start["name"],
            "destination": end["name"],
            "distance_km": round(best_route["distance"] / 1000, 1),
            "duration_minutes": round(best_route["duration"] / 60),
            "map_url": "https://www.google.com/maps/dir/?api=1&"
                + urllib.parse.urlencode({"origin": origin, "destination": destination, "travelmode": "driving"}),
            "note": "Distance and travel time are estimates. Traffic, fares, and cab availability are not included.",
            "attribution": "Location search by MapTiler; road routing by OSRM.",
        }
    except HTTPException:
        raise
    except Exception as error:
        raise HTTPException(
            status_code=502,
            detail="Could not calculate a driving route right now. Please try again shortly.",
        ) from error


# ============================================================
# FLIGHT SEARCH
# ============================================================

@app.post("/search-flights")
def search_flights(
    search: FlightSearchRequest
):

    # Check API key

    if not AVIATIONSTACK_API_KEY:

        raise HTTPException(

            status_code=500,

            detail=(
                "Aviationstack API key "
                "is not configured."
            )
        )


    # Validate travellers

    if search.travellers < 1:

        raise HTTPException(

            status_code=400,

            detail="Number of travellers must be at least 1."
        )


    # Validate trip type

    if search.trip_type not in [
        "round",
        "oneway"
    ]:

        raise HTTPException(

            status_code=400,

            detail="Invalid trip type."
        )


    # Prepare Aviationstack parameters

    params = {

        "access_key": AVIATIONSTACK_API_KEY,

        "dep_iata": search.from_iata.strip().upper(),

        "arr_iata": search.to_iata.strip().upper(),

        "flight_date": search.departure,

        "limit": 20
    }


    # Convert parameters to URL format

    query_string = urllib.parse.urlencode(
        params
    )


    url = (
        "https://api.aviationstack.com/v1/flights?"
        + query_string
    )


    # Call Aviationstack

    try:

        with urllib.request.urlopen(
            url,
            timeout=20
        ) as response:

            response_data = (
                response
                .read()
                .decode("utf-8")
            )

            data = json.loads(
                response_data
            )


    except urllib.error.HTTPError as error:
        try:
            error_body = error.read().decode("utf-8")
            error_data = json.loads(error_body)
            detail = (
                error_data.get("error", {}).get("message")
                or error_data.get("message")
                or "The flight provider rejected the request."
            )
        except Exception:
            detail = "The flight provider rejected the request. Check the API key and plan access."

        raise HTTPException(
            status_code=502,
            detail=f"Flight provider error ({error.code}): {detail}"
        ) from error

    except Exception as error:

        raise HTTPException(

            status_code=502,

            detail=(
                "Unable to contact Aviationstack: "
                f"{str(error)}"
            )
        )


    # Check Aviationstack error

    if data.get("error"):

        error_info = data["error"]

        message = error_info.get(

            "message",

            "Aviationstack returned an error."
        )

        raise HTTPException(

            status_code=400,

            detail=message
        )


    # Get flights

    flights = data.get(
        "data",
        []
    )


    results = []


    # Format each flight

    for flight in flights:

        departure = flight.get(
            "departure",
            {}
        )

        arrival = flight.get(
            "arrival",
            {}
        )

        airline = flight.get(
            "airline",
            {}
        )

        flight_info = flight.get(
            "flight",
            {}
        )


        results.append({

            "flight_number":
                flight_info.get("iata"),

            "airline":
                airline.get("name"),

            "departure": {

                "airport":
                    departure.get("airport"),

                "iata":
                    departure.get("iata"),

                "terminal":
                    departure.get("terminal"),

                "gate":
                    departure.get("gate"),

                "scheduled":
                    departure.get("scheduled"),

                "estimated":
                    departure.get("estimated")
            },

            "arrival": {

                "airport":
                    arrival.get("airport"),

                "iata":
                    arrival.get("iata"),

                "terminal":
                    arrival.get("terminal"),

                "gate":
                    arrival.get("gate"),

                "scheduled":
                    arrival.get("scheduled"),

                "estimated":
                    arrival.get("estimated")
            },

            "status":
                flight.get("flight_status")
        })


    # Return results

    return {

        "success": True,

        "count": len(results),

        "flights": results
    }
