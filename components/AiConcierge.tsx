"use client";

import { useEffect, useRef, useState } from "react";
import type { AiAction } from "@/lib/ai";

type Message = {
  role: "user" | "assistant";
  content: string;
  actions?: AiAction[];
};

const SUGGESTIONS = [
  "Which route is cheapest?",
  "Best window seat?",
  "Extra legroom seats",
  "Baggage rules",
];

export default function AiConcierge({
  flightId,
  onAction,
}: {
  flightId: string | null;
  onAction: (action: AiAction) => void;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content:
        "Hi, I am SkyLine AI. I read the live seat map. Ask me about routes, seats, baggage or check-in.",
    },
  ]);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, open]);

  async function send(text: string) {
    const question = text.trim();
    if (!question || busy) return;

    const next: Message[] = [...messages, { role: "user", content: question }];
    setMessages(next);
    setInput("");
    setBusy(true);

    try {
      const response = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          flightId,
          messages: next.map(({ role, content }) => ({ role, content })),
        }),
      });
      const data = (await response.json()) as {
        reply?: string;
        actions?: AiAction[];
      };

      setMessages([
        ...next,
        {
          role: "assistant",
          content: data.reply ?? "I could not answer that. Please try again.",
          actions: data.actions ?? [],
        },
      ]);
    } catch {
      setMessages([
        ...next,
        { role: "assistant", content: "Network error. Please try again." },
      ]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="fixed bottom-5 right-4 z-40 flex items-center gap-2 rounded-full bg-ink px-4 py-3 text-xs font-semibold text-ivory shadow-xl shadow-ink/30 transition hover:-translate-y-0.5 hover:bg-brand sm:right-6"
        aria-expanded={open}
        aria-label="Open SkyLine AI assistant"
      >
        <span className="relative grid h-5 w-5 place-items-center">
          <span className="absolute inset-0 animate-ping rounded-full bg-gold/40" />
          <span className="relative text-gold">✦</span>
        </span>
        {open ? "Close AI" : "Ask AI"}
      </button>

      {open && (
        <div className="fixed bottom-20 right-3 z-40 flex max-h-[70vh] w-[calc(100vw-24px)] max-w-sm flex-col overflow-hidden rounded-3xl border border-ink/10 bg-white shadow-2xl shadow-ink/25 sm:right-6">
          <div className="flex items-center justify-between border-b border-ink/5 bg-gradient-to-r from-[#0B2D50] to-[#134e48] px-4 py-3 text-ivory">
            <div>
              <p className="text-sm font-semibold">SkyLine AI</p>
              <p className="text-[10px] uppercase tracking-[0.2em] text-ivory/60">
                Live seat data
              </p>
            </div>
            <span className="rounded-full bg-white/15 px-2 py-1 text-[10px]">
              beta
            </span>
          </div>

          <div
            ref={listRef}
            className="thin-scroll flex-1 space-y-3 overflow-y-auto bg-[#f5f8fd] px-3 py-3"
          >
            {messages.map((message, index) => (
              <div
                key={index}
                className={`flex ${
                  message.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3 py-2 text-[12px] leading-relaxed ${
                    message.role === "user"
                      ? "bg-ink text-ivory"
                      : "border border-ink/5 bg-white text-ink/80 shadow-sm"
                  }`}
                >
                  {message.content}
                  {message.actions && message.actions.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {message.actions.map((action) => (
                        <button
                          key={`${action.type}-${action.id}`}
                          type="button"
                          onClick={() => onAction(action)}
                          className="rounded-full border border-brand/30 bg-brand/5 px-2.5 py-1 text-[11px] font-medium text-brand transition hover:bg-brand hover:text-white"
                        >
                          {action.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {busy && (
              <div className="flex justify-start">
                <div className="rounded-2xl border border-ink/5 bg-white px-3 py-2 text-[12px] text-ink/40">
                  Checking live seats…
                </div>
              </div>
            )}
          </div>

          <div className="border-t border-ink/5 bg-white px-3 py-2">
            <div className="mb-2 flex gap-1.5 overflow-x-auto pb-1 thin-scroll">
              {SUGGESTIONS.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => send(suggestion)}
                  className="shrink-0 rounded-full border border-ink/10 px-2.5 py-1 text-[11px] text-ink/60 transition hover:border-brand/40 hover:text-brand"
                >
                  {suggestion}
                </button>
              ))}
            </div>
            <form
              className="flex items-center gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                send(input);
              }}
            >
              <input
                value={input}
                onChange={(event) => setInput(event.target.value)}
                placeholder="Ask about a seat or route…"
                className="min-w-0 flex-1 rounded-xl border border-ink/10 bg-[#f5f8fd] px-3 py-2 text-[12px] focus:border-brand focus:outline-none"
              />
              <button
                type="submit"
                disabled={busy || input.trim().length === 0}
                className="rounded-xl bg-brand px-3 py-2 text-[12px] font-semibold text-white transition disabled:bg-ink/20"
              >
                Send
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
