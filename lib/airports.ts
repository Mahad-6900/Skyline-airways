export type Airport = {
  code: string;
  city: string;
  country: string;
  name: string;
  lat: number;
  lon: number;
  zone: string;
  about?: string;
  image?: string;
};

export const AIRPORTS: Airport[] = [
  {
    code: "KHI",
    city: "Karachi",
    country: "Pakistan",
    name: "Jinnah International",
    lat: 24.9065,
    lon: 67.1608,
    zone: "Asia/Karachi",
  },
  {
    code: "LHE",
    city: "Lahore",
    country: "Pakistan",
    name: "Allama Iqbal International",
    lat: 31.5216,
    lon: 74.4036,
    zone: "Asia/Karachi",
  },
  {
    code: "ISB",
    city: "Islamabad",
    country: "Pakistan",
    name: "Islamabad International",
    lat: 33.5499,
    lon: 72.8256,
    zone: "Asia/Karachi",
  },
  {
    code: "DXB",
    city: "Dubai",
    country: "United Arab Emirates",
    name: "Dubai International",
    lat: 25.2532,
    lon: 55.3657,
    zone: "Asia/Dubai",
    about:
      "A city of glass towers and desert light. The old creek, the gold souk and the marina sit within one skyline.",
    image: "/images/dubai.jpg",
  },
  {
    code: "AUH",
    city: "Abu Dhabi",
    country: "United Arab Emirates",
    name: "Zayed International",
    lat: 24.433,
    lon: 54.6511,
    zone: "Asia/Dubai",
  },
  {
    code: "DOH",
    city: "Doha",
    country: "Qatar",
    name: "Hamad International",
    lat: 25.2731,
    lon: 51.6081,
    zone: "Asia/Qatar",
  },
  {
    code: "IST",
    city: "Istanbul",
    country: "Türkiye",
    name: "Istanbul Airport",
    lat: 41.2753,
    lon: 28.7519,
    zone: "Europe/Istanbul",
    about:
      "Two continents, one city. Ferries cross the Bosphorus while the skyline turns gold at sunset.",
    image: "/images/istanbul.jpg",
  },
  {
    code: "LHR",
    city: "London",
    country: "United Kingdom",
    name: "Heathrow",
    lat: 51.47,
    lon: -0.4543,
    zone: "Europe/London",
    about:
      "Museums, parks and a river that threads the whole city. The classic first stop for a European trip.",
    image: "/images/london.jpg",
  },
  {
    code: "CDG",
    city: "Paris",
    country: "France",
    name: "Charles de Gaulle",
    lat: 49.0097,
    lon: 2.5479,
    zone: "Europe/Paris",
    about:
      "Boulevards, bakeries and the Eiffel Tower at dusk. Paris rewards the traveller who walks.",
    image: "/images/paris.jpg",
  },
  {
    code: "GYD",
    city: "Baku",
    country: "Azerbaijan",
    name: "Heydar Aliyev International",
    lat: 40.4675,
    lon: 50.0467,
    zone: "Asia/Baku",
    about:
      "A Caspian city where old stone walls meet the Flame Towers. Easy visa, short flight, big views.",
    image: "/images/baku.jpg",
  },
  {
    code: "MLE",
    city: "Malé",
    country: "Maldives",
    name: "Velana International",
    lat: 4.1918,
    lon: 73.5291,
    zone: "Indian/Maldives",
    about:
      "White sand, warm lagoons and overwater villas. Pack light and plan for slow days.",
    image: "/images/maldives.jpg",
  },
  {
    code: "SIN",
    city: "Singapore",
    country: "Singapore",
    name: "Changi",
    lat: 1.3644,
    lon: 103.9915,
    zone: "Asia/Singapore",
  },
  {
    code: "BKK",
    city: "Bangkok",
    country: "Thailand",
    name: "Suvarnabhumi",
    lat: 13.69,
    lon: 100.7501,
    zone: "Asia/Bangkok",
  },
  {
    code: "JFK",
    city: "New York",
    country: "United States",
    name: "John F. Kennedy International",
    lat: 40.6413,
    lon: -73.7781,
    zone: "America/New_York",
  },
];

export function airport(code: string): Airport | undefined {
  return AIRPORTS.find((item) => item.code === code.toUpperCase());
}

export function airportName(code: string): string {
  const item = airport(code);
  return item ? `${item.city} (${item.code})` : code;
}

export const DESTINATIONS = AIRPORTS.filter((item) => item.image);

export type Route = {
  id: string;
  code: string;
  from: string;
  to: string;
  depart: string;
  minutes: number;
  base: number;
  aircraft: string;
  layout: "a320neo" | "b7879" | "a350900";
  airline?: string;
  via?: string;
};

/** Published SkyLine network. Fares are per passenger, one way, USD. */
export const ROUTES: Route[] = [
  {
    id: "SL201",
    code: "SL 201",
    from: "KHI",
    to: "DXB",
    depart: "09:20",
    minutes: 135,
    base: 245,
    aircraft: "Airbus A320neo",
    layout: "a320neo",
  },
  {
    id: "SL203",
    code: "SL 203",
    from: "KHI",
    to: "DXB",
    depart: "18:40",
    minutes: 140,
    base: 219,
    aircraft: "Airbus A320neo",
    layout: "a320neo",
  },
  {
    id: "SL408",
    code: "SL 408",
    from: "LHE",
    to: "IST",
    depart: "14:05",
    minutes: 395,
    base: 389,
    aircraft: "Boeing 787-9",
    layout: "b7879",
  },
  {
    id: "SL512",
    code: "SL 512",
    from: "ISB",
    to: "LHR",
    depart: "22:15",
    minutes: 575,
    base: 612,
    aircraft: "Airbus A350-900",
    layout: "a350900",
  },
  {
    id: "SL418",
    code: "SL 418",
    from: "KHI",
    to: "IST",
    depart: "07:10",
    minutes: 330,
    base: 346,
    aircraft: "Boeing 787-9",
    layout: "b7879",
    via: "DXB",
  },
  {
    id: "SL620",
    code: "SL 620",
    from: "KHI",
    to: "MLE",
    depart: "10:35",
    minutes: 265,
    base: 318,
    aircraft: "Airbus A320neo",
    layout: "a320neo",
    via: "DXB",
  },
  {
    id: "SL705",
    code: "SL 705",
    from: "LHE",
    to: "DXB",
    depart: "12:25",
    minutes: 195,
    base: 268,
    aircraft: "Airbus A320neo",
    layout: "a320neo",
  },
  {
    id: "SL730",
    code: "SL 730",
    from: "ISB",
    to: "DXB",
    depart: "16:55",
    minutes: 205,
    base: 259,
    aircraft: "Airbus A320neo",
    layout: "a320neo",
  },
  {
    id: "SL804",
    code: "SL 804",
    from: "DXB",
    to: "KHI",
    depart: "13:15",
    minutes: 130,
    base: 239,
    aircraft: "Airbus A320neo",
    layout: "a320neo",
  },
  {
    id: "SL812",
    code: "SL 812",
    from: "DXB",
    to: "LHE",
    depart: "20:10",
    minutes: 195,
    base: 262,
    aircraft: "Airbus A320neo",
    layout: "a320neo",
  },
  {
    id: "SL902",
    code: "SL 902",
    from: "IST",
    to: "LHR",
    depart: "11:45",
    minutes: 245,
    base: 296,
    aircraft: "Boeing 787-9",
    layout: "b7879",
  },
  {
    id: "SL930",
    code: "SL 930",
    from: "LHR",
    to: "JFK",
    depart: "15:30",
    minutes: 465,
    base: 548,
    aircraft: "Airbus A350-900",
    layout: "a350900",
  },
  {
    id: "SL940",
    code: "SL 940",
    from: "LHR",
    to: "CDG",
    depart: "08:55",
    minutes: 80,
    base: 128,
    aircraft: "Airbus A320neo",
    layout: "a320neo",
  },
  {
    id: "SL950",
    code: "SL 950",
    from: "CDG",
    to: "GYD",
    depart: "09:40",
    minutes: 305,
    base: 334,
    aircraft: "Boeing 787-9",
    layout: "b7879",
  },
  {
    id: "SL960",
    code: "SL 960",
    from: "DXB",
    to: "BKK",
    depart: "23:05",
    minutes: 400,
    base: 428,
    aircraft: "Airbus A350-900",
    layout: "a350900",
  },
  {
    id: "SL970",
    code: "SL 970",
    from: "DXB",
    to: "SIN",
    depart: "02:40",
    minutes: 440,
    base: 458,
    aircraft: "Airbus A350-900",
    layout: "a350900",
  },
  {
    id: "CA310",
    code: "CA 310",
    airline: "Crescent Air",
    from: "KHI",
    to: "DXB",
    depart: "06:45",
    minutes: 130,
    base: 232,
    aircraft: "Airbus A320neo",
    layout: "a320neo",
  },
  {
    id: "CA318",
    code: "CA 318",
    airline: "Crescent Air",
    from: "DXB",
    to: "KHI",
    depart: "17:20",
    minutes: 135,
    base: 228,
    aircraft: "Airbus A320neo",
    layout: "a320neo",
  },
  {
    id: "SR512",
    code: "SR 512",
    airline: "Silk Route",
    from: "ISB",
    to: "IST",
    depart: "03:15",
    minutes: 355,
    base: 372,
    aircraft: "Boeing 787-9",
    layout: "b7879",
  },
  {
    id: "SR708",
    code: "SR 708",
    airline: "Silk Route",
    from: "LHE",
    to: "DXB",
    depart: "21:35",
    minutes: 200,
    base: 254,
    aircraft: "Airbus A320neo",
    layout: "a320neo",
  },
];
