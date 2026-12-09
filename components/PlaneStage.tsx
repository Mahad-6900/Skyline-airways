"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import type { LayoutKey } from "@/lib/seats";
import AirplaneModel from "./AirplaneModel";

type CloudPuff = {
  x: number;
  y: number;
  z: number;
  scale: number;
  speed: number;
  puffs: Array<[number, number, number, number]>;
};

function useClouds(): CloudPuff[] {
  return useMemo(() => {
    const seed = (index: number, salt: number) => {
      const value = Math.sin(index * 12.9898 + salt * 78.233) * 43758.5453;
      return value - Math.floor(value);
    };

    return Array.from({ length: 11 }, (_, index) => ({
      x: -48 + seed(index, 1) * 96,
      y: 0.5 + seed(index, 2) * 9,
      z: -42 - seed(index, 3) * 26,
      scale: 2.1 + seed(index, 4) * 3.6,
      speed: 0.32 + seed(index, 5) * 0.55,
      puffs: [
        [0, 0, 0, 1],
        [0.8, 0.12, 0.1, 0.72],
        [-0.85, 0.05, -0.05, 0.68],
        [0.25, 0.36, 0.2, 0.55],
        [-0.3, -0.14, 0.35, 0.6],
      ],
    }));
  }, []);
}

function CloudBank() {
  const group = useRef<THREE.Group>(null);
  const clusters = useClouds();

  const material = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#ffffff",
        roughness: 1,
        metalness: 0,
        transparent: true,
        opacity: 0.92,
        envMapIntensity: 0.4,
      }),
    [],
  );

  useFrame((_, delta) => {
    if (!group.current) return;
    group.current.children.forEach((child) => {
      child.position.x += delta * (child.userData.speed as number);
      if (child.position.x > 52) child.position.x = -52;
    });
  });

  return (
    <group ref={group}>
      {clusters.map((cloud, index) => (
        <group
          key={index}
          position={[cloud.x, cloud.y, cloud.z]}
          userData={{ speed: cloud.speed }}
          scale={cloud.scale}
        >
          {cloud.puffs.map((puff, puffIndex) => (
            <mesh
              key={puffIndex}
              position={[puff[0], puff[1], puff[2]]}
              scale={puff[3]}
              material={material}
            >
              <sphereGeometry args={[1, 14, 12]} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

function Stage({
  layout,
  onEnter,
  onAutoRotateOff,
}: {
  layout: LayoutKey;
  onEnter: () => void;
  onAutoRotateOff: () => void;
}) {
  return (
    <>
      <fog attach="fog" args={["#cfe6f4", 34, 96]} />

      <ambientLight intensity={0.55} />
      <hemisphereLight args={["#eaf7ff", "#c9b79b", 0.65]} />
      <directionalLight
        position={[9, 12, 7]}
        intensity={2.6}
        color="#fff3df"
        castShadow={false}
      />
      <directionalLight
        position={[-10, -3, -8]}
        intensity={0.55}
        color="#bfe3ff"
      />

      <Environment resolution={128} frames={1}>
        <Lightformer
          form="rect"
          intensity={4}
          position={[0, 8, -12]}
          scale={[24, 8, 1]}
        />
        <Lightformer
          form="rect"
          intensity={2.4}
          position={[8, 2, 8]}
          scale={[10, 6, 1]}
        />
        <Lightformer form="ring" intensity={2} position={[-8, 4, 6]} scale={6} />
      </Environment>

      <CloudBank />

      <Suspense fallback={null}>
        <AirplaneModel layout={layout} onSelect={onEnter} />
      </Suspense>

      <OrbitControls
        makeDefault
        enablePan={false}
        enableZoom
        minDistance={11}
        maxDistance={26}
        minPolarAngle={Math.PI / 2 - 0.6}
        maxPolarAngle={Math.PI / 2 + 0.16}
        target={[0, 0.1, 0]}
        autoRotate
        autoRotateSpeed={0.7}
        onStart={onAutoRotateOff}
      />
    </>
  );
}

export default function PlaneStage({
  layout,
  aircraft,
  weather,
  onEnter,
}: {
  layout: LayoutKey;
  aircraft: string;
  weather: string;
  onEnter: () => void;
}) {
  const [autoRotate, setAutoRotate] = useState(true);
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = stageRef.current;
    if (!element) return;

    let start: { x: number; y: number } | null = null;

    const handleDown = (event: PointerEvent) => {
      start = { x: event.clientX, y: event.clientY };
    };

    const handleClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && target.closest("button")) return;
      if (!start) return;
      const distance = Math.hypot(
        event.clientX - start.x,
        event.clientY - start.y,
      );
      start = null;
      if (distance < 8) onEnter();
    };

    element.addEventListener("pointerdown", handleDown, true);
    element.addEventListener("click", handleClick, true);

    return () => {
      element.removeEventListener("pointerdown", handleDown, true);
      element.removeEventListener("click", handleClick, true);
    };
  }, [onEnter]);

  return (
    <div className="relative overflow-hidden rounded-[32px] border border-white/70 bg-[linear-gradient(180deg,#7fbde4_0%,#aed7ee_42%,#dcecf7_72%,#eef6fc_100%)] shadow-[0_36px_90px_-46px_rgba(10,27,51,0.65)]">
      <div
        ref={stageRef}
        className="h-[340px] w-full touch-pan-y sm:h-[440px] lg:h-[520px]"
      >
        <Canvas
          dpr={[1, 1.75]}
          camera={{ position: [10, 3, 13], fov: 32, near: 0.1, far: 200 }}
          gl={{ antialias: true, alpha: true, preserveDrawingBuffer: false }}
          onCreated={({ gl }) => {
            gl.toneMappingExposure = 1.12;
          }}
        >
          <Stage
            layout={layout}
            onEnter={onEnter}
            onAutoRotateOff={() => setAutoRotate(false)}
          />
        </Canvas>
      </div>

      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-3 p-4 sm:p-5">
        <div className="rounded-2xl border border-white/60 bg-white/70 px-3 py-2 backdrop-blur-md">
          <p className="text-[10px] uppercase tracking-[0.24em] text-ink/50">
            Aircraft
          </p>
          <p className="text-sm font-semibold text-ink">{aircraft}</p>
        </div>
        <div className="flex items-center gap-2 rounded-full border border-white/60 bg-white/70 px-3 py-1.5 text-[11px] text-ink/70 backdrop-blur-md">
          <span className="h-1.5 w-1.5 rounded-full bg-brand" />
          {weather}
        </div>
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center gap-2 p-4 sm:p-6">
        <span className="rounded-full border border-white/60 bg-white/75 px-3 py-1 text-[11px] text-ink/60 backdrop-blur-md">
          {autoRotate
            ? "Drag to look around · slow auto orbit"
            : "360° view · drag to look around"}
        </span>
      </div>

      <div className="absolute bottom-4 right-4 hidden sm:block">
        <button
          type="button"
          onClick={onEnter}
          className="group flex items-center gap-2 rounded-full bg-ink px-4 py-2.5 text-xs font-semibold text-ivory shadow-lg shadow-ink/25 transition hover:-translate-y-0.5 hover:bg-brand"
        >
          Enter the cabin
          <span className="transition group-hover:translate-x-0.5">→</span>
        </button>
      </div>
    </div>
  );
}
