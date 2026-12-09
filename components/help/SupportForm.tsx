"use client";

import { useState } from "react";

const TOPICS = [
  "Booking and changes",
  "Refund request",
  "Baggage",
  "Check-in and boarding",
  "Special assistance",
  "Other",
];

export default function SupportForm() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    topic: TOPICS[0],
    message: "",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ticket, setTicket] = useState<{ id: string; topic: string } | null>(null);

  const [track, setTrack] = useState({ id: "", email: "" });
  const [tracked, setTracked] = useState<{
    id: string;
    status: string;
    topic: string;
    createdAt: string;
  } | null>(null);
  const [trackError, setTrackError] = useState<string | null>(null);
  const [tracking, setTracking] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "Could not send the request.");
        return;
      }
      setTicket({ id: data.request.id, topic: data.request.topic });
      setForm({ name: "", email: "", topic: TOPICS[0], message: "" });
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function checkStatus(event: React.FormEvent) {
    event.preventDefault();
    setTracking(true);
    setTrackError(null);
    setTracked(null);
    try {
      const response = await fetch(
        `/api/support?id=${encodeURIComponent(track.id.trim())}&email=${encodeURIComponent(track.email.trim())}`,
      );
      const data = await response.json();
      if (!response.ok) {
        setTrackError(data.error ?? "Request not found.");
        return;
      }
      setTracked(data.request);
    } catch {
      setTrackError("Network error. Please try again.");
    } finally {
      setTracking(false);
    }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
      <form
        onSubmit={submit}
        className="rounded-2xl border border-ink/8 bg-white p-5"
      >
        <p className="text-sm font-semibold">Send us a message</p>
        <p className="mt-1 text-[12px] text-ink/50">
          Every request gets a reference. You can track it here.
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label>
            <span className="field-label">Your name *</span>
            <input
              value={form.name}
              onChange={(event) =>
                setForm((current) => ({ ...current, name: event.target.value }))
              }
              className="field"
              required
            />
          </label>
          <label>
            <span className="field-label">Email *</span>
            <input
              type="email"
              value={form.email}
              onChange={(event) =>
                setForm((current) => ({ ...current, email: event.target.value }))
              }
              className="field"
              required
            />
          </label>
          <label className="sm:col-span-2">
            <span className="field-label">Topic</span>
            <select
              value={form.topic}
              onChange={(event) =>
                setForm((current) => ({ ...current, topic: event.target.value }))
              }
              className="field"
            >
              {TOPICS.map((topic) => (
                <option key={topic}>{topic}</option>
              ))}
            </select>
          </label>
          <label className="sm:col-span-2">
            <span className="field-label">How can we help? *</span>
            <textarea
              value={form.message}
              onChange={(event) =>
                setForm((current) => ({ ...current, message: event.target.value }))
              }
              className="field min-h-[120px] resize-y"
              required
            />
          </label>
        </div>

        {error && (
          <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-[12px] text-red-700">
            {error}
          </p>
        )}

        {ticket && (
          <p className="mt-3 rounded-lg bg-brand/5 px-3 py-2 text-[12px] text-brand">
            Request {ticket.id} received ({ticket.topic}). Keep the reference to
            track it.
          </p>
        )}

        <button type="submit" disabled={busy} className="btn btn-primary mt-4">
          {busy ? "Sending…" : "Send request"}
        </button>
      </form>

      <form
        onSubmit={checkStatus}
        className="rounded-2xl border border-ink/8 bg-[#E8F6FD] p-5"
      >
        <p className="text-sm font-semibold">Track a request</p>
        <p className="mt-1 text-[12px] text-ink/55">
          Use the reference and the email from your message.
        </p>
        <div className="mt-4 space-y-2">
          <input
            value={track.id}
            onChange={(event) => setTrack((current) => ({ ...current, id: event.target.value.toUpperCase() }))}
            className="field"
            placeholder="SUP-4F2A1C"
            required
          />
          <input
            type="email"
            value={track.email}
            onChange={(event) => setTrack((current) => ({ ...current, email: event.target.value }))}
            className="field"
            placeholder="Enter your email"
            required
          />
          <button
            type="submit"
            disabled={tracking}
            className="btn btn-dark w-full py-2.5 text-[12px]"
          >
            {tracking ? "Checking…" : "Check status"}
          </button>
        </div>

        {trackError && (
          <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-[12px] text-red-700">
            {trackError}
          </p>
        )}
        {tracked && (
          <div className="mt-3 rounded-xl bg-white p-3 text-[12px]">
            <p className="font-semibold">{tracked.id}</p>
            <p className="mt-1 text-ink/55">{tracked.topic}</p>
            <p className="mt-1">
              Status:{" "}
              <span
                className={
                  tracked.status === "open" ? "text-[#a9783e]" : "text-brand"
                }
              >
                {tracked.status}
              </span>
            </p>
            <p className="mt-1 text-[10px] text-ink/35">
              Opened {tracked.createdAt.slice(0, 10)}
            </p>
          </div>
        )}

        <div className="mt-5 border-t border-ink/10 pt-4 text-[11.5px] leading-relaxed text-ink/55">
          <p className="font-medium text-ink/70">Reservations</p>
          <p>+92 21 111 759 463 · every day, 24 hours</p>
          <p className="mt-2 font-medium text-ink/70">Airport desk</p>
          <p>Terminal 1, Jinnah International, Karachi</p>
        </div>
      </form>
    </div>
  );
}
