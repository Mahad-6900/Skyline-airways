import { randomUUID } from "node:crypto";
import QRCode from "qrcode";
import { airport } from "@/lib/airports";
import { buildSeats } from "@/lib/seats";
import {
  fareInfo,
  findFlightById,
  type FareClass,
  type ScheduledFlight,
} from "@/lib/schedule";
import {
  EXTRAS,
  luhnValid,
  seatMatchesFare,
  seatPrice,
  taxesFor,
  type ExtraKey,
} from "@/lib/pricing";
import { addMinutes, departureInstant, hoursUntil } from "@/lib/format";
import {
  findBookingByPnr,
  mutateDb,
  readDb,
  usedSeats,
  type BookingRecord,
  type FlightSnapshot,
  type PassengerRecord,
} from "./db";
import { sendBookingEmail } from "./email";

export type PassengerInput = {
  firstName: string;
  lastName: string;
  dob: string;
  gender: "Female" | "Male" | "Other";
  nationality: string;
  passport?: string;
  passportExpiry?: string;
  type?: "adult" | "child" | "infant";
  meal?: string;
  assistance?: string;
  emergencyName?: string;
  emergencyPhone?: string;
};

export type CreateBookingInput = {
  flightId: string;
  cabin: FareClass;
  passengers: PassengerInput[];
  seatIds: string[];
  services?: Partial<Record<ExtraKey, number>>;
  promo?: string;
  email: string;
  phone: string;
  userId?: string;
  payment: {
    number: string;
    name: string;
    expiry: string;
    cvc: string;
    method: string;
  };
};

type Failure = { ok: false; error: string; status: number };
type Success = {
  ok: true;
  booking: BookingRecord;
  email: "sent" | "skipped" | "failed";
};

export type BookingResult = Failure | Success;

const PNR_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function makePnr(): string {
  let value = "";
  for (let i = 0; i < 6; i += 1) {
    value += PNR_ALPHABET[Math.floor(Math.random() * PNR_ALPHABET.length)];
  }
  return value;
}

function snapshot(flight: ScheduledFlight): FlightSnapshot {
  return {
    id: flight.id,
    code: flight.code,
    airline: flight.airline,
    from: flight.from,
    fromCity: airport(flight.from)?.city ?? flight.from,
    to: flight.to,
    toCity: airport(flight.to)?.city ?? flight.to,
    via: flight.via,
    date: flight.date,
    depart: flight.depart,
    arrive: flight.arrive,
    arriveDayOffset: flight.arriveDayOffset,
    minutes: flight.minutes,
    aircraft: flight.aircraft,
    layout: flight.layout,
    gate: flight.gate,
    terminal: flight.terminal,
  };
}

export async function priceBooking(input: {
  flight: ScheduledFlight;
  cabin: FareClass;
  passengers: number;
  seats: string[];
  services: Partial<Record<ExtraKey, number>>;
  promo?: string;
}) {
  const fare = input.flight.fares.find((item) => item.key === input.cabin);
  if (!fare) return null;

  const seats = buildSeats(input.flight.id, input.flight.layout).filter((seat) =>
    input.seats.includes(seat.id),
  );

  const fareTotal = fare.price * input.passengers;
  const taxes = taxesFor(fare.price) * input.passengers;
  const seatTotal = seats.reduce(
    (sum, seat) => sum + seatPrice(input.cabin, seat),
    0,
  );
  const services = EXTRAS.flatMap((extra) => {
    const qty = Math.min(input.services[extra.key] ?? 0, extra.max ?? 99);
    if (qty <= 0) return [];
    const units = extra.perPassenger ? qty * input.passengers : qty;
    return [
      {
        key: extra.key,
        label: extra.label,
        qty,
        price: units * extra.price,
      },
    ];
  });
  const extras = services.reduce((sum, item) => sum + item.price, 0);

  let discount = 0;
  let promoCode: string | undefined;
  if (input.promo) {
    const db = await readDb();
    const promo = db.promos.find(
      (item) =>
        item.active &&
        item.code.toUpperCase() === input.promo!.trim().toUpperCase(),
    );
    if (promo && fareTotal >= promo.minSpend) {
      discount =
        promo.type === "percent"
          ? Math.round((fareTotal * promo.value) / 100)
          : promo.value;
      discount = Math.min(discount, fareTotal);
      promoCode = promo.code;
    }
  }

  return {
    fare,
    seats,
    services,
    amounts: {
      fare: fareTotal,
      taxes,
      seats: seatTotal,
      extras,
      discount,
      total: fareTotal + taxes + seatTotal + extras - discount,
    },
    promoCode,
  };
}

export async function createBooking(
  input: CreateBookingInput,
): Promise<BookingResult> {
  const flight = findFlightById(input.flightId);
  if (!flight) {
    return { ok: false, error: "This flight is not available.", status: 404 };
  }

  const fare = flight.fares.find((item) => item.key === input.cabin);
  if (!fare) {
    return {
      ok: false,
      error: "This cabin is not for sale on this aircraft.",
      status: 400,
    };
  }

  if (!Array.isArray(input.passengers) || input.passengers.length === 0) {
    return { ok: false, error: "Add at least one passenger.", status: 400 };
  }
  if (input.passengers.length > 4) {
    return {
      ok: false,
      error: "Book up to four passengers at a time.",
      status: 400,
    };
  }

  for (const [index, pax] of input.passengers.entries()) {
    if (pax.firstName.trim().length < 2 || pax.lastName.trim().length < 2) {
      return {
        ok: false,
        error: `Passenger ${index + 1}: enter a first and last name.`,
        status: 400,
      };
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(pax.dob)) {
      return {
        ok: false,
        error: `Passenger ${index + 1}: enter a date of birth.`,
        status: 400,
      };
    }
    if (!pax.nationality.trim()) {
      return {
        ok: false,
        error: `Passenger ${index + 1}: enter a nationality.`,
        status: 400,
      };
    }
  }

  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(input.email.trim())) {
    return { ok: false, error: "Enter a valid email address.", status: 400 };
  }
  if (input.phone.replace(/\D/g, "").length < 7) {
    return { ok: false, error: "Enter a valid phone number.", status: 400 };
  }

  const seatIds = input.seatIds.map((seat) => seat.toUpperCase());
  if (seatIds.length !== input.passengers.length) {
    return {
      ok: false,
      error: "Choose one seat for each passenger.",
      status: 400,
    };
  }
  if (new Set(seatIds).size !== seatIds.length) {
    return { ok: false, error: "Two passengers share a seat.", status: 400 };
  }

  const layoutSeats = buildSeats(flight.id, flight.layout);
  const picked = seatIds.map((id) => layoutSeats.find((seat) => seat.id === id));
  if (picked.some((seat) => !seat)) {
    return { ok: false, error: "One seat does not exist.", status: 400 };
  }
  if (picked.some((seat) => !seatMatchesFare(input.cabin, seat!))) {
    return {
      ok: false,
      error: `Pick seats in the ${fareInfo(input.cabin).label} cabin.`,
      status: 400,
    };
  }

  const taken = await usedSeats(flight.id);
  if (picked.some((seat) => seat!.occupied || taken.has(seat!.id))) {
    return {
      ok: false,
      error: "One of these seats was just booked. Pick another.",
      status: 409,
    };
  }

  // Payment: demo gateway, no card data is stored.
  const digits = input.payment.number.replace(/\D/g, "");
  if (!luhnValid(digits)) {
    return {
      ok: false,
      error: "The card number is not valid. Check it and try again.",
      status: 402,
    };
  }
  if (!/^\d{2}\/\d{2}$/.test(input.payment.expiry)) {
    return {
      ok: false,
      error: "Enter the expiry date as MM/YY.",
      status: 402,
    };
  }
  const month = Number(input.payment.expiry.slice(0, 2));
  const year = 2000 + Number(input.payment.expiry.slice(3));
  const expiryDate = new Date(Date.UTC(year, month, 1));
  if (month < 1 || month > 12) {
    return { ok: false, error: "Expiry month is not valid.", status: 402 };
  }
  if (expiryDate.getTime() < Date.now()) {
    return { ok: false, error: "This card has expired.", status: 402 };
  }
  if (!/^\d{3,4}$/.test(input.payment.cvc.trim())) {
    return {
      ok: false,
      error: "Enter the 3 or 4 digit security code.",
      status: 402,
    };
  }
  if (!input.payment.name.trim()) {
    return { ok: false, error: "Enter the name on the card.", status: 402 };
  }
  if (digits.endsWith("0002")) {
    return {
      ok: false,
      error:
        "The bank declined this card (demo decline test). Try 4242 4242 4242 4242.",
      status: 402,
    };
  }

  const pricing = await priceBooking({
    flight,
    cabin: input.cabin,
    passengers: input.passengers.length,
    seats: seatIds,
    services: input.services ?? {},
    promo: input.promo,
  });
  if (!pricing) {
    return { ok: false, error: "Fare is not available.", status: 400 };
  }

  const passengers: PassengerRecord[] = input.passengers.map((pax) => ({
    id: randomUUID(),
    type: pax.type ?? "adult",
    firstName: pax.firstName.trim(),
    lastName: pax.lastName.trim(),
    dob: pax.dob,
    gender: pax.gender,
    nationality: pax.nationality.trim(),
    passport: pax.passport?.trim() || undefined,
    passportExpiry: pax.passportExpiry || undefined,
    meal: pax.meal ?? "Standard",
    assistance: pax.assistance?.trim() || undefined,
    emergencyName: pax.emergencyName?.trim() || undefined,
    emergencyPhone: pax.emergencyPhone?.trim() || undefined,
  }));

  const now = new Date().toISOString();
  const booking: BookingRecord = {
    id: `bkg-${randomUUID().slice(0, 8)}`,
    pnr: makePnr(),
    surname: passengers[0].lastName.toUpperCase(),
    userId: input.userId,
    email: input.email.trim(),
    phone: input.phone.trim(),
    flight: snapshot(flight),
    cabin: input.cabin,
    fareLabel: fare.label,
    farePrice: fare.price,
    passengers,
    seatIds,
    services: pricing.services,
    amounts: pricing.amounts,
    promo: pricing.promoCode,
    status: "confirmed",
    payment: {
      status: "paid",
      gateway: "demo",
      method: input.payment.method,
      brand: /^4/.test(digits)
        ? "Visa"
        : /^5[1-5]/.test(digits)
          ? "Mastercard"
          : /^3[47]/.test(digits)
            ? "American Express"
            : "Card",
      last4: digits.slice(-4),
      reference: `PAY-${randomUUID().slice(0, 8).toUpperCase()}`,
      amount: pricing.amounts.total,
      paidAt: now,
    },
    createdAt: now,
  };

  // Final conflict check and write happen in one serialised step.
  const written = await mutateDb((db) => {
    const clash = db.bookings.some(
      (item) =>
        item.flight.id === booking.flight.id &&
        item.status !== "cancelled" &&
        item.seatIds.some((seat) => seatIds.includes(seat)),
    );
    if (clash) return false;

    let pnr = booking.pnr;
    while (db.bookings.some((item) => item.pnr === pnr)) pnr = makePnr();
    booking.pnr = pnr;

    db.bookings.unshift(booking);

    const user = input.userId
      ? db.users.find((item) => item.id === input.userId)
      : undefined;
    if (user) {
      user.points += Math.round(pricing.amounts.total / 10);
    }
    return true;
  });

  if (!written) {
    return {
      ok: false,
      error: "That seat was taken a moment ago. Pick another seat.",
      status: 409,
    };
  }

  const email = await sendBookingEmail(booking);
  return { ok: true, booking, email };
}

export type ManageBooking = BookingRecord;

export async function lookupBooking(
  pnr: string,
  surname: string,
): Promise<BookingRecord | null> {
  const booking = await findBookingByPnr(pnr);
  if (!booking) return null;
  if (
    surname.trim() &&
    booking.surname.toUpperCase() !== surname.trim().toUpperCase()
  ) {
    return null;
  }
  return booking;
}

export function canCancel(booking: BookingRecord): boolean {
  if (booking.status === "cancelled") return false;
  return hoursUntil(booking.flight.date, booking.flight.depart) > 2;
}

export function canCheckIn(booking: BookingRecord): boolean {
  if (booking.status !== "confirmed") return false;
  const until = hoursUntil(booking.flight.date, booking.flight.depart);
  return until <= 48 && until >= 0.75;
}

export function checkInMessage(booking: BookingRecord): string {
  if (booking.status === "cancelled") return "This booking is cancelled.";
  if (booking.status === "checked-in") return "Already checked in.";
  const until = hoursUntil(booking.flight.date, booking.flight.depart);
  if (until > 48) return "Check-in opens 48 hours before departure.";
  if (until < 0.75) return "Check-in is closed for this flight.";
  return "Ready to check in.";
}

async function boardingPasses(booking: BookingRecord) {
  const departure = departureInstant(booking.flight.date, booking.flight.depart);
  const boardingTime = addMinutes(booking.flight.depart, -40).clock;
  const group =
    booking.cabin === "first" || booking.cabin === "business"
      ? "Group 1"
      : booking.cabin === "premium"
        ? "Group 2"
        : "Group 4";

  return Promise.all(
    booking.passengers.map(async (pax, index) => {
      const seat = booking.seatIds[index] ?? "—";
      const text = [
        `SKYLINE|${booking.pnr}`,
        `${pax.lastName.toUpperCase()}/${pax.firstName.toUpperCase()}`,
        `${booking.flight.code}|${booking.flight.from}${booking.flight.to}`,
        `${booking.flight.date}|${booking.flight.depart}`,
        `SEAT ${seat}`,
        `GATE ${booking.flight.gate}`,
        `${departure.toISOString()}`,
      ].join("\n");

      return {
        passenger: `${pax.firstName} ${pax.lastName}`,
        seat,
        group,
        boardingTime,
        gate: booking.flight.gate,
        qr: await QRCode.toString(text, {
          type: "svg",
          margin: 0,
          width: 132,
          errorCorrectionLevel: "M",
          color: { dark: "#0c1b1a", light: "#ffffff" },
        }),
      };
    }),
  );
}

export async function performCheckIn(
  pnr: string,
  surname: string,
): Promise<{ ok: true; booking: BookingRecord } | { ok: false; error: string }> {
  const booking = await lookupBooking(pnr, surname);
  if (!booking) {
    return { ok: false, error: "No booking matches that reference and surname." };
  }
  if (booking.status === "checked-in") {
    return { ok: true, booking };
  }
  if (booking.status === "cancelled") {
    return { ok: false, error: "This booking is cancelled." };
  }
  const until = hoursUntil(booking.flight.date, booking.flight.depart);
  if (until > 48) {
    return {
      ok: false,
      error: "Check-in opens 48 hours before departure. Try again later.",
    };
  }
  if (until < 0.75) {
    return {
      ok: false,
      error: "Check-in is closed 45 minutes before departure.",
    };
  }

  const passes = await boardingPasses(booking);

  const updated = await mutateDb((db) => {
    const record = db.bookings.find((item) => item.pnr === booking.pnr);
    if (!record) return null;
    record.status = "checked-in";
    record.checkedInAt = new Date().toISOString();
    record.boardingPasses = passes;
    db.checkins.push({
      pnr: record.pnr,
      at: record.checkedInAt,
      seats: record.seatIds,
    });
    return record;
  });

  return updated
    ? { ok: true, booking: updated }
    : { ok: false, error: "Check-in failed. Try again." };
}

export async function changeSeat(
  pnr: string,
  surname: string,
  passengerIndex: number,
  seatId: string,
): Promise<{ ok: true; booking: BookingRecord } | { ok: false; error: string }> {
  const booking = await lookupBooking(pnr, surname);
  if (!booking) return { ok: false, error: "Booking not found." };
  if (booking.status === "cancelled") {
    return { ok: false, error: "This booking is cancelled." };
  }
  if (booking.status === "checked-in") {
    return { ok: false, error: "Seats are locked after check-in." };
  }
  if (hoursUntil(booking.flight.date, booking.flight.depart) < 2) {
    return { ok: false, error: "Seat changes close 2 hours before departure." };
  }

  const layout = buildSeats(booking.flight.id, booking.flight.layout);
  const seat = layout.find((item) => item.id === seatId.toUpperCase());
  if (!seat) return { ok: false, error: "Unknown seat." };
  if (!seatMatchesFare(booking.cabin, seat)) {
    return { ok: false, error: "This seat is not in your cabin." };
  }

  const taken = await usedSeats(booking.flight.id);
  const usedByMe = booking.seatIds[passengerIndex];
  if ((seat.occupied || taken.has(seat.id)) && seat.id !== usedByMe) {
    return { ok: false, error: "That seat is taken." };
  }

  const oldPrice = seatPrice(
    booking.cabin,
    layout.find((item) => item.id === usedByMe)!,
  );
  const newPrice = seatPrice(booking.cabin, seat);
  const difference = newPrice - oldPrice;

  const updated = await mutateDb((db) => {
    const record = db.bookings.find((item) => item.pnr === booking.pnr);
    if (!record || record.status === "cancelled") return null;
    record.seatIds[passengerIndex] = seat.id;
    record.amounts.seats += difference;
    record.amounts.total += difference;
    return record;
  });

  return updated ? { ok: true, booking: updated } : { ok: false, error: "Seat change failed." };
}

export async function addBaggage(
  pnr: string,
  surname: string,
): Promise<{ ok: true; booking: BookingRecord } | { ok: false; error: string }> {
  const booking = await lookupBooking(pnr, surname);
  if (!booking) return { ok: false, error: "Booking not found." };
  if (booking.status === "cancelled") {
    return { ok: false, error: "This booking is cancelled." };
  }
  const bags = booking.services.find((item) => item.key === "bag")?.qty ?? 0;
  if (bags >= 3) {
    return { ok: false, error: "Three extra bags is the online limit." };
  }
  if (hoursUntil(booking.flight.date, booking.flight.depart) < 3) {
    return { ok: false, error: "Baggage can be added up to 3 hours before departure." };
  }

  const updated = await mutateDb((db) => {
    const record = db.bookings.find((item) => item.pnr === booking.pnr);
    if (!record) return null;
    const existing = record.services.find((item) => item.key === "bag");
    if (existing) {
      existing.qty += 1;
      existing.price += 45;
    } else {
      record.services.push({ key: "bag", label: "Extra checked bag", qty: 1, price: 45 });
    }
    record.amounts.extras += 45;
    record.amounts.total += 45;
    return record;
  });

  return updated ? { ok: true, booking: updated } : { ok: false, error: "Could not add a bag." };
}

export async function cancelBooking(
  pnr: string,
  surname: string,
): Promise<{ ok: true; booking: BookingRecord; refund: number } | { ok: false; error: string }> {
  const booking = await lookupBooking(pnr, surname);
  if (!booking) return { ok: false, error: "Booking not found." };
  if (booking.status === "cancelled") {
    return { ok: false, error: "This booking is already cancelled." };
  }
  if (!canCancel(booking)) {
    return {
      ok: false,
      error: "Cancellation closes 2 hours before departure. Contact support.",
    };
  }

  const fare = fareInfo(booking.cabin);
  const fee = fare.key === "economy" ? 60 : fare.key === "premium" ? 35 : 0;
  const refund = Math.max(0, booking.amounts.total - fee);

  const updated = await mutateDb((db) => {
    const record = db.bookings.find((item) => item.pnr === booking.pnr);
    if (!record) return null;
    record.status = "cancelled";
    record.cancelledAt = new Date().toISOString();
    record.refundAmount = refund;
    record.payment.status = "refunded";
    return record;
  });

  return updated
    ? { ok: true, booking: updated, refund }
    : { ok: false, error: "Cancellation failed." };
}

export async function attachBookingToUser(
  pnr: string,
  email: string,
  userId: string,
): Promise<void> {
  await mutateDb((db) => {
    const record = db.bookings.find((item) => item.pnr === pnr);
    if (record && record.email.toLowerCase() === email.toLowerCase()) {
      record.userId = userId;
    }
  });
}

export { EXTRAS };
