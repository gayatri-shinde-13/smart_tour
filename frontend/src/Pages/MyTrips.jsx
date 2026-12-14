import { useEffect, useState } from "react";
import { API_BASE } from "../api";

function MyTrips({ onBack, onPlanTrip, onSessionExpired }) {
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadTrips = async () => {
      try {
        const response = await fetch(`${API_BASE}/my-trips`, {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("access_token")}`,
          },
        });
        const data = await response.json();
        if (response.status === 401) {
          onSessionExpired();
          return;
        }
        if (!response.ok) throw new Error(data.detail || "Could not load your trips.");
        setTrips(data.trips || []);
      } catch (loadError) {
        setError(loadError.message || "Could not connect to SmartTour.");
      } finally {
        setLoading(false);
      }
    };
    loadTrips();
  }, [onSessionExpired]);

  return (
    <main className="min-h-screen bg-gray-50">
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-5">
          <button onClick={onBack} className="font-semibold text-blue-600">← Dashboard</button>
          <h1 className="text-xl font-bold text-gray-900">My Trips</h1>
          <button onClick={onPlanTrip} className="rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700">Plan a trip</button>
        </div>
      </header>
      <section className="mx-auto max-w-5xl px-6 py-10">
        <p className="mb-6 text-gray-600">Your generated itineraries are saved here.</p>
        {loading && <p className="rounded-xl bg-white p-6 text-gray-600">Loading your trips…</p>}
        {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-5 text-red-700">{error}</p>}
        {!loading && !error && trips.length === 0 && (
          <div className="rounded-2xl bg-white p-8 text-center shadow-sm">
            <h2 className="text-xl font-bold text-gray-900">No saved trips yet</h2>
            <p className="mt-2 text-gray-600">Generate an itinerary and it will appear here.</p>
            <button onClick={onPlanTrip} className="mt-5 rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700">Create my first trip</button>
          </div>
        )}
        <div className="grid gap-5 md:grid-cols-2">
          {trips.map((trip) => (
            <article key={trip.id} className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-gray-100">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-blue-600">{trip.startingPoint} → {trip.destination}</p>
                  <h2 className="mt-1 text-xl font-bold text-gray-900">{trip.itinerary?.destination || trip.destination}</h2>
                </div>
                <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-600">{trip.duration} days</span>
              </div>
              <p className="mt-3 text-sm text-gray-600">{trip.startDate} – {trip.endDate} · {trip.numberOfPeople} traveller{trip.numberOfPeople === 1 ? "" : "s"}</p>
              {trip.itinerary?.summary && <p className="mt-4 line-clamp-3 text-sm leading-6 text-gray-700">{trip.itinerary.summary}</p>}
              {trip.itinerary?.budget_breakdown?.total != null && <p className="mt-4 font-semibold text-gray-900">Estimated total: ₹{trip.itinerary.budget_breakdown.total}</p>}
              {trip.created_at && <p className="mt-3 text-xs text-gray-400">Saved {new Date(trip.created_at).toLocaleDateString()}</p>}
              {Array.isArray(trip.itinerary?.days) && (
                <details className="mt-4 border-t border-gray-100 pt-4">
                  <summary className="cursor-pointer font-semibold text-blue-700">View full itinerary</summary>
                  <div className="mt-4 space-y-4">
                    {trip.itinerary.days.map((day) => (
                      <div key={day.day} className="rounded-lg bg-gray-50 p-4">
                        <h3 className="font-bold text-gray-900">Day {day.day}: {day.title}</h3>
                        <ul className="mt-2 space-y-2 text-sm text-gray-700">
                          {(day.activities || []).map((activity, index) => (
                            <li key={index}>
                              <span className="font-medium">{activity.time ? `${activity.time} · ` : ""}{activity.place || "Activity"}</span>
                              {activity.activity && <span>: {activity.activity}</span>}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </details>
              )}
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}

export default MyTrips;
