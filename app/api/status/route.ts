import { NextResponse } from "next/server";
import { ROUTES } from "@/lib/airports";
import { buildFlight, flightState } from "@/lib/schedule";
import { addMinutes, isIsoDate, todayIso } from "@/lib/format";
import { searchFlights } from "@/lib/schedule";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const dateParam = params.get("date") ?? todayIso();
  const date = isIsoDate(dateParam) ? dateParam : todayIso();
  const flightNo = (params.get("flightNo") ?? "").toUpperCase().replace(/\s+/g, "");

  if (!flightNo) {
    const flights = searchFlights({ date }).map((flight) => ({
      ...flight,
      state: flightState(flight),
    }));
    return NextResponse.json({ date, flights });
  }

  const route = ROUTES.find(
    (item) => item.code.replace(/\s+/g, "").toUpperCase() === flightNo,
  );
  if (!route) {
    return NextResponse.json(
      { error: "No SkyLine flight has that number." },
      { status: 404 },
    );
  }

  const flight = buildFlight(route, date);
  const state = flightState(flight);
  const estimatedArrival = addMinutes(
    flight.arrive,
    state.delayMinutes,
  ).clock;

  return NextResponse.json({
    date,
    flight,
    state,
    estimatedArrival,
  });
}
