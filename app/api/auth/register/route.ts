import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { hashPassword, validEmail, validPassword } from "@/lib/server/auth";
import { mutateDb, readDb } from "@/lib/server/db";
import { publicUser, setSession } from "@/lib/server/session";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let body: { name?: string; email?: string; password?: string; phone?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const name = (body.name ?? "").trim();
  const email = (body.email ?? "").trim().toLowerCase();
  const password = body.password ?? "";

  if (name.length < 2) {
    return NextResponse.json({ error: "Enter your full name." }, { status: 400 });
  }
  if (!validEmail(email)) {
    return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  }
  const passwordError = validPassword(password);
  if (passwordError) {
    return NextResponse.json({ error: passwordError }, { status: 400 });
  }

  const existing = await readDb();
  if (existing.users.some((user) => user.email.toLowerCase() === email)) {
    return NextResponse.json(
      { error: "An account with this email already exists." },
      { status: 409 },
    );
  }

  const user = {
    id: `usr-${randomUUID().slice(0, 8)}`,
    email,
    name,
    phone: body.phone?.trim() || undefined,
    passwordHash: hashPassword(password),
    role: "customer" as const,
    points: 100,
    createdAt: new Date().toISOString(),
    savedPassengers: [],
  };

  await mutateDb((db) => {
    db.users.push(user);
  });
  await setSession(user.id);

  return NextResponse.json({ user: publicUser(user) }, { status: 201 });
}
