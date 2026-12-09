import type { Seat } from "./seats";
import type { FareClass } from "./schedule";
import { fareInfo } from "./schedule";

export type ExtraKey =
  | "bag"
  | "priority"
  | "insurance"
  | "meal"
  | "lounge";

export type ExtraOption = {
  key: ExtraKey;
  label: string;
  description: string;
  price: number;
  perPassenger: boolean;
  max?: number;
};

export const EXTRAS: ExtraOption[] = [
  {
    key: "bag",
    label: "Extra checked bag",
    description: "One more 23 kg bag on top of your fare allowance.",
    price: 45,
    perPassenger: false,
    max: 3,
  },
  {
    key: "priority",
    label: "Priority boarding",
    description: "Board first and keep your cabin bag close.",
    price: 18,
    perPassenger: true,
  },
  {
    key: "insurance",
    label: "Travel insurance",
    description: "Trip cancellation and medical cover. Demo policy.",
    price: 29,
    perPassenger: true,
  },
  {
    key: "meal",
    label: "Special meal",
    description: "Choose vegetarian, halal, vegan or child meal.",
    price: 22,
    perPassenger: true,
  },
  {
    key: "lounge",
    label: "Airport lounge",
    description: "Three hours of quiet, food and showers before departure.",
    price: 38,
    perPassenger: true,
  },
];

export function extraInfo(key: string): ExtraOption | undefined {
  return EXTRAS.find((item) => item.key === key);
}

export const TAX_RATE = 0.18;
export const AIRPORT_FEE = 28;

export function taxesFor(farePrice: number): number {
  return Math.round(farePrice * TAX_RATE) + AIRPORT_FEE;
}

export function seatPrice(fare: FareClass, seat: Seat): number {
  if (fare === "first") return 0;
  if (fare === "business") return 0;
  if (fare === "premium") return seat.cabin === "Premium economy" ? 0 : 0;
  if (seat.legroom) return 65;
  if (seat.exitRow) return 25;
  return 0;
}

export function seatMatchesFare(fare: FareClass, seat: Seat): boolean {
  if (fare === "economy") return seat.cabin === "Economy";
  if (fare === "premium") return seat.cabin === "Premium economy";
  if (fare === "business") return seat.cabin === "Business";
  return seat.cabin === "Business" && seat.row <= 2;
}

export function seatFitsFareLabel(fare: FareClass): string {
  const info = fareInfo(fare);
  return info.label;
}

export type Quote = {
  farePerPassenger: number;
  fareTotal: number;
  taxesTotal: number;
  seatsTotal: number;
  extrasTotal: number;
  discount: number;
  total: number;
};

export function quote(input: {
  fare: FareClass;
  passengers: number;
  farePrice?: number;
  seatPrices?: number[];
  extras?: ExtraSelection;
  discount?: number;
}): Quote {
  const { fare, passengers } = input;
  const base = input.farePrice ?? 0;
  const fareTotal = base * passengers;
  const taxesTotal = taxesFor(base) * passengers;
  const seatsTotal = (input.seatPrices ?? []).reduce((sum, n) => sum + n, 0);
  const extrasTotal = extrasTotalOf(input.extras ?? {}, passengers);
  const discount = Math.min(
    Math.round(input.discount ?? 0),
    fareTotal + taxesTotal,
  );
  return {
    farePerPassenger: base,
    fareTotal,
    taxesTotal,
    seatsTotal,
    extrasTotal,
    discount,
    total: Math.max(0, fareTotal + taxesTotal + seatsTotal + extrasTotal - discount),
  };
}

export type ExtraSelection = Partial<Record<ExtraKey, number>>;

export function extrasTotalOf(
  selection: ExtraSelection,
  passengers: number,
): number {
  return EXTRAS.reduce((sum, extra) => {
    const count = selection[extra.key] ?? 0;
    if (count <= 0) return sum;
    const units = extra.perPassenger ? count * passengers : count;
    const capped = extra.max ? Math.min(count, extra.max) : count;
    const finalUnits = extra.perPassenger ? capped * passengers : capped;
    return sum + finalUnits * extra.price;
  }, 0);
}

export const PAYMENT_METHODS = [
  "Credit card",
  "Debit card",
] as const;

export function luhnValid(cardNumber: string): boolean {
  const digits = cardNumber.replace(/\D/g, "");
  if (digits.length < 13 || digits.length > 19) return false;
  let sum = 0;
  let double = false;
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let digit = Number(digits[i]);
    if (double) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    double = !double;
  }
  return sum % 10 === 0;
}

export function cardBrand(cardNumber: string): string {
  const digits = cardNumber.replace(/\D/g, "");
  if (/^4/.test(digits)) return "Visa";
  if (/^5[1-5]/.test(digits)) return "Mastercard";
  if (/^3[47]/.test(digits)) return "American Express";
  if (/^6/.test(digits)) return "Discover";
  return "Card";
}

/** The demo gateway declines cards that end in 0002. Never stores a PAN. */
export const DECLINE_TEST_SUFFIX = "0002";
