"use client";

import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { ORANGE, vanDecal } from "./assets";
import { Block, Decal } from "./parts";

const START = -0.6;
const END = 15.5;
const INITIAL = 5.6;
const WHEEL_RADIUS = 0.33;

function profile(points: [number, number][]) {
  const s = new THREE.Shape();
  s.moveTo(...points[0]);
  points.slice(1).forEach((p) => s.lineTo(...p));
  s.closePath();
  return s;
}

export function Van({ onSelect }: { onSelect: () => void }) {
  const root = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const wheels = useRef<(THREE.Group | null)[]>([]);
  const travelled = useRef(INITIAL - START);
  const [hover, setHover] = useState(false);
  const decal = useMemo(vanDecal, []);

  const cab = useMemo(
    () =>
      profile([
        [0.55, 0.36],
        [1.72, 0.36],
        [1.77, 0.82],
        [1.56, 1.02],
        [1.2, 1.74],
        [1.02, 1.84],
        [0.55, 1.84],
      ]),
    [],
  );
  const sideWindow = useMemo(
    () =>
      profile([
        [0.7, 1.12],
        [1.42, 1.12],
        [1.13, 1.66],
        [0.7, 1.66],
      ]),
    [],
  );

  useFrame(({ clock }, delta) => {
    if (!root.current || !body.current) return;
    const step = Math.min(delta, 0.05) * (hover ? 0.35 : 1.15);
    travelled.current = (travelled.current + step) % (END - START);
    // Subtle scroll parallax: the van pulls ahead as the page scrolls.
    const parallax = Math.min(window.scrollY, 700) * 0.0032;
    const x = START + ((travelled.current + parallax) % (END - START));
    root.current.position.x = x;
    root.current.scale.setScalar(THREE.MathUtils.smoothstep(x, START, START + 1.4) * (hover ? 1.04 : 1));
    const t = clock.elapsedTime;
    body.current.position.y = Math.sin(t * 9) * 0.011 + Math.sin(t * 3.7) * 0.012;
    body.current.rotation.z = Math.sin(t * 2.9) * 0.004;
    wheels.current.forEach((w) => w && (w.rotation.z = -(travelled.current + parallax) / WHEEL_RADIUS));
  });

  const over = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    setHover(true);
    document.body.style.cursor = "pointer";
  };
  const out = () => {
    setHover(false);
    document.body.style.cursor = "";
  };

  return (
    <group
      ref={root}
      position={[INITIAL, 0.1, 2.8]}
      onPointerOver={over}
      onPointerOut={out}
      onClick={(e) => {
        e.stopPropagation();
        out();
        onSelect();
      }}
    >
      <group ref={body}>
        {/* cargo body */}
        <Block size={[2.3, 1.72, 1.42]} position={[-0.58, 1.3, 0]} radius={0.16} roughness={0.35} color="#ffffff" />
        {/* cab */}
        <mesh position={[0, 0, -0.66]} castShadow receiveShadow>
          <extrudeGeometry args={[cab, { depth: 1.32, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 3 }]} />
          <meshStandardMaterial color="#ffffff" roughness={0.35} />
        </mesh>
        {[0.718, -0.723].map((z) => (
          <mesh key={z} position={[0, 0, z]}>
            <shapeGeometry args={[sideWindow]} />
            <meshStandardMaterial color="#1c2023" roughness={0.12} metalness={0.5} side={THREE.DoubleSide} />
          </mesh>
        ))}
        {/* windshield, laid on the sloped face of the cab */}
        <mesh position={[1.432, 1.4, 0]} rotation={[0, 0, 0.465]}>
          <boxGeometry args={[0.03, 0.66, 1.2]} />
          <meshStandardMaterial color="#1c2023" roughness={0.08} metalness={0.6} />
        </mesh>
        {/* bumpers, grille, lights */}
        <Block size={[0.14, 0.24, 1.46]} position={[1.77, 0.46, 0]} color="#2b2a2b" radius={0.05} />
        <Block size={[0.12, 0.24, 1.4]} position={[-1.74, 0.5, 0]} color="#2b2a2b" radius={0.04} />
        <Block size={[2.9, 0.16, 1.36]} position={[0, 0.38, 0]} color="#3a3839" radius={0.04} />
        {[-0.5, 0.5].map((z) => (
          <mesh key={z} position={[1.815, 0.74, z]}>
            <boxGeometry args={[0.04, 0.13, 0.25]} />
            <meshStandardMaterial color="#fff6df" emissive="#ffd9a0" emissiveIntensity={1.4} />
          </mesh>
        ))}
        {[-0.56, 0.56].map((z) => (
          <mesh key={z} position={[-1.735, 1.0, z]}>
            <boxGeometry args={[0.03, 0.3, 0.12]} />
            <meshStandardMaterial color={ORANGE} emissive={ORANGE} emissiveIntensity={0.6} />
          </mesh>
        ))}
        <Block size={[0.1, 0.18, 0.12]} position={[1.33, 1.14, 0.8]} color="#222" radius={0.03} />
        <Decal map={decal} size={[2.04, 1.02]} position={[-0.56, 1.3, 0.722]} />
        <Decal map={decal} size={[2.04, 1.02]} position={[-0.56, 1.3, -0.722]} rotation={[0, Math.PI, 0]} />
      </group>
      {[
        [-1.12, 0.66],
        [1.12, 0.66],
        [-1.12, -0.66],
        [1.12, -0.66],
      ].map(([x, z], i) => (
        <group key={i} position={[x, WHEEL_RADIUS, z]} ref={(el) => void (wheels.current[i] = el)}>
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[WHEEL_RADIUS, WHEEL_RADIUS, 0.24, 28]} />
            <meshStandardMaterial color="#1b1a1b" roughness={0.8} />
          </mesh>
          <group position={[0, 0, z > 0 ? 0.13 : -0.13]}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.19, 0.19, 0.02, 24]} />
              <meshStandardMaterial color="#d4d2d2" metalness={0.5} roughness={0.35} />
            </mesh>
            {[0, Math.PI / 3, -Math.PI / 3].map((a) => (
              <mesh key={a} rotation={[0, 0, a]} position={[0, 0, z > 0 ? 0.016 : -0.016]}>
                <boxGeometry args={[0.32, 0.045, 0.01]} />
                <meshStandardMaterial color="#5d595a" />
              </mesh>
            ))}
          </group>
        </group>
      ))}
    </group>
  );
}
