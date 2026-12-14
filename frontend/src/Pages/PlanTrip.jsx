import { useState } from "react"
import { API_BASE } from "../api";

function PlanTrip({ onBack, onSessionExpired }) {
  const [formData, setFormData] = useState({
    startingPoint: "",
    destination: "",
    startDate: "",
    endDate: "",
    numberOfPeople: 1,
    budget: "",
    interests: [],
    preferences: "",
  })

  const [itinerary, setItinerary] = useState(null)
  const [loading, setLoading] = useState(false)

  const interests = [
    "History",
    "Nature",
    "Food",
    "Shopping",
    "Adventure",
    "Culture",
    "Beaches",
    "Nightlife",
  ]

  // -----------------------------
  // Handle text, number and date inputs
  // -----------------------------

  const handleChange = (e) => {
    const { name, value } = e.target

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }))
  }

  // -----------------------------
  // Handle interest selection
  // -----------------------------

  const handleInterestChange = (interest) => {
    setFormData((previous) => {
      const alreadySelected = previous.interests.includes(interest)

      return {
        ...previous,
        interests: alreadySelected
          ? previous.interests.filter((item) => item !== interest)
          : [...previous.interests, interest],
      }
    })
  }

  // -----------------------------
  // Calculate trip duration
  // -----------------------------

  const calculateDuration = () => {
    if (!formData.startDate || !formData.endDate) {
      return 0
    }

    const start = new Date(formData.startDate)
    const end = new Date(formData.endDate)

    const difference = end - start

    if (difference < 0) {
      return 0
    }

    return Math.floor(
      difference / (1000 * 60 * 60 * 24)
    ) + 1
  }

  // -----------------------------
  // Submit trip
  // -----------------------------

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (loading) return

    const duration = calculateDuration()

    // Validate dates
    if (duration <= 0) {
      alert("Please select valid travel dates.")
      return
    }

    // Validate interests
    if (formData.interests.length === 0) {
      alert("Please select at least one interest.")
      return
    }

    setLoading(true)
    setItinerary(null)

    try {
      const response = await fetch(
        `${API_BASE}/plan-trip`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("access_token")}`,
          },
          body: JSON.stringify({
            startingPoint: formData.startingPoint,
            destination: formData.destination,
            startDate: formData.startDate,
            endDate: formData.endDate,
            numberOfPeople: Number(
              formData.numberOfPeople
            ),
            budget: Number(formData.budget),
            duration: duration,
            interests: formData.interests,
            preferences: formData.preferences,
          }),
        }
      )

      const data = await response.json()

      if (response.status === 401) {
        onSessionExpired()
        return
      }

      if (!response.ok) {
        throw new Error(
          data.detail ||
            "Unable to generate itinerary."
        )
      }

      console.log(
        "SmartTour AI Response:",
        data
      )

      setItinerary({
        ...data.itinerary,
        startingPoint: formData.startingPoint,
        startDate: formData.startDate,
        endDate: formData.endDate,
        numberOfPeople: Number(formData.numberOfPeople),
        duration,
        budget: Number(formData.budget),
      })
    } catch (error) {
      console.error(
        "SmartTour Error:",
        error
      )

      alert(error.message)
    } finally {
      setLoading(false)
    }
  }

  // -----------------------------
  // Today's date
  // -----------------------------

  const today = new Date()
    .toISOString()
    .split("T")[0]

  return (
    <div className="min-h-screen bg-gray-50">

      {/* =========================================
          HEADER
      ========================================= */}

      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">

          <div>
            <button
              type="button"
              onClick={onBack}
              className="mb-2 text-sm font-semibold text-blue-600 hover:text-blue-800"
            >
              ← Back to dashboard
            </button>
            <h1 className="text-2xl font-bold text-gray-900">
              SmartTour
            </h1>

            <p className="text-sm text-gray-500">
              Your AI-powered travel planner
            </p>
          </div>

          <div className="hidden rounded-full bg-blue-50 px-4 py-2 text-sm font-medium text-blue-600 sm:block">
            AI Trip Planner
          </div>

        </div>
      </header>


      {/* =========================================
          MAIN CONTENT
      ========================================= */}

      <main className="mx-auto max-w-6xl px-6 py-10">

        {/* HERO */}

        <div className="mb-10 text-center">

          <p className="mb-3 text-sm font-semibold uppercase tracking-widest text-blue-600">
            Plan smarter. Travel better.
          </p>

          <h2 className="text-4xl font-bold tracking-tight text-gray-900 md:text-5xl">
            Create Your Perfect Trip
          </h2>

          <p className="mx-auto mt-4 max-w-2xl text-gray-600">
            Tell SmartTour where you are starting from,
            where you want to go, when you want to travel,
            your budget, interests and preferences.
            Our AI will create a personalized itinerary
            for you.
          </p>

        </div>


        {/* =========================================
            TRIP FORM
        ========================================= */}

        <div className="mx-auto max-w-4xl">

          <form
            onSubmit={handleSubmit}
            className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-gray-100 md:p-8"
          >

            {/* -----------------------------------------
                STARTING POINT + DESTINATION
            ----------------------------------------- */}

            <div className="mb-6 grid gap-6 md:grid-cols-2">

              {/* Starting Point */}

              <div>

                <label className="mb-2 block text-sm font-semibold text-gray-800">
                  Starting Point
                </label>

                <input
                  type="text"
                  name="startingPoint"
                  value={formData.startingPoint}
                  onChange={handleChange}
                  placeholder="e.g. Nanded"
                  required
                  className="w-full rounded-xl border border-gray-300 px-4 py-3.5 text-gray-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />

                <p className="mt-1.5 text-xs text-gray-500">
                  Where will your journey begin?
                </p>

              </div>


              {/* Destination */}

              <div>

                <label className="mb-2 block text-sm font-semibold text-gray-800">
                  Destination
                </label>

                <input
                  type="text"
                  name="destination"
                  value={formData.destination}
                  onChange={handleChange}
                  placeholder="e.g. Goa"
                  required
                  className="w-full rounded-xl border border-gray-300 px-4 py-3.5 text-gray-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />

                <p className="mt-1.5 text-xs text-gray-500">
                  Where do you want to go?
                </p>

              </div>

            </div>


            {/* -----------------------------------------
                TRAVEL DATES
            ----------------------------------------- */}

            <div className="mb-6">

              <label className="mb-3 block text-sm font-semibold text-gray-800">
                Travel Dates
              </label>

              <div className="grid gap-6 md:grid-cols-2">

                {/* Start Date */}

                <div>

                  <label className="mb-2 block text-xs font-medium text-gray-600">
                    Start Date
                  </label>

                  <input
                    type="date"
                    name="startDate"
                    value={formData.startDate}
                    onChange={handleChange}
                    min={today}
                    required
                    className="w-full rounded-xl border border-gray-300 px-4 py-3.5 text-gray-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />

                </div>


                {/* End Date */}

                <div>

                  <label className="mb-2 block text-xs font-medium text-gray-600">
                    End Date
                  </label>

                  <input
                    type="date"
                    name="endDate"
                    value={formData.endDate}
                    onChange={handleChange}
                    min={
                      formData.startDate || today
                    }
                    required
                    className="w-full rounded-xl border border-gray-300 px-4 py-3.5 text-gray-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />

                </div>

              </div>


              {/* Duration Preview */}

              {formData.startDate &&
                formData.endDate &&
                calculateDuration() > 0 && (
                  <div className="mt-3 rounded-xl bg-blue-50 px-4 py-3 text-sm text-blue-700">
                    🗓️ Trip duration:{" "}
                    <span className="font-semibold">
                      {calculateDuration()}{" "}
                      {calculateDuration() === 1
                        ? "day"
                        : "days"}
                    </span>
                  </div>
                )}

            </div>


            {/* -----------------------------------------
                NUMBER OF PEOPLE + BUDGET
            ----------------------------------------- */}

            <div className="mb-6 grid gap-6 md:grid-cols-2">

              {/* Number of People */}

              <div>

                <label className="mb-2 block text-sm font-semibold text-gray-800">
                  Number of People
                </label>

                <input
                  type="number"
                  name="numberOfPeople"
                  value={formData.numberOfPeople}
                  onChange={handleChange}
                  min="1"
                  max="50"
                  required
                  className="w-full rounded-xl border border-gray-300 px-4 py-3.5 text-gray-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />

                <p className="mt-1.5 text-xs text-gray-500">
                  Include yourself and everyone travelling with you.
                </p>

              </div>


              {/* Budget */}

              <div>

                <label className="mb-2 block text-sm font-semibold text-gray-800">
                  Total Budget (₹)
                </label>

                <input
                  type="number"
                  name="budget"
                  value={formData.budget}
                  onChange={handleChange}
                  placeholder="e.g. 30000"
                  min="1"
                  required
                  className="w-full rounded-xl border border-gray-300 px-4 py-3.5 text-gray-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />

                <p className="mt-1.5 text-xs text-gray-500">
                  Total budget for the entire group.
                </p>

              </div>

            </div>


            {/* -----------------------------------------
                INTERESTS
            ----------------------------------------- */}

            <div className="mb-6">

              <label className="mb-3 block text-sm font-semibold text-gray-800">
                What are you interested in?
              </label>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">

                {interests.map((interest) => {

                  const selected =
                    formData.interests.includes(
                      interest
                    )

                  return (
                    <button
                      key={interest}
                      type="button"
                      onClick={() =>
                        handleInterestChange(
                          interest
                        )
                      }
                      className={`rounded-xl border px-3 py-3 text-sm font-medium transition ${
                        selected
                          ? "border-blue-600 bg-blue-600 text-white shadow-sm"
                          : "border-gray-300 bg-white text-gray-700 hover:border-blue-400 hover:bg-blue-50"
                      }`}
                    >
                      {interest}
                    </button>
                  )
                })}

              </div>

              <p className="mt-2 text-xs text-gray-500">
                Select one or more interests.
              </p>

            </div>


            {/* -----------------------------------------
                PREFERENCES
            ----------------------------------------- */}

            <div className="mb-8">

              <label className="mb-2 block text-sm font-semibold text-gray-800">
                Preferences
              </label>

              <textarea
                name="preferences"
                value={formData.preferences}
                onChange={handleChange}
                rows="4"
                placeholder="Example: family trip, budget-friendly hotels, relaxed schedule, vegetarian food, avoid crowded places..."
                className="w-full resize-none rounded-xl border border-gray-300 px-4 py-3.5 text-gray-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />

              <p className="mt-2 text-xs text-gray-500">
                Tell SmartTour anything else that would
                help personalize your trip.
              </p>

            </div>


            {/* -----------------------------------------
                GENERATE BUTTON
            ----------------------------------------- */}

            <button
              type="submit"
              disabled={loading}
              className={`w-full rounded-xl px-6 py-4 font-semibold text-white transition ${
                loading
                  ? "cursor-not-allowed bg-gray-400"
                  : "cursor-pointer bg-blue-600 hover:bg-blue-700"
              }`}
            >
              {loading
                ? "Creating Your Itinerary..."
                : "Generate My Trip"}
            </button>

          </form>

        </div>


        {/* =========================================
            ITINERARY RESULT
        ========================================= */}

        {itinerary && (
          <section className="mx-auto mt-14 max-w-4xl">

            {/* -----------------------------------------
                RESULT HEADER
            ----------------------------------------- */}

            <div className="mb-8">

              <p className="text-sm font-semibold uppercase tracking-widest text-blue-600">
                Your personalized plan
              </p>

              <h2 className="mt-2 text-3xl font-bold text-gray-900 md:text-4xl">
                Your SmartTour Itinerary
              </h2>

              {itinerary.summary && (
                <p className="mt-3 max-w-3xl leading-7 text-gray-600">
                  {itinerary.summary}
                </p>
              )}


              {/* Trip Information */}

              <div className="mt-4 flex flex-wrap gap-3">

                {itinerary.startingPoint && (
                  <span className="rounded-full bg-green-50 px-4 py-2 text-sm font-medium text-green-700">
                    🏠 From{" "}
                    {itinerary.startingPoint}
                  </span>
                )}

                <span className="rounded-full bg-blue-50 px-4 py-2 text-sm font-medium text-blue-700">
                  📍 {itinerary.destination}
                </span>

                {itinerary.startDate &&
                  itinerary.endDate && (
                    <span className="rounded-full bg-purple-50 px-4 py-2 text-sm font-medium text-purple-700">
                      📅 {itinerary.startDate} →{" "}
                      {itinerary.endDate}
                    </span>
                  )}

                <span className="rounded-full bg-gray-100 px-4 py-2 text-sm font-medium text-gray-700">
                  👥 {itinerary.numberOfPeople}{" "}
                  {itinerary.numberOfPeople === 1
                    ? "person"
                    : "people"}
                </span>

                <span className="rounded-full bg-gray-100 px-4 py-2 text-sm font-medium text-gray-700">
                  🗓️ {itinerary.duration} days
                </span>

                <span className="rounded-full bg-gray-100 px-4 py-2 text-sm font-medium text-gray-700">
                  💰 ₹{itinerary.budget}
                </span>

              </div>

            </div>


            {/* -----------------------------------------
                DAILY ITINERARY
            ----------------------------------------- */}

            <div className="space-y-6">

              {(Array.isArray(itinerary.days) ? itinerary.days : []).map((day) => (

                <div
                  key={day.day}
                  className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-gray-100"
                >

                  {/* Day Header */}

                  <div className="bg-blue-600 px-6 py-5 text-white">

                    <p className="text-sm font-semibold uppercase tracking-wider text-blue-100">
                      Day {day.day}
                    </p>

                    <h3 className="mt-1 text-2xl font-bold">
                      {day.title}
                    </h3>

                  </div>


                  {/* Activities */}

                  <div className="p-6">

                    <div className="space-y-4">

                      {(Array.isArray(day.activities) ? day.activities : []).map(
                        (activity, index) => (

                          <div
                            key={index}
                            className="flex gap-4 rounded-xl bg-gray-50 p-4"
                          >

                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-600">
                              {index + 1}
                            </div>

                            <div className="min-w-0 flex-1">
                              <p className="font-semibold text-gray-800">
                                {activity.time && `${activity.time} · `}
                                {activity.place || "Suggested activity"}
                              </p>
                              {activity.activity && (
                                <p className="mt-1 leading-7 text-gray-700">
                                  {activity.activity}
                                </p>
                              )}
                              {activity.estimated_cost != null && (
                                <p className="mt-2 text-sm font-medium text-green-700">
                                  Estimated cost: ₹{activity.estimated_cost}
                                </p>
                              )}
                            </div>

                          </div>

                        )
                      )}

                    </div>

                  </div>

                </div>

              ))}

            </div>

            {itinerary.budget_breakdown && (
              <div className="mt-8 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-gray-100">
                <h3 className="text-xl font-bold text-gray-900">
                  Estimated Budget
                </h3>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {[
                    ["Transportation", itinerary.budget_breakdown.transportation],
                    ["Hotel", itinerary.budget_breakdown.hotel],
                    ["Food", itinerary.budget_breakdown.food],
                    ["Activities", itinerary.budget_breakdown.activities],
                  ].map(([label, amount]) => (
                    <div key={label} className="flex justify-between rounded-lg bg-gray-50 px-4 py-3 text-gray-700">
                      <span>{label}</span>
                      <span>₹{amount ?? 0}</span>
                    </div>
                  ))}
                </div>
                <p className="mt-4 flex justify-between border-t border-gray-100 pt-4 text-lg font-bold text-gray-900">
                  <span>Estimated total</span>
                  <span>₹{itinerary.budget_breakdown.total ?? 0}</span>
                </p>
              </div>
            )}

            {Array.isArray(itinerary.tips) && itinerary.tips.length > 0 && (
              <div className="mt-6 rounded-2xl border border-amber-100 bg-amber-50 p-6">
                <h3 className="text-lg font-bold text-amber-900">Travel Tips</h3>
                <ul className="mt-3 list-inside list-disc space-y-2 text-amber-900">
                  {itinerary.tips.map((tip, index) => (
                    <li key={index}>{tip}</li>
                  ))}
                </ul>
              </div>
            )}


            {/* -----------------------------------------
                RESULT MESSAGE
            ----------------------------------------- */}

            <div className="mt-8 rounded-2xl border border-blue-100 bg-blue-50 p-5 text-center">

              <p className="text-sm text-blue-800">
                Your itinerary was generated based on
                your starting point, destination,
                travel dates, number of people,
                budget, interests and preferences.
              </p>

            </div>

          </section>
        )}

      </main>


      {/* =========================================
          FOOTER
      ========================================= */}

      <footer className="mt-16 border-t border-gray-200 bg-white">

        <div className="mx-auto max-w-6xl px-6 py-6 text-center">

          <p className="text-sm text-gray-500">
            SmartTour • AI-powered personalized travel planning
          </p>

        </div>

      </footer>

    </div>
  )
}

export default PlanTrip
