import { Container, Graphics } from 'pixi.js';

export type TerrainType = 'snow' | 'stone' | 'wood' | 'path';

export interface TerrainCoord {
  readonly gridX: number;
  readonly gridY: number;
}

export interface ScreenPoint {
  readonly x: number;
  readonly y: number;
}

export interface SnowTerrainOptions {
  readonly width?: number;
  readonly height?: number;
  readonly defaultTerrain?: TerrainType;
  readonly originX?: number;
  readonly originY?: number;
}

export const TILE_WIDTH = 64;
export const TILE_HEIGHT = 32;
export const TILE_HALF_WIDTH = TILE_WIDTH / 2;
export const TILE_HALF_HEIGHT = TILE_HEIGHT / 2;

interface ToneSet {
  readonly base: number;
  readonly hi: number;
  readonly lo: number;
  readonly accent: number;
}

interface SlabRect {
  readonly u0: number;
  readonly v0: number;
  readonly u1: number;
  readonly v1: number;
}

const SNOW_PALETTE = {
  bases: [0xecf4fb, 0xe8f1f9, 0xf0f7fc, 0xe5eff8] as readonly number[],
  rippleLight: 0xddeaf6,
  rippleShadow: 0xd1e2f2,
  driftShadow: 0xc2d7ec,
  driftBody: 0xf6faff,
  driftCrest: 0xffffff,
  speckLight: 0xffffff,
  speckShade: 0xd5e4f3,
  iceCore: 0xffffff,
  iceGlow: 0x9bd6f4,
  iceSoft: 0xc8e8fb,
} as const;

const STONE_MORTAR_COLOR = 0x454f5e;
const STONE_CRACK_COLOR = 0x4e5868;
const STONE_FROST_SPECK = 0xd6e4f0;

const STONE_TONES: readonly ToneSet[] = [
  { base: 0x8a95a5, hi: 0xa8b3c2, lo: 0x677282, accent: 0x7b8696 },
  { base: 0x808b9b, hi: 0x9ea9b8, lo: 0x5f6a79, accent: 0x727d8d },
  { base: 0x939da9, hi: 0xb1bac6, lo: 0x707a88, accent: 0x848e9b },
  { base: 0x86909c, hi: 0xa3adb9, lo: 0x646e7b, accent: 0x78828e },
  { base: 0x7b8695, hi: 0x98a3b2, lo: 0x5b6574, accent: 0x6e7887 },
  { base: 0x8e97a3, hi: 0xacb5c0, lo: 0x6c7583, accent: 0x7f8895 },
];

const STONE_LAYOUTS: readonly (readonly SlabRect[])[] = [
  // Large left flagstone + two stacked right flagstones (T-junction only)
  [
    { u0: 0.0, v0: 0.0, u1: 0.58, v1: 1.0 },
    { u0: 0.58, v0: 0.0, u1: 1.0, v1: 0.48 },
    { u0: 0.58, v0: 0.48, u1: 1.0, v1: 1.0 },
  ],
  // Large top flagstone + two lower flagstones (T-junction only)
  [
    { u0: 0.0, v0: 0.0, u1: 1.0, v1: 0.52 },
    { u0: 0.0, v0: 0.52, u1: 0.46, v1: 1.0 },
    { u0: 0.46, v0: 0.52, u1: 1.0, v1: 1.0 },
  ],
  // Staggered ashlar flagstones (zero X-intersections)
  [
    { u0: 0.0, v0: 0.0, u1: 0.62, v1: 0.48 },
    { u0: 0.62, v0: 0.0, u1: 1.0, v1: 0.48 },
    { u0: 0.0, v0: 0.48, u1: 0.36, v1: 1.0 },
    { u0: 0.36, v0: 0.48, u1: 1.0, v1: 1.0 },
  ],
  // Two stacked left flagstones + large right flagstone (T-junction only)
  [
    { u0: 0.0, v0: 0.0, u1: 0.44, v1: 0.56 },
    { u0: 0.0, v0: 0.56, u1: 0.44, v1: 1.0 },
    { u0: 0.44, v0: 0.0, u1: 1.0, v1: 1.0 },
  ],
  // Mirrored staggered ashlar flagstones (zero X-intersections)
  [
    { u0: 0.0, v0: 0.0, u1: 0.36, v1: 0.54 },
    { u0: 0.36, v0: 0.0, u1: 1.0, v1: 0.54 },
    { u0: 0.0, v0: 0.54, u1: 0.64, v1: 1.0 },
    { u0: 0.64, v0: 0.54, u1: 1.0, v1: 1.0 },
  ],
];

const WOOD_SEAM_COLOR = 0x432413;
const WOOD_KNOT_CORE = 0x522c15;
const WOOD_NAIL_DARK = 0x332018;
const WOOD_NAIL_GLINT = 0x6f5546;

const WOOD_TONES: readonly ToneSet[] = [
  { base: 0xa97043, hi: 0xc58d5b, lo: 0x83502a, accent: 0x915b32 },
  { base: 0x9c643a, hi: 0xb98050, lo: 0x774825, accent: 0x86522b },
  { base: 0xb37b4c, hi: 0xce9866, lo: 0x8d5a32, accent: 0x9b6539 },
  { base: 0x8f5933, hi: 0xaa7146, lo: 0x6c3f20, accent: 0x7b4926 },
  { base: 0x976037, hi: 0xb37b4d, lo: 0x744624, accent: 0x824f29 },
];

const PATH_MORTAR_COLOR = 0x4d4741;
const PATH_FROST_SPECK = 0xd6e3ee;

const PATH_TONES: readonly ToneSet[] = [
  { base: 0xa3998c, hi: 0xbdb3a5, lo: 0x7c7369, accent: 0x91887b },
  { base: 0x958c7f, hi: 0xafa699, lo: 0x70685f, accent: 0x847c70 },
  { base: 0xada395, hi: 0xc5bcb0, lo: 0x877e73, accent: 0x9b9184 },
  { base: 0x8b8277, hi: 0xa49b8f, lo: 0x686159, accent: 0x7c746a },
  { base: 0x9c9284, hi: 0xb6aca0, lo: 0x776f65, accent: 0x8b8276 },
  { base: 0x857d73, hi: 0x9e968b, lo: 0x635d55, accent: 0x766f66 },
];

function hash2D(x: number, y: number, salt = 0): number {
  let h =
    Math.imul(x | 0, 374761393) ^
    Math.imul(y | 0, 668265263) ^
    Math.imul(salt | 0, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function pick<T>(items: readonly T[], unitValue: number): T {
  const clamped = unitValue < 0 ? 0 : unitValue >= 1 ? 0.999999 : unitValue;
  const index = Math.floor(clamped * items.length);
  return items[index] as T;
}

function smoothRegionNoise(gridX: number, gridY: number, salt: number): number {
  const center = hash2D(gridX, gridY, salt) * 0.4;
  const n = hash2D(gridX, gridY - 1, salt) * 0.15;
  const s = hash2D(gridX, gridY + 1, salt) * 0.15;
  const w = hash2D(gridX - 1, gridY, salt) * 0.15;
  const e = hash2D(gridX + 1, gridY, salt) * 0.15;
  return center + n + s + w + e;
}

function isoPoint(
  cx: number,
  cy: number,
  u: number,
  v: number,
): readonly [number, number] {
  return [
    Math.round(cx + (u - v) * TILE_HALF_WIDTH),
    Math.round(cy + (u + v - 1) * TILE_HALF_HEIGHT),
  ];
}

function isInsideDiamond(
  dx: number,
  dy: number,
  marginPx = 2,
): boolean {
  const norm =
    Math.abs(dx) / (TILE_HALF_WIDTH - marginPx) +
    Math.abs(dy) / (TILE_HALF_HEIGHT - marginPx * 0.5);
  return norm <= 1;
}

function fillBaseDiamond(
  g: Graphics,
  cx: number,
  cy: number,
  color: number,
): void {
  const x = Math.round(cx);
  const y = Math.round(cy);
  g.poly([
    x,
    y - TILE_HALF_HEIGHT,
    x + TILE_HALF_WIDTH,
    y,
    x,
    y + TILE_HALF_HEIGHT,
    x - TILE_HALF_WIDTH,
    y,
  ]).fill(color);
}

function fillIsoQuad(
  g: Graphics,
  cx: number,
  cy: number,
  u0: number,
  v0: number,
  u1: number,
  v1: number,
  color: number,
  alpha = 1,
): void {
  const [x0, y0] = isoPoint(cx, cy, u0, v0);
  const [x1, y1] = isoPoint(cx, cy, u1, v0);
  const [x2, y2] = isoPoint(cx, cy, u1, v1);
  const [x3, y3] = isoPoint(cx, cy, u0, v1);
  g.poly([x0, y0, x1, y1, x2, y2, x3, y3]).fill({ color, alpha });
}

function drawIsoPixelLine(
  g: Graphics,
  cx: number,
  cy: number,
  u0: number,
  v0: number,
  u1: number,
  v1: number,
  color: number,
  alpha = 1,
): void {
  const [x0, y0] = isoPoint(cx, cy, u0, v0);
  const [x1, y1] = isoPoint(cx, cy, u1, v1);
  const dx = x1 - x0;
  const dy = y1 - y0;
  const steps = Math.max(Math.abs(dx), Math.abs(dy));

  if (steps === 0) {
    g.rect(x0, y0, 1, 1).fill({ color, alpha });
    return;
  }

  let prevX = Number.NaN;
  let prevY = Number.NaN;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const px = Math.round(x0 + dx * t);
    const py = Math.round(y0 + dy * t);
    if (px !== prevX || py !== prevY) {
      g.rect(px, py, 1, 1);
      prevX = px;
      prevY = py;
    }
  }
  g.fill({ color, alpha });
}

function drawClippedPixelStrip(
  g: Graphics,
  cx: number,
  cy: number,
  dx: number,
  dy: number,
  width: number,
  height: number,
  color: number,
  alpha = 1,
): void {
  const leftOk = isInsideDiamond(dx, dy, 2);
  const rightOk = isInsideDiamond(dx + width - 1, dy + height - 1, 2);
  if (!leftOk || !rightOk) {
    return;
  }
  g.rect(Math.round(cx + dx), Math.round(cy + dy), width, height).fill({
    color,
    alpha,
  });
}

function drawSlabLighting(
  g: Graphics,
  cx: number,
  cy: number,
  u0: number,
  v0: number,
  u1: number,
  v1: number,
  tone: ToneSet,
  highlightAlpha = 0.85,
  shadowAlpha = 0.7,
): void {
  const du = Math.min(0.035, (u1 - u0) * 0.14);
  const dv = Math.min(0.035, (v1 - v0) * 0.14);

  // Top-left sunlit edges (consistent NW light source)
  drawIsoPixelLine(
    g,
    cx,
    cy,
    u0 + du * 0.4,
    v0 + dv,
    u0 + du * 0.4,
    v1 - dv * 1.4,
    tone.hi,
    highlightAlpha,
  );
  drawIsoPixelLine(
    g,
    cx,
    cy,
    u0 + du,
    v0 + dv * 0.4,
    u1 - du * 1.4,
    v0 + dv * 0.4,
    tone.hi,
    highlightAlpha * 0.72,
  );

  // Bottom-right subtle ground-plane shadow edges
  drawIsoPixelLine(
    g,
    cx,
    cy,
    u1 - du * 0.4,
    v0 + dv * 1.4,
    u1 - du * 0.4,
    v1 - dv * 0.5,
    tone.lo,
    shadowAlpha,
  );
  drawIsoPixelLine(
    g,
    cx,
    cy,
    u0 + du * 1.4,
    v1 - dv * 0.4,
    u1 - du * 0.5,
    v1 - dv * 0.4,
    tone.lo,
    shadowAlpha * 0.85,
  );
}

export function drawSnowTile(
  g: Graphics,
  cx: number,
  cy: number,
  gridX: number,
  gridY: number,
): void {
  const regionTone = smoothRegionNoise(gridX, gridY, 11);
  const baseColor = pick(SNOW_PALETTE.bases, regionTone);
  fillBaseDiamond(g, cx, cy, baseColor);

  // Soft wind-sculpted shallow snow undulations
  const rippleRoll = hash2D(gridX, gridY, 23);
  if (rippleRoll > 0.34) {
    const ru = 0.24 + hash2D(gridX, gridY, 29) * 0.48;
    const rv = 0.24 + hash2D(gridX, gridY, 31) * 0.48;
    const [rx, ry] = isoPoint(cx, cy, ru, rv);
    const dx = rx - Math.round(cx);
    const dy = ry - Math.round(cy);
    const width = 8 + Math.floor(hash2D(gridX, gridY, 37) * 7);

    drawClippedPixelStrip(
      g,
      cx,
      cy,
      dx - Math.floor(width / 2),
      dy,
      width,
      2,
      SNOW_PALETTE.rippleLight,
      0.75,
    );
    drawClippedPixelStrip(
      g,
      cx,
      cy,
      dx - Math.floor(width / 2) + 2,
      dy + 1,
      Math.max(4, width - 4),
      1,
      SNOW_PALETTE.rippleShadow,
      0.65,
    );
  }

  // Natural small snowdrifts with top-left highlight & bottom-right shadow
  const driftRoll = hash2D(gridX, gridY, 41);
  if (driftRoll > 0.62) {
    const du = 0.3 + hash2D(gridX, gridY, 43) * 0.38;
    const dv = 0.3 + hash2D(gridX, gridY, 47) * 0.38;
    const [px, py] = isoPoint(cx, cy, du, dv);
    const dx = px - Math.round(cx);
    const dy = py - Math.round(cy);
    const wide = hash2D(gridX, gridY, 53) > 0.5;
    const w = wide ? 10 : 8;
    const half = Math.floor(w / 2);

    // Bottom-right soft shadow crescent
    drawClippedPixelStrip(
      g,
      cx,
      cy,
      dx - half + 2,
      dy + 2,
      w - 1,
      1,
      SNOW_PALETTE.driftShadow,
      0.85,
    );
    drawClippedPixelStrip(
      g,
      cx,
      cy,
      dx - half + 3,
      dy + 3,
      Math.max(4, w - 4),
      1,
      SNOW_PALETTE.rippleLight,
      0.7,
    );

    // Snowdrift body
    drawClippedPixelStrip(
      g,
      cx,
      cy,
      dx - half,
      dy + 1,
      w,
      1,
      SNOW_PALETTE.driftBody,
      0.95,
    );
    drawClippedPixelStrip(
      g,
      cx,
      cy,
      dx - half + 1,
      dy,
      w - 2,
      1,
      SNOW_PALETTE.driftBody,
      0.95,
    );

    // Crisp sunlit top-left crest
    drawClippedPixelStrip(
      g,
      cx,
      cy,
      dx - half + 1,
      dy - 1,
      Math.max(3, w - 5),
      1,
      SNOW_PALETTE.driftCrest,
      1,
    );
  }

  // Subtle retro pixel snow grain & light reflections
  const grainCount = 2 + Math.floor(hash2D(gridX, gridY, 59) * 3);
  for (let i = 0; i < grainCount; i++) {
    const gu = 0.16 + hash2D(gridX, gridY, 61 + i * 7) * 0.68;
    const gv = 0.16 + hash2D(gridX, gridY, 67 + i * 7) * 0.68;
    const [gxPx, gyPx] = isoPoint(cx, cy, gu, gv);
    const dx = gxPx - Math.round(cx);
    const dy = gyPx - Math.round(cy);
    const isHighlight = hash2D(gridX, gridY, 71 + i * 7) > 0.45;
    const speckW = hash2D(gridX, gridY, 73 + i * 7) > 0.55 ? 2 : 1;

    drawClippedPixelStrip(
      g,
      cx,
      cy,
      dx,
      dy,
      speckW,
      1,
      isHighlight ? SNOW_PALETTE.speckLight : SNOW_PALETTE.speckShade,
      isHighlight ? 0.9 : 0.75,
    );
  }

  // Delicate frost & ice crystal glints
  const crystalRoll = hash2D(gridX, gridY, 83);
  if (crystalRoll > 0.7) {
    const cu = 0.22 + hash2D(gridX, gridY, 89) * 0.56;
    const cv = 0.22 + hash2D(gridX, gridY, 97) * 0.56;
    const [ix, iy] = isoPoint(cx, cy, cu, cv);
    const dx = ix - Math.round(cx);
    const dy = iy - Math.round(cy);

    if (isInsideDiamond(dx, dy, 4)) {
      const fullStar = crystalRoll > 0.86;
      if (fullStar) {
        g.rect(ix - 1, iy, 1, 1)
          .rect(ix + 1, iy, 1, 1)
          .rect(ix, iy - 1, 1, 1)
          .rect(ix, iy + 1, 1, 1)
          .fill({ color: SNOW_PALETTE.iceGlow, alpha: 0.8 });
        g.rect(ix, iy, 1, 1).fill(SNOW_PALETTE.iceCore);
      } else {
        g.rect(ix + 1, iy, 1, 1).fill({ color: SNOW_PALETTE.iceSoft, alpha: 0.9 });
        g.rect(ix, iy, 1, 1).fill(SNOW_PALETTE.iceCore);
      }
    }
  }
}

export function drawStoneTile(
  g: Graphics,
  cx: number,
  cy: number,
  gridX: number,
  gridY: number,
): void {
  // Thin mortar bed
  fillBaseDiamond(g, cx, cy, STONE_MORTAR_COLOR);

  const layoutIndex = Math.floor(
    hash2D(gridX, gridY, 101) * STONE_LAYOUTS.length,
  );
  const layout = STONE_LAYOUTS[layoutIndex] ?? (STONE_LAYOUTS[0] as readonly SlabRect[]);

  const jointHalf = 0.024;

  for (let i = 0; i < layout.length; i++) {
    const slab = layout[i] as SlabRect;
    const u0 = slab.u0 + jointHalf;
    const v0 = slab.v0 + jointHalf;
    const u1 = slab.u1 - jointHalf;
    const v1 = slab.v1 - jointHalf;

    const slabSalt = 109 + i * 31;
    const tone = pick(STONE_TONES, hash2D(gridX, gridY, slabSalt));

    fillIsoQuad(g, cx, cy, u0, v0, u1, v1, tone.base);
    drawSlabLighting(g, cx, cy, u0, v0, u1, v1, tone, 0.78, 0.72);

    // Subtle mineral surface patch for tactile stone texture
    const patchRoll = hash2D(gridX, gridY, slabSalt + 5);
    if (patchRoll > 0.35) {
      const pu = u0 + 0.08 + hash2D(gridX, gridY, slabSalt + 7) * Math.max(0.05, u1 - u0 - 0.16);
      const pv = v0 + 0.08 + hash2D(gridX, gridY, slabSalt + 11) * Math.max(0.05, v1 - v0 - 0.16);
      const [px, py] = isoPoint(cx, cy, pu, pv);
      const patchColor = patchRoll > 0.68 ? tone.hi : tone.accent;
      g.rect(px, py, 2, 1).fill({ color: patchColor, alpha: 0.45 });
    }

    // Small weathered pits / surface flecks
    const speckCount = 1 + Math.floor(hash2D(gridX, gridY, slabSalt + 13) * 2);
    for (let s = 0; s < speckCount; s++) {
      const su = u0 + 0.06 + hash2D(gridX, gridY, slabSalt + 17 + s * 3) * Math.max(0.04, u1 - u0 - 0.12);
      const sv = v0 + 0.06 + hash2D(gridX, gridY, slabSalt + 19 + s * 3) * Math.max(0.04, v1 - v0 - 0.12);
      const [sx, sy] = isoPoint(cx, cy, su, sv);
      const lighter = hash2D(gridX, gridY, slabSalt + 23 + s) > 0.5;
      g.rect(sx, sy, 1, 1).fill({
        color: lighter ? tone.hi : tone.lo,
        alpha: 0.55,
      });
    }

    // Natural hairline crack on selected slabs (strictly contained inside slab)
    const crackRoll = hash2D(gridX, gridY, slabSalt + 29);
    const slabW = u1 - u0;
    const slabH = v1 - v0;
    if (crackRoll > 0.66 && slabW >= 0.32 && slabH >= 0.36) {
      const alongU = hash2D(gridX, gridY, slabSalt + 31) > 0.5;
      const startU = u0 + slabW * (0.25 + hash2D(gridX, gridY, slabSalt + 37) * 0.35);
      const startV = v0 + slabH * (0.25 + hash2D(gridX, gridY, slabSalt + 41) * 0.35);
      const midU = Math.min(u1 - 0.06, startU + (alongU ? 0.11 : 0.05));
      const midV = Math.min(v1 - 0.06, startV + (alongU ? 0.04 : 0.11));
      const endU = Math.min(u1 - 0.05, midU + (alongU ? 0.09 : 0.08));
      const endV = Math.min(v1 - 0.05, midV + (alongU ? 0.08 : 0.06));

      drawIsoPixelLine(g, cx, cy, startU, startV, midU, midV, STONE_CRACK_COLOR, 0.8);
      drawIsoPixelLine(g, cx, cy, midU, midV, endU, endV, STONE_CRACK_COLOR, 0.65);
    }

    // Subtle worn corner chip on occasional slabs
    if (hash2D(gridX, gridY, slabSalt + 43) > 0.78) {
      const [chipX, chipY] = isoPoint(cx, cy, u1 - 0.015, v1 - 0.015);
      g.rect(chipX, chipY, 1, 1).fill({ color: STONE_MORTAR_COLOR, alpha: 0.9 });
    }
  }

  // Sparse frost dust tucked near a mortar seam for winter atmosphere
  if (hash2D(gridX, gridY, 199) > 0.76) {
    const firstSlab = layout[0] as SlabRect;
    const fu = firstSlab.u1 < 0.9 ? firstSlab.u1 : 0.5;
    const fv = firstSlab.v1 < 0.9 ? firstSlab.v1 : 0.5;
    const [fx, fy] = isoPoint(cx, cy, fu, fv);
    g.rect(fx, fy, 2, 1).fill({ color: STONE_FROST_SPECK, alpha: 0.55 });
  }
}

interface PlankSegment {
  readonly u0: number;
  readonly u1: number;
  readonly toneKeyX: number;
  readonly hasLeftEnd: boolean;
  readonly hasRightEnd: boolean;
}

export function drawWoodTile(
  g: Graphics,
  cx: number,
  cy: number,
  gridX: number,
  gridY: number,
): void {
  // Deep shadow gap beneath planks
  fillBaseDiamond(g, cx, cy, WOOD_SEAM_COLOR);

  const plankCount = 4;
  const bandStep = 1 / plankCount;
  const vSeamHalf = 0.024;
  const buttJointHalf = 0.024;

  let tileHasKnot = false;

  for (let p = 0; p < plankCount; p++) {
    const v0 = p * bandStep + vSeamHalf;
    const v1 = (p + 1) * bandStep - vSeamHalf;
    const plankSalt = 211 + p * 37;

    // Staggered butt-joint placement keeps boards continuous across tile edges
    const splitRoll = hash2D(gridX, gridY, plankSalt);
    const hasSplit = splitRoll > 0.22;
    const baseOffset = ((p * 2 + (gridY & 1)) % 4) * 0.14;
    const jitter = hash2D(gridX, gridY, plankSalt + 3) * 0.24;
    const splitU = Math.min(0.78, Math.max(0.22, 0.22 + ((baseOffset + jitter) % 0.56)));

    const segments: PlankSegment[] = hasSplit
      ? [
          {
            u0: 0.0,
            u1: splitU - buttJointHalf,
            toneKeyX: gridX,
            hasLeftEnd: false,
            hasRightEnd: true,
          },
          {
            u0: splitU + buttJointHalf,
            u1: 1.0,
            toneKeyX: gridX + 1,
            hasLeftEnd: true,
            hasRightEnd: false,
          },
        ]
      : [
          {
            u0: 0.0,
            u1: 1.0,
            toneKeyX: gridX,
            hasLeftEnd: false,
            hasRightEnd: false,
          },
        ];

    for (let s = 0; s < segments.length; s++) {
      const seg = segments[s] as PlankSegment;
      const segLen = seg.u1 - seg.u0;
      const segSalt = plankSalt + s * 17;
      const tone = pick(WOOD_TONES, hash2D(seg.toneKeyX, gridY, 307 + p * 19));

      fillIsoQuad(g, cx, cy, seg.u0, v0, seg.u1, v1, tone.base);

      // Clean flat lighting along plank edges (light from top-left)
      drawIsoPixelLine(
        g,
        cx,
        cy,
        seg.u0 + 0.015,
        v0 + 0.014,
        seg.u1 - 0.015,
        v0 + 0.014,
        tone.hi,
        0.65,
      );
      drawIsoPixelLine(
        g,
        cx,
        cy,
        seg.u0 + 0.015,
        v1 - 0.014,
        seg.u1 - 0.015,
        v1 - 0.014,
        tone.lo,
        0.68,
      );

      // Subtle bevel highlight/shade at butt-joint board ends
      if (seg.hasLeftEnd) {
        drawIsoPixelLine(
          g,
          cx,
          cy,
          seg.u0 + 0.016,
          v0 + 0.02,
          seg.u0 + 0.016,
          v1 - 0.02,
          tone.hi,
          0.55,
        );
      }
      if (seg.hasRightEnd) {
        drawIsoPixelLine(
          g,
          cx,
          cy,
          seg.u1 - 0.016,
          v0 + 0.02,
          seg.u1 - 0.016,
          v1 - 0.02,
          tone.lo,
          0.6,
        );
      }

      // Natural wood grain streaks running parallel to the plank
      const grainCount = segLen > 0.45 ? 2 : 1;
      for (let gr = 0; gr < grainCount; gr++) {
        const gStartU =
          seg.u0 + 0.06 + hash2D(gridX, gridY, segSalt + 5 + gr * 7) * Math.max(0.04, segLen - 0.24);
        const gLen = Math.min(
          seg.u1 - 0.05 - gStartU,
          0.14 + hash2D(gridX, gridY, segSalt + 9 + gr * 7) * 0.22,
        );
        if (gLen > 0.06) {
          const gV = v0 + 0.045 + hash2D(gridX, gridY, segSalt + 11 + gr * 7) * (v1 - v0 - 0.09);
          const isLightFiber = hash2D(gridX, gridY, segSalt + 13 + gr * 7) > 0.72;
          drawIsoPixelLine(
            g,
            cx,
            cy,
            gStartU,
            gV,
            gStartU + gLen,
            gV,
            isLightFiber ? tone.hi : tone.accent,
            isLightFiber ? 0.35 : 0.65,
          );
        }
      }

      // Sparse, understated organic wood knot (max one per tile)
      if (
        !tileHasKnot &&
        segLen >= 0.36 &&
        hash2D(gridX, gridY, segSalt + 29) > 0.84
      ) {
        tileHasKnot = true;
        const ku = seg.u0 + 0.14 + hash2D(gridX, gridY, segSalt + 31) * (segLen - 0.28);
        const kv = (v0 + v1) * 0.5;
        const [kx, ky] = isoPoint(cx, cy, ku, kv);

        g.rect(kx - 1, ky, 3, 1).fill({ color: tone.lo, alpha: 0.75 });
        g.rect(kx, ky, 2, 1).fill(WOOD_KNOT_CORE);
        g.rect(kx, ky - 1, 1, 1).fill({ color: tone.accent, alpha: 0.7 });
      }

      // Carpentry nail heads anchored cleanly near board butt-joints
      if (seg.hasRightEnd && segLen >= 0.18) {
        const nailU = seg.u1 - 0.06;
        const [nx1, ny1] = isoPoint(cx, cy, nailU, v0 + 0.055);
        const [nx2, ny2] = isoPoint(cx, cy, nailU, v1 - 0.055);
        g.rect(nx1, ny1, 1, 1).rect(nx2, ny2, 1, 1).fill(WOOD_NAIL_DARK);
        g.rect(nx1 - 1, ny1, 1, 1).fill({ color: WOOD_NAIL_GLINT, alpha: 0.45 });
      }
      if (seg.hasLeftEnd && segLen >= 0.18) {
        const nailU = seg.u0 + 0.06;
        const [nx1, ny1] = isoPoint(cx, cy, nailU, v0 + 0.055);
        const [nx2, ny2] = isoPoint(cx, cy, nailU, v1 - 0.055);
        g.rect(nx1, ny1, 1, 1).rect(nx2, ny2, 1, 1).fill(WOOD_NAIL_DARK);
      }
    }
  }
}

export function drawPathTile(
  g: Graphics,
  cx: number,
  cy: number,
  gridX: number,
  gridY: number,
): void {
  // Compacted earth / mortar bed between interlocking paving stones
  fillBaseDiamond(g, cx, cy, PATH_MORTAR_COLOR);

  const rowCount = 4;
  const rowStep = 1 / rowCount;
  const vJointHalf = 0.024;
  const uJointHalf = 0.022;

  for (let row = 0; row < rowCount; row++) {
    const vBase0 = row * rowStep;
    const vBase1 = (row + 1) * rowStep;
    const v0 = vBase0 + vJointHalf;
    const v1 = vBase1 - vJointHalf;

    // Alternating running-bond course divisions (tightly interlocked, no hexagons or loose circles)
    const rowSalt = 401 + row * 43;
    const isOddRow = (row + (gridY & 1)) % 2 === 1;
    const cuts: number[] = [0.0];

    if (isOddRow) {
      const c1 = 0.17 + (hash2D(gridX, gridY, rowSalt + 1) - 0.5) * 0.06;
      const c2 = 0.51 + (hash2D(gridX, gridY, rowSalt + 3) - 0.5) * 0.08;
      const c3 = 0.83 + (hash2D(gridX, gridY, rowSalt + 5) - 0.5) * 0.06;
      cuts.push(c1, c2, c3, 1.0);
    } else {
      const c1 = 0.33 + (hash2D(gridX, gridY, rowSalt + 7) - 0.5) * 0.08;
      const c2 = 0.67 + (hash2D(gridX, gridY, rowSalt + 9) - 0.5) * 0.08;
      cuts.push(c1, c2, 1.0);
    }

    for (let col = 0; col < cuts.length - 1; col++) {
      const rawU0 = cuts[col] as number;
      const rawU1 = cuts[col + 1] as number;
      const u0 = rawU0 + uJointHalf;
      const u1 = rawU1 - uJointHalf;

      if (u1 - u0 < 0.06) {
        continue;
      }

      const stoneSalt = rowSalt + col * 19;
      const tone = pick(PATH_TONES, hash2D(gridX, gridY, stoneSalt));

      fillIsoQuad(g, cx, cy, u0, v0, u1, v1, tone.base);
      drawSlabLighting(g, cx, cy, u0, v0, u1, v1, tone, 0.72, 0.68);

      // Subtle weathered foot-traffic wear fleck
      const wearRoll = hash2D(gridX, gridY, stoneSalt + 5);
      if (wearRoll > 0.56) {
        const wu = u0 + 0.04 + hash2D(gridX, gridY, stoneSalt + 7) * Math.max(0.02, u1 - u0 - 0.08);
        const wv = v0 + 0.04 + hash2D(gridX, gridY, stoneSalt + 11) * Math.max(0.02, v1 - v0 - 0.08);
        const [wx, wy] = isoPoint(cx, cy, wu, wv);
        g.rect(wx, wy, 1, 1).fill({
          color: wearRoll > 0.78 ? tone.hi : tone.accent,
          alpha: 0.6,
        });
      }

      // Gentle 1px corner wear on occasional stones for organic dressed-stone edges
      if (hash2D(gridX, gridY, stoneSalt + 13) > 0.76) {
        const [cornerX, cornerY] = isoPoint(cx, cy, u0 + 0.01, v1 - 0.01);
        g.rect(cornerX, cornerY, 1, 1).fill({ color: PATH_MORTAR_COLOR, alpha: 0.85 });
      }
    }
  }

  // Subtle winter frost speck nestled in a cobblestone joint
  if (hash2D(gridX, gridY, 577) > 0.68) {
    const frostRow = 1 + Math.floor(hash2D(gridX, gridY, 587) * 2);
    const frostU = 0.25 + hash2D(gridX, gridY, 593) * 0.5;
    const [fx, fy] = isoPoint(cx, cy, frostU, frostRow * rowStep);
    g.rect(fx, fy, 1, 1).fill({ color: PATH_FROST_SPECK, alpha: 0.65 });
  }
}

export function drawTerrainTile(
  g: Graphics,
  type: TerrainType,
  cx: number,
  cy: number,
  gridX: number,
  gridY: number,
): void {
  switch (type) {
    case 'snow':
      drawSnowTile(g, cx, cy, gridX, gridY);
      break;
    case 'stone':
      drawStoneTile(g, cx, cy, gridX, gridY);
      break;
    case 'wood':
      drawWoodTile(g, cx, cy, gridX, gridY);
      break;
    case 'path':
      drawPathTile(g, cx, cy, gridX, gridY);
      break;
  }
}

export class SnowTerrain extends Container {
  public readonly tileWidth = TILE_WIDTH;
  public readonly tileHeight = TILE_HEIGHT;

  private readonly terrainGraphics: Graphics;
  private readonly tiles: Map<string, TerrainType>;
  private readonly defaultTerrain: TerrainType;
  private gridWidth: number;
  private gridHeight: number;
  private originX: number;
  private originY: number;

  constructor(options: SnowTerrainOptions = {}) {
    super();
    this.gridWidth = options.width ?? 0;
    this.gridHeight = options.height ?? 0;
    this.defaultTerrain = options.defaultTerrain ?? 'snow';
    this.originX = options.originX ?? 0;
    this.originY = options.originY ?? 0;

    this.tiles = new Map<string, TerrainType>();
    this.terrainGraphics = new Graphics();
    this.addChild(this.terrainGraphics);

    if (this.gridWidth > 0 && this.gridHeight > 0) {
      for (let gy = 0; gy < this.gridHeight; gy++) {
        for (let gx = 0; gx < this.gridWidth; gx++) {
          this.tiles.set(this.tileKey(gx, gy), this.defaultTerrain);
        }
      }
      this.rebuild();
    }
  }

  public setOrigin(x: number, y: number, redraw = true): void {
    this.originX = x;
    this.originY = y;
    if (redraw) {
      this.rebuild();
    }
  }

  public gridToScreen(gridX: number, gridY: number): ScreenPoint {
    return {
      x: Math.round(this.originX + (gridX - gridY) * TILE_HALF_WIDTH),
      y: Math.round(this.originY + (gridX + gridY) * TILE_HALF_HEIGHT),
    };
  }

  public screenToGrid(screenX: number, screenY: number): TerrainCoord {
    const localX = screenX - this.originX;
    const localY = screenY - this.originY;
    const gridX = Math.floor(
      (localX / TILE_HALF_WIDTH + localY / TILE_HALF_HEIGHT) * 0.5,
    );
    const gridY = Math.floor(
      (localY / TILE_HALF_HEIGHT - localX / TILE_HALF_WIDTH) * 0.5,
    );
    return { gridX, gridY };
  }

  public getTile(gridX: number, gridY: number): TerrainType {
    return this.tiles.get(this.tileKey(gridX, gridY)) ?? this.defaultTerrain;
  }

  public setTile(
    gridX: number,
    gridY: number,
    type: TerrainType,
    redraw = true,
  ): void {
    this.tiles.set(this.tileKey(gridX, gridY), type);
    if (gridX + 1 > this.gridWidth) {
      this.gridWidth = gridX + 1;
    }
    if (gridY + 1 > this.gridHeight) {
      this.gridHeight = gridY + 1;
    }
    if (redraw) {
      this.rebuild();
    }
  }

  public setMap(grid: readonly (readonly TerrainType[])[]): void {
    this.tiles.clear();
    this.gridHeight = grid.length;
    this.gridWidth = 0;

    for (let gy = 0; gy < grid.length; gy++) {
      const row = grid[gy];
      if (!row) {
        continue;
      }
      if (row.length > this.gridWidth) {
        this.gridWidth = row.length;
      }
      for (let gx = 0; gx < row.length; gx++) {
        const terrain = row[gx];
        if (terrain) {
          this.tiles.set(this.tileKey(gx, gy), terrain);
        }
      }
    }

    this.rebuild();
  }

  public drawTile(
    target: Graphics,
    type: TerrainType,
    gridX: number,
    gridY: number,
    cx?: number,
    cy?: number,
  ): void {
    const pos =
      cx !== undefined && cy !== undefined
        ? { x: cx, y: cy }
        : this.gridToScreen(gridX, gridY);
    drawTerrainTile(target, type, pos.x, pos.y, gridX, gridY);
  }

  public rebuild(): void {
    this.terrainGraphics.clear();

    const coords: TerrainCoord[] = [];
    for (const key of this.tiles.keys()) {
      const sep = key.indexOf(',');
      const gridX = Number(key.slice(0, sep));
      const gridY = Number(key.slice(sep + 1));
      coords.push({ gridX, gridY });
    }

    // Painter's order (back-to-front isometric depth)
    coords.sort((a, b) => {
      const depthDiff = a.gridX + a.gridY - (b.gridX + b.gridY);
      return depthDiff !== 0 ? depthDiff : a.gridX - b.gridX;
    });

    for (let i = 0; i < coords.length; i++) {
      const coord = coords[i] as TerrainCoord;
      const type = this.getTile(coord.gridX, coord.gridY);
      const { x, y } = this.gridToScreen(coord.gridX, coord.gridY);
      drawTerrainTile(this.terrainGraphics, type, x, y, coord.gridX, coord.gridY);
    }
  }

  public clearTerrain(): void {
    this.tiles.clear();
    this.terrainGraphics.clear();
  }

  private tileKey(gridX: number, gridY: number): string {
    return `${gridX},${gridY}`;
  }
}

export default SnowTerrain;