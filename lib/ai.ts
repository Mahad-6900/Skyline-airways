import type { Flight } from "./flights";
import { money } from "./flights";
import type { Seat } from "./seats";

export type AiFlight = Flight & { seatsLeft: number };

export type AiContext = {
  flights: AiFlight[];
  current: AiFlight | null;
  seats: Seat[];
};

export type AiAction = {
  type: "flight" | "seat";
  id: string;
  label: string;
};

export type AiAnswer = {
  reply: string;
  actions: AiAction[];
  engine: "live-ai" | "rules";
};

function flightAction(flight: AiFlight): AiAction {
  return {
    type: "flight",
    id: flight.id,
    label: `${flight.code} · ${flight.from.code}→${flight.to.code} · ${money(
      flight.price,
    )}`,
  };
}

function seatAction(seat: Seat): AiAction {
  return { type: "seat", id: seat.id, label: `Seat ${seat.id} · ${seat.position}` };
}

function bestSeat(seats: Seat[]): Seat | null {
  const free = seats.filter((seat) => !seat.occupied);
  if (free.length === 0) return null;

  const score = (seat: Seat) => {
    let value = 0;
    if (seat.position === "Window") value += 6;
    if (seat.position === "Aisle") value += 4;
    if (seat.legroom) value += 3;
    if (seat.cabin === "Economy") value += 2;
    value -= seat.row * 0.08;
    value -= seat.extra / 200;
    return value;
  };

  return free.sort((a, b) => score(b) - score(a))[0];
}

function countBy(seats: Seat[], position: Seat["position"]): number {
  return seats.filter((seat) => !seat.occupied && seat.position === position)
    .length;
}

export function localAnswer(question: string, ctx: AiContext): AiAnswer {
  const q = question.toLowerCase();
  const { flights, current, seats } = ctx;
  const free = seats.filter((seat) => !seat.occupied);

  const cheapest = [...flights].sort((a, b) => a.price - b.price)[0];
  const fastest = [...flights].sort((a, b) => a.durationMin - b.durationMin)[0];

  if (/^(hi|hello|hey|salam|assalam|aoa)\b/.test(q.trim())) {
    return {
      reply:
        "Hello. I am SkyLine AI. I can compare the three routes, find a free window or aisle seat, and explain bags, meals and check-in. What do you need?",
      actions: flights.map(flightAction),
      engine: "rules",
    };
  }

  if (/cheap|budget|lowest|price|fare|cost/.test(q)) {
    return {
      reply: `${cheapest.code} is the lowest fare: ${money(
        cheapest.price,
      )} from ${cheapest.from.city} to ${cheapest.to.city}. ${
        cheapest.seatsLeft
      } seats are free now.`,
      actions: [flightAction(cheapest)],
      engine: "rules",
    };
  }

  if (/fast|quick|short|duration|long/.test(q)) {
    return {
      reply: `${fastest.code} is the quickest: ${fastest.duration} to ${
        fastest.to.city
      }, ${money(fastest.price)}.`,
      actions: [flightAction(fastest)],
      engine: "rules",
    };
  }

  if (/business|first class|luxury|premium/.test(q)) {
    const business = seats.filter((seat) => seat.cabin === "Business");
    const premium = seats.filter((seat) => seat.cabin === "Premium economy");
    if (business.length === 0 && premium.length === 0) {
      return {
        reply:
          "This aircraft has one cabin only. The front rows have extra space.",
        actions: [],
        engine: "rules",
      };
    }
    const freeBusiness = business.filter((seat) => !seat.occupied).length;
    return {
      reply: `This aircraft offers ${business.length} business seats and ${premium.length} premium economy seats. ${freeBusiness} business seats are free. Business adds a wide seat, priority boarding and a hot meal.`,
      actions: business
        .filter((seat) => !seat.occupied)
        .slice(0, 2)
        .map(seatAction),
      engine: "rules",
    };
  }

  if (/window/.test(q)) {
    const seat = bestSeat(free.filter((s) => s.position === "Window"));
    return {
      reply: seat
        ? `${countBy(
            seats,
            "Window",
          )} window seats are free. Seat ${seat.id} is a good one: row ${seat.row}, ${seat.cabin}.`
        : "No window seats are free on this flight. An aisle seat is the next best option.",
      actions: seat ? [seatAction(seat)] : [],
      engine: "rules",
    };
  }

  if (/legroom|leg room|extra space|exit row|more space/.test(q)) {
    const seat = free.find((s) => s.legroom) ?? free.find((s) => s.exitRow);
    return {
      reply: seat
        ? `Seat ${seat.id} has extra legroom. It costs ${money(
            seat.extra,
          )} extra and sits in row ${seat.row}.`
        : "All extra legroom seats are taken on this flight.",
      actions: seat ? [seatAction(seat)] : [],
      engine: "rules",
    };
  }

  if (/aisle|walk|toilet|stretch/.test(q)) {
    const seat = bestSeat(free.filter((s) => s.position === "Aisle"));
    return {
      reply: seat
        ? `Seat ${seat.id} is a free aisle seat in row ${seat.row}. It is easy to reach the aisle.`
        : "No aisle seats are free now. A window seat is still open.",
      actions: seat ? [seatAction(seat)] : [],
      engine: "rules",
    };
  }

  if (/best seat|which seat|recommend|suggest|choose|pick/.test(q)) {
    const seat = bestSeat(free);
    return {
      reply: seat
        ? `I suggest seat ${seat.id}. It is a ${seat.position.toLowerCase()} seat in row ${
            seat.row
          }, ${seat.cabin}. Total price with fare: ${money(
            (current?.price ?? 0) + seat.extra,
          )}.`
        : "This flight is full. Please pick another route.",
      actions: seat ? [seatAction(seat)] : [],
      engine: "rules",
    };
  }

  if (/bag|luggage|suitcase/.test(q)) {
    return {
      reply:
        "Every fare includes one cabin bag of 7 kg and one checked bag of 23 kg. Extra bags cost $45 each at the airport.",
      actions: [],
      engine: "rules",
    };
  }

  if (/food|meal|eat|drink/.test(q)) {
    return {
      reply:
        "A hot meal and a drink are included on all routes. Business class gets a three-course meal. Tell the crew about allergies at boarding.",
      actions: [],
      engine: "rules",
    };
  }

  if (/wifi|internet|screen|entertainment/.test(q)) {
    return {
      reply:
        "The 787-9 and A350-900 have seat-back screens and free messaging Wi-Fi. The A320neo has streaming entertainment to your own phone.",
      actions: [],
      engine: "rules",
    };
  }

  if (/refund|cancel|change|reschedule/.test(q)) {
    return {
      reply:
        "Changes are free up to 24 hours before departure. After that a $60 fee applies. This demo takes no payment, so you can book again freely.",
      actions: [],
      engine: "rules",
    };
  }

  if (/check.?in|boarding|gate|terminal|bag drop/.test(q)) {
    return current
      ? {
          reply: `${current.code} leaves from ${current.terminal}, gate ${current.gate}, at ${current.depart}. Check-in opens 3 hours before and closes 45 minutes before departure.`,
          actions: [],
          engine: "rules",
        }
      : {
          reply:
            "Check-in opens 3 hours before departure and closes 45 minutes before it. Your gate is printed on the boarding pass.",
          actions: [],
          engine: "rules",
        };
  }

  if (/seat|map|cabin/.test(q)) {
    return {
      reply: current
        ? `${current.aircraft} has ${seats.length} seats. ${free.length} are free. Tap the aircraft to open the cabin and pick one.`
        : "Choose a route first, then tap the aircraft to open the cabin.",
      actions: [],
      engine: "rules",
    };
  }

  return {
    reply: current
      ? `You are looking at ${current.code} to ${current.to.city}, ${money(
          current.price,
        )}, ${free.length} free seats. Ask me for the cheapest route, a window seat, legroom, bags or check-in.`
      : `Three routes are open. ${cheapest.code} is the cheapest at ${money(
          cheapest.price,
        )}. Ask me for a seat, bags or check-in details.`,
    actions: current ? [] : [flightAction(cheapest)],
    engine: "rules",
  };
}

export function buildSystemPrompt(ctx: AiContext): string {
  const compact = {
    routes: ctx.flights.map((flight) => ({
      code: flight.code,
      from: `${flight.from.city} (${flight.from.code})`,
      to: `${flight.to.city} (${flight.to.code})`,
      price: flight.price,
      duration: flight.duration,
      aircraft: flight.aircraft,
      freeSeats: flight.seatsLeft,
      gate: flight.gate,
      terminal: flight.terminal,
    })),
    current: ctx.current
      ? {
          code: ctx.current.code,
          aircraft: ctx.current.aircraft,
          freeSeats: ctx.seats.filter((seat) => !seat.occupied).length,
          cabins: Array.from(new Set(ctx.seats.map((seat) => seat.cabin))),
        }
      : null,
    freeSeatsByPosition: {
      window: ctx.seats.filter((s) => !s.occupied && s.position === "Window")
        .length,
      aisle: ctx.seats.filter((s) => !s.occupied && s.position === "Aisle")
        .length,
      middle: ctx.seats.filter((s) => !s.occupied && s.position === "Middle")
        .length,
      legroom: ctx.seats.filter((s) => !s.occupied && s.legroom).length,
    },
  };

  return [
    "You are SkyLine AI, the booking helper of SkyLine Airways.",
    "Answer in at most 70 words, in simple English. Be friendly and precise.",
    "Use only the live data below. Never invent a seat number, a price or a gate.",
    "If the guest asks for a seat, name a real free seat from the data when you can.",
    `Live data: ${JSON.stringify(compact)}`,
  ].join(" ");
}
