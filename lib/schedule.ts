import { ROUTES, type Route } from "./airports";
import { addMinutes, departureInstant, hoursUntil } from "./format";

export type LayoutKey = "a320neo" | "b7879" | "a350900";

export type FareClass = "economy" | "premium" | "business" | "first";

export type Fare = {
  key: FareClass;
  label: string;
  short: string;
  multiplier: number;
  checked: string;
  cabin: string;
  changeFee: number;
  refundable: "Fully refundable" | "Refundable with fee" | "Non-refundable";
  perks: string[];
};

export const FARE_CLASSES: Fare[] = [
  {
    key: "economy",
    label: "Economy",
    short: "Economy",
    multiplier: 1,
    checked: "23 kg checked bag",
    cabin: "7 kg cabin bag",
    changeFee: 60,
    refundable: "Non-refundable",
    perks: ["Standard seat", "Hot meal and drink", "Streaming entertainment"],
  },
  {
    key: "premium",
    label: "Premium Economy",
    short: "Premium",
    multiplier: 1.55,
    checked: "2 × 23 kg checked bags",
    cabin: "10 kg cabin bag",
    changeFee: 35,
    refundable: "Refundable with fee",
    perks: [
      "Wider seat with more legroom",
      "Priority boarding",
      "Two hot meal services",
    ],
  },
  {
    key: "business",
    label: "Business Class",
    short: "Business",
    multiplier: 2.75,
    checked: "2 × 32 kg checked bags",
    cabin: "2 × 10 kg cabin bags",
    changeFee: 0,
    refundable: "Fully refundable",
    perks: [
      "Lie-flat or wide recliner seat",
      "Lounge access",
      "Chef menu and premium drinks",
    ],
  },
  {
    key: "first",
    label: "First Class",
    short: "First",
    multiplier: 4.1,
    checked: "3 × 32 kg checked bags",
    cabin: "2 × 12 kg cabin bags",
    changeFee: 0,
    refundable: "Fully refundable",
    perks: [
      "Private suite at the front of the cabin",
      "Chauffeur and lounge access",
      "Dedicated cabin crew",
    ],
  },
];

export function fareInfo(key: FareClass): Fare {
  return FARE_CLASSES.find((fare) => fare.key === key) ?? FARE_CLASSES[0];
}

export type ScheduledFlight = {
  id: string;
  routeId: string;
  code: string;
  airline: string;
  from: string;
  to: string;
  via?: string;
  date: string;
  depart: string;
  arrive: string;
  arriveDayOffset: number;
  minutes: number;
  aircraft: string;
  layout: LayoutKey;
  stops: 0 | 1;
  gate: string;
  terminal: string;
  fares: Array<{
    key: FareClass;
    label: string;
    price: number;
    checked: string;
    cabin: string;
    changeFee: number;
    refundable: Fare["refundable"];
  }>;
};

const GATE_LETTERS = ["A", "B", "C", "D"];

function hash(value: string): number {
  let h = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function farePrice(base: number, route: Route, fare: Fare): number {
  const raw = base * fare.multiplier;
  const rounded = Math.round(raw / 5) * 5;
  return rounded;
}

function allowedFares(route: Route): Fare[] {
  const longHaul = route.layout !== "a320neo" && route.minutes >= 240;
  return FARE_CLASSES.filter((fare) => fare.key !== "first" || longHaul);
}

export function buildFlight(route: Route, date: string): ScheduledFlight {
  const arrival = addMinutes(route.depart, route.minutes);
  const seed = hash(`${route.id}-${date}`);

  return {
    id: `${route.id}-${date}`,
    routeId: route.id,
    code: route.code,
    airline: route.airline ?? "SkyLine Airways",
    from: route.from,
    to: route.to,
    via: route.via,
    date,
    depart: route.depart,
    arrive: arrival.clock,
    arriveDayOffset: arrival.days,
    minutes: route.minutes,
    aircraft: route.aircraft,
    layout: route.layout,
    stops: route.via ? 1 : 0,
    gate: `${GATE_LETTERS[seed % GATE_LETTERS.length]}${(seed % 24) + 1}`,
    terminal: `T${(seed % 3) + 1}`,
    fares: allowedFares(route).map((fare) => ({
      key: fare.key,
      label: fare.label,
      price: farePrice(route.base, route, fare),
      checked: fare.checked,
      cabin: fare.cabin,
      changeFee: fare.changeFee,
      refundable: fare.refundable,
    })),
  };
}

export function findFlightById(id: string): ScheduledFlight | null {
  if (!id) return null;
  const date = id.slice(-10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const routeId = id.slice(0, -11);
  const route = ROUTES.find((item) => item.id === routeId);
  if (!route) return null;
  return buildFlight(route, date);
}

export function searchFlights(options: {
  from?: string;
  to?: string;
  date?: string;
}): ScheduledFlight[] {
  const date = options.date ?? "2026-01-01";
  const from = options.from?.toUpperCase();
  const to = options.to?.toUpperCase();

  return ROUTES.filter(
    (route) =>
      (!from || route.from === from) && (!to || route.to === to),
  )
    .map((route) => buildFlight(route, date))
    .sort((a, b) => a.depart.localeCompare(b.depart));
}

export function routeCities(from: string, to: string): string {
  const route = ROUTES.find((item) => item.from === from && item.to === to);
  return route ? route.id : "";
}

export type FlightState = {
  status: "On time" | "Delayed" | "Cancelled" | "Departed" | "In the air";
  delayMinutes: number;
  estimated: string;
  label: string;
};

/** Demo schedule state. Derived from a stable hash, never live data. */
export function flightState(flight: ScheduledFlight): FlightState {
  const seed = hash(`status-${flight.id}`);
  const until = hoursUntil(flight.date, flight.depart);
  const delayMinutes = seed % 10 === 0 ? 20 + (seed % 4) * 10 : 0;

  if (seed % 37 === 0 && until > 12) {
    return {
      status: "Cancelled",
      delayMinutes: 0,
      estimated: flight.depart,
      label: "Cancelled. Contact support to rebook at no cost.",
    };
  }

  if (until < -flight.minutes / 60) {
    return {
      status: "Departed",
      delayMinutes,
      estimated: addMinutes(flight.depart, delayMinutes).clock,
      label: "This flight has landed.",
    };
  }

  if (until < 0) {
    return {
      status: "In the air",
      delayMinutes,
      estimated: addMinutes(flight.depart, delayMinutes).clock,
      label: "In the air. Estimated arrival below.",
    };
  }

  const estimated = addMinutes(flight.depart, delayMinutes).clock;

  return delayMinutes > 0
    ? {
        status: "Delayed",
        delayMinutes,
        estimated,
        label: `Delayed by ${delayMinutes} minutes. New departure ${estimated}.`,
      }
    : {
        status: "On time",
        delayMinutes: 0,
        estimated: flight.depart,
        label: "On time. Check-in opens 3 hours before departure.",
      };
}

export function flightDepartureDate(flight: ScheduledFlight): Date {
  return departureInstant(flight.date, flight.depart);
}
