"use client";

import { useMemo, useRef, useState } from "react";
import { useGLTF } from "@react-three/drei";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import type { LayoutKey } from "@/lib/seats";

const SOURCES: Record<LayoutKey, string> = {
  a320neo: "/models/A320_nologo.glb",
  b7879: "/models/B787_nologo.glb",
  a350900: "/models/A350_nologo.glb",
};

const YAW: Record<LayoutKey, number> = {
  a320neo: Math.PI,
  b7879: Math.PI,
  a350900: Math.PI,
};

export default function AirplaneModel({
  layout,
  onSelect,
}: {
  layout: LayoutKey;
  onSelect: () => void;
}) {
  const { scene } = useGLTF(SOURCES[layout]);
  const viewport = useThree((state) => state.viewport);
  const group = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);

  const model = useMemo(() => {
    const clone = scene.clone(true);

    clone.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      const material = mesh.material as THREE.MeshStandardMaterial;
      if (material && "envMapIntensity" in material) {
        material.envMapIntensity = 1.15;
        material.needsUpdate = true;
      }
    });

    const box = new THREE.Box3().setFromObject(clone);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const target = Math.min(11.8, viewport.width * 0.82);
    const scale = target / Math.max(size.x, size.z, 0.001);
    clone.position.set(-center.x, -center.y, -center.z);

    return { clone, scale };
  }, [scene, viewport.width]);

  useFrame((state, delta) => {
    if (!group.current) return;
    const time = state.clock.elapsedTime;
    group.current.position.y = Math.sin(time * 0.55) * 0.1;
    group.current.rotation.z = Math.sin(time * 0.4) * 0.01;
    const target = hovered ? 1.025 : 1;
    const next = THREE.MathUtils.damp(group.current.scale.x, target, 6, delta);
    group.current.scale.setScalar(next);
  });

  function handleOver(event: ThreeEvent<PointerEvent>) {
    event.stopPropagation();
    setHovered(true);
    document.body.style.cursor = "pointer";
  }

  function handleOut() {
    setHovered(false);
    document.body.style.cursor = "auto";
  }

  return (
    <group
      ref={group}
      onPointerOver={handleOver}
      onPointerOut={handleOut}
      onClick={(event) => {
        event.stopPropagation();
        onSelect();
      }}
    >
      <group rotation={[0, YAW[layout], 0]} scale={model.scale}>
        <primitive object={model.clone} />
      </group>
    </group>
  );
}

useGLTF.preload(SOURCES.a320neo);
useGLTF.preload(SOURCES.b7879);
useGLTF.preload(SOURCES.a350900);
