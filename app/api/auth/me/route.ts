import { NextResponse } from "next/server";
import { getCurrentUser, publicUser } from "@/lib/server/session";
import { mutateDb } from "@/lib/server/db";
import { randomUUID } from "node:crypto";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  return NextResponse.json({ user: user ? publicUser(user) : null });
}

export async function PATCH(request: Request) {
  const current = await getCurrentUser();
  if (!current) {
    return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  }

  let body: {
    action?: string;
    name?: string;
    phone?: string;
    passenger?: {
      firstName?: string;
      lastName?: string;
      dob?: string;
      gender?: string;
      nationality?: string;
      passport?: string;
      passportExpiry?: string;
    };
    passengerId?: string;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const updated = await mutateDb((db) => {
    const user = db.users.find((item) => item.id === current.id);
    if (!user) return null;

    if (body.action === "remove-passenger") {
      user.savedPassengers = user.savedPassengers.filter(
        (pax) => pax.id !== body.passengerId,
      );
      return user;
    }

    if (body.action === "add-passenger" && body.passenger) {
      const pax = body.passenger;
      if (!pax.firstName?.trim() || !pax.lastName?.trim() || !pax.dob) {
        return null;
      }
      user.savedPassengers.push({
        id: `pax-${randomUUID().slice(0, 6)}`,
        firstName: pax.firstName.trim(),
        lastName: pax.lastName.trim(),
        dob: pax.dob,
        gender: pax.gender ?? "Female",
        nationality: pax.nationality?.trim() ?? "",
        passport: pax.passport?.trim() || undefined,
        passportExpiry: pax.passportExpiry || undefined,
      });
      return user;
    }

    if (body.name?.trim()) user.name = body.name.trim();
    if (typeof body.phone === "string") user.phone = body.phone.trim();
    return user;
  });

  if (!updated) {
    return NextResponse.json({ error: "Could not update the profile." }, { status: 400 });
  }

  return NextResponse.json({ user: publicUser(updated) });
}
