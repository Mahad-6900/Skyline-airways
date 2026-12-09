import Link from "next/link";

export function SkyLineMark({
  light = false,
  size = 40,
}: {
  light?: boolean;
  size?: number;
}) {
  const id = light ? "skyline-globe-light" : "skyline-globe-dark";
  const globeStroke = light ? `url(#${id}-globe)` : "#0B2D50";

  return (
    <svg
      viewBox="0 0 48 48"
      width={size}
      height={size}
      role="img"
      aria-label="SkyLine Airways globe emblem"
      className="shrink-0"
    >
      <defs>
        <linearGradient id={`${id}-globe`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="55%" stopColor="#9BEBFF" />
          <stop offset="100%" stopColor="#08BDF2" />
        </linearGradient>
        <linearGradient id={`${id}-cyan`} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0%" stopColor="#08BDF2" />
          <stop offset="100%" stopColor="#00D4FF" />
        </linearGradient>
      </defs>

      {/* globe body */}
      <circle
        cx="23"
        cy="25.5"
        r="12.4"
        fill={light ? "rgba(0,212,255,0.08)" : "rgba(8,189,242,0.08)"}
        stroke={globeStroke}
        strokeWidth="1.5"
      />

      {/* parallels */}
      <ellipse
        cx="23"
        cy="25.5"
        rx="12.4"
        ry="4.3"
        fill="none"
        stroke={globeStroke}
        strokeWidth="1"
        opacity="0.55"
      />
      <path
        d="M11.2 21.4h23.6M11.2 29.6h23.6"
        stroke={globeStroke}
        strokeWidth="1"
        opacity="0.4"
      />

      {/* meridians */}
      <ellipse
        cx="23"
        cy="25.5"
        rx="5.6"
        ry="12.4"
        fill="none"
        stroke={globeStroke}
        strokeWidth="1"
        opacity="0.7"
      />
      <path
        d="M23 13.1v24.8"
        stroke={globeStroke}
        strokeWidth="1"
        opacity="0.35"
      />

      {/* orbit and flight path */}
      <path
        d="M5.8 29.6C8 15.8 24.4 6.6 39 13.4c4.8 2.2 6.3 5.6 4.2 8.4"
        fill="none"
        stroke={`url(#${id}-cyan)`}
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeDasharray="2.4 3.2"
        opacity="0.9"
      />

      {/* passenger airplane on the orbit */}
      <g transform="translate(39.6 13.6) rotate(66)">
        <path
          d="M0 -6.4 1.6 -.9 7.6 .9V2.4L1.6 1.9V5.5L3.9 6.8V8L0 7.2-3.9 8V6.8L-1.6 5.5V1.9L-7.6 2.4V.9L-1.6-.9Z"
          fill={light ? "#FFFFFF" : "#0B2D50"}
        />
        <circle cx="0" cy="9.4" r="1.1" fill="#D5AA55" />
      </g>

      {/* gold accent spark */}
      <path
        d="m35.4 33.8.7 1.6 1.6.7-1.6.7-.7 1.6-.7-1.6-1.6-.7 1.6-.7.7-1.6Z"
        fill="#D5AA55"
        opacity="0.9"
      />
    </svg>
  );
}

export default function Logo({
  light = false,
  compact = false,
}: {
  light?: boolean;
  compact?: boolean;
}) {
  return (
    <Link
      href="/"
      className="group flex items-center gap-3"
      aria-label="SkyLine Airways home"
    >
      <span className="transition duration-300 group-hover:-translate-y-0.5 group-hover:scale-[1.04]">
        <SkyLineMark light={light} size={40} />
      </span>
      <span className="leading-none">
        <span
          className={`block font-display text-[19px] tracking-[0.08em] ${
            light ? "text-ivory" : "text-ink"
          }`}
        >
          SKYLINE
        </span>
        {!compact && (
          <span className="mt-1 flex items-center gap-1.5">
            <span className="h-px w-3 bg-gold/80" />
            <span
              className={`text-[8px] uppercase tracking-[0.36em] ${
                light ? "text-ivory/60" : "text-ink/45"
              }`}
            >
              Airways
            </span>
          </span>
        )}
      </span>
    </Link>
  );
}
