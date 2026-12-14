import { useEffect, useRef, useState } from "react";
import { API_BASE } from "../api";

const starterPrompts = [
  "Help me plan a 3-day trip on a budget",
  "What should I pack for a weekend trip?",
  "Suggest a relaxed itinerary with local food",
];

function ChatAssistant({ onBack, onSessionExpired }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, loading]);

  const sendMessage = async (event, prompt = input) => {
    event?.preventDefault();
    const content = prompt.trim();
    if (!content || loading) return;
    const nextMessages = [...messages, { role: "user", content }];
    setMessages(nextMessages);
    setInput("");
    setError("");
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE}/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("access_token")}`,
        },
        body: JSON.stringify({ messages: nextMessages.slice(-12) }),
      });
      const data = await response.json();
      if (response.status === 401) {
        onSessionExpired();
        return;
      }
      if (!response.ok) throw new Error(data.detail || "The assistant could not answer that.");
      setMessages((current) => [...current, { role: "assistant", content: data.reply }]);
    } catch (requestError) {
      setError(requestError.message || "Unable to connect to SmartTour.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
          <button onClick={onBack} className="font-semibold text-blue-700 hover:text-blue-900">← Dashboard</button>
          <div className="text-center">
            <h1 className="text-lg font-bold text-slate-900">SmartTour Assistant</h1>
            <p className="text-xs text-slate-500">Your AI travel companion</p>
          </div>
          <button onClick={() => { setMessages([]); setError(""); }} className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50">New chat</button>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 py-6 sm:px-6">
        <section className="flex-1 space-y-5 pb-6" aria-live="polite" aria-label="Chat conversation">
          {messages.length === 0 ? (
            <div className="mx-auto max-w-2xl py-10 text-center sm:py-16">
              <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-100 text-3xl">✦</div>
              <h2 className="text-3xl font-bold text-slate-900">Where would you like to go?</h2>
              <p className="mt-3 text-slate-600">Ask for destination ideas, itinerary help, packing tips, or travel advice. I can use your recent saved trip plans for context.</p>
              <div className="mt-8 grid gap-3 sm:grid-cols-3">
                {starterPrompts.map((prompt) => (
                  <button key={prompt} onClick={() => sendMessage(null, prompt)} className="rounded-xl border border-slate-200 bg-white p-4 text-left text-sm font-medium text-slate-700 shadow-sm transition hover:border-blue-300 hover:text-blue-700">{prompt}</button>
                ))}
              </div>
            </div>
          ) : messages.map((message, index) => (
            <div key={`${message.role}-${index}`} className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}>
              <article className={`max-w-[90%] whitespace-pre-wrap rounded-2xl px-4 py-3 sm:max-w-[75%] ${message.role === "user" ? "rounded-br-sm bg-blue-600 text-white" : "rounded-bl-sm border border-slate-200 bg-white text-slate-800 shadow-sm"}`}>
                <p className="mb-1 text-xs font-semibold opacity-70">{message.role === "user" ? "You" : "SmartTour Assistant"}</p>
                <p className="leading-relaxed">{message.content}</p>
              </article>
            </div>
          ))}
          {loading && <div className="flex"><div className="rounded-2xl rounded-bl-sm border border-slate-200 bg-white px-4 py-3 text-sm text-slate-500">Thinking…</div></div>}
          {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</div>}
          <div ref={bottomRef} />
        </section>

        <form onSubmit={sendMessage} className="sticky bottom-0 rounded-2xl border border-slate-200 bg-white p-3 shadow-lg sm:p-4">
          <label htmlFor="assistant-message" className="sr-only">Your message</label>
          <div className="flex items-end gap-3">
            <textarea id="assistant-message" rows="1" maxLength="2000" value={input} onChange={(event) => setInput(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) sendMessage(event); }} placeholder="Ask me anything about your trip…" className="max-h-36 min-h-12 flex-1 resize-y rounded-xl border border-slate-200 px-4 py-3 text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
            <button type="submit" disabled={loading || !input.trim()} className="rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-blue-300">{loading ? "Sending…" : "Send"}</button>
          </div>
          <p className="mt-2 text-center text-xs text-slate-500">AI suggestions can be inaccurate. Confirm current travel rules, prices, and availability with official providers.</p>
        </form>
      </main>
    </div>
  );
}

export default ChatAssistant;
