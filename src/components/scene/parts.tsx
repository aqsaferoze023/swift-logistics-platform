"use client";

import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef, type ReactNode } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { ORANGE, seeded } from "./assets";

type V3 = [number, number, number];

export function Block({
  size,
  position,
  color = "#fbf9f8",
  radius = 0.08,
  roughness = 0.55,
  rotation,
  shadow = true,
}: {
  size: V3;
  position: V3;
  color?: string;
  radius?: number;
  roughness?: number;
  rotation?: V3;
  shadow?: boolean;
}) {
  const [w, h, d] = size;
  const geometry = useMemo(
    () => new RoundedBoxGeometry(w, h, d, 3, Math.min(radius, w / 2.01, h / 2.01, d / 2.01)),
    [w, h, d, radius],
  );
  return (
    <mesh geometry={geometry} position={position} rotation={rotation} castShadow={shadow} receiveShadow>
      <meshStandardMaterial color={color} roughness={roughness} />
    </mesh>
  );
}

export function Decal({
  map,
  size,
  position,
  rotation,
  unlit,
}: {
  unlit?: boolean;
  map: THREE.Texture;
  size: [number, number];
  position: V3;
  rotation?: V3;
}) {
  return (
    <mesh position={position} rotation={rotation}>
      <planeGeometry args={size} />
      {unlit ? (
        <meshBasicMaterial map={map} transparent depthWrite={false} polygonOffset polygonOffsetFactor={-2} />
      ) : (
        <meshStandardMaterial map={map} transparent roughness={0.7} depthWrite={false} polygonOffset polygonOffsetFactor={-2} />
      )}
    </mesh>
  );
}

const LEAF_COLORS = ["#4f6b2a", "#6d8a35", "#86a043", "#3f5a24", "#9aae55"];

export function Tree({ position, scale = 1, seed = 7 }: { position: V3; scale?: number; seed?: number }) {
  const leaves = useRef<THREE.InstancedMesh>(null);
  const crown = useRef<THREE.Group>(null);
  const COUNT = 430;

  useLayoutEffect(() => {
    const mesh = leaves.current!;
    const rand = seeded(seed);
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    for (let i = 0; i < COUNT; i++) {
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(2 * rand() - 1);
      const r = 0.45 + rand() * 0.55;
      dummy.position.set(
        Math.sin(phi) * Math.cos(theta) * 0.72 * r,
        Math.cos(phi) * 0.88 * r,
        Math.sin(phi) * Math.sin(theta) * 0.72 * r,
      );
      dummy.rotation.set(rand() * 3, rand() * 3, rand() * 3);
      dummy.scale.setScalar(0.07 + rand() * 0.075);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, color.set(LEAF_COLORS[Math.floor(rand() * LEAF_COLORS.length)]));
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [seed]);

  useFrame(({ clock }) => {
    if (!crown.current) return;
    const t = clock.elapsedTime + seed;
    crown.current.rotation.z = Math.sin(t * 1.1) * 0.035;
    crown.current.rotation.x = Math.sin(t * 0.8) * 0.025;
  });

  return (
    <group position={position} scale={scale}>
      <Block size={[1.35, 0.7, 1.35]} position={[0, 0.35, 0]} radius={0.06} />
      <Block size={[1.1, 0.08, 1.1]} position={[0, 0.71, 0]} color="#6b5138" radius={0.02} />
      <mesh position={[0, 1.15, 0]} castShadow>
        <cylinderGeometry args={[0.05, 0.09, 0.95, 8]} />
        <meshStandardMaterial color="#7a5a3c" />
      </mesh>
      <group ref={crown} position={[0, 1.2, 0]}>
        <instancedMesh ref={leaves} args={[undefined, undefined, COUNT]} position={[0, 0.9, 0]} castShadow>
          <icosahedronGeometry args={[1, 0]} />
          <meshStandardMaterial roughness={0.85} flatShading />
        </instancedMesh>
      </group>
      {[-0.35, 0.3].map((x) => (
        <mesh key={x} position={[x, 0.84, 0.28]} castShadow>
          <icosahedronGeometry args={[0.22, 1]} />
          <meshStandardMaterial color="#718c38" flatShading />
        </mesh>
      ))}
    </group>
  );
}

export function arrowShape() {
  const s = new THREE.Shape();
  s.moveTo(-0.34, 0.09);
  s.lineTo(0.04, 0.09);
  s.lineTo(0.04, 0.27);
  s.lineTo(0.36, 0);
  s.lineTo(0.04, -0.27);
  s.lineTo(0.04, -0.09);
  s.lineTo(-0.34, -0.09);
  s.closePath();
  return s;
}

export function FloatingArrow({ position, scale = 1, phase = 0 }: { position: V3; scale?: number; phase?: number }) {
  const ref = useRef<THREE.Group>(null);
  const shape = useMemo(arrowShape, []);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.elapsedTime * 2 + phase;
    ref.current.position.set(position[0], position[1] + Math.sin(t) * 0.09, position[2] - Math.sin(t * 0.5) * 0.14);
  });
  return (
    <group ref={ref} position={position} scale={scale}>
      <mesh rotation={[0, Math.PI / 2, 0]}>
        <extrudeGeometry args={[shape, { depth: 0.08, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025 }]} />
        <meshBasicMaterial attach="material-0" color="#ffb066" />
        <meshBasicMaterial attach="material-1" color={ORANGE} />
      </mesh>
      <pointLight color={ORANGE} intensity={1.6} distance={2} position={[0.35, 0, 0]} />
    </group>
  );
}

export function Floating({ children, amplitude = 0.05, phase = 0 }: { children: ReactNode; amplitude?: number; phase?: number }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (ref.current) ref.current.position.y = Math.sin(clock.elapsedTime * 1.4 + phase) * amplitude;
  });
  return <group ref={ref}>{children}</group>;
}
