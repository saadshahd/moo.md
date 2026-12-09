/** Exact 30-degree Anatomy isometric geometry engine for the Band 3 Filter Press. */

const RAD = Math.PI / 180;
const UNIT = Math.sqrt(1.6);
const SHADES = 4;

type Pt2 = [number, number];
type Pt3 = [number, number, number];
type Plan = { x: number; y: number; w: number; d: number; r: number };
type Projection = { origin: Pt2; scale: number; azimuth: number; elevation: number };
type SolidPaths = {
  fill: string;
  outline: string;
  crease: string;
  top: string;
  shades: string[];
  bevel?: string;
};

function cameraOf({ scale, azimuth = 45, elevation = 30 }: Projection) {
  const a = azimuth * RAD;
  const e = elevation * RAD;
  return { sinA: Math.sin(a), cosA: Math.cos(a), sinE: Math.sin(e), cosE: Math.cos(e), k: scale * UNIT };
}

function iso([x, y, z]: Pt3, P: Projection): Pt2 {
  const { sinA, cosA, sinE, cosE, k } = cameraOf(P);
  return [
    P.origin[0] + (x * sinA - y * cosA) * k,
    P.origin[1] + ((x * cosA + y * sinA) * sinE - z * cosE) * k,
  ];
}

function towardViewer(P: Projection): Pt2 {
  const { sinA, cosA } = cameraOf(P);
  return [cosA, sinA];
}

function depthOf([x, y, z]: Pt3, P: Projection): number {
  const { sinA, cosA, sinE, cosE } = cameraOf(P);
  return (x * cosA + y * sinA) * cosE + z * sinE;
}

const tenth = (v: number): string => {
  const t = (Math.round(v * 10) / 10).toFixed(1).replace(/\.0$/, "");
  return t === "-0" ? "0" : t;
};

function pathOf(pts: Pt2[], closed = false): string {
  if (!pts.length) return "";
  return pts.map(([x, y], i) => `${i ? "L" : "M"}${tenth(x)} ${tenth(y)}`).join("") + (closed ? "Z" : "");
}

function roundedPlan({ x, y, w, d, r }: Plan, steps = 6): Pt2[] {
  const rad = Math.max(0, Math.min(r, w / 2, d / 2));
  const corners: [number, number, number][] = [
    [x + w - rad, y + rad, -90],
    [x + w - rad, y + d - rad, 0],
    [x + rad, y + d - rad, 90],
    [x + rad, y + rad, 180],
  ];
  const out: Pt2[] = [];
  for (const [cx, cy, start] of corners) {
    const n = rad > 0 ? steps : 0;
    for (let s = 0; s <= n; s++) {
      const ang = (start + (n ? (90 * s) / n : 45)) * RAD;
      out.push([cx + rad * Math.cos(ang), cy + rad * Math.sin(ang)]);
    }
  }
  return out;
}

function signedArea(pts: Pt2[]): number {
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const [ax, ay] = pts[i];
    const [bx, by] = pts[(i + 1) % pts.length];
    a += ax * by - bx * ay;
  }
  return a / 2;
}

const oriented = (pts: Pt2[]): Pt2[] => (signedArea(pts) < 0 ? [...pts].reverse() : pts);

function convexHull(pts: Pt2[]): Pt2[] {
  const s = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (s.length < 3) return s;
  const cross = (o: Pt2, a: Pt2, b: Pt2) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo: Pt2[] = [];
  const hi: Pt2[] = [];
  for (const p of s) {
    while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop();
    lo.push(p);
  }
  for (let i = s.length - 1; i >= 0; i--) {
    const p = s[i];
    while (hi.length >= 2 && cross(hi[hi.length - 2], hi[hi.length - 1], p) <= 0) hi.pop();
    hi.push(p);
  }
  return [...lo.slice(0, -1), ...hi.slice(0, -1)];
}

function runsOf(flags: boolean[], want: boolean): number[][] {
  const n = flags.length;
  const runs: number[][] = [];
  const start = flags.findIndex((f, i) => f !== flags[(i + n - 1) % n]);
  if (start < 0) return flags[0] === want ? [Array.from({ length: n + 1 }, (_, i) => i % n)] : [];
  let run: number[] | null = null;
  for (let s = 0; s < n; s++) {
    const i = (start + s) % n;
    if (flags[i] === want) {
      if (!run) run = [i];
      run.push((i + 1) % n);
    } else if (run) {
      runs.push(run);
      run = null;
    }
  }
  if (run) runs.push(run);
  return runs;
}

function extrude(ringPts: Pt2[], z: number, h: number, P: Projection, opts: { convex?: boolean; bevel?: number } = {}): SolidPaths {
  const convex = opts.convex ?? true;
  const n = ringPts.length;
  const ccw = signedArea(ringPts) > 0;
  const [vx, vy] = towardViewer(P);
  const { sinA, cosA } = cameraOf(P);
  const normals: Pt2[] = ringPts.map(([ax, ay], i) => {
    const [bx, by] = ringPts[(i + 1) % n];
    const dx = bx - ax;
    const dy = by - ay;
    const len = Math.hypot(dx, dy) || 1;
    return ccw ? [dy / len, -dx / len] : [-dy / len, dx / len];
  });
  const facing = normals.map(([nx, ny]) => nx * vx + ny * vy > 1e-9);
  const top = ringPts.map(([x, y]) => iso([x, y, z + h], P));
  const bot = ringPts.map(([x, y]) => iso([x, y, z], P));
  const outline: string[] = [];
  const crease: string[] = [];
  for (const run of runsOf(facing, false)) outline.push(pathOf(run.map((i) => top[i])));
  for (const run of runsOf(facing, true)) {
    crease.push(pathOf(run.map((i) => top[i])));
    if (h > 0) outline.push(pathOf(run.map((i) => bot[i])));
  }
  if (h > 0) {
    for (let i = 0; i < n; i++) {
      if (facing[(i + n - 1) % n] !== facing[i]) outline.push(pathOf([top[i], bot[i]]));
    }
  }
  let fill: string;
  if (convex) {
    fill = pathOf(convexHull([...top, ...bot]), true);
  } else {
    const parts = [pathOf(oriented(top), true), pathOf(oriented(bot), true)];
    for (let i = 0; i < n; i++) {
      if (!facing[i]) continue;
      const j = (i + 1) % n;
      parts.push(pathOf(oriented([top[i], top[j], bot[j], bot[i]]), true));
    }
    fill = parts.join("");
  }
  const buckets: string[][] = Array.from({ length: SHADES }, () => []);
  if (h > 0) {
    const [lx, ly] = [-sinA, cosA];
    for (let i = 0; i < n; i++) {
      if (!facing[i]) continue;
      const [nx, ny] = normals[i];
      const lit = (nx * lx + ny * ly + 1) / 2;
      const shade = Math.min(SHADES - 1, Math.max(0, Math.floor(lit * SHADES)));
      const j = (i + 1) % n;
      buckets[shade].push(pathOf(oriented([top[i], top[j], bot[j], bot[i]]), true));
    }
  }
  let bevel: string | undefined;
  if (opts.bevel && opts.bevel > 0) {
    const by = opts.bevel;
    const inset: Pt2[] = ringPts.map(([x, y], i) => {
      const [ax, ay] = normals[(i + n - 1) % n];
      const [bx, by2] = normals[i];
      const mx = ax + bx;
      const my = ay + by2;
      const len = Math.hypot(mx, my) || 1;
      return [x - (mx / len) * by, y - (my / len) * by];
    });
    const inTop = inset.map(([x, y]) => iso([x, y, z + h], P));
    bevel = runsOf(facing, true)
      .map((run) => pathOf([top[run[0]], ...run.slice(1, -1).map((i) => inTop[i]), top[run[run.length - 1]]]))
      .join("");
  }
  return {
    fill,
    outline: outline.join(""),
    crease: crease.join(""),
    top: pathOf(oriented(top), true),
    shades: buckets.map((b) => b.join("")),
    bevel,
  };
}

const slabOf = (plan: Plan, z: number, h: number, P: Projection, steps = 6, bevel = 0) =>
  extrude(roundedPlan(plan, steps), z, h, P, { convex: true, bevel });

function circleRing(cx: number, cy: number, r: number, steps = 32): Pt2[] {
  return Array.from({ length: steps }, (_, i) => {
    const a = (i / steps) * Math.PI * 2;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  });
}

const cylinder = (cx: number, cy: number, r: number, z: number, h: number, P: Projection, steps = 28, bevel = 0) =>
  extrude(circleRing(cx, cy, r, steps), z, h, P, { convex: true, bevel });

const insetPlan = ({ x, y, w, d, r }: Plan, by: number): Plan => ({
  x: x + by,
  y: y + by,
  w: w - by * 2,
  d: d - by * 2,
  r: Math.max(0, r - by),
});

const onTop = (pts: Pt2[], z: number, P: Projection, closed = false) =>
  pathOf(pts.map(([x, y]) => iso([x, y, z], P)), closed);

const planOutline = (plan: Plan, z: number, P: Projection, steps = 6) =>
  onTop(roundedPlan(plan, steps), z, P, true);

const lineOnTop = (a: Pt2, b: Pt2, z: number, P: Projection) => onTop([a, b], z, P);
const segment = (a: Pt3, b: Pt3, P: Projection) => pathOf([iso(a, P), iso(b, P)]);
const ring = (cx: number, cy: number, r: number, z: number, P: Projection, steps = 28) =>
  onTop(circleRing(cx, cy, r, steps), z, P, true);

const planCorners = ({ x, y, w, d }: Plan, ins = 0): Pt2[] => [
  [x + ins, y + ins],
  [x + w - ins, y + ins],
  [x + ins, y + d - ins],
  [x + w - ins, y + d - ins],
];

function boxCorners({ x, y, w, d }: Plan, z0: number, z1: number): Pt3[] {
  const o: Pt3[] = [];
  for (const px of [x, x + w]) for (const py of [y, y + d]) for (const z of [z0, z1]) o.push([px, py, z]);
  return o;
}

function knurl(cx: number, cy: number, r: number, z0: number, z1: number, count: number, P: Projection, ins = 0.35): string {
  const [vx, vy] = towardViewer(P);
  const lines: string[] = [];
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const nx = Math.cos(a);
    const ny = Math.sin(a);
    if (nx * vx + ny * vy < 0.15) continue;
    lines.push(segment([cx + r * nx, cy + r * ny, z0 + ins], [cx + r * nx, cy + r * ny, z1 - ins], P));
  }
  return lines.join("");
}

function sideArc(cx: number, cy: number, r: number, z: number, P: Projection, steps = 20): string {
  const [vx, vy] = towardViewer(P);
  const f = Math.atan2(vy, vx);
  const pts: Pt2[] = [];
  for (let s = 0; s <= steps; s++) {
    const a = f - Math.PI / 2 + (s / steps) * Math.PI;
    pts.push(iso([cx + r * Math.cos(a), cy + r * Math.sin(a), z], P));
  }
  return pathOf(pts);
}

function sideSeam(plan: Plan, z: number, P: Projection, steps = 6): string {
  const r = roundedPlan(plan, steps);
  const n = r.length;
  const ccw = signedArea(r) > 0;
  const [vx, vy] = towardViewer(P);
  const facing = r.map(([ax, ay], i) => {
    const [bx, by] = r[(i + 1) % n];
    const dx = bx - ax;
    const dy = by - ay;
    const [nx, ny] = ccw ? [dy, -dx] : [-dy, dx];
    return nx * vx + ny * vy > 1e-9;
  });
  return runsOf(facing, true)
    .map((run) => pathOf(run.map((i) => iso([r[i][0], r[i][1], z], P))))
    .join("");
}

function topTicks(
  from: number,
  to: number,
  step: number,
  every: number,
  edge: number,
  z: number,
  lens: [number, number],
  P: Projection,
) {
  const minor: string[] = [];
  const major: string[] = [];
  const first = Math.ceil(from / step) * step;
  for (let at = first, idx = Math.round(first / step); at <= to + 1e-9; at += step, idx++) {
    const big = idx % every === 0;
    const len = big ? lens[1] : lens[0];
    (big ? major : minor).push(lineOnTop([at, edge], [at, edge + len], z, P));
  }
  return { minor: minor.join(""), major: major.join("") };
}

function radialTicks(
  cx: number,
  cy: number,
  r: number,
  count: number,
  every: number,
  z: number,
  lens: [number, number],
  P: Projection,
  from = 0,
  span = Math.PI * 2,
) {
  const minor: string[] = [];
  const major: string[] = [];
  const closed = Math.abs(span - Math.PI * 2) < 1e-9;
  const steps = closed ? count : count + 1;
  for (let i = 0; i < steps; i++) {
    const a = from + (i / count) * span;
    const big = i % every === 0;
    const inn = r - (big ? lens[1] : lens[0]);
    const sx = Math.sin(a);
    const sy = -Math.cos(a);
    (big ? major : minor).push(lineOnTop([cx + sx * inn, cy + sy * inn], [cx + sx * r, cy + sy * r], z, P));
  }
  return { minor: minor.join(""), major: major.join("") };
}

const haloOf = (plan: Plan, z: number, h: number, P: Projection) => slabOf(plan, z, h, P, 6).fill;

function fitProjection(
  points: Pt3[],
  width: number,
  height: number,
  { pad = 20, azimuth = 45, elevation = 30 } = {},
): Projection {
  const unit: Projection = { origin: [0, 0], scale: 1, azimuth, elevation };
  const flat = points.map((pt) => iso(pt, unit));
  const xs = flat.map(([x]) => x);
  const ys = flat.map(([, y]) => y);
  const left = Math.min(...xs);
  const right = Math.max(...xs);
  const up = Math.min(...ys);
  const down = Math.max(...ys);
  const scale = Math.min((width - pad * 2) / (right - left), (height - pad * 2) / (down - up));
  return {
    origin: [width / 2 - ((left + right) / 2) * scale, height / 2 - ((up + down) / 2) * scale],
    scale,
    azimuth,
    elevation,
  };
}

function solidSvg(
  paths: SolidPaths,
  { tone = "hi", crease = "faint", lit = false, warn = false, inner = "" }: {
    tone?: string;
    crease?: string;
    lit?: boolean;
    warn?: boolean;
    inner?: string;
  } = {},
): string {
  const p: string[] = [`<path class="iso-fill" d="${paths.fill}"/>`];
  paths.shades.forEach((d, i) => {
    if (d) p.push(`<path class="iso-shade" data-shade="${i}" d="${d}"/>`);
  });
  p.push(`<path class="iso-top" d="${paths.top}"/>`);
  if (crease !== "none" && paths.crease) p.push(`<path class="iso-line" data-tone="${crease}" d="${paths.crease}"/>`);
  if (crease !== "none" && paths.bevel) p.push(`<path class="iso-line" data-tone="${crease}" d="${paths.bevel}"/>`);
  if (inner) p.push(inner);
  p.push(`<path class="iso-line iso-edge" data-tone="${tone}" d="${paths.outline}"/>`);
  return `<g class="iso-solid"${lit ? " data-lit" : ""}${warn ? " data-warn" : ""}>${p.join("")}</g>`;
}

function lineSvg(d: string, { tone = "lo" } = {}): string {
  return d ? `<path class="iso-line" data-tone="${tone}" d="${d}"/>` : "";
}

function dotsSvg(pts: Pt2[], { size = 0.55, tone = "mid" } = {}): string {
  return `<g class="iso-dots" data-tone="${tone}">${pts.map(([x, y]) => `<circle cx="${tenth(x)}" cy="${tenth(y)}" r="${size}"/>`).join("")}</g>`;
}

const byDepth = (pts: Pt2[], P: Projection) =>
  [...pts].sort((a, b) => depthOf([a[0], a[1], 0], P) - depthOf([b[0], b[1], 0], P));

const W = 540;
const H = 430;
const BASE: Plan = { x: -94, y: -74, w: 188, d: 148, r: 8 };
const PLATEN: Plan = { x: -66, y: -50, w: 132, d: 100, r: 4 };
const PILLARS: Pt2[] = [[-72, -52], [72, -52], [-72, 52], [72, 52]];
const YOKE_Z = 148;

const PROJECTION = fitProjection(
  [
    ...boxCorners(BASE, -18, 0),
    [-76, -56, YOKE_Z + 44],
    [76, 56, YOKE_Z + 44],
    [122, -46, 78],
  ],
  W,
  H,
  { pad: 20, azimuth: 44, elevation: 30 },
);

const SORTED_PILLARS = [...PILLARS].sort(
  (a, b) => depthOf([a[0], a[1], 0], PROJECTION) - depthOf([b[0], b[1], 0], PROJECTION),
);
const BACK_PILLARS = SORTED_PILLARS.slice(0, 2);
const FRONT_PILLARS = SORTED_PILLARS.slice(2, 4);

function drawMachinedBase(plan: Plan, zBottom: number, height: number, footH: number, P: Projection): string {
  const out: string[] = [];
  out.push(`<path class="iso-halo" d="${haloOf(plan, zBottom - footH, height, P)}"/>`);
  for (const [fx, fy] of byDepth(planCorners(plan, 18), P)) {
    out.push(solidSvg(cylinder(fx, fy, 7.2, zBottom - footH, 1.8, P, 24), { tone: "lo" }));
    out.push(solidSvg(cylinder(fx, fy, 5.2, zBottom - footH + 1.8, footH - 1.8, P, 24), { tone: "mid" }));
  }
  const zTop = zBottom + height;
  const seam = sideSeam(plan, zBottom + height * 0.48, P, 6);
  out.push(solidSvg(slabOf(plan, zBottom, height, P, 6, 1.4), { tone: "mid", inner: lineSvg(seam, { tone: "faint" }) }));
  out.push(lineSvg(planOutline(insetPlan(plan, 4.5), zTop, P, 6), { tone: "lo" }));
  const sc = planCorners(plan, 9);
  out.push(lineSvg(sc.map(([x, y]) => ring(x, y, 2.2, zTop, P, 14)).join(""), { tone: "lo" }));
  out.push(dotsSvg(sc.map(([x, y]) => iso([x, y, zTop], P)), { size: 0.65, tone: "hi" }));
  const strip: Plan = { x: plan.x + 18, y: plan.y + plan.d - 11.5, w: plan.w - 36, d: 6.2, r: 1 };
  out.push(solidSvg(slabOf(strip, zTop, 0.7, P, 3), { tone: "lo", crease: "none" }));
  const tk = topTicks(strip.x + 4, strip.x + strip.w - 4, 5, 5, strip.y + 0.8, zTop + 0.7, [1.8, 3.4], P);
  out.push(lineSvg(tk.minor, { tone: "lo" }), lineSvg(tk.major, { tone: "mid" }));
  return out.join("");
}

function drawPillar(x: number, y: number, z0: number, h: number, P: Projection): string {
  return (
    solidSvg(cylinder(x, y, 6.2, z0, 3.6, P, 20), { tone: "lo" }) +
    solidSvg(cylinder(x, y, 3.6, z0 + 3.6, h - 3.6, P, 20), { tone: "mid", crease: "none" }) +
    lineSvg(sideArc(x, y, 3.6, z0 + h * 0.5, P, 14), { tone: "faint" })
  );
}

const STATIC_BACK = (() => {
  const P = PROJECTION;
  const out: string[] = [];
  out.push(drawMachinedBase(BASE, -12, 12, 6, P));
  out.push(solidSvg(slabOf(PLATEN, 0, 8, P, 4, 0.8), { tone: "mid" }));
  out.push(lineSvg(planOutline(insetPlan(PLATEN, 5), 8, P, 3), { tone: "faint" }));
  for (const [px, py] of BACK_PILLARS) out.push(drawPillar(px, py, 0, YOKE_Z, P));
  const gx = 104;
  const gy = -44;
  const gz = 62;
  out.push(solidSvg(slabOf({ x: 70, y: -50, w: 28, d: 8, r: 1.5 }, gz + 2, 5, P, 2), { tone: "mid" }));
  out.push(solidSvg(cylinder(gx, gy, 16, gz, 7.5, P, 40, 0.6), { tone: "hi" }));
  out.push(lineSvg(ring(gx, gy, 13.4, gz + 7.5, P, 36), { tone: "lo" }));
  const gtk = radialTicks(gx, gy, 13, 24, 4, gz + 7.5, [1.4, 3], P, -Math.PI * 0.75, Math.PI * 1.5);
  out.push(lineSvg(gtk.minor, { tone: "lo" }), lineSvg(gtk.major, { tone: "mid" }));
  return out.join("");
})();

const STATIC_YOKE = (() => {
  const P = PROJECTION;
  const out: string[] = [];
  out.push(solidSvg(slabOf({ x: -80, y: -60, w: 16, d: 120, r: 3 }, YOKE_Z, 10, P, 4, 0.7), { tone: "mid" }));
  out.push(solidSvg(slabOf({ x: 64, y: -60, w: 16, d: 120, r: 3 }, YOKE_Z, 10, P, 4, 0.7), { tone: "mid" }));
  out.push(solidSvg(slabOf({ x: -82, y: -14, w: 164, d: 28, r: 4 }, YOKE_Z + 1, 11, P, 4, 0.8), { tone: "hi" }));
  for (const [px, py] of SORTED_PILLARS) {
    out.push(solidSvg(cylinder(px, py, 5.5, YOKE_Z + 10, 4.5, P, 16), { tone: "hi" }));
  }
  out.push(solidSvg(cylinder(0, 0, 10, YOKE_Z + 12, 6, P, 28, 0.5), { tone: "mid" }));
  return out.join("");
})();

export const PRESS_VIEWBOX = "104 45 338 376";

export function renderFilterPressMarkup(opts: {
  offLines: number;
  onLines: number;
  wordCutPct: number;
  progress: number;
}): string {
  const { offLines, onLines, wordCutPct, progress } = opts;
  const P = PROJECTION;
  const out: string[] = [STATIC_BACK];

  const gx = 104;
  const gy = -44;
  const gz = 62;
  const gAng = -Math.PI * 0.75 + progress * (wordCutPct / 100) * Math.PI * 1.5;
  out.push(
    lineSvg(lineOnTop([gx, gy], [gx + Math.sin(gAng) * 10.5, gy - Math.cos(gAng) * 10.5], gz + 7.7, P), {
      tone: progress > 0.5 ? "lit" : "warn",
    }),
  );
  out.push(dotsSvg([iso([gx, gy, gz + 7.7], P)], { size: 1.4, tone: "hi" }));

  const slabPlan: Plan = { x: -46, y: -32, w: 92, d: 64, r: 2.5 };
  const plateH = 3.2;
  const plateGap = 1.1;
  const openDarkH = 2.0;
  const openDarkPitch = 2.45;
  const darkCount = offLines - onLines;

  let zCur = 8.4;
  for (let i = 0; i < onLines; i++) {
    const h = openDarkH + (plateH - openDarkH) * progress;
    const isLit = progress > 0.35;
    out.push(
      solidSvg(slabOf(slabPlan, zCur, h, P, 3, 0.35), {
        tone: isLit ? "lit" : "mid",
        lit: isLit,
        crease: "none",
      }),
    );
    zCur += h + (plateGap * progress + 0.45 * (1 - progress));
  }

  const compressFactor = 1 - progress;
  if (compressFactor > 0.025) {
    const pitch = openDarkPitch * compressFactor;
    const sh = Math.max(0.7, openDarkH * compressFactor);
    for (let i = 0; i < darkCount; i++) {
      out.push(
        solidSvg(slabOf(slabPlan, zCur, sh, P, 3), {
          tone: i === darkCount - 1 ? "warn" : "lo",
          warn: i === darkCount - 1 && progress < 0.2,
          crease: "none",
        }),
      );
      zCur += pitch;
    }
  }

  const ramZ = zCur + 0.6;
  const ramPlan: Plan = { x: -56, y: -42, w: 112, d: 84, r: 3 };
  out.push(
    solidSvg(slabOf(ramPlan, ramZ, 11, P, 4, 0.8), {
      tone: progress > 0.5 ? "lit" : "hi",
      inner: lineSvg(sideSeam(ramPlan, ramZ + 5.5, P, 4), { tone: "faint" }),
    }),
  );
  for (const [px, py] of BACK_PILLARS) {
    out.push(solidSvg(cylinder(px, py, 6.4, ramZ + 1, 9, P, 20), { tone: "mid" }));
  }

  const screwH = Math.max(8, YOKE_Z - (ramZ + 11));
  out.push(solidSvg(cylinder(0, 0, 5.2, ramZ + 11, screwH, P, 24), { tone: "mid", crease: "none" }));
  for (let sz = ramZ + 16; sz < YOKE_Z - 2; sz += 6) {
    out.push(lineSvg(sideArc(0, 0, 5.2, sz, P, 16), { tone: "lo" }));
  }

  for (const [px, py] of FRONT_PILLARS) {
    out.push(drawPillar(px, py, 0, ramZ + 1, P));
    out.push(solidSvg(cylinder(px, py, 6.4, ramZ + 1, 9, P, 20), { tone: "mid" }));
    out.push(solidSvg(cylinder(px, py, 3.6, ramZ + 10, YOKE_Z - (ramZ + 10), P, 20), { tone: "mid", crease: "none" }));
  }

  out.push(STATIC_YOKE);
  out.push(
    solidSvg(cylinder(0, 0, 22, YOKE_Z + 18, 6, P, 40, 0.6), {
      tone: progress > 0.5 ? "lit" : "hi",
      lit: progress > 0.5,
    }),
  );
  out.push(lineSvg(knurl(0, 0, 22, YOKE_Z + 18, YOKE_Z + 24, 48, P), { tone: "lo" }));
  out.push(lineSvg(ring(0, 0, 14, YOKE_Z + 24, P, 32), { tone: "lo" }));

  const wheelAng = progress * Math.PI * 1.5;
  for (let k = 0; k < 3; k++) {
    const a = wheelAng + (k * Math.PI * 2) / 3;
    out.push(lineSvg(lineOnTop([0, 0], [Math.cos(a) * 14, Math.sin(a) * 14], YOKE_Z + 24.1, P), { tone: "hi" }));
  }
  out.push(solidSvg(cylinder(0, 0, 4.2, YOKE_Z + 24, 3, P, 20), { tone: "hi" }));

  return out.join("");
}
