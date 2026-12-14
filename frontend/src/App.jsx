import { useState } from "react";

import Login from "./Pages/login";
import Signup from "./Pages/signup";
import Dashboard from "./Pages/Dashboard";
import PlanTrip from "./Pages/PlanTrip";
import Flights from "./Pages/Flights";
import MyTrips from "./Pages/MyTrips";
import ServiceSearch from "./Pages/ServiceSearch";
import ChatAssistant from "./Pages/ChatAssistant";

function App() {
  const [page, setPage] = useState(() => {
    const token = localStorage.getItem("access_token");

    return token ? "dashboard" : "login";
  });

  const handleLogin = () => {
    setPage("dashboard");
  };

  const handleSignup = () => {
    setPage("dashboard");
  };

  const handleLogout = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("user");

    setPage("login");
  };

  const handleFlights = () => {
    setPage("flights");
  };

  const handleServiceSearch = (service) => {
    setPage(service === "Smart Budget Planner" ? "budget" : service.toLowerCase());
  };

  return (
    <>
      {page === "login" && (
        <Login
          onLogin={handleLogin}
          onSignup={() => setPage("signup")}
        />
      )}

      {page === "signup" && (
        <Signup
          onSignup={handleSignup}
          onLogin={() => setPage("login")}
        />
      )}

      {page === "dashboard" && (
        <Dashboard
          onPlanTrip={() => setPage("trip")}
          onFlights={handleFlights}
          onMyTrips={() => setPage("my-trips")}
          onServiceSearch={handleServiceSearch}
          onChatAssistant={() => setPage("assistant")}
          onLogout={handleLogout}
        />
      )}

      {page === "trip" && (
        <PlanTrip
          onBack={() => setPage("dashboard")}
          onSessionExpired={handleLogout}
        />
      )}

      {page === "flights" && (
        <Flights
          onBack={() => setPage("dashboard")}
        />
      )}

      {page === "my-trips" && (
        <MyTrips
          onBack={() => setPage("dashboard")}
          onPlanTrip={() => setPage("trip")}
          onSessionExpired={handleLogout}
        />
      )}

      {page === "assistant" && (
        <ChatAssistant
          onBack={() => setPage("dashboard")}
          onSessionExpired={handleLogout}
        />
      )}

      {["hotels", "villas", "trains", "buses", "cabs", "budget"].includes(page) && (
        <ServiceSearch
          key={page}
          service={page === "budget" ? "Budget" : page[0].toUpperCase() + page.slice(1)}
          onBack={() => setPage("dashboard")}
          onSessionExpired={handleLogout}
        />
      )}
    </>
  );
}

export default App;
