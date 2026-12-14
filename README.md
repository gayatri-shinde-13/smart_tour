# SmartTour

SmartTour is a React and FastAPI travel planner. Users can create an account, generate and revisit AI itineraries, search flight schedules, find mapped hotels and villas, plan train and bus searches, estimate cab routes, and divide a trip budget.

## Requirements

- Python 3.10 or newer
- Node.js 20.19+ or 22.12+
- A MongoDB database
- API keys for Groq, MapTiler, and Aviationstack

## Configuration

Copy `backend/.env.example` to `backend/.env` and set the credentials. `SECRET_KEY` should be a long, random value. Set the SMTP values to a mail provider account to enable signup verification codes, password resets, and login alerts. For Gmail, use `smtp.gmail.com`, port `587`, TLS enabled, your Gmail address as the username, and a Google App Password as the password (not your normal account password). Keep `.env` private and never commit it. Phone numbers are collected with country code; SMS verification is not enabled because it requires an SMS provider account.

For a deployed frontend, set `VITE_API_BASE_URL` to the public FastAPI base URL when building the frontend (for example, `https://api.example.com`). Set the backend's `FRONTEND_ORIGINS` to a comma-separated list of allowed frontend origins (for example, `https://smarttour.example.com`). The local defaults work for development.

## Run the backend

From the repository root in PowerShell:

```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
uvicorn main:app --reload
```

The API runs at `http://127.0.0.1:8000`; interactive API documentation is at `http://127.0.0.1:8000/docs`.

## Run the frontend

Open a second PowerShell window from the repository root:

```powershell
cd frontend
npm install
npm run dev
```

Open the URL printed by Vite, usually `http://localhost:5173`.

## Main flows

1. Sign up or log in.
2. Generate a trip plan. Plans are saved to the signed-in account and appear under **My Trips**.
3. Search flight schedules with three-letter IATA airport codes, such as `BOM` or `DEL`.
4. Search mapped hotels and villas around a destination, then open a booking search for live rates.
5. Prepare train and bus route searches and continue to the rail or bus provider for live schedules and availability.
6. Estimate a driving route for a cab trip or allocate a trip budget across categories.

Place search uses MapTiler geocoding and OpenStreetMap listings; mapped places are not a statement of room availability. Train, bus, hotel, and ride bookings are completed with their providers. Flight search depends on Aviationstack account access and returns schedules only, without fares or booking. Cab distance and time use the public OSRM routing service and do not include live traffic or ride prices.

## API routes

- `POST /signup` (emails a one-time verification code), `POST /signup/verify-otp`, `POST /login`
- `POST /password-reset/request`, `POST /password-reset/confirm`
- `POST /chat` (requires a bearer token; answers travel questions using Groq and recent trip summaries)
- `POST /plan-trip` (requires a bearer token)
- `GET /my-trips` (requires a bearer token)
- `GET /search-stays?location=...&stay_type=hotel|villa`
- `GET /route-estimate?origin=...&destination=...`
- `POST /search-flights`
