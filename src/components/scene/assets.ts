import * as THREE from "three";

export const ORANGE = "#f36b16";
export const INK = "#151515";
const FONT = `"Inter Tight Variable", "Inter Tight", Arial, sans-serif`;

export function canvasTexture(width: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext("2d")!);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

export function wordmark(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, color = INK) {
  ctx.font = `800 ${size}px ${FONT}`;
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = color;
  ctx.fillText("swift", x, y);
  const w = ctx.measureText("swift").width;
  ctx.fillStyle = ORANGE;
  ctx.beginPath();
  ctx.arc(x + w + size * 0.13, y - size * 0.1, size * 0.1, 0, Math.PI * 2);
  ctx.fill();
}

export function textTexture(lines: string[], color: string, size: number, rule?: string) {
  return canvasTexture(512, 384, (ctx) => {
    ctx.font = `500 ${size}px ${FONT}`;
    ctx.fillStyle = color;
    lines.forEach((line, i) => ctx.fillText(line, 24, size + i * size * 1.12));
    if (rule) {
      ctx.fillStyle = rule;
      ctx.fillRect(26, size + lines.length * size * 1.12 - size * 0.35, 56, 7);
    }
  });
}

export function cardboardTexture(seed: number) {
  return canvasTexture(256, 256, (ctx) => {
    ctx.fillStyle = "#c8975f";
    ctx.fillRect(0, 0, 256, 256);
    let s = seed * 9301 + 49297;
    const rand = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    for (let i = 0; i < 1400; i++) {
      ctx.fillStyle = rand() > 0.5 ? "rgba(255,226,180,.14)" : "rgba(92,55,20,.10)";
      ctx.fillRect(rand() * 256, rand() * 256, 1 + rand() * 6, 1.5);
    }
    ctx.fillStyle = "rgba(236,214,176,.92)";
    ctx.fillRect(108, 0, 40, 256);
    ctx.strokeStyle = "rgba(95,60,25,.35)";
    ctx.lineWidth = 6;
    ctx.strokeRect(2, 2, 252, 252);
    ctx.fillStyle = "#f7f3ec";
    ctx.fillRect(22, 168, 70, 56);
    ctx.fillStyle = "#222";
    for (let i = 0; i < 18; i++) ctx.fillRect(28 + i * 3.2, 196, rand() > 0.5 ? 2 : 1, 20);
    ctx.fillRect(28, 176, 44, 5);
    ctx.fillRect(28, 185, 30, 4);
    // orange + dark courier marks
    ctx.save();
    ctx.translate(180, 112);
    ctx.rotate(-0.5);
    ctx.fillStyle = INK;
    ctx.fillRect(-8, -22, 13, 44);
    ctx.fillRect(14, -22, 13, 44);
    ctx.restore();
  });
}

export function beltTexture() {
  const t = canvasTexture(64, 64, (ctx) => {
    ctx.fillStyle = "#353233";
    ctx.fillRect(0, 0, 64, 64);
    ctx.fillStyle = "#4b4647";
    ctx.fillRect(0, 0, 20, 64);
    ctx.fillStyle = "#1f1d1e";
    ctx.fillRect(20, 0, 5, 64);
  });
  t.wrapS = THREE.RepeatWrapping;
  return t;
}

export function vanDecal() {
  return canvasTexture(768, 384, (ctx) => {
    ctx.fillStyle = ORANGE;
    for (const [x, h] of [
      [60, 150],
      [118, 105],
    ]) {
      ctx.save();
      ctx.translate(x, 190);
      ctx.transform(1, 0, -0.5, 1, 0, 0);
      ctx.fillRect(0, -h / 2, 40, h);
      ctx.restore();
    }
    wordmark(ctx, 215, 248, 190);
  });
}

/** Seeded pseudo random so the foliage looks the same on every visit. */
export function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

export type Point = { x: number; z: number; angle: number };
type Segment =
  | { type: "line"; from: [number, number]; to: [number, number] }
  | { type: "arc"; center: [number, number]; r: number; a0: number; a1: number };

// Conveyor route: intake from the left, through the machine, out of the tunnel, then along the platform.
const SEGMENTS: Segment[] = [
  { type: "line", from: [-5.9, -1.5], to: [-2.3, -1.5] },
  { type: "arc", center: [-2.3, -0.7], r: 0.8, a0: -Math.PI / 2, a1: 0 },
  { type: "line", from: [-1.5, -0.7], to: [-1.5, 0.35] },
  { type: "arc", center: [-0.5, 0.35], r: 1, a0: Math.PI, a1: Math.PI / 2 },
  { type: "line", from: [-0.5, 1.35], to: [17, 1.35] },
];

const lengthOf = (s: Segment) =>
  s.type === "line" ? Math.hypot(s.to[0] - s.from[0], s.to[1] - s.from[1]) : Math.abs(s.a1 - s.a0) * s.r;

export const BELT_LENGTH = SEGMENTS.reduce((sum, s) => sum + lengthOf(s), 0);

export function beltPoint(distance: number): Point {
  let d = Math.min(Math.max(distance, 0), BELT_LENGTH);
  for (const s of SEGMENTS) {
    const len = lengthOf(s);
    if (d <= len + 1e-6) {
      const t = d / len;
      if (s.type === "line") {
        const dx = s.to[0] - s.from[0];
        const dz = s.to[1] - s.from[1];
        return { x: s.from[0] + dx * t, z: s.from[1] + dz * t, angle: Math.atan2(-dz, dx) };
      }
      const a = s.a0 + (s.a1 - s.a0) * t;
      const dir = Math.sign(s.a1 - s.a0);
      return {
        x: s.center[0] + Math.cos(a) * s.r,
        z: s.center[1] + Math.sin(a) * s.r,
        angle: Math.atan2(-Math.cos(a) * dir, -Math.sin(a) * dir),
      };
    }
    d -= len;
  }
  return { x: 17, z: 1.35, angle: 0 };
}

/** Flat ribbon that follows the conveyor route, offset sideways by `offset`. */
export function ribbon(width: number, y: number, offset = 0, samples = 260) {
  const positions: number[] = [];
  const uvs: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= samples; i++) {
    const d = (i / samples) * BELT_LENGTH;
    const p = beltPoint(d);
    const nx = Math.sin(p.angle);
    const nz = Math.cos(p.angle);
    for (const side of [-1, 1]) {
      const o = offset + (side * width) / 2;
      positions.push(p.x + nx * o, y, p.z + nz * o);
      uvs.push(d * 3.2, side > 0 ? 0 : 1);
    }
    if (i < samples) {
      const a = i * 2;
      index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

export function rail(offset: number, y: number, radius: number) {
  const points = Array.from({ length: 200 }, (_, i) => {
    const p = beltPoint((i / 199) * BELT_LENGTH);
    return new THREE.Vector3(p.x + Math.sin(p.angle) * offset, y, p.z + Math.cos(p.angle) * offset);
  });
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 320, radius, 8, false);
}
