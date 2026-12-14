import { useState } from "react";

const API_BASE = "http://127.0.0.1:8000";

function ServiceSearch({ service, onBack, onSessionExpired }) {
  const [location, setLocation] = useState("");
  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");
  const [departure, setDeparture] = useState("");
  const [returnDate, setReturnDate] = useState("");
  const [travellers, setTravellers] = useState(1);
  const [results, setResults] = useState([]);
  const [placeAttribution, setPlaceAttribution] = useState("");
  const [route, setRoute] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [searched, setSearched] = useState(false);
  const [budget, setBudget] = useState("");
  const [days, setDays] = useState(1);
  const [people, setPeople] = useState(1);
  const [budgetResult, setBudgetResult] = useState(null);

  const isStaySearch = service === "Hotels" || service === "Villas";
  const isRouteSearch = service === "Trains" || service === "Buses";

  const stayProviderUrl = () => {
    const params = new URLSearchParams({
      ss: location,
      group_adults: String(travellers),
      no_rooms: "1",
      group_children: "0",
    });
    if (departure) params.set("checkin", departure);
    if (returnDate) params.set("checkout", returnDate);
    return `https://www.booking.com/searchresults.html?${params.toString()}`;
  };

  const handleStaySearch = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    setResults([]);
    setSearched(false);
    try {
      const params = new URLSearchParams({
        location,
        stay_type: service === "Villas" ? "villa" : "hotel",
      });
      const response = await fetch(`${API_BASE}/search-stays?${params}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("access_token")}` },
      });
      const data = await response.json();
      if (response.status === 401) {
        onSessionExpired();
        return;
      }
      if (!response.ok) throw new Error(data.detail || "Could not search stays.");
      setResults(data.stays || []);
      setPlaceAttribution(`${data.geocoding_attribution || "MapTiler"} · ${data.attribution || "OpenStreetMap contributors"}`);
      setSearched(true);
    } catch (searchError) {
      setError(searchError.message || "Unable to connect to the place search service.");
    } finally {
      setLoading(false);
    }
  };

  const handleRouteSearch = (event) => {
    event.preventDefault();
    const query = `${service === "Trains" ? "trains" : "buses"} from ${origin} to ${destination} on ${departure}`;
    const routeSlug = (value) => value.trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "");
    const provider = service === "Trains"
      ? "https://www.irctc.co.in/nget/train-search"
      : `https://www.redbus.in/bus-tickets/${routeSlug(origin)}-to-${routeSlug(destination)}`;
    const routeSearch = `https://www.google.com/search?q=${encodeURIComponent(query)}`;
    setResults([{ query, provider, routeSearch }]);
    setSearched(true);
    setError("");
  };

  const handleCabSearch = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    setRoute(null);
    try {
      const params = new URLSearchParams({ origin, destination });
      const response = await fetch(`${API_BASE}/route-estimate?${params}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("access_token")}` },
      });
      const data = await response.json();
      if (response.status === 401) {
        onSessionExpired();
        return;
      }
      if (!response.ok) throw new Error(data.detail || "Could not calculate this route.");
      setRoute(data);
    } catch (searchError) {
      setError(searchError.message || "Unable to calculate the driving route.");
    } finally {
      setLoading(false);
    }
  };

  const handleBudget = (event) => {
    event.preventDefault();
    const total = Number(budget);
    const safeDays = Number(days);
    const safePeople = Number(people);
    if (!total || !safeDays || !safePeople) return;
    setBudgetResult({
      total,
      days: safeDays,
      people: safePeople,
      transport: total * 0.35,
      stays: total * 0.3,
      food: total * 0.2,
      activities: total * 0.15,
    });
  };

  const title = service === "Budget" ? "Smart Budget Planner" : `${service} Search`;

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
          <button onClick={onBack} className="font-semibold text-blue-600 hover:text-blue-800">← Dashboard</button>
          <h1 className="text-xl font-bold text-gray-900">SmartTour</h1>
          <span className="w-24" />
        </div>
      </header>
      <section className="bg-gradient-to-r from-blue-600 to-cyan-500 text-white">
        <div className="mx-auto max-w-6xl px-6 py-10">
          <h2 className="text-3xl font-bold md:text-4xl">{title}</h2>
          <p className="mt-2 max-w-2xl text-blue-100">
            {isStaySearch && "Find mapped places to stay, then check dates and rates with a booking provider."}
            {isRouteSearch && "Create a route and open the rail or bus provider to check live schedules and availability."}
            {service === "Cabs" && "Estimate a road route and open it in Google Maps to compare local ride options."}
            {service === "Budget" && "Divide your trip budget into practical starting targets for each spending category."}
          </p>
        </div>
      </section>

      <main className="mx-auto max-w-6xl px-6 py-8">
        {isStaySearch && (
          <form onSubmit={handleStaySearch} className="grid gap-4 rounded-2xl bg-white p-6 shadow-sm md:grid-cols-2 lg:grid-cols-5">
            <label className="text-sm font-medium text-gray-700">Destination<input value={location} onChange={(event) => setLocation(event.target.value)} minLength={2} required placeholder="Goa, India" className="mt-2 w-full rounded-lg border border-gray-300 px-4 py-3" /></label>
            <label className="text-sm font-medium text-gray-700">Check-in<input type="date" value={departure} onChange={(event) => setDeparture(event.target.value)} required className="mt-2 w-full rounded-lg border border-gray-300 px-4 py-3" /></label>
            <label className="text-sm font-medium text-gray-700">Check-out<input type="date" value={returnDate} min={departure || undefined} onChange={(event) => setReturnDate(event.target.value)} required className="mt-2 w-full rounded-lg border border-gray-300 px-4 py-3" /></label>
            <label className="text-sm font-medium text-gray-700">Travellers<input type="number" min="1" max="20" value={travellers} onChange={(event) => setTravellers(event.target.value)} required className="mt-2 w-full rounded-lg border border-gray-300 px-4 py-3" /></label>
            <button disabled={loading} className="self-end rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700 disabled:bg-blue-300">{loading ? "Searching…" : `Search ${service}`}</button>
          </form>
        )}

        {isStaySearch && <section className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-100 bg-emerald-50 p-5">
          <div><h3 className="font-bold text-gray-900">Want to book a stay?</h3><p className="mt-1 text-sm text-gray-600">Check live availability and prices on Booking.com. Your destination and dates are included.</p></div>
          <a href={stayProviderUrl()} target="_blank" rel="noreferrer" className="inline-flex items-center rounded-lg bg-[#17483e] px-5 py-3 font-semibold text-white hover:bg-[#103a32]">Find stays on Booking.com <span aria-hidden="true" className="ml-2">↗</span></a>
        </section>}

        {isRouteSearch && (
          <form onSubmit={handleRouteSearch} className="grid gap-4 rounded-2xl bg-white p-6 shadow-sm md:grid-cols-2 lg:grid-cols-4">
            <label className="text-sm font-medium text-gray-700">From<input value={origin} onChange={(event) => setOrigin(event.target.value)} required placeholder="Mumbai" className="mt-2 w-full rounded-lg border border-gray-300 px-4 py-3" /></label>
            <label className="text-sm font-medium text-gray-700">To<input value={destination} onChange={(event) => setDestination(event.target.value)} required placeholder="Pune" className="mt-2 w-full rounded-lg border border-gray-300 px-4 py-3" /></label>
            <label className="text-sm font-medium text-gray-700">Travel date<input type="date" value={departure} onChange={(event) => setDeparture(event.target.value)} required className="mt-2 w-full rounded-lg border border-gray-300 px-4 py-3" /></label>
            <button className="self-end rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700">Find {service.toLowerCase()}</button>
          </form>
        )}

        {service === "Cabs" && (
          <form onSubmit={handleCabSearch} className="grid gap-4 rounded-2xl bg-white p-6 shadow-sm md:grid-cols-3">
            <label className="text-sm font-medium text-gray-700">Pickup<input value={origin} onChange={(event) => setOrigin(event.target.value)} minLength={2} required placeholder="Mumbai Airport, India" className="mt-2 w-full rounded-lg border border-gray-300 px-4 py-3" /></label>
            <label className="text-sm font-medium text-gray-700">Drop-off<input value={destination} onChange={(event) => setDestination(event.target.value)} minLength={2} required placeholder="Pune, India" className="mt-2 w-full rounded-lg border border-gray-300 px-4 py-3" /></label>
            <button disabled={loading} className="self-end rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700 disabled:bg-blue-300">{loading ? "Calculating…" : "Estimate route"}</button>
          </form>
        )}

        {service === "Budget" && (
          <form onSubmit={handleBudget} className="grid gap-4 rounded-2xl bg-white p-6 shadow-sm md:grid-cols-4">
            <label className="text-sm font-medium text-gray-700">Total budget (₹)<input type="number" min="1" value={budget} onChange={(event) => setBudget(event.target.value)} required placeholder="30000" className="mt-2 w-full rounded-lg border border-gray-300 px-4 py-3" /></label>
            <label className="text-sm font-medium text-gray-700">Trip days<input type="number" min="1" max="60" value={days} onChange={(event) => setDays(event.target.value)} required className="mt-2 w-full rounded-lg border border-gray-300 px-4 py-3" /></label>
            <label className="text-sm font-medium text-gray-700">Travellers<input type="number" min="1" max="50" value={people} onChange={(event) => setPeople(event.target.value)} required className="mt-2 w-full rounded-lg border border-gray-300 px-4 py-3" /></label>
            <button className="self-end rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700">Plan budget</button>
          </form>
        )}

        {error && <p role="alert" className="mt-6 rounded-xl border border-red-200 bg-red-50 p-5 text-red-800">{error}</p>}

        {isStaySearch && searched && (
          <section className="mt-8">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div><h3 className="text-2xl font-bold text-gray-900">{results.length} mapped {service.toLowerCase()} found</h3><p className="mt-1 text-sm text-gray-600">Map listings are community maintained; confirm room availability and prices with the provider.</p></div>
            </div>
            {results.length === 0 ? <p className="rounded-xl bg-white p-6 text-gray-700">No named stays were found in the map data around this destination. You can still search current availability with the booking provider.</p> : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {results.map((stay) => <article key={stay.map_url} className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-gray-100"><h4 className="text-lg font-bold text-gray-900">{stay.name}</h4><p className="mt-1 text-sm capitalize text-gray-600">{stay.category}</p><p className="mt-3 text-sm text-gray-600">{stay.address}</p><a href={stay.map_url} target="_blank" rel="noreferrer" className="mt-4 inline-block font-semibold text-blue-700 hover:underline">View on OpenStreetMap</a></article>)}
              </div>
            )}
            {placeAttribution && <p className="mt-4 text-xs text-gray-500">{placeAttribution}</p>}
          </section>
        )}

        {isRouteSearch && searched && results.map((item) => (
          <section key={item.provider} className="mt-8 rounded-2xl bg-white p-6 shadow-sm">
            <h3 className="text-xl font-bold text-gray-900">{item.query}</h3>
            <p className="mt-2 text-gray-600">Your route and date are ready. Check the provider for live schedules, seat availability, and fares.</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <a href={item.provider} target="_blank" rel="noreferrer" className="inline-block rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700">{service === "Trains" ? "Book on official IRCTC" : "Find buses on redBus"}</a>
              <a href={item.routeSearch} target="_blank" rel="noreferrer" className="inline-block rounded-lg border border-blue-200 px-5 py-3 font-semibold text-blue-700 hover:bg-blue-50">Search this route and date</a>
            </div>
          </section>
        ))}

        {route && (
          <section className="mt-8 rounded-2xl bg-white p-6 shadow-sm">
            <p className="text-sm font-semibold uppercase tracking-wide text-blue-700">Estimated drive</p>
            <h3 className="mt-2 text-2xl font-bold text-gray-900">{route.origin} → {route.destination}</h3>
            <div className="mt-5 grid gap-4 sm:grid-cols-2"><div className="rounded-xl bg-blue-50 p-5"><p className="text-sm text-gray-600">Road distance</p><p className="mt-1 text-2xl font-bold text-gray-900">{route.distance_km} km</p></div><div className="rounded-xl bg-blue-50 p-5"><p className="text-sm text-gray-600">Estimated driving time</p><p className="mt-1 text-2xl font-bold text-gray-900">{route.duration_minutes} min</p></div></div>
            <p className="mt-4 text-sm text-gray-600">{route.note}</p>
            <p className="mt-2 text-xs text-gray-500">{route.attribution}</p>
            <a href={route.map_url} target="_blank" rel="noreferrer" className="mt-5 inline-block rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700">Open route in Google Maps</a>
          </section>
        )}

        {budgetResult && (
          <section className="mt-8 rounded-2xl bg-white p-6 shadow-sm">
            <h3 className="text-2xl font-bold text-gray-900">Budget targets</h3>
            <p className="mt-2 text-gray-600">₹{budgetResult.total.toLocaleString()} for {budgetResult.people} traveller{budgetResult.people === 1 ? "" : "s"} over {budgetResult.days} day{budgetResult.days === 1 ? "" : "s"} (about ₹{Math.round(budgetResult.total / budgetResult.people / budgetResult.days).toLocaleString()} per person per day).</p>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">{[["Transport", budgetResult.transport], ["Accommodation", budgetResult.stays], ["Food", budgetResult.food], ["Activities and buffer", budgetResult.activities]].map(([label, amount]) => <div key={label} className="flex justify-between rounded-lg bg-gray-50 px-4 py-3"><span>{label}</span><strong>₹{Math.round(amount).toLocaleString()}</strong></div>)}</div>
            <p className="mt-4 text-xs text-gray-500">Planning guideline only. Adjust the shares for your destination and travel style.</p>
          </section>
        )}
      </main>
    </div>
  );
}

export default ServiceSearch;
