import { NextResponse } from "next/server";
import { readDb, mutateDb } from "@/lib/server/db";
import { getCurrentUser } from "@/lib/server/session";

export const dynamic = "force-dynamic";

async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") return null;
  return user;
}

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Admin access only." }, { status: 403 });
  }

  const db = await readDb();
  const active = db.bookings.filter((item) => item.status !== "cancelled");
  const revenue = active.reduce((sum, item) => sum + item.amounts.total, 0);
  const refunded = db.bookings.reduce(
    (sum, item) => sum + (item.refundAmount ?? 0),
    0,
  );

  return NextResponse.json({
    stats: {
      bookings: active.length,
      revenue,
      refunded,
      passengers: active.reduce((sum, item) => sum + item.passengers.length, 0),
      checkedIn: db.bookings.filter((item) => item.status === "checked-in").length,
      cancelled: db.bookings.length - active.length,
      promos: db.promos.filter((item) => item.active).length,
      support: db.support.filter((item) => item.status === "open").length,
      users: db.users.length,
    },
    bookings: db.bookings.slice(0, 60),
    users: db.users.map((user) => ({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      points: user.points,
      createdAt: user.createdAt,
      savedPassengers: user.savedPassengers.length,
    })),
    promos: db.promos,
    support: db.support,
  });
}

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Admin access only." }, { status: 403 });
  }

  let body: {
    action?: string;
    code?: string;
    label?: string;
    type?: "percent" | "amount";
    value?: number;
    minSpend?: number;
    note?: string;
    pnr?: string;
    id?: string;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const result = await mutateDb((db) => {
    if (body.action === "toggle-promo" && body.code) {
      const promo = db.promos.find((item) => item.code === body.code);
      if (!promo) return "Promo not found.";
      promo.active = !promo.active;
      return null;
    }

    if (body.action === "create-promo") {
      const code = (body.code ?? "").trim().toUpperCase();
      if (!/^[A-Z0-9]{4,14}$/.test(code)) {
        return "Use 4 to 14 letters or numbers for the code.";
      }
      if (db.promos.some((item) => item.code === code)) {
        return "This code already exists.";
      }
      const value = Number(body.value);
      if (!Number.isFinite(value) || value <= 0) return "Enter a discount value.";
      db.promos.push({
        code,
        label: body.label?.trim() || `${value}${body.type === "percent" ? "%" : "$"} off`,
        type: body.type === "amount" ? "amount" : "percent",
        value,
        minSpend: Math.max(0, Number(body.minSpend) || 0),
        active: true,
        note: body.note?.trim() || "Added from the admin desk.",
      });
      return null;
    }

    if (body.action === "delete-promo" && body.code) {
      db.promos = db.promos.filter((item) => item.code !== body.code);
      return null;
    }

    if (body.action === "cancel-booking" && body.pnr) {
      const booking = db.bookings.find((item) => item.pnr === body.pnr);
      if (!booking || booking.status === "cancelled") {
        return "Booking not found or already cancelled.";
      }
      booking.status = "cancelled";
      booking.cancelledAt = new Date().toISOString();
      booking.refundAmount = booking.amounts.total;
      booking.payment.status = "refunded";
      return null;
    }

    if (body.action === "close-support" && body.id) {
      const request = db.support.find((item) => item.id === body.id);
      if (!request) return "Request not found.";
      request.status = request.status === "open" ? "closed" : "open";
      return null;
    }

    if (body.action === "set-role" && body.id) {
      const user = db.users.find((item) => item.id === body.id);
      if (!user) return "User not found.";
      if (user.id === admin.id) return "You cannot change your own role.";
      user.role = user.role === "admin" ? "customer" : "admin";
      return null;
    }

    return "Unknown action.";
  });

  if (typeof result === "string") {
    return NextResponse.json({ error: result }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}
