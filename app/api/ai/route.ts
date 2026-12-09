import { NextResponse } from "next/server";
import { FLIGHTS, findFlight } from "@/lib/flights";
import { buildSeats } from "@/lib/seats";
import { bookedSeatIds } from "@/lib/server/store";
import {
  buildSystemPrompt,
  localAnswer,
  type AiContext,
  type AiFlight,
} from "@/lib/ai";

export const dynamic = "force-dynamic";

type ChatMessage = { role: "user" | "assistant"; content: string };

type Body = {
  messages?: ChatMessage[];
  flightId?: string | null;
};

async function loadContext(flightId?: string | null): Promise<AiContext> {
  const flights: AiFlight[] = await Promise.all(
    FLIGHTS.map(async (flight) => {
      const booked = await bookedSeatIds(flight.id);
      const seats = buildSeats(flight.id, flight.layout);
      return {
        ...flight,
        seatsLeft: seats.filter(
          (seat) => !seat.occupied && !booked.has(seat.id),
        ).length,
      };
    }),
  );

  const base = flightId ? findFlight(flightId) : undefined;
  const current = base ? flights.find((item) => item.id === base.id) ?? null : null;

  let seats = base ? buildSeats(base.id, base.layout) : [];
  if (base) {
    const booked = await bookedSeatIds(base.id);
    seats = seats.map((seat) =>
      booked.has(seat.id) ? { ...seat, occupied: true } : seat,
    );
  }

  return { flights, current, seats };
}

export async function POST(request: Request) {
  let body: Body;
  try {
    body = (await request.json()) as Body;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const history = (body.messages ?? [])
    .filter(
      (item) =>
        (item.role === "user" || item.role === "assistant") &&
        typeof item.content === "string",
    )
    .slice(-8);

  const question = [...history].reverse().find((item) => item.role === "user");
  if (!question) {
    return NextResponse.json({ error: "Ask a question." }, { status: 400 });
  }

  const context = await loadContext(body.flightId);

  const apiKey = process.env.ARK_API_KEY;
  if (apiKey) {
    try {
      const response = await fetch(
        "https://ark.volcengine.com/api/v1/chat/completions",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: process.env.ARK_MODEL ?? "doubao-1-5-pro-32k-250115",
            temperature: 0.4,
            max_tokens: 260,
            messages: [
              { role: "system", content: buildSystemPrompt(context) },
              ...history,
            ],
          }),
          signal: AbortSignal.timeout(12000),
        },
      );

      if (response.ok) {
        const data = (await response.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const reply = data.choices?.[0]?.message?.content?.trim();
        if (reply) {
          return NextResponse.json({ reply, actions: [], engine: "live-ai" });
        }
      }
    } catch {
      // Fall back to the rule engine below.
    }
  }

  const answer = localAnswer(question.content, context);
  return NextResponse.json(answer);
}
