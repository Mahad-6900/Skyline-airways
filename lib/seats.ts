export type LayoutKey = "a320neo" | "b7879" | "a350900";

export type CabinName = "Business" | "Premium economy" | "Economy";

export type SeatPosition = "Window" | "Middle" | "Aisle";

export type Seat = {
  id: string;
  row: number;
  col: string;
  cabin: CabinName;
  position: SeatPosition;
  extra: number;
  occupied: boolean;
  legroom: boolean;
  exitRow: boolean;
};

export type CabinSection = {
  cabin: CabinName;
  fromRow: number;
  toRow: number;
  groups: string[][];
  extra: number;
  legroomRows: number[];
  exitRows: number[];
};

export type AircraftLayout = {
  key: LayoutKey;
  name: string;
  sections: CabinSection[];
};

const ECONOMY_33 = [
  ["A", "B", "C"],
  ["D", "E", "F"],
  ["H", "J", "K"],
];

export const LAYOUTS: Record<LayoutKey, AircraftLayout> = {
  a320neo: {
    key: "a320neo",
    name: "Airbus A320neo",
    sections: [
      {
        cabin: "Business",
        fromRow: 1,
        toRow: 4,
        groups: [
          ["A", "C"],
          ["D", "F"],
        ],
        extra: 300,
        legroomRows: [],
        exitRows: [],
      },
      {
        cabin: "Economy",
        fromRow: 5,
        toRow: 30,
        groups: [
          ["A", "B", "C"],
          ["D", "E", "F"],
        ],
        extra: 0,
        legroomRows: [12],
        exitRows: [12, 13],
      },
    ],
  },
  b7879: {
    key: "b7879",
    name: "Boeing 787-9",
    sections: [
      {
        cabin: "Business",
        fromRow: 1,
        toRow: 6,
        groups: [["A"], ["D", "G"], ["K"]],
        extra: 520,
        legroomRows: [],
        exitRows: [],
      },
      {
        cabin: "Premium economy",
        fromRow: 7,
        toRow: 10,
        groups: ECONOMY_33,
        extra: 180,
        legroomRows: [],
        exitRows: [],
      },
      {
        cabin: "Economy",
        fromRow: 11,
        toRow: 38,
        groups: ECONOMY_33,
        extra: 0,
        legroomRows: [32],
        exitRows: [32, 33],
      },
    ],
  },
  a350900: {
    key: "a350900",
    name: "Airbus A350-900",
    sections: [
      {
        cabin: "Business",
        fromRow: 1,
        toRow: 7,
        groups: [["A"], ["D", "G"], ["K"]],
        extra: 560,
        legroomRows: [],
        exitRows: [],
      },
      {
        cabin: "Premium economy",
        fromRow: 8,
        toRow: 11,
        groups: ECONOMY_33,
        extra: 200,
        legroomRows: [],
        exitRows: [],
      },
      {
        cabin: "Economy",
        fromRow: 12,
        toRow: 40,
        groups: ECONOMY_33,
        extra: 0,
        legroomRows: [30],
        exitRows: [30, 31],
      },
    ],
  },
};

function positionOf(
  groupIndex: number,
  groupCount: number,
  seatIndex: number,
  groupLength: number,
): SeatPosition {
  const first = groupIndex === 0;
  const last = groupIndex === groupCount - 1;
  if (first && seatIndex === 0) return "Window";
  if (last && seatIndex === groupLength - 1) return "Window";
  if (groupCount === 1) return "Aisle";
  if (seatIndex === 0 || seatIndex === groupLength - 1) return "Aisle";
  return "Middle";
}

function hash(value: string): number {
  let h = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) % 1000;
}

function occupancyRate(cabin: CabinName): number {
  if (cabin === "Business") return 180;
  if (cabin === "Premium economy") return 150;
  return 240;
}

export function buildSeats(flightId: string, layoutKey: LayoutKey): Seat[] {
  const layout = LAYOUTS[layoutKey] ?? LAYOUTS.a320neo;
  const seats: Seat[] = [];

  for (const section of layout.sections) {
    const groupCount = section.groups.length;

    for (let row = section.fromRow; row <= section.toRow; row += 1) {
      const legroom = section.legroomRows.includes(row);
      const exitRow = section.exitRows.includes(row);

      section.groups.forEach((group, groupIndex) => {
        group.forEach((col, seatIndex) => {
          const id = `${row}${col}`;
          const extra =
            section.extra + (legroom ? 65 : exitRow ? 25 : 0);

          seats.push({
            id,
            row,
            col,
            cabin: section.cabin,
            position: positionOf(
              groupIndex,
              groupCount,
              seatIndex,
              group.length,
            ),
            extra,
            occupied:
              hash(`${flightId}:${id}`) < occupancyRate(section.cabin),
            legroom,
            exitRow,
          });
        });
      });
    }
  }

  return seats;
}

export function seatClassLabel(seat: Seat): string {
  if (seat.cabin === "Business") return "Business class";
  if (seat.cabin === "Premium economy") return "Premium economy";
  if (seat.legroom) return "Economy · extra legroom";
  if (seat.exitRow) return "Economy · exit row";
  return "Economy class";
}

export function seatNote(seat: Seat): string {
  const parts: string[] = [seat.position];
  if (seat.legroom) parts.push("extra legroom");
  else if (seat.exitRow) parts.push("exit row");
  if (seat.extra > 0) parts.push(`+$${seat.extra}`);
  return parts.join(" · ");
}

export function freeSeatCount(seats: Seat[]): number {
  return seats.filter((seat) => !seat.occupied).length;
}
