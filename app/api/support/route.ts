import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { mutateDb, readDb, type SupportRecord } from "@/lib/server/db";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const id = (params.get("id") ?? "").trim().toUpperCase();
  const email = (params.get("email") ?? "").trim().toLowerCase();

  if (!id || !email) {
    return NextResponse.json(
      { error: "Enter the request reference and your email." },
      { status: 400 },
    );
  }

  const db = await readDb();
  const record = db.support.find(
    (item) => item.id.toUpperCase() === id && item.email.toLowerCase() === email,
  );

  if (!record) {
    return NextResponse.json({ error: "No request matches those details." }, { status: 404 });
  }

  return NextResponse.json({
    request: {
      id: record.id,
      status: record.status,
      topic: record.topic,
      createdAt: record.createdAt,
    },
  });
}

export async function POST(request: Request) {
  let body: { name?: string; email?: string; topic?: string; message?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const name = (body.name ?? "").trim();
  const email = (body.email ?? "").trim();
  const message = (body.message ?? "").trim();

  if (name.length < 2) {
    return NextResponse.json({ error: "Enter your name." }, { status: 400 });
  }
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  }
  if (message.length < 12) {
    return NextResponse.json(
      { error: "Write at least one clear sentence." },
      { status: 400 },
    );
  }

  const record: SupportRecord = {
    id: `SUP-${randomUUID().slice(0, 6).toUpperCase()}`,
    name,
    email,
    topic: body.topic ?? "General",
    message,
    status: "open",
    createdAt: new Date().toISOString(),
  };

  await mutateDb((db) => {
    db.support.unshift(record);
  });

  return NextResponse.json({ request: record }, { status: 201 });
}
