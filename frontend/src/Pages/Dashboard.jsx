import { useState } from "react";

function Dashboard({ onPlanTrip, onFlights, onMyTrips, onServiceSearch, onChatAssistant, onLogout }) {
  const [user] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "null");
    } catch {
      return null;
    }
  });

  const handleLogout = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("user");

    onLogout();
  };

  const services = [
    {
      icon: "✈️",
      title: "Flights",
      description: "Search flight schedules",
    },
    {
      icon: "🚆",
      title: "Trains",
      description: "Plan a route and check train schedules",
    },
    {
      icon: "🚌",
      title: "Buses",
      description: "Search bus routes and providers",
    },
    {
      icon: "🏨",
      title: "Hotels",
      description: "Find nearby stays and check room rates",
    },
    {
      icon: "🏡",
      title: "Villas",
      description: "Find mapped villas and homestays",
    },
    {
      icon: "🚕",
      title: "Cabs",
      description: "Estimate road distance and time",
    },
  ];

  return (
    <div className="dashboard min-h-screen bg-gray-50">

      {/* ================= NAVBAR ================= */}

      <nav className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-6 py-4">

          <div className="flex items-center justify-between">

            {/* Logo */}

            <div>
              <h1 className="text-3xl font-bold text-blue-600">
                SmartTour
              </h1>

              <p className="text-xs text-gray-500">
                Travel smarter
              </p>
            </div>


            {/* Navigation */}

            <div className="hidden md:flex items-center gap-8 text-gray-700">

              <button
                onClick={onFlights}
                className="hover:text-blue-600 font-medium transition"
              >
                Flights
              </button>

              <button
                onClick={() => onServiceSearch("Hotels")}
                className="hover:text-blue-600 font-medium transition"
              >
                Hotels
              </button>

              <button
                onClick={() => onServiceSearch("Trains")}
                className="hover:text-blue-600 font-medium transition"
              >
                Trains
              </button>

              <button
                onClick={() => onServiceSearch("Buses")}
                className="hover:text-blue-600 font-medium transition"
              >
                Buses
              </button>

              <button
                onClick={() => onServiceSearch("Cabs")}
                className="hover:text-blue-600 font-medium transition"
              >
                Cabs
              </button>

              <button
                onClick={onMyTrips}
                className="hover:text-blue-600 font-medium transition"
              >
                My Trips
              </button>

              <button
                onClick={onChatAssistant}
                className="hover:text-blue-600 font-medium transition"
              >
                AI Assistant
              </button>

            </div>


            {/* User */}

            <div className="flex items-center gap-4">

              <div className="hidden sm:block text-right">

                <p className="text-sm font-semibold text-gray-800">
                  {user?.name || "Traveller"}
                </p>

                <p className="text-xs text-gray-500">
                  {user?.email || ""}
                </p>

              </div>


              <button
                onClick={handleLogout}
                className="border border-red-500 text-red-500 px-4 py-2 rounded-lg hover:bg-red-50 transition"
              >
                Logout
              </button>

            </div>

          </div>

        </div>
      </nav>


      {/* ================= HERO ================= */}

      <section className="bg-gradient-to-r from-blue-600 to-cyan-500 text-white">

        <div className="max-w-7xl mx-auto px-6 py-16">

          <div className="text-center">

            <h2 className="text-4xl md:text-5xl font-bold">
              Plan Your Journey Smarter
            </h2>

            <p className="text-blue-100 text-lg mt-4">
              Flights, trains, buses, hotels and AI-powered
              trip planning — all in one place.
            </p>

          </div>


          {/* Search / Trip Planner Box */}

          <div className="max-w-5xl mx-auto mt-10 bg-white rounded-2xl shadow-xl p-6 text-gray-800">

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">

              {/* From */}

              <div>

                <label className="text-sm text-gray-500">
                  From
                </label>

                <input
                  type="text"
                  placeholder="Starting point"
                  className="w-full mt-1 border border-gray-300 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />

              </div>


              {/* To */}

              <div>

                <label className="text-sm text-gray-500">
                  To
                </label>

                <input
                  type="text"
                  placeholder="Destination"
                  className="w-full mt-1 border border-gray-300 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />

              </div>


              {/* Date */}

              <div>

                <label className="text-sm text-gray-500">
                  Travel Date
                </label>

                <input
                  type="date"
                  className="w-full mt-1 border border-gray-300 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />

              </div>


              {/* Travellers */}

              <div>

                <label className="text-sm text-gray-500">
                  Travellers
                </label>

                <input
                  type="number"
                  min="1"
                  defaultValue="1"
                  className="w-full mt-1 border border-gray-300 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />

              </div>

            </div>


            {/* AI Planner Button */}

            <div className="text-center mt-6">

              <button
                onClick={onPlanTrip}
                className="bg-blue-600 text-white px-10 py-3 rounded-lg font-bold text-lg hover:bg-blue-700 transition shadow-md"
              >
                ✨ Plan My Trip with AI
              </button>

            </div>

          </div>

        </div>

      </section>


      {/* ================= SERVICES ================= */}

      <main className="max-w-7xl mx-auto px-6 py-12">

        <div className="text-center mb-10">

          <h2 className="text-3xl font-bold text-gray-800">
            Explore SmartTour
          </h2>

          <p className="text-gray-500 mt-2">
            Everything you need for your journey
          </p>

        </div>


        {/* Service Cards */}

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-5">

          {services.map((service) => (

            <button
              key={service.title}
              onClick={() => service.title === "Flights" ? onFlights() : onServiceSearch(service.title)}
              className="bg-white rounded-2xl p-6 shadow-sm hover:shadow-lg hover:-translate-y-1 transition text-center border border-gray-100"
            >

              <div className="text-5xl mb-4">
                {service.icon}
              </div>

              <h3 className="font-bold text-lg text-gray-800">
                {service.title}
              </h3>

              <p className="text-sm text-gray-500 mt-2">
                {service.description}
              </p>

            </button>

          ))}

        </div>


        {/* ================= SMART FEATURES ================= */}

        <div className="mt-14">

          <h2 className="text-2xl font-bold text-gray-800 mb-6">
            Smart Travel Tools
          </h2>


          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">


            {/* AI Planner */}

            <button
              onClick={onPlanTrip}
              className="text-left bg-blue-50 border border-blue-100 rounded-2xl p-7 hover:shadow-lg transition"
            >

              <div className="text-4xl mb-4">
                🗺️
              </div>

              <h3 className="text-xl font-bold text-gray-800">
                AI Trip Planner
              </h3>

              <p className="text-gray-600 mt-2">
                Get a personalized itinerary based on your
                destination, dates, budget and interests.
              </p>

              <span className="inline-block mt-5 text-yellow-600 font-semibold">
                Start Planning →
              </span>

            </button>


            {/* Budget */}

            <button
              onClick={() => onServiceSearch("Smart Budget Planner")}
              className="text-left bg-green-50 border border-green-100 rounded-2xl p-7 hover:shadow-lg transition"
            >

              <div className="text-4xl mb-4">
                💰
              </div>

              <h3 className="text-xl font-bold text-gray-800">
                Smart Budget Planner
              </h3>

              <p className="text-gray-600 mt-2">
                Estimate transportation, accommodation, food
                and activity expenses for your trip.
              </p>

              <span className="inline-block mt-5 text-green-600 font-semibold">
                Build my budget →
              </span>

            </button>


            {/* My Trips */}

            <button
              onClick={onMyTrips}
              className="text-left bg-purple-50 border border-purple-100 rounded-2xl p-7 hover:shadow-lg transition"
            >

              <div className="text-4xl mb-4">
                🧳
              </div>

              <h3 className="text-xl font-bold text-gray-800">
                My Trips
              </h3>

              <p className="text-gray-600 mt-2">
                View your saved trips, itineraries and travel
                plans in one place.
              </p>

              <span className="inline-block mt-5 text-purple-600 font-semibold">
                Open saved trips →
              </span>

            </button>

            {/* AI Assistant */}

            <button
              onClick={onChatAssistant}
              className="text-left bg-cyan-50 border border-cyan-100 rounded-2xl p-7 hover:shadow-lg transition"
            >

              <div className="text-4xl mb-4">
                ✦
              </div>

              <h3 className="text-xl font-bold text-gray-800">
                AI Travel Assistant
              </h3>

              <p className="text-gray-600 mt-2">
                Ask travel questions and get personalized ideas using your recent trip plans.
              </p>

              <span className="inline-block mt-5 text-cyan-700 font-semibold">
                Start chatting →
              </span>

            </button>

          </div>

        </div>


        {/* ================= FOOTER ================= */}

        <div className="border-t border-gray-200 mt-16 pt-8 text-center">

          <p className="text-gray-500 text-sm">
            SmartTour — AI-powered personalized tourism platform
          </p>

        </div>

      </main>

    </div>
  );
}

export default Dashboard;
