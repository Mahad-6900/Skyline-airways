"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useState } from "react";

const PlaneStage = dynamic(() => import("@/components/PlaneStage"), {
  ssr: false,
  loading: () => (
    <div className="grid h-[320px] w-full place-items-center rounded-3xl border border-white/15 bg-[#071B35] sm:h-[380px]">
      <span className="text-xs text-ivory/50">Preparing the aircraft…</span>
    </div>
  ),
});

export default function ExperienceTeaser() {
  const router = useRouter();
  const [lift, setLift] = useState(false);

  return (
    <div
      className={`transition duration-700 ${lift ? "-translate-y-1" : ""}`}
      onMouseEnter={() => setLift(true)}
      onMouseLeave={() => setLift(false)}
    >
      <PlaneStage
        layout="a350900"
        aircraft="Airbus A350-900"
        weather="Clear · 24°C"
        onEnter={() => router.push("/experience")}
      />
    </div>
  );
}
