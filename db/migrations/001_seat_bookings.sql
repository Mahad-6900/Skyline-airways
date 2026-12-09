-- Records saved by the quick seat booking flow (POST /api/bookings).
create table if not exists seat_bookings (
  pnr text primary key,
  flight_id text not null,
  flight_code text not null,
  seat_id text not null,
  passenger_name text not null,
  email text not null,
  total numeric(10, 2) not null,
  gate text not null,
  created_at timestamptz not null default now()
);

-- One seat can be held by one booking per flight.
create unique index if not exists seat_bookings_flight_seat_key
  on seat_bookings (flight_id, seat_id);
