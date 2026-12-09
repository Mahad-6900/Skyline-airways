
import { promises as fs } from "node:fs";
import path from "node:path";
import { hashPassword } from "./auth";
import { addDays, todayIso } from "@/lib/format";
import { buildFlight, type FareClass } from "@/lib/schedule";

export type Role = "customer" | "admin";

export type SavedPassenger = {
  id: string;
  firstName: string;
  lastName: string;
  dob: string;
  gender: string;
  nationality: string;
  passport?: string;
  passportExpiry?: string;
};

export type UserRecord = {
  id: string;
  email: string;
  name: string;
  phone?: string;
  passwordHash: string;
  role: Role;
  points: number;
  createdAt: string;
  savedPassengers: SavedPassenger[];
};

export type PassengerRecord = {
  id: string;
  type: "adult" | "child" | "infant";
  firstName: string;
  lastName: string;
  dob: string;
  gender: "Female" | "Male" | "Other";
  nationality: string;
  passport?: string;
  passportExpiry?: string;
  meal: string;
  assistance?: string;
  emergencyName?: string;
  emergencyPhone?: string;
};

export type FlightSnapshot = {
  id: string;
  code: string;
  airline: string;
  from: string;
  fromCity: string;
  to: string;
  toCity: string;
  via?: string;
  date: string;
  depart: string;
  arrive: string;
  arriveDayOffset: number;
  minutes: number;
  aircraft: string;
  layout: "a320neo" | "b7879" | "a350900";
  gate: string;
  terminal: string;
};

export type PaymentRecord = {
  status: "paid" | "refunded" | "failed";
  gateway: "demo" | "stripe";
  method: string;
  brand: string;
  last4: string;
  reference: string;
  amount: number;
  paidAt: string;
};

export type BookingStatus = "confirmed" | "checked-in" | "cancelled";

export type BookingRecord = {
  id: string;
  pnr: string;
  surname: string;
  userId?: string;
  email: string;
  phone: string;
  flight: FlightSnapshot;
  cabin: FareClass;
  fareLabel: string;
  farePrice: number;
  passengers: PassengerRecord[];
  seatIds: string[];
  services: Array<{ key: string; label: string; qty: number; price: number }>;
  amounts: {
    fare: number;
    taxes: number;
    seats: number;
    extras: number;
    discount: number;
    total: number;
  };
  promo?: string;
  status: BookingStatus;
  payment: PaymentRecord;
  createdAt: string;
  cancelledAt?: string;
  refundAmount?: number;
  checkedInAt?: string;
  boardingPasses?: Array<{
    passenger: string;
    seat: string;
    group: string;
    boardingTime: string;
    gate: string;
    qr: string;
  }>;
};

export type PromoRecord = {
  code: string;
  label: string;
  type: "percent" | "amount";
  value: number;
  minSpend: number;
  active: boolean;
  note: string;
};

export type CheckinRecord = {
  pnr: string;
  at: string;
  seats: string[];
};

export type SupportRecord = {
  id: string;
  name: string;
  email: string;
  topic: string;
  message: string;
  status: "open" | "closed";
  createdAt: string;
};

export type Database = {
  users: UserRecord[];
  bookings: BookingRecord[];
  promos: PromoRecord[];
  support: SupportRecord[];
  checkins: CheckinRecord[];
};

const DATA_DIR = path.join(process.cwd(), ".data");
const FILE = path.join(DATA_DIR, "db.json");

// Vercel serverless functions do not provide persistent local storage.
const IS_VERCEL = process.env.VERCEL === "1";

let cache: Database | null = null;
let queue: Promise<unknown> = Promise.resolve();

function seed(): Database {
  const admin: UserRecord = {
    id: "usr-admin",
    email: process.env.ADMIN_EMAIL ?? "admin@skylineairways.com",
    name: "Operations Desk",
    passwordHash: hashPassword(
      process.env.ADMIN_PASSWORD ?? "Skyline@2026",
    ),
    role: "admin",
    points: 0,
    createdAt: new Date().toISOString(),
    savedPassengers: [],
  };

  const demoFlight = buildFlight(
    {
      id: "SL201",
      code: "SL 201",
      from: "KHI",
      to: "DXB",
      depart: "09:20",
      minutes: 135,
      base: 245,
      aircraft: "Airbus A320neo",
      layout: "a320neo",
    },
    addDays(todayIso(), 1),
  );

  const demoFare = demoFlight.fares[0].price;

  const demoBooking: BookingRecord = {
    id: "bkg-demo",
    pnr: "SKY001",
    surname: "KHAN",
    email: "ayesha@example.com",
    phone: "+92 300 1234567",
    flight: {
      id: demoFlight.id,
      code: demoFlight.code,
      airline: demoFlight.airline,
      from: demoFlight.from,
      fromCity: "Karachi",
      to: demoFlight.to,
      toCity: "Dubai",
      date: demoFlight.date,
      depart: demoFlight.depart,
      arrive: demoFlight.arrive,
      arriveDayOffset: demoFlight.arriveDayOffset,
      minutes: demoFlight.minutes,
      aircraft: demoFlight.aircraft,
      layout: demoFlight.layout,
      gate: demoFlight.gate,
      terminal: demoFlight.terminal,
    },
    cabin: "economy",
    fareLabel: "Economy",
    farePrice: demoFare,
    passengers: [
      {
        id: "pax-demo",
        type: "adult",
        firstName: "Ayesha",
        lastName: "Khan",
        dob: "1992-04-18",
        gender: "Female",
        nationality: "Pakistan",
        passport: "AB1234567",
        passportExpiry: "2031-08-10",
        meal: "Halal",
      },
    ],
    seatIds: ["14A"],
    services: [],
    amounts: {
      fare: demoFare,
      taxes: Math.round(demoFare * 0.18) + 28,
      seats: 0,
      extras: 0,
      discount: 0,
      total: demoFare + Math.round(demoFare * 0.18) + 28,
    },
    status: "confirmed",
    payment: {
      status: "paid",
      gateway: "demo",
      method: "Credit card",
      brand: "Visa",
      last4: "4242",
      reference: "DEMO-SKY001",
      amount: demoFare + Math.round(demoFare * 0.18) + 28,
      paidAt: new Date().toISOString(),
    },
    createdAt: new Date().toISOString(),
  };

  return {
    users: [admin],
    bookings: [demoBooking],
    promos: [
      {
        code: "SKYLINE10",
        label: "10% off any route",
        type: "percent",
        value: 10,
        minSpend: 0,
        active: true,
        note: "Valid on all published fares. One use per booking.",
      },
      {
        code: "FIRSTFLY",
        label: "$40 off your first booking",
        type: "amount",
        value: 40,
        minSpend: 250,
        active: true,
        note: "Minimum spend $250. New guests only in this demo.",
      },
      {
        code: "CABIN25",
        label: "25% off premium cabins",
        type: "percent",
        value: 25,
        minSpend: 600,
        active: true,
        note: "Applies to the fare before taxes.",
      },
    ],
    support: [],
    checkins: [],
  };
}

async function load(): Promise<Database> {
  if (cache) return cache;

  // Temporary demo mode on Vercel: do not read the serverless filesystem.
  if (IS_VERCEL) {
    cache = seed();
    return cache;
  }

  try {
    const raw = await fs.readFile(FILE, "utf8");
    const parsed = JSON.parse(raw) as Database;

    cache = {
      users: parsed.users ?? [],
      bookings: parsed.bookings ?? [],
      promos: parsed.promos ?? [],
      support: parsed.support ?? [],
      checkins: parsed.checkins ?? [],
    };
  } catch {
    cache = seed();
    await persist(cache);
  }

  return cache;
}

async function persist(db: Database): Promise<void> {
  // Vercel's local filesystem is not persistent or writable for this purpose.
  if (IS_VERCEL) return;

  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(FILE, JSON.stringify(db, null, 2), "utf8");
}

export async function readDb(): Promise<Database> {
  return load();
}

/** Serialise writes so two requests cannot overwrite each other. */
export async function mutateDb<T>(
  change: (db: Database) => T | Promise<T>,
): Promise<T> {
  const run = async () => {
    const db = await load();
    const result = await change(db);
    await persist(db);
    return result;
  };

  const result = queue.then(run, run);
  queue = result.catch(() => undefined);

  return result as Promise<T>;
}

export async function findBookingByPnr(
  pnr: string,
): Promise<BookingRecord | undefined> {
  const db = await load();

  return db.bookings.find(
    (item) => item.pnr.toUpperCase() === pnr.trim().toUpperCase(),
  );
}

export async function bookingsForUser(
  userId: string,
): Promise<BookingRecord[]> {
  const db = await load();

  return db.bookings
    .filter((item) => item.userId === userId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function usedSeats(flightId: string): Promise<Set<string>> {
  const db = await load();
  const seats = new Set<string>();

  db.bookings
    .filter(
      (item) => item.flight.id === flightId && item.status !== "cancelled",
    )
    .forEach((item) => item.seatIds.forEach((seat) => seats.add(seat)));

  return seats;
}

export async function saveSupport(
  record: SupportRecord,
): Promise<SupportRecord> {
  await mutateDb((db) => {
    db.support.unshift(record);
  });

  return record;
}

export async function findPromo(
  code: string,
): Promise<PromoRecord | undefined> {
  const db = await load();

  return db.promos.find(
    (item) =>
      item.active && item.code.toUpperCase() === code.trim().toUpperCase(),
  );
}
