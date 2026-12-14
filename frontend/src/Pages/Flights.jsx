import { useState } from "react";
import { API_BASE } from "../api";

function Flights({ onBack }) {
  const [tripType, setTripType] = useState("oneway");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [departure, setDeparture] = useState("");
  const [returnDate, setReturnDate] = useState("");
  const [travellers, setTravellers] = useState(1);
  const [flightOptions, setFlightOptions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [searched, setSearched] = useState(false);

  const alternateSearchUrl = `https://www.google.com/travel/flights?q=${encodeURIComponent(
    `Flights from ${from.trim().toUpperCase()} to ${to.trim().toUpperCase()} on ${departure}${tripType === "round" && returnDate ? ` returning ${returnDate}` : ""}`
  )}`;
  const providerRestricted = /403|access restricted|subscription plan/i.test(error);

  const handleSearch = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    setFlightOptions([]);
    setSearched(false);

    try {
      const legs = [{ label: "Outbound", from_iata: from, to_iata: to, departure }];
      if (tripType === "round") {
        legs.push({ label: "Return", from_iata: to, to_iata: from, departure: returnDate });
      }
      const responses = await Promise.all(legs.map(async (leg) => {
        const response = await fetch(`${API_BASE}/search-flights`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            from_iata: leg.from_iata.trim().toUpperCase(),
            to_iata: leg.to_iata.trim().toUpperCase(),
            departure: leg.departure,
            trip_type: "oneway",
            travellers: Number(travellers),
          }),
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.detail || `${leg.label} flight search failed.`);
        return { label: leg.label, flights: data.flights || [] };
      }));
      setFlightOptions(responses);
      setSearched(true);
    } catch (searchError) {
      setError(searchError.message || "Unable to connect to the flight search service.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <button onClick={onBack} className="font-semibold text-blue-600 hover:text-blue-800">← Dashboard</button>
          <h1 className="text-2xl font-bold text-gray-800">Flight Search</h1>
          <span className="w-20" />
        </div>
      </header>

      <section className="bg-gradient-to-r from-blue-600 to-cyan-500 text-white">
        <div className="mx-auto max-w-7xl px-6 py-12">
          <h2 className="text-4xl font-bold">Search Flight Schedules</h2>
          <p className="mt-2 text-blue-100">Search by airport code and travel date.</p>
        </div>
      </section>

      <main className="mx-auto max-w-6xl px-6 py-8">
        <form onSubmit={handleSearch} className="rounded-2xl bg-white p-6 shadow-xl">
          <div className="mb-6 flex gap-6">
            <label className="flex cursor-pointer items-center gap-2">
              <input type="radio" name="tripType" checked={tripType === "oneway"} onChange={() => setTripType("oneway")} /> One way
            </label>
            <label className="flex cursor-pointer items-center gap-2">
              <input type="radio" name="tripType" checked={tripType === "round"} onChange={() => setTripType("round")} /> Round trip
            </label>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
            <label className="text-sm font-medium text-gray-700">From airport code
              <input value={from} onChange={(event) => setFrom(event.target.value)} placeholder="BOM" maxLength={3} pattern="[A-Za-z]{3}" title="Enter a 3-letter IATA airport code, such as BOM" required className="mt-2 w-full rounded-lg border border-gray-300 px-4 py-3 uppercase" />
            </label>
            <label className="text-sm font-medium text-gray-700">To airport code
              <input value={to} onChange={(event) => setTo(event.target.value)} placeholder="GOI" maxLength={3} pattern="[A-Za-z]{3}" title="Enter a 3-letter IATA airport code, such as GOI" required className="mt-2 w-full rounded-lg border border-gray-300 px-4 py-3 uppercase" />
            </label>
            <label className="text-sm font-medium text-gray-700">Departure
              <input type="date" value={departure} onChange={(event) => setDeparture(event.target.value)} required className="mt-2 w-full rounded-lg border border-gray-300 px-4 py-3" />
            </label>
            <label className="text-sm font-medium text-gray-700">Return
              <input type="date" value={returnDate} onChange={(event) => setReturnDate(event.target.value)} min={departure || undefined} disabled={tripType === "oneway"} required={tripType === "round"} className="mt-2 w-full rounded-lg border border-gray-300 px-4 py-3 disabled:bg-gray-100" />
            </label>
            <label className="text-sm font-medium text-gray-700">Travellers
              <input type="number" min="1" max="20" value={travellers} onChange={(event) => setTravellers(event.target.value)} required className="mt-2 w-full rounded-lg border border-gray-300 px-4 py-3" />
            </label>
          </div>
          <p className="mt-3 text-sm text-gray-500">Use the airport’s 3-letter IATA code, such as BOM for Mumbai or DEL for Delhi. Results show schedules; fares and booking are not provided.</p>
          <div className="mt-6 text-center">
            <button type="submit" disabled={loading} className="rounded-lg bg-blue-600 px-12 py-3 font-bold text-white shadow-md hover:bg-blue-700 disabled:cursor-wait disabled:bg-blue-300">
              {loading ? "Searching…" : "Search Flights"}
            </button>
          </div>
        </form>

        {error && <div role="alert" className={`mt-6 rounded-xl border p-5 ${providerRestricted ? "border-amber-200 bg-amber-50 text-amber-950" : "border-red-200 bg-red-50 text-red-800"}`}>
          <p className="font-semibold">{providerRestricted ? "Schedule search isn’t included in the current provider plan" : "Flight search is temporarily unavailable"}</p>
          <p className="mt-1">{providerRestricted ? "The configured flight data plan does not provide schedules for this request. You can still compare and book flights for your route and dates." : "SmartTour couldn’t retrieve schedules right now. You can continue your booking search with the route and dates you entered."}</p>
          <a href={alternateSearchUrl} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center rounded-lg bg-[#17483e] px-5 py-3 font-semibold text-white hover:bg-[#103a32]">Compare and book on Google Flights <span aria-hidden="true" className="ml-2">↗</span></a>
        </div>}
        {searched && flightOptions.every((option) => option.flights.length === 0) && <p className="mt-6 rounded-xl bg-white p-6 text-gray-700">No flights were returned for this route and date. Try another date or check the airport codes.</p>}

        {flightOptions.some((option) => option.flights.length > 0) && (
          <section className="mt-8 space-y-4" aria-live="polite">
            {flightOptions.map((option) => (
              <div key={option.label} className="space-y-4">
                <h2 className="pt-3 text-2xl font-bold text-gray-900">{option.label} · {option.flights.length} result{option.flights.length === 1 ? "" : "s"}</h2>
                {option.flights.map((flight, index) => (
              <article key={`${option.label}-${flight.flight_number || "flight"}-${index}`} className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-gray-100">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-bold text-gray-900">{flight.airline || "Airline not listed"}</h3>
                    <p className="text-sm text-gray-500">{flight.flight_number || "Flight number unavailable"}</p>
                  </div>
                  <span className="rounded-full bg-blue-50 px-3 py-1 text-sm font-medium capitalize text-blue-700">{flight.status || "Status unavailable"}</span>
                </div>
                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <div><p className="text-xs font-semibold uppercase text-gray-500">Departure</p><p className="mt-1 font-semibold text-gray-800">{flight.departure?.airport || flight.departure?.iata || "Airport unavailable"}</p><p className="text-sm text-gray-600">{flight.departure?.scheduled || flight.departure?.estimated || "Time unavailable"}</p></div>
                  <div><p className="text-xs font-semibold uppercase text-gray-500">Arrival</p><p className="mt-1 font-semibold text-gray-800">{flight.arrival?.airport || flight.arrival?.iata || "Airport unavailable"}</p><p className="text-sm text-gray-600">{flight.arrival?.scheduled || flight.arrival?.estimated || "Time unavailable"}</p></div>
                </div>
              </article>
            ))}
              </div>
            ))}
          </section>
        )}
        {searched && !error && <section className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-100 bg-emerald-50 p-6">
          <div><h2 className="text-lg font-bold text-gray-900">Ready to book this route?</h2><p className="mt-1 text-sm text-gray-600">Compare current fares and complete your booking with Google Flights.</p></div>
          <a href={alternateSearchUrl} target="_blank" rel="noreferrer" className="inline-flex items-center rounded-lg bg-[#17483e] px-5 py-3 font-semibold text-white hover:bg-[#103a32]">Compare and book flights <span aria-hidden="true" className="ml-2">↗</span></a>
        </section>}
      </main>
    </div>
  );
}

export default Flights;
