function Home() {
  return (
    <div className="min-h-screen bg-white">
      <nav className="flex items-center justify-between px-8 py-5">
        <h1 className="text-2xl font-bold">
          SmartTour
        </h1>

        <div className="flex gap-6">
          <a href="#" className="text-gray-600 hover:text-black">
            Explore
          </a>

          <a href="#" className="text-gray-600 hover:text-black">
            Login
          </a>
        </div>
      </nav>

      <main className="flex min-h-[80vh] items-center justify-center px-8">
        <div className="max-w-3xl text-center">
          <p className="mb-4 text-sm font-semibold uppercase tracking-widest text-blue-600">
            AI-Powered Travel Planning
          </p>

          <h2 className="text-5xl font-bold leading-tight">
            Plan your perfect trip with SmartTour
          </h2>

          <p className="mx-auto mt-6 max-w-2xl text-lg text-gray-600">
            Get personalized travel recommendations and
            day-wise itineraries based on your destination,
            budget, interests and preferences.
          </p>

          <button className="mt-8 rounded-lg bg-black px-8 py-3 font-semibold text-white hover:bg-gray-800">
            Plan My Trip
          </button>
        </div>
      </main>
    </div>
  )
}

export default Home