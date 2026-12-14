import { useState } from "react";
import { API_BASE } from "../api";

function Login({ onLogin, onSignup }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [mode, setMode] = useState("login");
  const [resetStep, setResetStep] = useState("request");
  const [message, setMessage] = useState("");
  const [messageKind, setMessageKind] = useState("error");
  const [loading, setLoading] = useState(false);
  const inputClass = "w-full border border-gray-300 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500";

  const submitLogin = async (event) => {
    event.preventDefault(); setMessage(""); setLoading(true);
    try {
      const response = await fetch(`${API_BASE}/login`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Login failed.");
      localStorage.setItem("access_token", data.access_token);
      localStorage.setItem("user", JSON.stringify(data.user));
      onLogin();
    } catch (error) { setMessage(error.message || "Unable to connect to SmartTour server."); }
    finally { setLoading(false); }
  };

  const requestReset = async (event) => {
    event.preventDefault(); setMessage(""); setLoading(true);
    try {
      const response = await fetch(`${API_BASE}/password-reset/request`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Could not request a reset code.");
      setResetStep("confirm"); setMessage(data.message); setMessageKind("success");
    } catch (error) { setMessage(error.message || "Unable to connect to SmartTour server."); setMessageKind("error"); }
    finally { setLoading(false); }
  };

  const confirmReset = async (event) => {
    event.preventDefault(); setMessage("");
    if (newPassword.length < 8) { setMessage("Password must contain at least 8 characters."); return; }
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE}/password-reset/confirm`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, code, new_password: newPassword }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Password reset failed.");
      setMessage(data.message); setMessageKind("success"); setMode("login"); setPassword(""); setCode(""); setNewPassword("");
    } catch (error) { setMessage(error.message || "Unable to connect to SmartTour server."); setMessageKind("error"); }
    finally { setLoading(false); }
  };

  const openReset = () => { setMode("reset"); setResetStep("request"); setMessage(""); };
  const backToLogin = () => { setMode("login"); setMessage(""); };
  return (
    <div className="auth-shell min-h-screen flex items-center justify-center px-4 py-8">
      <div className="auth-card w-full max-w-md bg-white rounded-2xl shadow-lg p-8">
        <div className="text-center mb-8"><h1 className="text-4xl font-bold text-blue-600">SmartTour</h1><p className="text-gray-500 mt-2">Your AI-powered travel planner</p></div>
        <h2 className="text-2xl font-semibold text-gray-800 mb-2">{mode === "login" ? "Login" : "Reset your password"}</h2>
        {mode === "login" ? <form onSubmit={submitLogin} className="space-y-4">
          <label className="block text-gray-700 font-medium">Email<input className={`${inputClass} mt-2`} type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required /></label>
          <label className="block text-gray-700 font-medium">Password<input className={`${inputClass} mt-2`} type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" required /></label>
          <div className="text-right"><button type="button" onClick={openReset} className="text-sm text-blue-600 hover:underline">Forgot password?</button></div>
          {message && <p role="alert" className={`text-center text-sm ${messageKind === "success" ? "text-green-700" : "text-red-600"}`}>{message}</p>}
          <button disabled={loading} className="w-full bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 disabled:bg-blue-300">{loading ? "Logging in..." : "Login"}</button>
        </form> : resetStep === "request" ? <form onSubmit={requestReset} className="space-y-4">
          <p className="text-gray-500">Enter your account email and we’ll send a one-time reset code if an account matches.</p>
          <label className="block text-gray-700 font-medium">Email<input className={`${inputClass} mt-2`} type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required /></label>
          {message && <p role="alert" className="text-center text-sm text-red-600">{message}</p>}
          <button disabled={loading} className="w-full bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 disabled:bg-blue-300">{loading ? "Requesting code..." : "Send reset code"}</button>
          <button type="button" onClick={backToLogin} className="w-full text-blue-600 font-semibold hover:underline">Back to login</button>
        </form> : <form onSubmit={confirmReset} className="space-y-4">
          <p className="text-gray-500">Enter the six-digit code sent to {email} and choose a new password.</p>
          {message && <p role="status" className={`text-center text-sm ${messageKind === "success" ? "text-green-700" : "text-red-600"}`}>{message}</p>}
          <label className="block text-gray-700 font-medium">Reset code<input className={`${inputClass} mt-2 text-center tracking-[0.4em]`} inputMode="numeric" pattern="[0-9]{6}" maxLength={6} autoComplete="one-time-code" value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))} required /></label>
          <label className="block text-gray-700 font-medium">New password<input className={`${inputClass} mt-2`} type="password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} autoComplete="new-password" minLength={8} required /></label>
          <button disabled={loading || code.length !== 6} className="w-full bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 disabled:bg-blue-300">{loading ? "Updating password..." : "Reset password"}</button>
          <button type="button" onClick={() => { setResetStep("request"); setMessage(""); }} className="w-full text-blue-600 font-semibold hover:underline">Request another code</button>
          <button type="button" onClick={backToLogin} className="w-full text-gray-600 hover:underline">Back to login</button>
        </form>}
        {mode === "login" && <div className="text-center mt-6"><p className="text-gray-600">Don't have an account?</p><button onClick={onSignup} className="text-blue-600 font-semibold hover:underline mt-1">Create an account</button></div>}
      </div>
    </div>
  );
}

export default Login;
