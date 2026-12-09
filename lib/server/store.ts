import { getPool } from "./pg";

export type BookingRecord = {
  pnr: string;
  flightId: string;
  flightCode: string;
  seatId: string;
  name: string;
  email: string;
  total: number;
  gate: string;
  createdAt: string;
};

type BookingRow = {
  pnr: string;
  flight_id: string;
  flight_code: string;
  seat_id: string;
  passenger_name: string;
  email: string;
  total: string;
  gate: string;
  created_at: Date;
};

function toRecord(row: BookingRow): BookingRecord {
  return {
    pnr: row.pnr,
    flightId: row.flight_id,
    flightCode: row.flight_code,
    seatId: row.seat_id,
    name: row.passenger_name,
    email: row.email,
    total: Number(row.total),
    gate: row.gate,
    createdAt: row.created_at.toISOString(),
  };
}

export async function bookedSeatIds(flightId: string): Promise<Set<string>> {
  const { rows } = await getPool().query<{ seat_id: string }>(
    `select seat_id from seat_bookings where flight_id = $1`,
    [flightId],
  );
  return new Set(rows.map((row) => row.seat_id));
}

export async function recentBookings(limit = 6): Promise<BookingRecord[]> {
  const { rows } = await getPool().query<BookingRow>(
    `select pnr, flight_id, flight_code, seat_id, passenger_name, email,
            total, gate, created_at
       from seat_bookings
      order by created_at desc, pnr desc
      limit $1`,
    [limit],
  );
  return rows.map(toRecord);
}

export function makePnr(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let value = "";
  for (let i = 0; i < 6; i += 1) {
    value += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return value;
}

export async function createBooking(
  record: BookingRecord,
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    await getPool().query(
      `insert into seat_bookings
         (pnr, flight_id, flight_code, seat_id, passenger_name, email, total, gate, created_at)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [
        record.pnr,
        record.flightId,
        record.flightCode,
        record.seatId,
        record.name,
        record.email,
        record.total,
        record.gate,
        record.createdAt,
      ],
    );
    return { ok: true };
  } catch (error) {
    // 23505: the unique (flight_id, seat_id) index rejected the seat.
    if ((error as { code?: string }).code === "23505") {
      return { ok: false, error: "This seat was just booked by another guest." };
    }
    throw error;
  }
}
