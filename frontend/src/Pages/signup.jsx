import { useState } from "react";
import { API_BASE } from "../api";

function Signup({ onSignup, onLogin }) {
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "", confirmPassword: "" });
  const [code, setCode] = useState("");
  const [step, setStep] = useState("details");
  const [message, setMessage] = useState("");
  const [messageKind, setMessageKind] = useState("error");
  const [loading, setLoading] = useState(false);
  const update = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));

  const requestCode = async (event) => {
    event.preventDefault();
    setMessage("");
    if (form.password !== form.confirmPassword) return setMessage("Passwords do not match.");
    if (form.password.length < 8) return setMessage("Password must contain at least 8 characters.");
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE}/signup`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: form.name, email: form.email, phone: form.phone, password: form.password }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Could not start signup.");
      setStep("verify");
      setMessage(data.message || "Check your email for the six-digit verification code.");
      setMessageKind("success");
    } catch (error) {
      setMessage(error.message || "Unable to connect to SmartTour server.");
      setMessageKind("error");
    } finally { setLoading(false); }
  };

  const verifyCode = async (event) => {
    event.preventDefault();
    setMessage(""); setLoading(true);
    try {
      const response = await fetch(`${API_BASE}/signup/verify-otp`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: form.email, code }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Verification failed.");
      localStorage.setItem("access_token", data.access_token);
      localStorage.setItem("user", JSON.stringify(data.user));
      onSignup();
    } catch (error) {
      setMessage(error.message || "Unable to connect to SmartTour server.");
      setMessageKind("error");
    } finally { setLoading(false); }
  };

  const inputClass = "w-full border border-gray-300 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500";
  return (
    <div className="auth-shell min-h-screen flex items-center justify-center px-4 py-8">
      <div className="auth-card w-full max-w-md bg-white rounded-2xl shadow-lg p-8">
        <div className="text-center mb-8"><h1 className="text-4xl font-bold text-blue-600">SmartTour</h1><p className="text-gray-500 mt-2">Plan smarter. Travel better.</p></div>
        <h2 className="text-2xl font-semibold text-gray-800 mb-2">{step === "details" ? "Create Account" : "Verify your email"}</h2>
        <p className="text-gray-500 mb-6">{step === "details" ? "We'll email you a code to finish signing up." : `Enter the six-digit code sent to ${form.email}.`}</p>
        {step === "details" ? <form onSubmit={requestCode} className="space-y-4">
          <label className="block text-gray-700 font-medium">Name<input className={`${inputClass} mt-2`} value={form.name} onChange={update("name")} autoComplete="name" required maxLength={100} /></label>
          <label className="block text-gray-700 font-medium">Email<input className={`${inputClass} mt-2`} type="email" value={form.email} onChange={update("email")} autoComplete="email" required /></label>
          <label className="block text-gray-700 font-medium">Phone number<input className={`${inputClass} mt-2`} type="tel" value={form.phone} onChange={update("phone")} placeholder="+919876543210" autoComplete="tel" required /></label>
          <label className="block text-gray-700 font-medium">Password<input className={`${inputClass} mt-2`} type="password" value={form.password} onChange={update("password")} autoComplete="new-password" minLength={8} required /></label>
          <label className="block text-gray-700 font-medium">Confirm password<input className={`${inputClass} mt-2`} type="password" value={form.confirmPassword} onChange={update("confirmPassword")} autoComplete="new-password" minLength={8} required /></label>
          {message && <p role={messageKind === "success" ? "status" : "alert"} className={`text-center text-sm ${messageKind === "success" ? "text-green-700" : "text-red-600"}`}>{message}</p>}
          <button disabled={loading} className="w-full bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 disabled:bg-blue-300">{loading ? "Sending code..." : "Send verification code"}</button>
        </form> : <form onSubmit={verifyCode} className="space-y-4">
          <label className="block text-gray-700 font-medium">Email verification code<input className={`${inputClass} mt-2 text-center tracking-[0.4em]`} inputMode="numeric" pattern="[0-9]{6}" maxLength={6} autoComplete="one-time-code" value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))} required /></label>
          {message && <p role={messageKind === "success" ? "status" : "alert"} className={`text-center text-sm ${messageKind === "success" ? "text-green-700" : "text-red-600"}`}>{message}</p>}
          <button disabled={loading || code.length !== 6} className="w-full bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 disabled:bg-blue-300">{loading ? "Verifying..." : "Verify and create account"}</button>
          <button type="button" onClick={() => { setStep("details"); setMessage(""); }} className="w-full text-blue-600 font-semibold hover:underline">Change signup details</button>
        </form>}
        <div className="text-center mt-6 text-gray-600">Already have an account? <button onClick={onLogin} className="text-blue-600 font-semibold hover:underline">Login</button></div>
      </div>
    </div>
  );
}

export default Signup;
