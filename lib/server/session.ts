import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { readDb, type UserRecord } from "./db";
import { sessionSecret } from "./auth";

const COOKIE = "skyline_session";
const MAX_AGE = 60 * 60 * 24 * 14;

type Payload = { uid: string; exp: number };

function sign(value: string): string {
  return createHmac("sha256", sessionSecret()).update(value).digest("base64url");
}

export function createSessionValue(userId: string): string {
  const payload: Payload = {
    uid: userId,
    exp: Math.floor(Date.now() / 1000) + MAX_AGE,
  };
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${body}.${sign(body)}`;
}

function readValue(value: string | undefined): Payload | null {
  if (!value) return null;
  const [body, signature] = value.split(".");
  if (!body || !signature) return null;
  const expected = sign(body);
  if (
    expected.length !== signature.length ||
    !timingSafeEqual(Buffer.from(expected), Buffer.from(signature))
  ) {
    return null;
  }
  try {
    const payload = JSON.parse(
      Buffer.from(body, "base64url").toString("utf8"),
    ) as Payload;
    if (payload.exp * 1000 < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

export async function setSession(userId: string): Promise<void> {
  const store = await cookies();
  store.set(COOKIE, createSessionValue(userId), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function clearSession(): Promise<void> {
  const store = await cookies();
  store.delete(COOKIE);
}

export async function getCurrentUser(): Promise<UserRecord | null> {
  const store = await cookies();
  const payload = readValue(store.get(COOKIE)?.value);
  if (!payload) return null;
  const db = await readDb();
  return db.users.find((user) => user.id === payload.uid) ?? null;
}

export function publicUser(user: UserRecord) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    phone: user.phone ?? "",
    role: user.role,
    points: user.points,
    savedPassengers: user.savedPassengers,
    createdAt: user.createdAt,
  };
}
