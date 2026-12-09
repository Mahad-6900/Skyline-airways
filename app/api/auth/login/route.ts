import { NextResponse } from "next/server";
import { verifyPassword } from "@/lib/server/auth";
import { readDb } from "@/lib/server/db";
import { publicUser, setSession } from "@/lib/server/session";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let body: { email?: string; password?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const email = (body.email ?? "").trim().toLowerCase();
  const password = body.password ?? "";

  const db = await readDb();
  const user = db.users.find((item) => item.email.toLowerCase() === email);

  if (!user || !verifyPassword(password, user.passwordHash)) {
    return NextResponse.json(
      { error: "Email or password is not correct." },
      { status: 401 },
    );
  }

  await setSession(user.id);
  return NextResponse.json({ user: publicUser(user) });
}
