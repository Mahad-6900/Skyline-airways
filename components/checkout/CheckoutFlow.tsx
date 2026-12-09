"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import SeatMap from "@/components/SeatMap";
import { LAYOUTS, type CabinName, type Seat } from "@/lib/seats";
import type { FareClass, ScheduledFlight } from "@/lib/schedule";
import {
  EXTRAS,
  extrasTotalOf,
  luhnValid,
  seatMatchesFare,
  taxesFor,
  type ExtraKey,
} from "@/lib/pricing";
import {
  addDays,
  money,
  prettyDate,
  todayIso,
} from "@/lib/format";

const STEPS = ["Fare", "Passengers", "Seats", "Extras", "Payment"];

const MEALS = [
  "Standard",
  "Halal",
  "Vegetarian",
  "Vegan",
  "Gluten free",
  "Child meal",
];

const NATIONALITIES = [
  "Pakistan",
  "United Arab Emirates",
  "Türkiye",
  "United Kingdom",
  "France",
  "Azerbaijan",
  "Maldives",
  "Qatar",
  "Saudi Arabia",
  "United States",
  "India",
  "Singapore",
  "Thailand",
  "Germany",
  "Canada",
];

type PassengerForm = {
  firstName: string;
  lastName: string;
  dob: string;
  gender: "Female" | "Male" | "Other";
  nationality: string;
  passport: string;
  passportExpiry: string;
  meal: string;
  assistance: string;
  emergencyName: string;
  emergencyPhone: string;
};

type UserInfo = {
  name: string;
  email: string;
  phone: string;
  savedPassengers?: Array<{
    firstName: string;
    lastName: string;
    dob: string;
    gender: string;
    nationality: string;
    passport?: string;
    passportExpiry?: string;
  }>;
};

function emptyPassenger(): PassengerForm {
  return {
    firstName: "",
    lastName: "",
    dob: "",
    gender: "Female",
    nationality: "Pakistan",
    passport: "",
    passportExpiry: "",
    meal: "Standard",
    assistance: "",
    emergencyName: "",
    emergencyPhone: "",
  };
}

function cabinName(fare: FareClass): CabinName {
  if (fare === "economy") return "Economy";
  if (fare === "premium") return "Premium economy";
  return "Business";
}

function passengerError(pax: PassengerForm, index: number): string | null {
  const who = `Passenger ${index + 1}`;
  if (pax.firstName.trim().length < 2) return `${who}: enter the first name.`;
  if (pax.lastName.trim().length < 2) return `${who}: enter the last name.`;
  if (!pax.dob) return `${who}: enter the date of birth.`;
  const dob = new Date(`${pax.dob}T00:00:00Z`);
  if (Number.isNaN(dob.getTime()) || dob > new Date()) {
    return `${who}: the date of birth is not valid.`;
  }
  if (!pax.nationality.trim()) return `${who}: choose a nationality.`;
  if (pax.passport.replace(/\s/g, "").length < 6) {
    return `${who}: enter the passport number (6 or more characters).`;
  }
  if (!pax.passportExpiry) return `${who}: enter the passport expiry date.`;
  if (new Date(`${pax.passportExpiry}T00:00:00Z`) <= new Date()) {
    return `${who}: the passport has expired.`;
  }
  return null;
}

export default function CheckoutFlow({
  flight,
  initialCabin,
  initialPax,
  user,
}: {
  flight: ScheduledFlight;
  initialCabin: FareClass;
  initialPax: number;
  user: UserInfo | null;
}) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [cabin, setCabin] = useState<FareClass>(
    flight.fares.some((fare) => fare.key === initialCabin)
      ? initialCabin
      : flight.fares[0].key,
  );
  const [paxCount, setPaxCount] = useState(initialPax);
  const [passengers, setPassengers] = useState<PassengerForm[]>(() =>
    Array.from({ length: initialPax }, (_, index) => {
      const saved = user?.savedPassengers?.[index];
      if (saved) {
        return {
          ...emptyPassenger(),
          firstName: saved.firstName,
          lastName: saved.lastName,
          dob: saved.dob,
          gender: (saved.gender as PassengerForm["gender"]) ?? "Female",
          nationality: saved.nationality || "Pakistan",
          passport: saved.passport ?? "",
          passportExpiry: saved.passportExpiry ?? "",
        };
      }
      if (index === 0 && user?.name) {
        const [first, ...rest] = user.name.split(" ");
        return {
          ...emptyPassenger(),
          firstName: first ?? "",
          lastName: rest.join(" "),
        };
      }
      return emptyPassenger();
    }),
  );
  const [seats, setSeats] = useState<Array<string | null>>(
    Array.from({ length: initialPax }, () => null),
  );
  const [activeSeat, setActiveSeat] = useState(0);
  const [services, setServices] = useState<Partial<Record<ExtraKey, number>>>({});
  const [cabinSeats, setCabinSeats] = useState<Seat[] | null>(null);
  const [seatsLoading, setSeatsLoading] = useState(false);

  const [promoInput, setPromoInput] = useState("");
  const [promo, setPromo] = useState<string | null>(null);
  const [promoMessage, setPromoMessage] = useState<string | null>(null);
  const [quote, setQuote] = useState<{
    amounts: {
      fare: number;
      taxes: number;
      seats: number;
      extras: number;
      discount: number;
      total: number;
    };
    promoApplied: boolean;
  } | null>(null);

  const [email, setEmail] = useState(user?.email ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [card, setCard] = useState({
    number: "",
    name: "",
    expiry: "",
    cvc: "",
    method: "Credit card",
  });
  const [agree, setAgree] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const fare = flight.fares.find((item) => item.key === cabin) ?? flight.fares[0];
  const layout = LAYOUTS[flight.layout];
  const selectedSeats = seats.filter(Boolean) as string[];

  const localAmounts = useMemo(() => {
    const seatTotal = (cabinSeats ?? [])
      .filter((seat) => selectedSeats.includes(seat.id))
      .reduce((sum, seat) => {
        const row = cabinSeats?.find((item) => item.id === seat.id);
        return sum + ((row as Seat & { price?: number })?.price ?? 0);
      }, 0);
    const fareTotal = fare.price * paxCount;
    const taxes = taxesFor(fare.price) * paxCount;
    const extras = extrasTotalOf(services, paxCount);
    const discount = quote?.promoApplied ? quote.amounts.discount : 0;
    return {
      fare: fareTotal,
      taxes,
      seats: seatTotal,
      extras,
      discount,
      total: fareTotal + taxes + seatTotal + extras - discount,
    };
  }, [fare.price, paxCount, services, selectedSeats, cabinSeats, quote]);

  useEffect(() => {
    const timer = setTimeout(async () => {
      try {
        const response = await fetch("/api/quote", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            flightId: flight.id,
            cabin,
            passengers: paxCount,
            seats: selectedSeats,
            services,
            promo: promo ?? undefined,
          }),
        });
        const data = await response.json();
        if (response.ok) {
          setQuote(data);
          if (promo && !data.promoApplied) {
            setPromoMessage("This code is not valid for this fare.");
          } else if (promo) {
            setPromoMessage(`Code ${promo} applied.`);
          }
        }
      } catch {
        // Keep the local estimate.
      }
    }, 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cabin, paxCount, selectedSeats.join(","), JSON.stringify(services), promo]);

  const loadSeats = useCallback(async () => {
    setSeatsLoading(true);
    try {
      const response = await fetch(
        `/api/cabin?flightId=${encodeURIComponent(flight.id)}&cabin=${cabin}`,
      );
      const data = await response.json();
      if (response.ok) setCabinSeats(data.seats);
      else setCabinSeats([]);
    } catch {
      setCabinSeats([]);
    } finally {
      setSeatsLoading(false);
    }
  }, [flight.id, cabin]);

  useEffect(() => {
    setCabinSeats(null);
    if (step === 2) loadSeats();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, cabin]);

  function setPax(next: number) {
    const value = Math.min(4, Math.max(1, next));
    setPaxCount(value);
    setPassengers((current) => {
      const copy = [...current];
      while (copy.length < value) copy.push(emptyPassenger());
      return copy.slice(0, value);
    });
    setSeats((current) => {
      const copy = [...current];
      while (copy.length < value) copy.push(null);
      return copy.slice(0, value).map((seat, index) => (index < value ? seat : null));
    });
    setActiveSeat(0);
  }

  function chooseCabin(next: FareClass) {
    if (next === cabin) return;
    setCabin(next);
    setSeats(Array.from({ length: paxCount }, () => null));
    setActiveSeat(0);
    setQuote(null);
    setPromoMessage(null);
  }

  function updatePassenger(index: number, patch: Partial<PassengerForm>) {
    setPassengers((current) =>
      current.map((pax, i) => (i === index ? { ...pax, ...patch } : pax)),
    );
  }

  function next() {
    setError(null);
    if (step === 1) {
      for (let i = 0; i < passengers.length; i += 1) {
        const message = passengerError(passengers[i], i);
        if (message) {
          setError(message);
          return;
        }
      }
    }
    if (step === 2) {
      if (seats.some((seat) => !seat)) {
        setError("Choose a seat for every passenger.");
        return;
      }
    }
    if (step === 4) return;
    setStep((current) => Math.min(4, current + 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function back() {
    setError(null);
    if (step === 0) {
      router.push(`/book?from=${flight.from}&to=${flight.to}&date=${flight.date}&cabin=${cabin}&pax=${paxCount}`);
      return;
    }
    setStep((current) => Math.max(0, current - 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function pay() {
    setError(null);
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) {
      setError("Enter a valid email address for the ticket.");
      return;
    }
    if (phone.replace(/\D/g, "").length < 7) {
      setError("Enter a phone number with the country code.");
      return;
    }
    if (!luhnValid(card.number)) {
      setError("The card number is not valid.");
      return;
    }
    if (!/^\d{2}\/\d{2}$/.test(card.expiry)) {
      setError("Enter the card expiry as MM/YY.");
      return;
    }
    if (!/^\d{3,4}$/.test(card.cvc)) {
      setError("Enter the 3 or 4 digit security code.");
      return;
    }
    if (!card.name.trim()) {
      setError("Enter the name on the card.");
      return;
    }
    if (!agree) {
      setError("Accept the fare rules and privacy notice to continue.");
      return;
    }

    setBusy(true);
    try {
      const response = await fetch("/api/book", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          flightId: flight.id,
          cabin,
          passengers: passengers.map((pax) => ({
            firstName: pax.firstName,
            lastName: pax.lastName,
            dob: pax.dob,
            gender: pax.gender,
            nationality: pax.nationality,
            passport: pax.passport,
            passportExpiry: pax.passportExpiry,
            meal: pax.meal,
            assistance: pax.assistance,
            emergencyName: pax.emergencyName,
            emergencyPhone: pax.emergencyPhone,
            type: "adult",
          })),
          seatIds: seats,
          services,
          promo: promo ?? undefined,
          email,
          phone,
          payment: card,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "Payment failed. Try again.");
        if (response.status === 409) {
          setSeats((current) => current.map(() => null));
          setStep(2);
          setCabinSeats(null);
        }
        return;
      }
      router.push(`/confirmation/${data.booking.pnr}`);
    } catch {
      setError("Network error. Your card was not charged. Try again.");
    } finally {
      setBusy(false);
    }
  }

  const mapCabin = cabinName(cabin);

  return (
    <div className="mx-auto max-w-7xl px-4 pb-20 pt-6 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] uppercase tracking-[0.24em] text-ink/40">
            Secure checkout · encrypted payment
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl">
            {flight.from} → {flight.to}
            <span className="ml-2 text-sm font-sans text-ink/45">
              {flight.code}
            </span>
          </h1>
        </div>
        <Link href="/manage" className="text-[12px] text-ink/45 hover:text-brand">
          Already booked? Manage booking
        </Link>
      </div>

      <ol className="hide-scrollbar mt-5 flex items-center gap-1 overflow-x-auto pb-1 text-[11px]">
        {STEPS.map((label, index) => {
          const active = index === step;
          const done = index < step;
          return (
            <li key={label} className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  if (index < step) setStep(index);
                }}
                className={`flex items-center gap-1.5 rounded-full px-2.5 py-1.5 transition ${
                  active
                    ? "bg-brand text-white"
                    : done
                      ? "text-brand"
                      : "text-ink/40"
                }`}
              >
                <span
                  className={`grid h-5 w-5 place-items-center rounded-full text-[10px] ${
                    active
                      ? "bg-white/20"
                      : done
                        ? "bg-brand/10"
                        : "bg-ink/5"
                  }`}
                >
                  {done ? "✓" : index + 1}
                </span>
                {label}
              </button>
              {index < STEPS.length - 1 && (
                <span className="h-px w-4 bg-ink/10 sm:w-6" />
              )}
            </li>
          );
        })}
      </ol>

      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_350px]">
        <div className="space-y-4">
          {step === 0 && (
            <section className="rounded-2xl border border-ink/8 bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-2xl">Choose your fare</h2>
                  <p className="mt-1 text-[12.5px] text-ink/50">
                    {flight.aircraft} · {prettyDate(flight.date)} ·{" "}
                    {flight.depart}–{flight.arrive}
                  </p>
                </div>
                <div className="flex items-center gap-2 rounded-xl border border-ink/10 bg-[#f5f8fd] px-3 py-2">
                  <span className="text-[11px] uppercase tracking-[0.14em] text-ink/40">
                    Passengers
                  </span>
                  <button
                    type="button"
                    onClick={() => setPax(paxCount - 1)}
                    className="grid h-6 w-6 place-items-center rounded-full border border-ink/15 text-xs disabled:opacity-40"
                    disabled={paxCount <= 1}
                    aria-label="Remove a passenger"
                  >
                    −
                  </button>
                  <span className="w-4 text-center text-sm font-semibold">
                    {paxCount}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPax(paxCount + 1)}
                    className="grid h-6 w-6 place-items-center rounded-full border border-ink/15 text-xs disabled:opacity-40"
                    disabled={paxCount >= 4}
                    aria-label="Add a passenger"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                {flight.fares.map((option) => {
                  const active = option.key === cabin;
                  return (
                    <button
                      key={option.key}
                      type="button"
                      onClick={() => chooseCabin(option.key)}
                      className={`rounded-xl border p-4 text-left transition ${
                        active
                          ? "border-brand bg-brand/5 ring-1 ring-brand/30"
                          : "border-ink/10 bg-[#f5f8fd] hover:border-brand/40"
                      }`}
                    >
                      <p className="text-[10px] uppercase tracking-[0.16em] text-ink/40">
                        {option.label}
                      </p>
                      <p className="mt-1 font-display text-2xl text-brand">
                        {money(option.price)}
                      </p>
                      <p className="text-[10px] text-ink/40">per adult, one way</p>
                      <ul className="mt-3 space-y-1 text-[11px] text-ink/55">
                        <li>{option.checked}</li>
                        <li>{option.cabin}</li>
                        <li>{option.refundable}</li>
                      </ul>
                      <p className="mt-2 text-[10px] font-medium text-brand">
                        {active ? "Selected" : "Choose this fare"}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="mt-4 rounded-xl bg-[#E8F6FD] px-4 py-3 text-[11.5px] leading-relaxed text-ink/60">
                {fare.label} includes {fare.checked.toLowerCase()} and{" "}
                {fare.cabin.toLowerCase()}. Change fee {money(fare.changeFee)} ·{" "}
                {fare.refundable}. Seat selection is the next step.
              </div>
            </section>
          )}

          {step === 1 && (
            <section className="space-y-3">
              <div className="rounded-2xl border border-ink/8 bg-white p-5">
                <h2 className="font-display text-2xl">Passenger details</h2>
                <p className="mt-1 text-[12.5px] text-ink/50">
                  Enter names exactly as they appear on the passport. Every
                  passenger needs a valid passport for international travel.
                </p>
              </div>

              {passengers.map((pax, index) => (
                <div
                  key={index}
                  className="rounded-2xl border border-ink/8 bg-white p-5"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold">
                      Passenger {index + 1}
                      <span className="ml-2 rounded bg-ink/5 px-1.5 py-0.5 text-[10px] font-normal text-ink/50">
                        Adult
                      </span>
                    </p>
                    {index === 0 && paxCount > 1 && (
                      <span className="text-[11px] text-ink/35">
                        Lead passenger
                      </span>
                    )}
                  </div>

                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <label>
                      <span className="field-label">First name *</span>
                      <input
                        value={pax.firstName}
                        onChange={(event) =>
                          updatePassenger(index, { firstName: event.target.value })
                        }
                        className="field"
                        placeholder="Ayesha"
                        autoComplete="given-name"
                      />
                    </label>
                    <label>
                      <span className="field-label">Last name *</span>
                      <input
                        value={pax.lastName}
                        onChange={(event) =>
                          updatePassenger(index, { lastName: event.target.value })
                        }
                        className="field"
                        placeholder="Khan"
                        autoComplete="family-name"
                      />
                    </label>
                    <label>
                      <span className="field-label">Date of birth *</span>
                      <input
                        type="date"
                        value={pax.dob}
                        max={todayIso()}
                        min="1900-01-01"
                        onChange={(event) =>
                          updatePassenger(index, { dob: event.target.value })
                        }
                        className="field"
                      />
                    </label>
                    <label>
                      <span className="field-label">Gender *</span>
                      <select
                        value={pax.gender}
                        onChange={(event) =>
                          updatePassenger(index, {
                            gender: event.target.value as PassengerForm["gender"],
                          })
                        }
                        className="field"
                      >
                        <option>Female</option>
                        <option>Male</option>
                        <option>Other</option>
                      </select>
                    </label>
                    <label>
                      <span className="field-label">Nationality *</span>
                      <input
                        value={pax.nationality}
                        onChange={(event) =>
                          updatePassenger(index, { nationality: event.target.value })
                        }
                        list="nationality-list"
                        className="field"
                      />
                    </label>
                    <label>
                      <span className="field-label">Meal preference</span>
                      <select
                        value={pax.meal}
                        onChange={(event) =>
                          updatePassenger(index, { meal: event.target.value })
                        }
                        className="field"
                      >
                        {MEALS.map((meal) => (
                          <option key={meal}>{meal}</option>
                        ))}
                      </select>
                    </label>
                    <label>
                      <span className="field-label">Passport number *</span>
                      <input
                        value={pax.passport}
                        onChange={(event) =>
                          updatePassenger(index, {
                            passport: event.target.value.toUpperCase(),
                          })
                        }
                        className="field"
                        placeholder="AB1234567"
                      />
                    </label>
                    <label>
                      <span className="field-label">Passport expiry *</span>
                      <input
                        type="date"
                        value={pax.passportExpiry}
                        min={todayIso()}
                        onChange={(event) =>
                          updatePassenger(index, {
                            passportExpiry: event.target.value,
                          })
                        }
                        className="field"
                      />
                    </label>
                    <label className="sm:col-span-2">
                      <span className="field-label">
                        Special assistance or medical needs
                      </span>
                      <input
                        value={pax.assistance}
                        onChange={(event) =>
                          updatePassenger(index, { assistance: event.target.value })
                        }
                        className="field"
                        placeholder="Wheelchair to the gate, travelling with an infant…"
                      />
                    </label>
                    {index === 0 && (
                      <>
                        <label>
                          <span className="field-label">
                            Emergency contact name
                          </span>
                          <input
                            value={pax.emergencyName}
                            onChange={(event) =>
                              updatePassenger(index, {
                                emergencyName: event.target.value,
                              })
                            }
                            className="field"
                          />
                        </label>
                        <label>
                          <span className="field-label">
                            Emergency contact phone
                          </span>
                          <input
                            value={pax.emergencyPhone}
                            onChange={(event) =>
                              updatePassenger(index, {
                                emergencyPhone: event.target.value,
                              })
                            }
                            className="field"
                            inputMode="tel"
                          />
                        </label>
                      </>
                    )}
                  </div>
                </div>
              ))}
              <datalist id="nationality-list">
                {NATIONALITIES.map((item) => (
                  <option key={item} value={item} />
                ))}
              </datalist>
            </section>
          )}

          {step === 2 && (
            <section className="space-y-3">
              <div className="rounded-2xl border border-ink/8 bg-white p-5">
                <h2 className="font-display text-2xl">Pick your seats</h2>
                <p className="mt-1 text-[12.5px] text-ink/50">
                  {mapCabin} cabin only. Grey seats are taken.{" "}
                  {cabin === "economy"
                    ? "Extra legroom rows cost $65."
                    : "Seat selection is included in this fare."}
                </p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {passengers.map((pax, index) => (
                    <button
                      key={index}
                      type="button"
                      onClick={() => setActiveSeat(index)}
                      className={`rounded-lg border px-3 py-1.5 text-[11.5px] transition ${
                        activeSeat === index
                          ? "border-brand bg-brand/8 font-semibold text-brand"
                          : "border-ink/10 text-ink/60 hover:border-brand/40"
                      }`}
                    >
                      {pax.firstName || `Passenger ${index + 1}`} ·{" "}
                      {seats[index] ?? "no seat"}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-ink/8 bg-white p-3 sm:p-5">
                <SeatMap
                  layout={layout}
                  seats={cabinSeats ?? []}
                  selected={seats[activeSeat]}
                  loading={seatsLoading}
                  lockedCabin={mapCabin}
                  disableSeat={(seat) => {
                    if (!seatMatchesFare(cabin, seat)) return true;
                    const owner = seats.findIndex(
                      (item, index) => item === seat.id && index !== activeSeat,
                    );
                    return owner !== -1;
                  }}
                  onSelect={(id) => {
                    setSeats((current) =>
                      current.map((seat, index) =>
                        index === activeSeat ? id : seat,
                      ),
                    );
                    setError(null);
                    const nextIndex = seats.findIndex(
                      (seat, index) => !seat && index !== activeSeat,
                    );
                    if (nextIndex !== -1) setActiveSeat(nextIndex);
                  }}
                />

                <div className="mx-auto mt-4 max-w-[420px] rounded-xl bg-[#f5f8fd] px-4 py-3 text-[12px] text-ink/60">
                  {seats[activeSeat] ? (
                    <p>
                      Passenger {activeSeat + 1} has seat{" "}
                      <span className="font-semibold text-brand">
                        {seats[activeSeat]}
                      </span>
                      . You can change it before payment.
                    </p>
                  ) : (
                    <p>Tap a free seat to assign it to the selected passenger.</p>
                  )}
                </div>
              </div>
            </section>
          )}

          {step === 3 && (
            <section className="space-y-3">
              <div className="rounded-2xl border border-ink/8 bg-white p-5">
                <h2 className="font-display text-2xl">Add to your trip</h2>
                <p className="mt-1 text-[12.5px] text-ink/50">
                  Every price is shown before payment. You can skip this step.
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {EXTRAS.map((extra) => {
                  const selected =
                    extra.key === "bag"
                      ? (services.bag ?? 0) > 0
                      : (services[extra.key] ?? 0) > 0;
                  return (
                    <div
                      key={extra.key}
                      className={`rounded-xl border p-4 transition ${
                        selected
                          ? "border-brand bg-brand/5"
                          : "border-ink/10 bg-white"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold">{extra.label}</p>
                          <p className="mt-1 text-[11.5px] leading-relaxed text-ink/50">
                            {extra.description}
                          </p>
                        </div>
                        <p className="whitespace-nowrap text-sm font-semibold text-brand">
                          {money(extra.price)}
                          <span className="block text-[9px] font-normal text-ink/40">
                            {extra.perPassenger ? "per person" : "each"}
                          </span>
                        </p>
                      </div>

                      {extra.key === "bag" ? (
                        <div className="mt-3 flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setServices((current) => ({
                                ...current,
                                bag: Math.max(0, (current.bag ?? 0) - 1),
                              }))
                            }
                            className="grid h-7 w-7 place-items-center rounded-full border border-ink/15 text-sm"
                            aria-label="Remove a bag"
                          >
                            −
                          </button>
                          <span className="w-5 text-center text-sm font-semibold">
                            {services.bag ?? 0}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setServices((current) => ({
                                ...current,
                                bag: Math.min(3, (current.bag ?? 0) + 1),
                              }))
                            }
                            className="grid h-7 w-7 place-items-center rounded-full border border-ink/15 text-sm"
                            aria-label="Add a bag"
                          >
                            +
                          </button>
                          <span className="ml-1 text-[10px] text-ink/40">
                            up to 3
                          </span>
                        </div>
                      ) : (
                        <label className="mt-3 flex cursor-pointer items-center gap-2 text-[12px] text-ink/60">
                          <input
                            type="checkbox"
                            checked={selected}
                            onChange={(event) =>
                              setServices((current) => ({
                                ...current,
                                [extra.key]: event.target.checked ? 1 : 0,
                              }))
                            }
                            className="h-4 w-4 accent-[#0B2D50]"
                          />
                          {selected ? "Added to booking" : "Add this service"}
                        </label>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {step === 4 && (
            <section className="space-y-3">
              <div className="rounded-2xl border border-ink/8 bg-white p-5">
                <h2 className="font-display text-2xl">Payment</h2>
                <p className="mt-1 text-[12.5px] text-ink/50">
                  Test gateway. Use 4242 4242 4242 4242. A card ending 0002 is
                  declined so you can see the failure state.
                </p>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <label>
                    <span className="field-label">Email for the ticket *</span>
                    <input
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      type="email"
                      className="field"
                      autoComplete="email"
                    />
                  </label>
                  <label>
                    <span className="field-label">Phone *</span>
                    <input
                      value={phone}
                      onChange={(event) => setPhone(event.target.value)}
                      className="field"
                      inputMode="tel"
                      placeholder="+92 300 1234567"
                    />
                  </label>
                  <label className="sm:col-span-2">
                    <span className="field-label">Name on card *</span>
                    <input
                      value={card.name}
                      onChange={(event) =>
                        setCard((current) => ({ ...current, name: event.target.value }))
                      }
                      className="field"
                      autoComplete="cc-name"
                    />
                  </label>
                  <label className="sm:col-span-2">
                    <span className="field-label">Card number *</span>
                    <input
                      value={card.number}
                      onChange={(event) => {
                        const digits = event.target.value
                          .replace(/\D/g, "")
                          .slice(0, 19);
                        const grouped = digits.replace(/(.{4})/g, "$1 ").trim();
                        setCard((current) => ({ ...current, number: grouped }));
                      }}
                      className="field tracking-[0.08em]"
                      inputMode="numeric"
                      placeholder="4242 4242 4242 4242"
                      autoComplete="cc-number"
                    />
                  </label>
                  <label>
                    <span className="field-label">Expiry MM/YY *</span>
                    <input
                      value={card.expiry}
                      onChange={(event) => {
                        const digits = event.target.value
                          .replace(/\D/g, "")
                          .slice(0, 4);
                        const next =
                          digits.length > 2
                            ? `${digits.slice(0, 2)}/${digits.slice(2)}`
                            : digits;
                        setCard((current) => ({ ...current, expiry: next }));
                      }}
                      className="field"
                      inputMode="numeric"
                      placeholder="09/29"
                      autoComplete="cc-exp"
                    />
                  </label>
                  <label>
                    <span className="field-label">Security code *</span>
                    <input
                      value={card.cvc}
                      onChange={(event) =>
                        setCard((current) => ({
                          ...current,
                          cvc: event.target.value.replace(/\D/g, "").slice(0, 4),
                        }))
                      }
                      className="field"
                      inputMode="numeric"
                      placeholder="123"
                      autoComplete="cc-csc"
                    />
                  </label>
                </div>

                <label className="mt-4 flex cursor-pointer items-start gap-2 text-[11.5px] leading-relaxed text-ink/55">
                  <input
                    type="checkbox"
                    checked={agree}
                    onChange={(event) => setAgree(event.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[#0B2D50]"
                  />
                  I accept the fare rules, baggage allowance and privacy
                  notice. I understand this checkout uses a test payment gateway.
                </label>

                <div className="mt-4 rounded-xl bg-[#E8F6FD] px-4 py-3 text-[11px] leading-relaxed text-ink/55">
                  Card data is checked and then dropped. Only the brand and the
                  last four digits are stored with the booking.
                </div>
              </div>
            </section>
          )}

          {error && (
            <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[12.5px] text-red-700">
              {error}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button type="button" onClick={back} className="btn btn-ghost">
              ← Back
            </button>
            {step < 4 ? (
              <button type="button" onClick={next} className="btn btn-primary px-6">
                Continue
                <span aria-hidden>→</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={pay}
                disabled={busy}
                className="btn btn-primary px-7"
              >
                {busy ? (
                  <>
                    <span className="spinner" />
                    Processing payment…
                  </>
                ) : (
                  `Pay ${money(localAmounts.total)}`
                )}
              </button>
            )}
          </div>
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl border border-ink/8 bg-white p-5">
            <div className="flex items-center justify-between">
              <p className="text-[10px] uppercase tracking-[0.22em] text-ink/40">
                Your trip
              </p>
              <span className="rounded bg-brand/8 px-2 py-0.5 text-[10px] font-medium text-brand">
                {fare.label}
              </span>
            </div>

            <div className="mt-3 flex items-center gap-3">
              <div>
                <p className="font-display text-2xl leading-none">{flight.depart}</p>
                <p className="mt-1 text-[11px] text-ink/45">{flight.from}</p>
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-ink/20" />
                  <span className="route-line h-px flex-1" />
                  <span className="text-[10px] text-brand">✈</span>
                  <span className="route-line h-px flex-1" />
                  <span className="h-1.5 w-1.5 rounded-full bg-ink/20" />
                </div>
                <p className="mt-1 text-center text-[9.5px] text-ink/40">
                  {Math.floor(flight.minutes / 60)}h{" "}
                  {flight.minutes % 60 ? `${flight.minutes % 60}m` : ""} ·{" "}
                  {flight.stops === 0 ? "Direct" : `via ${flight.via}`}
                </p>
              </div>
              <div className="text-right">
                <p className="font-display text-2xl leading-none">{flight.arrive}</p>
                <p className="mt-1 text-[11px] text-ink/45">{flight.to}</p>
              </div>
            </div>

            <p className="mt-2 text-[11px] text-ink/45">
              {prettyDate(flight.date)} · {flight.aircraft}
            </p>
            <p className="mt-1 text-[11px] text-ink/45">
              {paxCount} passenger{paxCount > 1 ? "s" : ""}
              {selectedSeats.length > 0 ? ` · seats ${selectedSeats.join(", ")}` : ""}
            </p>

            <div className="mt-4 space-y-2 border-t border-ink/5 pt-4 text-[12.5px]">
              <div className="flex justify-between text-ink/60">
                <span>
                  Fare × {paxCount}
                  <span className="ml-1 text-[10px] text-ink/35">
                    {money(fare.price)} each
                  </span>
                </span>
                <span>{money(localAmounts.fare)}</span>
              </div>
              <div className="flex justify-between text-ink/60">
                <span>Taxes and airport fees</span>
                <span>{money(localAmounts.taxes)}</span>
              </div>
              {localAmounts.seats > 0 && (
                <div className="flex justify-between text-ink/60">
                  <span>Seat selection</span>
                  <span>{money(localAmounts.seats)}</span>
                </div>
              )}
              {localAmounts.extras > 0 && (
                <div className="flex justify-between text-ink/60">
                  <span>Extra services</span>
                  <span>{money(localAmounts.extras)}</span>
                </div>
              )}
              {localAmounts.discount > 0 && (
                <div className="flex justify-between text-brand">
                  <span>Promo {promo}</span>
                  <span>−{money(localAmounts.discount)}</span>
                </div>
              )}
              <div className="flex items-baseline justify-between border-t border-ink/10 pt-2 text-base font-semibold">
                <span>Total</span>
                <span className="text-brand">{money(localAmounts.total)}</span>
              </div>
              <p className="text-[10px] text-ink/35">USD · all passengers included</p>
            </div>

            <div className="mt-4 border-t border-ink/5 pt-4">
              <span className="field-label">Promo code</span>
              <div className="flex gap-2">
                <input
                  value={promoInput}
                  onChange={(event) => setPromoInput(event.target.value.toUpperCase())}
                  className="field"
                  placeholder="SKYLINE10"
                />
                <button
                  type="button"
                  onClick={() => {
                    setPromo(promoInput.trim() || null);
                    setPromoMessage(null);
                  }}
                  className="btn btn-dark shrink-0 px-3 py-2 text-[12px]"
                >
                  Apply
                </button>
              </div>
              {promoMessage && (
                <p
                  className={`mt-1.5 text-[11px] ${
                    promoMessage.includes("not valid") || promoMessage.includes("minimum")
                      ? "text-red-600"
                      : "text-brand"
                  }`}
                >
                  {promoMessage}
                </p>
              )}
            </div>
          </div>

          <div className="mt-3 rounded-2xl border border-ink/8 bg-[#E8F6FD] px-4 py-3 text-[11px] leading-relaxed text-ink/55">
            Seats are held only when the booking is confirmed. If another guest
            takes your seat first, we ask you to pick another.
          </div>
        </aside>
      </div>
    </div>
  );
}
