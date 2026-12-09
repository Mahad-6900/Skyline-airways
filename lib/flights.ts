import type { LayoutKey } from "./seats";

export type Flight = {
  id: string;
  code: string;
  airline: string;
  from: { city: string; code: string; note: string };
  to: { city: string; code: string; note: string };
  depart: string;
  arrive: string;
  duration: string;
  durationMin: number;
  aircraft: string;
  layout: LayoutKey;
  price: number;
  tag?: string;
  gate: string;
  terminal: string;
  weather: string;
};

export const FLIGHTS: Flight[] = [
  {
    id: "sl-201",
    code: "SL 201",
    airline: "SkyLine Airways",
    from: { city: "Karachi", code: "KHI", note: "Jinnah Intl" },
    to: { city: "Dubai", code: "DXB", note: "Dubai Intl" },
    depart: "09:20",
    arrive: "11:35",
    duration: "2h 15m",
    durationMin: 135,
    aircraft: "Airbus A320neo",
    layout: "a320neo",
    price: 245,
    tag: "Best value",
    gate: "A12",
    terminal: "T1",
    weather: "Clear · 27°C",
  },
  {
    id: "sl-408",
    code: "SL 408",
    airline: "SkyLine Airways",
    from: { city: "Lahore", code: "LHE", note: "Allama Iqbal Intl" },
    to: { city: "Istanbul", code: "IST", note: "Istanbul Airport" },
    depart: "14:05",
    arrive: "19:40",
    duration: "6h 35m",
    durationMin: 395,
    aircraft: "Boeing 787-9",
    layout: "b7879",
    price: 389,
    tag: "Quiet cabin",
    gate: "B7",
    terminal: "T2",
    weather: "Light cloud · 22°C",
  },
  {
    id: "sl-512",
    code: "SL 512",
    airline: "SkyLine Airways",
    from: { city: "Islamabad", code: "ISB", note: "Islamabad Intl" },
    to: { city: "London", code: "LHR", note: "Heathrow" },
    depart: "22:15",
    arrive: "06:50",
    duration: "9h 35m",
    durationMin: 575,
    aircraft: "Airbus A350-900",
    layout: "a350900",
    price: 612,
    tag: "Non-stop",
    gate: "C21",
    terminal: "T1",
    weather: "Clear · 14°C",
  },
];

export function money(value: number): string {
  return `$${value.toLocaleString("en-US")}`;
}

export function findFlight(id: string): Flight | undefined {
  return FLIGHTS.find((flight) => flight.id === id);
}
