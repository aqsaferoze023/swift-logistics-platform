"use client";

import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import {
  BELT_LENGTH,
  beltPoint,
  beltTexture,
  canvasTexture,
  cardboardTexture,
  ORANGE,
  rail,
  ribbon,
  textTexture,
  wordmark,
} from "./assets";
import { arrowShape, Block, Decal, FloatingArrow, Floating, Tree } from "./parts";
import { Van } from "./Van";

/** Frames the isometric camera so the machine sits where the reference design places it. */
function CameraRig() {
  const { camera, size } = useThree();
  useLayoutEffect(() => {
    const cam = camera as THREE.OrthographicCamera;
    const { width: w, height: h } = size;
    const wide = w >= 1024;
    const target = wide ? new THREE.Vector3(-1.5, 1, 0) : new THREE.Vector3(1.2, 1.35, 0.4);
    const [ax, ay] = wide ? [w > 1300 ? 0.595 : 0.565, 0.475] : [0.48, 0.5];
    cam.position.set(target.x + 24.5, target.y + 20, target.z + 24.5);
    cam.lookAt(target);
    cam.zoom = wide ? Math.min((w / 1200) * 68, h * 0.082) : Math.min(w / 12.6, h / 8.4);
    cam.setViewOffset(w, h, w * (0.5 - ax), h * (0.5 - ay), w, h);
    cam.updateProjectionMatrix();
  }, [camera, size]);
  return null;
}

function Entrance({ children }: { children: React.ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  const progress = useRef(0);
  useFrame((_, delta) => {
    if (!ref.current || progress.current >= 1) return;
    progress.current = Math.min(1, progress.current + Math.min(delta, 0.05) / 1.4);
    ref.current.position.y = -1.2 * Math.pow(1 - progress.current, 3);
  });
  return (
    <group ref={ref} position={[0, -1.2, 0]}>
      {children}
    </group>
  );
}

function Conveyor() {
  const texture = useMemo(beltTexture, []);
  const g = useMemo(
    () => ({
      base: ribbon(1.6, 0.14),
      belt: ribbon(1.18, 0.36),
      front: rail(0.69, 0.34, 0.09),
      back: rail(-0.69, 0.34, 0.09),
      glow: rail(0.82, 0.22, 0.032),
    }),
    [],
  );
  useFrame((_, delta) => {
    texture.offset.x -= Math.min(delta, 0.05) * 0.95 * 3.2;
  });
  return (
    <group>
      <mesh geometry={g.base} receiveShadow>
        <meshStandardMaterial color="#e9e3e1" side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={g.belt} receiveShadow>
        <meshStandardMaterial map={texture} roughness={0.75} side={THREE.DoubleSide} />
      </mesh>
      {[g.front, g.back].map((geo, i) => (
        <mesh key={i} geometry={geo} castShadow receiveShadow>
          <meshStandardMaterial color="#f4f0ee" roughness={0.3} />
        </mesh>
      ))}
      <mesh geometry={g.glow}>
        <meshStandardMaterial color={ORANGE} emissive={ORANGE} emissiveIntensity={0.9} />
      </mesh>
    </group>
  );
}

const BOXES = [
  { start: 0.9, size: 0.66, spin: 0.1 },
  { start: 3.3, size: 0.8, spin: -0.12 },
  { start: 6.55, size: 0.92, spin: 0.08 },
  { start: 8.75, size: 0.66, spin: -0.2 },
  { start: 12.6, size: 0.74, spin: 0.16 },
  { start: 17.0, size: 0.98, spin: -0.06 },
  { start: 21.3, size: 0.72, spin: 0.14 },
];

function Parcels({ onSelect }: { onSelect: () => void }) {
  const refs = useRef<(THREE.Mesh | null)[]>([]);
  const time = useRef(0);
  const assets = useMemo(
    () =>
      BOXES.map((b, i) => ({
        geometry: new RoundedBoxGeometry(b.size, b.size * 0.84, b.size, 2, 0.035),
        map: cardboardTexture(i + 1),
      })),
    [],
  );

  useFrame((_, delta) => {
    time.current += Math.min(delta, 0.05) * 0.95;
    BOXES.forEach((b, i) => {
      const mesh = refs.current[i];
      if (!mesh) return;
      const d = (b.start + time.current) % BELT_LENGTH;
      const p = beltPoint(d);
      mesh.position.set(p.x, 0.37 + b.size * 0.42 + Math.abs(Math.sin(d * 7)) * 0.012, p.z);
      mesh.rotation.set(0, p.angle + b.spin + Math.sin(d * 2.2) * 0.035, Math.sin(d * 5) * 0.008);
      mesh.scale.setScalar(THREE.MathUtils.smoothstep(d, 0, 1));
    });
  });

  return (
    <group>
      {BOXES.map((b, i) => (
        <mesh
          key={i}
          ref={(el) => void (refs.current[i] = el)}
          geometry={assets[i].geometry}
          castShadow
          receiveShadow
          onPointerOver={(e: ThreeEvent<PointerEvent>) => {
            e.stopPropagation();
            document.body.style.cursor = "pointer";
          }}
          onPointerOut={() => void (document.body.style.cursor = "")}
          onClick={(e) => {
            e.stopPropagation();
            document.body.style.cursor = "";
            onSelect();
          }}
        >
          <meshStandardMaterial map={assets[i].map} roughness={0.85} />
        </mesh>
      ))}
    </group>
  );
}

/** The sorting machine: a rounded white housing with an open, orange-lined tunnel. */
function Machine() {
  const face = useMemo(() => {
    const shape = new THREE.Shape();
    const [l, r, h, c] = [-3.2, 1, 3.8, 0.32];
    shape.moveTo(l, 0);
    shape.lineTo(-2.6, 0);
    shape.lineTo(-2.6, 2.05);
    shape.quadraticCurveTo(-2.6, 2.4, -2.25, 2.4);
    shape.lineTo(-0.75, 2.4);
    shape.quadraticCurveTo(-0.4, 2.4, -0.4, 2.05);
    shape.lineTo(-0.4, 0);
    shape.lineTo(r, 0);
    shape.lineTo(r, h - c);
    shape.quadraticCurveTo(r, h, r - c, h);
    shape.lineTo(l + c, h);
    shape.quadraticCurveTo(l, h, l, h - c);
    shape.closePath();
    return shape;
  }, []);
  const logo = useMemo(() => canvasTexture(512, 192, (ctx) => wordmark(ctx, 20, 142, 170)), []);
  const moves = useMemo(() => textTexture(["Moves", "What", "Matters"], "#8b8586", 92), []);

  return (
    <group>
      <mesh position={[0, 0, -0.42]} castShadow receiveShadow>
        <extrudeGeometry args={[face, { depth: 0.36, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 4, curveSegments: 16 }]} />
        <meshStandardMaterial color="#fcfafa" roughness={0.42} />
      </mesh>
      {/* housing behind the face, leaving a passage for the conveyor */}
      <Block size={[0.3, 3.82, 0.62]} position={[-3.07, 1.91, -0.66]} />
      <Block size={[0.3, 3.82, 0.95]} position={[-3.07, 1.91, -2.53]} />
      <Block size={[0.3, 2.3, 1.2]} position={[-3.07, 2.65, -1.5]} />
      <Block size={[1.45, 3.82, 2.66]} position={[0.33, 1.91, -1.67]} radius={0.16} />
      <Block size={[4.14, 1.4, 2.66]} position={[-1.08, 3.13, -1.67]} radius={0.16} />
      <Block size={[2.8, 3.82, 0.6]} position={[-1.7, 1.91, -2.7]} />
      {/* roof channel */}
      <Block size={[0.95, 0.05, 1.9]} position={[0.12, 3.85, -1.55]} color="#b9b1b0" radius={0.02} />
      <Block size={[0.12, 0.18, 2.1]} position={[-0.42, 3.9, -1.55]} />
      <Block size={[0.12, 0.18, 2.1]} position={[0.66, 3.9, -1.55]} />
      {/* orange tunnel lining */}
      <Block size={[0.08, 2.4, 1.2]} position={[-2.66, 1.2, -0.95]} color={ORANGE} shadow={false} />
      <Block size={[0.08, 2.4, 1.9]} position={[-0.37, 1.2, -1.3]} color={ORANGE} shadow={false} />
      <Block size={[2.25, 2.4, 0.08]} position={[-1.5, 1.2, -2.36]} color={ORANGE} shadow={false} />
      {Array.from({ length: 9 }, (_, i) => (
        <Block key={i} size={[0.07, 2.3, 0.06]} position={[-2.45 + i * 0.24, 1.2, -2.3]} color="#d9590c" shadow={false} />
      ))}
      <pointLight position={[-1.5, 2.05, -0.8]} color="#ff9a4a" intensity={5} distance={3.6} />
      <Decal map={logo} size={[2.7, 1.01]} position={[-1.45, 3.05, 0.005]} />
      <Decal map={moves} size={[2.2, 1.65]} position={[1.07, 1.95, -1.45]} rotation={[0, Math.PI / 2, 0]} />
    </group>
  );
}

function OrangeWall() {
  const words = useMemo(() => textTexture(["Packages", "People", "Possibilities"], "#ffffff", 72, "#ffffff"), []);
  return (
    <group position={[0.1, 0, -4.6]}>
      <Block size={[0.7, 4.9, 2.9]} position={[0, 2.45, 0]} color="#ea6412" radius={0.14} />
      {Array.from({ length: 17 }, (_, i) => (
        <Block key={i} size={[0.07, 4.65, 0.085]} position={[0.37, 2.42, -1.28 + i * 0.16]} color="#f57a27" radius={0.02} shadow={false} />
      ))}
      <Decal unlit map={words} size={[2.5, 1.88]} position={[0.42, 3.4, -0.02]} rotation={[0, Math.PI / 2, 0]} />
    </group>
  );
}

const SIGNS = ["Faster", "Safer", "Closer"];

function Signpost() {
  const board = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-0.82, -0.26);
    s.lineTo(0.64, -0.26);
    s.lineTo(0.95, 0);
    s.lineTo(0.64, 0.26);
    s.lineTo(-0.82, 0.26);
    s.closePath();
    return s;
  }, []);
  const labels = useMemo(
    () => SIGNS.map((word) => canvasTexture(320, 96, (ctx) => {
      ctx.font = `600 58px "Inter Tight Variable", Arial`;
      ctx.fillStyle = "#4a4647";
      ctx.fillText(word, 22, 68);
    })),
    [],
  );
  return (
    <group position={[5.5, 0, -1.7]}>
      <mesh position={[0, 1.5, -0.08]} castShadow>
        <cylinderGeometry args={[0.055, 0.055, 3, 12]} />
        <meshStandardMaterial color="#8d8788" metalness={0.6} roughness={0.3} />
      </mesh>
      {SIGNS.map((word, i) => (
        <Floating key={word} amplitude={0.04} phase={i * 1.3}>
          <group position={[0, 2.95 - i * 0.62, 0]}>
            <mesh castShadow>
              <extrudeGeometry args={[board, { depth: 0.12, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03 }]} />
              <meshStandardMaterial color="#fdfbfa" roughness={0.4} />
            </mesh>
            <Block size={[0.09, 0.53, 0.18]} position={[-0.83, 0, 0.06]} color={ORANGE} radius={0.02} />
            <Decal map={labels[i]} size={[1.45, 0.435]} position={[-0.03, 0, 0.16]} />
          </group>
        </Floating>
      ))}
    </group>
  );
}

function Platforms() {
  const slogan = useMemo(
    () =>
      canvasTexture(768, 320, (ctx) => {
        ctx.fillStyle = ORANGE;
        ctx.fillRect(24, 98, 80, 12);
        ctx.fillStyle = "#6f696a";
        ctx.font = `500 82px "Inter Tight Variable", Arial`;
        ctx.fillText("More", 130, 126);
        ctx.fillText("Than Delivery", 130, 222);
      }),
    [],
  );
  const road = useMemo(() => arrowShape(), []);
  return (
    <group>
      {/* delivery road */}
      <Block size={[18, 0.1, 1.6]} position={[8, 0.05, 2.85]} color="#57525a" radius={0.04} roughness={0.9} />
      {Array.from({ length: 14 }, (_, i) => (
        <Block key={i} size={[0.55, 0.012, 0.07]} position={[-0.2 + i * 1.25, 0.105, 2.85]} color="#d8d2d3" radius={0.005} shadow={false} />
      ))}
      <mesh position={[8, 0.09, 3.7]}>
        <boxGeometry args={[18, 0.06, 0.06]} />
        <meshStandardMaterial color={ORANGE} emissive={ORANGE} emissiveIntensity={0.9} />
      </mesh>
      <Block size={[18.4, 0.2, 0.3]} position={[8, 0.1, 3.9]} />
      {/* slogan plinth */}
      <Block size={[5, 0.5, 2.3]} position={[4.2, 0.25, 5.55]} radius={0.22} />
      <Decal map={slogan} size={[4.2, 1.75]} position={[4.1, 0.52, 5.55]} rotation={[-Math.PI / 2, 0, 0]} />
      <Block size={[5, 0.36, 2.1]} position={[9.4, 0.18, 5.6]} radius={0.16} />
      <Block size={[7, 0.3, 1.6]} position={[6.5, 0.15, 8]} radius={0.12} />
      {/* architecture around the hub */}
      <Block size={[3.4, 0.45, 2.6]} position={[-4.8, 0.2, -4.9]} radius={0.14} />
      <Block size={[3, 0.9, 2]} position={[-2.2, 0.45, -8.4]} radius={0.14} />
      <Block size={[2.6, 0.5, 4.6]} position={[4.6, 0.25, -6]} radius={0.14} />
      <Block size={[3, 0.3, 7]} position={[8.6, 0.15, -4.2]} radius={0.12} />
      {/* intake dock where parcels join the line */}
      <Block size={[0.9, 1.15, 1.9]} position={[-6.1, 0.575, -1.5]} radius={0.18} />
      <Block size={[0.08, 0.16, 1.5]} position={[-5.63, 0.9, -1.5]} color={ORANGE} radius={0.02} />
      <group position={[1.9, 0.12, 4.15]} rotation={[-Math.PI / 2, 0, 0]} scale={0.6}>
        <mesh>
          <shapeGeometry args={[road]} />
          <meshBasicMaterial color={ORANGE} />
        </mesh>
      </group>
    </group>
  );
}

function World({ onNavigate }: { onNavigate: (href: string) => void }) {
  return (
    <>
      <CameraRig />
      <hemisphereLight args={["#ffffff", "#d9c8c4", 2.15]} />
      <directionalLight
        position={[-5, 13, 8]}
        intensity={1.45}
        color="#ffe9d6"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-16}
        shadow-camera-right={16}
        shadow-camera-top={16}
        shadow-camera-bottom={-16}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
        shadow-radius={5}
      />
      <Entrance>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.001, 0]} receiveShadow>
          <planeGeometry args={[90, 90]} />
          <shadowMaterial opacity={0.13} />
        </mesh>
        <Platforms />
        <OrangeWall />
        <Machine />
        <Conveyor />
        <Parcels onSelect={() => onNavigate("/send")} />
        <Van onSelect={() => onNavigate("/track")} />
        <Tree position={[-4.05, 0, 0.3]} scale={0.95} seed={11} />
        <Tree position={[2.75, 0, -1.65]} scale={1.04} seed={29} />
        <Tree position={[5.6, 0, -8]} scale={1.1} seed={53} />
        <Signpost />
        <FloatingArrow position={[1.3, 1.15, -0.45]} />
        <FloatingArrow position={[4.6, 0.95, 0.1]} scale={0.5} phase={2} />
        <FloatingArrow position={[-3.6, 4.5, -1]} scale={0.45} phase={4} />
      </Entrance>
    </>
  );
}

export default function DeliveryScene() {
  const router = useRouter();
  const holder = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  const [reduced, setReduced] = useState(false);
  const [fontsReady, setFontsReady] = useState(false);
  const [painted, setPainted] = useState(false);

  useEffect(() => {
    // Canvas-drawn lettering needs the web font to be loaded first.
    Promise.all([document.fonts.load('800 40px "Inter Tight Variable"'), document.fonts.ready])
      .catch(() => undefined)
      .then(() => setFontsReady(true));
    setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    if (holder.current) observer.observe(holder.current);
    return () => {
      observer.disconnect();
      document.body.style.cursor = "";
    };
  }, []);

  return (
    <div ref={holder} className="h-full w-full transition-opacity duration-1000" style={{ opacity: painted ? 1 : 0 }}>
      {fontsReady && (
        <Canvas
          orthographic
          flat
          shadows="percentage"
          dpr={[1, 1.75]}
          camera={{ near: 0.1, far: 200 }}
          gl={{ alpha: true, antialias: true }}
          frameloop={!visible ? "never" : reduced ? "demand" : "always"}
          onCreated={() => setPainted(true)}
          style={{ touchAction: "pan-y" }}
        >
          <World onNavigate={(href) => router.push(href)} />
        </Canvas>
      )}
    </div>
  );
}
