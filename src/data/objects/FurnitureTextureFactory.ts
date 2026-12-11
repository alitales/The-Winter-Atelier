import { Texture } from 'pixi.js';

export type RotationStep = 0 | 1 | 2 | 3;

interface IsoBox {
  readonly u0: number;
  readonly v0: number;
  readonly u1: number;
  readonly v1: number;
  readonly z0: number;
  readonly z1: number;
  readonly top: string;
  readonly left: string;
  readonly right: string;
  readonly outline?: string;
}

interface IsoModelSpec {
  readonly cols: number;
  readonly rows: number;
  readonly boxes: readonly IsoBox[];
  readonly shadow?: boolean;
}

interface PineTreeSpec {
  readonly tiers: number;
  readonly baseWidth: number;
  readonly totalHeight: number;
  readonly trunkHeight: number;
  readonly snowy: boolean;
  readonly hasPot: boolean;
  readonly hasStar: boolean;
}

const TILE_HALF_W = 32;
const TILE_HALF_H = 16;

function shiftHexColor(hex: string, delta: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const num = parseInt(clean, 16);
  const r = Math.max(0, Math.min(255, ((num >> 16) & 255) + delta));
  const g = Math.max(0, Math.min(255, ((num >> 8) & 255) + delta));
  const b = Math.max(0, Math.min(255, (num & 255) + delta));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

function renderPixelPineTree(spec: PineTreeSpec): Texture {
  const maxAbsX = Math.max(48, Math.ceil(spec.baseWidth / 2) + 14);
  const maxAbsY = Math.max(56, spec.totalHeight + 24);
  const width = maxAbsX * 2;
  const height = maxAbsY * 2;
  const cx = maxAbsX;
  const cy = maxAbsY;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not create 2D context for pine tree.');
  }
  ctx.imageSmoothingEnabled = false;

  // Isometric ground shadow
  ctx.save();
  ctx.beginPath();
  const sw = Math.round(spec.baseWidth * 0.52);
  const sh = Math.round(sw * 0.5);
  ctx.moveTo(cx, cy - sh);
  ctx.lineTo(cx + sw, cy);
  ctx.lineTo(cx, cy + sh);
  ctx.lineTo(cx - sw, cy);
  ctx.closePath();
  ctx.fillStyle = '#09121c';
  ctx.globalAlpha = 0.22;
  ctx.fill();
  ctx.restore();

  // Trunk or festive indoor pot
  const baseY = cy + 4;
  if (spec.hasPot) {
    ctx.fillStyle = '#942630';
    ctx.fillRect(cx - 8, baseY - 12, 16, 12);
    ctx.fillStyle = '#b83540';
    ctx.fillRect(cx - 8, baseY - 12, 9, 12);
    ctx.fillStyle = '#f0c975';
    ctx.fillRect(cx - 9, baseY - 14, 18, 3);
    ctx.strokeStyle = '#4a1218';
    ctx.lineWidth = 1;
    ctx.strokeRect(cx - 8.5, baseY - 12.5, 17, 12);
  } else {
    const tw = Math.max(6, Math.round(spec.baseWidth * 0.14));
    ctx.fillStyle = '#472a18';
    ctx.fillRect(cx - Math.floor(tw / 2), baseY - spec.trunkHeight, tw, spec.trunkHeight);
    ctx.fillStyle = '#6b4228';
    ctx.fillRect(cx - Math.floor(tw / 2), baseY - spec.trunkHeight, Math.ceil(tw / 2), spec.trunkHeight);
  }

  // Organic layered pine tiers (bottom to top)
  const foliageStart = baseY - spec.trunkHeight + 4;
  const foliageHeight = spec.totalHeight - spec.trunkHeight;
  const tierStep = foliageHeight / (spec.tiers + 0.35);

  const ornamentColors = ['#ff5c66', '#ffd666', '#7ad4ff', '#ff9966'];

  for (let i = 0; i < spec.tiers; i++) {
    const t = i / Math.max(1, spec.tiers - 1);
    const tierW = Math.round(spec.baseWidth * (1 - t * 0.64));
    const tierH = Math.round(tierStep * 1.55);
    const tierBottom = Math.round(foliageStart - i * tierStep);
    const tierTop = tierBottom - tierH;
    const halfW = Math.floor(tierW / 2);

    // Pixel-stepped conical bough with scalloped bottom branches
    for (let y = tierTop; y <= tierBottom; y += 2) {
      const progress = (y - tierTop) / Math.max(1, tierH);
      const rowHalf = Math.max(1, Math.round(halfW * progress));

      // Slight branch scallop at the bottom edge of each tier
      const isBottomEdge = y >= tierBottom - 3;

      for (let x = -rowHalf; x <= rowHalf; x += 2) {
        if (isBottomEdge && Math.abs(x) % 6 === 2) continue;

        const isLeftLit = x < 0;
        const isEdge = Math.abs(x) >= rowHalf - 2;

        let color = isLeftLit ? '#2c6e49' : '#1b4730';
        if (i >= spec.tiers - 2 && isLeftLit) color = '#368257';
        if (isEdge) color = isLeftLit ? '#1e4f34' : '#112e1f';

        // Snow resting on upper slope of each bough
        if (spec.snowy && progress < 0.42 && Math.abs(x) <= rowHalf - 1) {
          color = isLeftLit ? '#ffffff' : '#d8e8f5';
        } else if (spec.snowy && isBottomEdge && Math.abs(x) >= rowHalf - 5) {
          color = isLeftLit ? '#eef6fc' : '#c6dced';
        }

        ctx.fillStyle = color;
        ctx.fillRect(cx + x, y, 2, 2);
      }
    }

    // Crisp pixel ornaments nestled inside the boughs
    if (tierW >= 18) {
      const ox1 = cx - Math.round(halfW * 0.42);
      const oy1 = Math.round(tierBottom - tierH * 0.34);
      const c1 = ornamentColors[i % ornamentColors.length]!;
      ctx.fillStyle = c1;
      ctx.fillRect(ox1, oy1, 3, 3);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(ox1, oy1, 1, 1);

      const ox2 = cx + Math.round(halfW * 0.32);
      const oy2 = Math.round(tierBottom - tierH * 0.48);
      const c2 = ornamentColors[(i + 2) % ornamentColors.length]!;
      ctx.fillStyle = c2;
      ctx.fillRect(ox2, oy2, 3, 3);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(ox2, oy2, 1, 1);
    }
  }

  // Top star or snowy tip
  const apexY = Math.round(foliageStart - (spec.tiers - 1) * tierStep - tierStep * 1.55);
  if (spec.hasStar) {
    ctx.fillStyle = '#ffdf73';
    ctx.fillRect(cx - 1, apexY - 6, 3, 9);
    ctx.fillRect(cx - 4, apexY - 3, 9, 3);
    ctx.fillStyle = '#fff9d6';
    ctx.fillRect(cx - 1, apexY - 3, 3, 3);
  } else if (spec.snowy) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - 2, apexY - 2, 4, 4);
  }

  const texture = Texture.from(canvas);
  texture.source.scaleMode = 'nearest';
  return texture;
}

const PINE_TREE_SPECS: Record<string, PineTreeSpec> = {
  'small-tree': {
    tiers: 4,
    baseWidth: 42,
    totalHeight: 58,
    trunkHeight: 11,
    snowy: true,
    hasPot: false,
    hasStar: false,
  },
  'medium-tree': {
    tiers: 5,
    baseWidth: 50,
    totalHeight: 74,
    trunkHeight: 13,
    snowy: true,
    hasPot: false,
    hasStar: false,
  },
  'large-tree': {
    tiers: 6,
    baseWidth: 58,
    totalHeight: 92,
    trunkHeight: 16,
    snowy: true,
    hasPot: false,
    hasStar: true,
  },
  'indoor-tree': {
    tiers: 5,
    baseWidth: 44,
    totalHeight: 66,
    trunkHeight: 12,
    snowy: false,
    hasPot: true,
    hasStar: true,
  },
};

function rotateBox(
  box: IsoBox,
  cols: number,
  rows: number,
  rotation: RotationStep,
): IsoBox {
  let u0 = box.u0;
  let u1 = box.u1;
  let v0 = box.v0;
  let v1 = box.v1;

  if (rotation === 1) {
    u0 = box.v0;
    u1 = box.v1;
    v0 = cols - box.u1;
    v1 = cols - box.u0;
  } else if (rotation === 2) {
    u0 = cols - box.u1;
    u1 = cols - box.u0;
    v0 = rows - box.v1;
    v1 = rows - box.v0;
  } else if (rotation === 3) {
    u0 = rows - box.v1;
    u1 = rows - box.v0;
    v0 = box.u0;
    v1 = box.u1;
  }

  return {
    ...box,
    u0,
    u1,
    v0,
    v1,
  };
}

function sortBoxesBackToFront(boxes: readonly IsoBox[]): IsoBox[] {
  const n = boxes.length;
  const inDegree = new Array<number>(n).fill(0);
  const adj: number[][] = Array.from({ length: n }, () => []);
  const eps = 0.001;

  for (let i = 0; i < n; i++) {
    const a = boxes[i]!;
    for (let j = i + 1; j < n; j++) {
      const b = boxes[j]!;

      const aBeforeB =
        a.u1 <= b.u0 + eps ||
        a.v1 <= b.v0 + eps ||
        a.z1 <= b.z0 + eps;

      const bBeforeA =
        b.u1 <= a.u0 + eps ||
        b.v1 <= a.v0 + eps ||
        b.z1 <= a.z0 + eps;

      if (aBeforeB && !bBeforeA) {
        adj[i]!.push(j);
        inDegree[j]!++;
      } else if (bBeforeA && !aBeforeB) {
        adj[j]!.push(i);
        inDegree[i]!++;
      }
    }
  }

  const score = (idx: number): number => {
    const b = boxes[idx]!;
    return (b.u0 + b.u1 + b.v0 + b.v1) * 100 + b.z0;
  };

  const ready: number[] = [];
  for (let i = 0; i < n; i++) {
    if (inDegree[i] === 0) {
      ready.push(i);
    }
  }

  const ordered: IsoBox[] = [];
  const visited = new Set<number>();

  while (ready.length > 0) {
    ready.sort((a, b) => score(a) - score(b));
    const current = ready.shift()!;
    visited.add(current);
    ordered.push(boxes[current]!);

    for (const next of adj[current]!) {
      inDegree[next]!--;
      if (inDegree[next] === 0) {
        ready.push(next);
      }
    }
  }

  if (ordered.length < n) {
    for (let i = 0; i < n; i++) {
      if (!visited.has(i)) {
        ordered.push(boxes[i]!);
      }
    }
  }

  return ordered;
}

function renderIsoModel(
  spec: IsoModelSpec,
  rotation: RotationStep,
): Texture {
  const outCols = rotation % 2 === 1 ? spec.rows : spec.cols;
  const outRows = rotation % 2 === 1 ? spec.cols : spec.rows;

  const rotated = spec.boxes.map((b) =>
    rotateBox(b, spec.cols, spec.rows, rotation),
  );
  const sorted = sortBoxesBackToFront(rotated);

  const project = (u: number, v: number, z: number): [number, number] => {
    const uc = u - outCols / 2;
    const vc = v - outRows / 2;
    return [
      Math.round((uc - vc) * TILE_HALF_W),
      Math.round((uc + vc) * TILE_HALF_H - z),
    ];
  };

  let maxAbsX = 48;
  let maxAbsY = 48;

  for (const b of sorted) {
    const corners: [number, number][] = [
      project(b.u0, b.v0, b.z1),
      project(b.u1, b.v0, b.z1),
      project(b.u1, b.v1, b.z1),
      project(b.u0, b.v1, b.z1),
      project(b.u0, b.v1, b.z0),
      project(b.u1, b.v1, b.z0),
      project(b.u1, b.v0, b.z0),
    ];

    for (const [x, y] of corners) {
      maxAbsX = Math.max(maxAbsX, Math.abs(x) + 8);
      maxAbsY = Math.max(maxAbsY, Math.abs(y) + 8);
    }
  }

  const width = maxAbsX * 2;
  const height = maxAbsY * 2;
  const cx = maxAbsX;
  const cy = maxAbsY;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not create 2D context for isometric furniture.');
  }
  ctx.imageSmoothingEnabled = false;

  const tracePoly = (pts: readonly [number, number][]): void => {
    ctx.beginPath();
    ctx.moveTo(cx + pts[0]![0], cy + pts[0]![1]);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(cx + pts[i]![0], cy + pts[i]![1]);
    }
    ctx.closePath();
  };

  const drawShadedFace = (
    pts: readonly [number, number][],
    baseColor: string,
    stroke: string | undefined,
    faceType: 'top' | 'left' | 'right',
    seed: number,
  ): void => {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    for (const [x, y] of pts) {
      const sx = cx + x;
      const sy = cy + y;
      if (sx < minX) minX = sx;
      if (sy < minY) minY = sy;
      if (sx > maxX) maxX = sx;
      if (sy > maxY) maxY = sy;
    }

    ctx.save();
    tracePoly(pts);

    const grad =
      faceType === 'top'
        ? ctx.createLinearGradient(minX, minY, maxX, maxY)
        : ctx.createLinearGradient(minX, minY, minX, maxY);

    if (faceType === 'top') {
      grad.addColorStop(0, shiftHexColor(baseColor, 14));
      grad.addColorStop(0.55, baseColor);
      grad.addColorStop(1, shiftHexColor(baseColor, -10));
    } else if (faceType === 'left') {
      grad.addColorStop(0, shiftHexColor(baseColor, 6));
      grad.addColorStop(0.7, baseColor);
      grad.addColorStop(1, shiftHexColor(baseColor, -16));
    } else {
      grad.addColorStop(0, shiftHexColor(baseColor, 4));
      grad.addColorStop(0.65, baseColor);
      grad.addColorStop(1, shiftHexColor(baseColor, -20));
    }

    ctx.fillStyle = grad;
    ctx.fill();

    const spanW = maxX - minX;
    const spanH = maxY - minY;
    if (spanW >= 8 && spanH >= 6) {
      ctx.clip();
      const specks = Math.min(8, Math.floor((spanW * spanH) / 72));
      for (let i = 0; i < specks; i++) {
        const h1 = Math.abs(Math.sin((seed + i * 19.7) * 12.9898) * 43758.5453) % 1;
        const h2 = Math.abs(Math.sin((seed + i * 31.3) * 78.233) * 43758.5453) % 1;
        const px = Math.round(minX + h1 * spanW);
        const py = Math.round(minY + h2 * spanH);
        ctx.fillStyle =
          i % 2 === 0
            ? shiftHexColor(baseColor, 18)
            : shiftHexColor(baseColor, -18);
        ctx.globalAlpha = 0.28;
        ctx.fillRect(px, py, 2, 1);
      }
      ctx.globalAlpha = 1;
    }

    ctx.restore();

    if (stroke) {
      ctx.save();
      tracePoly(pts);
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.1;
      ctx.stroke();
      ctx.restore();
    }
  };

  if (spec.shadow !== false) {
    const pad = 0.04;
    const shadowPts: [number, number][] = [
      project(pad, pad, 0),
      project(outCols - pad, pad, 0),
      project(outCols - pad, outRows - pad, 0),
      project(pad, outRows - pad, 0),
    ];
    ctx.save();
    tracePoly(shadowPts);
    ctx.fillStyle = '#09121c';
    ctx.globalAlpha = 0.22;
    ctx.fill();
    ctx.restore();
  }

  for (let idx = 0; idx < sorted.length; idx++) {
    const b = sorted[idx]!;
    const outline = b.outline ?? shiftHexColor(b.right, -34);

    const p001 = project(b.u0, b.v0, b.z1);
    const p101 = project(b.u1, b.v0, b.z1);
    const p111 = project(b.u1, b.v1, b.z1);
    const p011 = project(b.u0, b.v1, b.z1);

    const p010 = project(b.u0, b.v1, b.z0);
    const p110 = project(b.u1, b.v1, b.z0);
    const p100 = project(b.u1, b.v0, b.z0);

    if (b.z1 > b.z0) {
      drawShadedFace([p011, p111, p110, p010], b.left, outline, 'left', idx * 7 + 1);
      drawShadedFace([p111, p101, p100, p110], b.right, outline, 'right', idx * 7 + 2);
    }

    drawShadedFace([p001, p101, p111, p011], b.top, outline, 'top', idx * 7 + 3);

    if (b.z1 > b.z0) {
      ctx.save();
      ctx.strokeStyle = shiftHexColor(b.top, 26);
      ctx.globalAlpha = 0.6;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx + p011[0], cy + p011[1]);
      ctx.lineTo(cx + p111[0], cy + p111[1]);
      ctx.lineTo(cx + p101[0], cy + p101[1]);
      ctx.stroke();
      ctx.restore();
    }
  }

  const texture = Texture.from(canvas);
  texture.source.scaleMode = 'nearest';
  return texture;
}

// ==========================================
// ISOMETRIC MODELS (GARDEN + INTERIOR)
// ==========================================

const MODELS: Record<string, IsoModelSpec> = {
  shrub: {
    cols: 1,
    rows: 1,
    boxes: [
      { u0: 0.12, v0: 0.20, u1: 0.62, v1: 0.74, z0: 0, z1: 12, top: '#2b6645', left: '#1f4d33', right: '#153825' },
      { u0: 0.38, v0: 0.26, u1: 0.88, v1: 0.80, z0: 0, z1: 15, top: '#357a53', left: '#265c3e', right: '#1a422c' },
      { u0: 0.24, v0: 0.14, u1: 0.72, v1: 0.60, z0: 6, z1: 18, top: '#3f8c60', left: '#2e6b48', right: '#204d33' },
      { u0: 0.28, v0: 0.18, u1: 0.66, v1: 0.54, z0: 18, z1: 20, top: '#ffffff', left: '#dceaf6', right: '#c0d5e8', outline: '#8ba4ba' },
      { u0: 0.46, v0: 0.38, u1: 0.82, v1: 0.72, z0: 15, z1: 17, top: '#f5faff', left: '#dceaf6', right: '#c0d5e8', outline: '#8ba4ba' },
      { u0: 0.22, v0: 0.62, u1: 0.30, v1: 0.70, z0: 8, z1: 11, top: '#e03e4b', left: '#b82b37', right: '#8f1f28' },
      { u0: 0.68, v0: 0.68, u1: 0.76, v1: 0.76, z0: 10, z1: 13, top: '#e03e4b', left: '#b82b37', right: '#8f1f28' },
    ],
  },

  rock: {
    cols: 1,
    rows: 1,
    boxes: [
      { u0: 0.12, v0: 0.18, u1: 0.78, v1: 0.84, z0: 0, z1: 11, top: '#838f9c', left: '#646f7a', right: '#4b545e' },
      { u0: 0.24, v0: 0.12, u1: 0.86, v1: 0.68, z0: 0, z1: 16, top: '#94a0ad', left: '#737f8c', right: '#58626e' },
      { u0: 0.34, v0: 0.24, u1: 0.74, v1: 0.58, z0: 16, z1: 21, top: '#a6b2bf', left: '#828e9c', right: '#636e7a' },
      { u0: 0.36, v0: 0.26, u1: 0.72, v1: 0.56, z0: 21, z1: 23, top: '#ffffff', left: '#dceaf6', right: '#c0d5e8', outline: '#8ba4ba' },
    ],
  },

  'street-lamp': {
    cols: 1,
    rows: 1,
    boxes: [
      { u0: 0.26, v0: 0.26, u1: 0.74, v1: 0.74, z0: 0, z1: 6, top: '#3c434d', left: '#2a3038', right: '#1d2126' },
      { u0: 0.34, v0: 0.34, u1: 0.66, v1: 0.66, z0: 6, z1: 13, top: '#464e59', left: '#323840', right: '#23272e' },
      { u0: 0.44, v0: 0.44, u1: 0.56, v1: 0.56, z0: 13, z1: 48, top: '#3c434d', left: '#2a3038', right: '#1d2126' },
      { u0: 0.32, v0: 0.46, u1: 0.68, v1: 0.54, z0: 42, z1: 45, top: '#464e59', left: '#323840', right: '#23272e' },
      { u0: 0.34, v0: 0.34, u1: 0.66, v1: 0.66, z0: 48, z1: 60, top: '#fff2c2', left: '#ffda7a', right: '#e6b242', outline: '#594222' },
      { u0: 0.28, v0: 0.28, u1: 0.72, v1: 0.72, z0: 60, z1: 64, top: '#353b45', left: '#242930', right: '#181b21' },
      { u0: 0.34, v0: 0.34, u1: 0.66, v1: 0.66, z0: 64, z1: 66, top: '#ffffff', left: '#dceaf6', right: '#c0d5e8', outline: '#8ba4ba' },
    ],
  },

  'gift-red': {
    cols: 1,
    rows: 1,
    boxes: [
      { u0: 0.20, v0: 0.20, u1: 0.80, v1: 0.80, z0: 0, z1: 16, top: '#d63e4a', left: '#b32d38', right: '#8c2029' },
      { u0: 0.16, v0: 0.16, u1: 0.84, v1: 0.84, z0: 16, z1: 20, top: '#e34b57', left: '#bf343f', right: '#96242d' },
      { u0: 0.43, v0: 0.15, u1: 0.57, v1: 0.85, z0: 0, z1: 21, top: '#ffde7d', left: '#ebb844', right: '#c49229', outline: '#8c6518' },
      { u0: 0.15, v0: 0.43, u1: 0.85, v1: 0.57, z0: 0, z1: 21, top: '#ffde7d', left: '#ebb844', right: '#c49229', outline: '#8c6518' },
      { u0: 0.32, v0: 0.42, u1: 0.48, v1: 0.58, z0: 21, z1: 26, top: '#ffe99e', left: '#f2c455', right: '#cc9b2e', outline: '#8c6518' },
      { u0: 0.52, v0: 0.42, u1: 0.68, v1: 0.58, z0: 21, z1: 26, top: '#ffe99e', left: '#f2c455', right: '#cc9b2e', outline: '#8c6518' },
    ],
  },

  'cozy-sofa': {
    cols: 2,
    rows: 1,
    boxes: [
      { u0: 0.08, v0: 0.08, u1: 0.22, v1: 0.22, z0: 0, z1: 4, top: '#4a301e', left: '#3d271a', right: '#2e1d13' },
      { u0: 1.78, v0: 0.08, u1: 1.92, v1: 0.22, z0: 0, z1: 4, top: '#4a301e', left: '#3d271a', right: '#2e1d13' },
      { u0: 0.08, v0: 0.72, u1: 0.22, v1: 0.86, z0: 0, z1: 4, top: '#4a301e', left: '#3d271a', right: '#2e1d13' },
      { u0: 1.78, v0: 0.72, u1: 1.92, v1: 0.86, z0: 0, z1: 4, top: '#4a301e', left: '#3d271a', right: '#2e1d13' },
      { u0: 0.06, v0: 0.06, u1: 1.94, v1: 0.88, z0: 4, z1: 11, top: '#782834', left: '#66212b', right: '#4f1820' },
      { u0: 0.06, v0: 0.06, u1: 1.94, v1: 0.30, z0: 11, z1: 28, top: '#a63e4d', left: '#852e3b', right: '#66212b' },
      { u0: 0.24, v0: 0.30, u1: 0.99, v1: 0.90, z0: 11, z1: 17, top: '#b54958', left: '#913441', right: '#70242f' },
      { u0: 1.01, v0: 0.30, u1: 1.76, v1: 0.90, z0: 11, z1: 17, top: '#b54958', left: '#913441', right: '#70242f' },
      { u0: 0.04, v0: 0.10, u1: 0.24, v1: 0.88, z0: 11, z1: 22, top: '#993745', left: '#7d2a36', right: '#5e1e27' },
      { u0: 1.76, v0: 0.10, u1: 1.96, v1: 0.88, z0: 11, z1: 22, top: '#993745', left: '#7d2a36', right: '#5e1e27' },
      { u0: 0.28, v0: 0.30, u1: 0.58, v1: 0.50, z0: 17, z1: 25, top: '#f5e4c3', left: '#dec8a0', right: '#bfa880' },
      { u0: 1.42, v0: 0.30, u1: 1.72, v1: 0.50, z0: 17, z1: 25, top: '#ebbf6e', left: '#cfa151', right: '#ad823a' },
    ],
  },

  armchair: {
    cols: 1,
    rows: 1,
    boxes: [
      { u0: 0.10, v0: 0.10, u1: 0.90, v1: 0.88, z0: 0, z1: 9, top: '#2b5240', left: '#234233', right: '#1a3327' },
      { u0: 0.10, v0: 0.08, u1: 0.90, v1: 0.32, z0: 9, z1: 28, top: '#4a8066', left: '#396651', right: '#294d3c' },
      { u0: 0.24, v0: 0.32, u1: 0.76, v1: 0.88, z0: 9, z1: 16, top: '#589477', left: '#41735b', right: '#305744' },
      { u0: 0.08, v0: 0.14, u1: 0.24, v1: 0.86, z0: 9, z1: 21, top: '#43755d', left: '#345e4a', right: '#264737' },
      { u0: 0.76, v0: 0.14, u1: 0.92, v1: 0.86, z0: 9, z1: 21, top: '#43755d', left: '#345e4a', right: '#264737' },
      { u0: 0.34, v0: 0.33, u1: 0.66, v1: 0.52, z0: 16, z1: 23, top: '#c94952', left: '#a63840', right: '#802930' },
    ],
  },

  'winter-bed': {
    cols: 2,
    rows: 2,
    boxes: [
      { u0: 0.08, v0: 0.08, u1: 1.92, v1: 1.92, z0: 2, z1: 10, top: '#6e472d', left: '#593822', right: '#422918' },
      { u0: 0.06, v0: 0.05, u1: 1.94, v1: 0.20, z0: 2, z1: 30, top: '#8c5d3c', left: '#6e472d', right: '#523420' },
      { u0: 0.06, v0: 1.84, u1: 1.94, v1: 1.95, z0: 2, z1: 16, top: '#8c5d3c', left: '#6e472d', right: '#523420' },
      { u0: 0.12, v0: 0.20, u1: 1.88, v1: 0.82, z0: 10, z1: 16, top: '#f7eedc', left: '#dfd3bc', right: '#c4b89f' },
      { u0: 0.22, v0: 0.24, u1: 0.92, v1: 0.64, z0: 16, z1: 21, top: '#ffffff', left: '#e6dfd0', right: '#cfc7b6' },
      { u0: 1.08, v0: 0.24, u1: 1.78, v1: 0.64, z0: 16, z1: 21, top: '#ffffff', left: '#e6dfd0', right: '#cfc7b6' },
      { u0: 0.10, v0: 0.80, u1: 1.90, v1: 1.84, z0: 10, z1: 18, top: '#b53a47', left: '#942c37', right: '#702029' },
      { u0: 0.10, v0: 0.80, u1: 1.90, v1: 0.96, z0: 18, z1: 19, top: '#f2dbb1', left: '#d9be8d', right: '#b89c6c' },
    ],
  },

  bookshelf: {
    cols: 1,
    rows: 1,
    boxes: [
      { u0: 0.08, v0: 0.05, u1: 0.92, v1: 0.48, z0: 0, z1: 52, top: '#85583a', left: '#5c3b25', right: '#422918' },
      { u0: 0.14, v0: 0.42, u1: 0.86, v1: 0.50, z0: 6, z1: 14, top: '#b8424a', left: '#9e353d', right: '#78262c' },
      { u0: 0.14, v0: 0.42, u1: 0.86, v1: 0.50, z0: 18, z1: 26, top: '#3f785f', left: '#32614c', right: '#244737' },
      { u0: 0.14, v0: 0.42, u1: 0.86, v1: 0.50, z0: 30, z1: 38, top: '#4a7296', left: '#3a5c7a', right: '#2a445c' },
      { u0: 0.14, v0: 0.42, u1: 0.86, v1: 0.50, z0: 41, z1: 48, top: '#d4a650', left: '#b58a3c', right: '#8c692a' },
      { u0: 0.04, v0: 0.03, u1: 0.96, v1: 0.52, z0: 52, z1: 56, top: '#9c6a47', left: '#784f34', right: '#593924' },
    ],
  },

  'dining-table': {
    cols: 2,
    rows: 1,
    boxes: [
      { u0: 0.10, v0: 0.12, u1: 0.24, v1: 0.26, z0: 0, z1: 18, top: '#5c3b25', left: '#4a2e1c', right: '#382214' },
      { u0: 1.76, v0: 0.12, u1: 1.90, v1: 0.26, z0: 0, z1: 18, top: '#5c3b25', left: '#4a2e1c', right: '#382214' },
      { u0: 0.10, v0: 0.74, u1: 0.24, v1: 0.88, z0: 0, z1: 18, top: '#5c3b25', left: '#4a2e1c', right: '#382214' },
      { u0: 1.76, v0: 0.74, u1: 1.90, v1: 0.88, z0: 0, z1: 18, top: '#5c3b25', left: '#4a2e1c', right: '#382214' },
      { u0: 0.04, v0: 0.06, u1: 1.96, v1: 0.94, z0: 18, z1: 22, top: '#a67149', left: '#7d5234', right: '#5e3c25' },
      { u0: 0.78, v0: 0.06, u1: 1.22, v1: 0.94, z0: 22, z1: 23, top: '#f5e8ce', left: '#dbcca8', right: '#bfb08c' },
      { u0: 0.94, v0: 0.44, u1: 1.06, v1: 0.56, z0: 23, z1: 30, top: '#fff5db', left: '#e6d8b8', right: '#c9ba9b' },
      { u0: 0.97, v0: 0.47, u1: 1.03, v1: 0.53, z0: 30, z1: 33, top: '#ffe078', left: '#ffba42', right: '#e69422', outline: '#e69422' },
    ],
  },

  'cozy-rug': {
    cols: 2,
    rows: 2,
    shadow: false,
    boxes: [
      { u0: 0.06, v0: 0.06, u1: 1.94, v1: 1.94, z0: 0, z1: 1, top: '#802a36', left: '#5c1d26', right: '#47151c', outline: '#47151c' },
      { u0: 0.22, v0: 0.22, u1: 1.78, v1: 1.78, z0: 1, z1: 1, top: '#d9b46c', left: '#d9b46c', right: '#d9b46c', outline: '#b5904c' },
      { u0: 0.34, v0: 0.34, u1: 1.66, v1: 1.66, z0: 1, z1: 1, top: '#2e5748', left: '#2e5748', right: '#2e5748', outline: '#224236' },
      { u0: 0.66, v0: 0.66, u1: 1.34, v1: 1.34, z0: 1, z1: 1, top: '#ebd9ba', left: '#ebd9ba', right: '#ebd9ba', outline: '#c7b391' },
    ],
  },

  fireplace: {
    cols: 2,
    rows: 1,
    boxes: [
      { u0: 0.06, v0: 0.04, u1: 1.94, v1: 0.86, z0: 0, z1: 6, top: '#848d96', left: '#606870', right: '#4a5159' },
      { u0: 0.14, v0: 0.06, u1: 0.64, v1: 0.68, z0: 6, z1: 32, top: '#7d8691', left: '#636b75', right: '#4c535c' },
      { u0: 1.36, v0: 0.06, u1: 1.86, v1: 0.68, z0: 6, z1: 32, top: '#7d8691', left: '#636b75', right: '#4c535c' },
      { u0: 0.64, v0: 0.06, u1: 1.36, v1: 0.28, z0: 6, z1: 28, top: '#242022', left: '#1a1719', right: '#141214' },
      { u0: 0.72, v0: 0.34, u1: 1.28, v1: 0.56, z0: 6, z1: 11, top: '#78482c', left: '#59341e', right: '#402414' },
      { u0: 0.64, v0: 0.06, u1: 1.36, v1: 0.68, z0: 26, z1: 32, top: '#7d8691', left: '#636b75', right: '#4c535c' },
      { u0: 0.08, v0: 0.04, u1: 1.92, v1: 0.76, z0: 32, z1: 37, top: '#9c6844', left: '#784e31', right: '#593822' },
      { u0: 0.44, v0: 0.04, u1: 1.56, v1: 0.52, z0: 37, z1: 60, top: '#767f8a', left: '#5d656e', right: '#474e57' },
    ],
  },

  'floor-lamp': {
    cols: 1,
    rows: 1,
    boxes: [
      { u0: 0.30, v0: 0.30, u1: 0.70, v1: 0.70, z0: 0, z1: 4, top: '#cfa663', left: '#9e7c44', right: '#785c2f' },
      { u0: 0.45, v0: 0.45, u1: 0.55, v1: 0.55, z0: 4, z1: 42, top: '#b89254', left: '#7a5c32', right: '#594222' },
      { u0: 0.24, v0: 0.24, u1: 0.76, v1: 0.76, z0: 40, z1: 56, top: '#f7e5be', left: '#ffe6ad', right: '#e6c580', outline: '#8c6b3b' },
    ],
  },

  'kitchen-counter': {
    cols: 2,
    rows: 1,
    boxes: [
      { u0: 0.04, v0: 0.04, u1: 1.96, v1: 0.84, z0: 0, z1: 24, top: '#785035', left: '#66422a', right: '#4d311e' },
      { u0: 0.02, v0: 0.02, u1: 1.98, v1: 0.90, z0: 24, z1: 28, top: '#d8e1e6', left: '#aeb8bd', right: '#8d979c' },
      { u0: 0.28, v0: 0.28, u1: 0.62, v1: 0.62, z0: 28, z1: 37, top: '#d64b54', left: '#b33b43', right: '#8a2a31' },
      { u0: 1.44, v0: 0.38, u1: 1.62, v1: 0.56, z0: 28, z1: 34, top: '#f0e4ce', left: '#d4c6ad', right: '#b5a78f' },
    ],
  },

  bathtub: {
    cols: 2,
    rows: 1,
    boxes: [
      { u0: 0.08, v0: 0.08, u1: 1.92, v1: 0.92, z0: 2, z1: 19, top: '#f5f9fc', left: '#d5e0e8', right: '#b3c3cf' },
      { u0: 0.20, v0: 0.20, u1: 1.80, v1: 0.80, z0: 19, z1: 20, top: '#80c4e3', left: '#66aac9', right: '#5192b0', outline: '#5c9eba' },
      { u0: 1.72, v0: 0.42, u1: 1.86, v1: 0.58, z0: 19, z1: 28, top: '#ebca83', left: '#cfa663', right: '#a68246' },
    ],
  },

  fence: {
    cols: 2,
    rows: 1,
    boxes: [
      { u0: 0.06, v0: 0.40, u1: 0.22, v1: 0.60, z0: 0, z1: 26, top: '#c49460', left: '#8c5e36', right: '#694425' },
      { u0: 0.92, v0: 0.40, u1: 1.08, v1: 0.60, z0: 0, z1: 26, top: '#c49460', left: '#8c5e36', right: '#694425' },
      { u0: 1.78, v0: 0.40, u1: 1.94, v1: 0.60, z0: 0, z1: 26, top: '#c49460', left: '#8c5e36', right: '#694425' },
      { u0: 0.14, v0: 0.44, u1: 1.86, v1: 0.56, z0: 7, z1: 12, top: '#cfa16d', left: '#a67444', right: '#805630' },
      { u0: 0.14, v0: 0.44, u1: 1.86, v1: 0.56, z0: 17, z1: 22, top: '#cfa16d', left: '#a67444', right: '#805630' },
      { u0: 0.14, v0: 0.44, u1: 1.86, v1: 0.56, z0: 22, z1: 24, top: '#f0f7fc', left: '#d4e4f0', right: '#b8cde0', outline: '#8fa6ba' },
    ],
  },

  snowman: {
    cols: 1,
    rows: 1,
    boxes: [
      { u0: 0.18, v0: 0.18, u1: 0.82, v1: 0.82, z0: 0, z1: 15, top: '#f7fbff', left: '#dfeaf4', right: '#c2d6e8', outline: '#7e99b3' },
      { u0: 0.25, v0: 0.25, u1: 0.75, v1: 0.75, z0: 15, z1: 27, top: '#ffffff', left: '#e5eff8', right: '#c9dceb', outline: '#7e99b3' },
      { u0: 0.46, v0: 0.74, u1: 0.54, v1: 0.78, z0: 18, z1: 21, top: '#2b2d33', left: '#1c1e22', right: '#141518' },
      { u0: 0.46, v0: 0.74, u1: 0.54, v1: 0.78, z0: 23, z1: 26, top: '#2b2d33', left: '#1c1e22', right: '#141518' },
      { u0: 0.23, v0: 0.23, u1: 0.77, v1: 0.77, z0: 27, z1: 31, top: '#c93844', left: '#a62934', right: '#801e27' },
      { u0: 0.56, v0: 0.73, u1: 0.72, v1: 0.84, z0: 19, z1: 28, top: '#c93844', left: '#a62934', right: '#801e27' },
      { u0: 0.30, v0: 0.30, u1: 0.70, v1: 0.70, z0: 31, z1: 42, top: '#ffffff', left: '#e8f2fa', right: '#cddfec', outline: '#7e99b3' },
      { u0: 0.46, v0: 0.70, u1: 0.54, v1: 0.86, z0: 35, z1: 38, top: '#f58b2a', left: '#d96e16', right: '#b3550b', outline: '#7d3a06' },
      { u0: 0.22, v0: 0.22, u1: 0.78, v1: 0.78, z0: 42, z1: 44, top: '#2c3038', left: '#1f2229', right: '#14161a' },
      { u0: 0.32, v0: 0.32, u1: 0.68, v1: 0.68, z0: 44, z1: 53, top: '#353a45', left: '#23272e', right: '#181b21' },
      { u0: 0.31, v0: 0.31, u1: 0.69, v1: 0.69, z0: 44, z1: 46, top: '#c93844', left: '#a62934', right: '#801e27' },
    ],
  },

  'park-bench': {
    cols: 2,
    rows: 1,
    boxes: [
      { u0: 0.14, v0: 0.18, u1: 0.26, v1: 0.82, z0: 0, z1: 11, top: '#39404a', left: '#272c33', right: '#1c2026' },
      { u0: 1.74, v0: 0.18, u1: 1.86, v1: 0.82, z0: 0, z1: 11, top: '#39404a', left: '#272c33', right: '#1c2026' },
      { u0: 0.08, v0: 0.26, u1: 1.92, v1: 0.54, z0: 11, z1: 14, top: '#9c6840', left: '#7a4e2e', right: '#5c3920' },
      { u0: 0.08, v0: 0.58, u1: 1.92, v1: 0.84, z0: 11, z1: 14, top: '#a87248', left: '#825533', right: '#633e24' },
      { u0: 0.14, v0: 0.14, u1: 0.24, v1: 0.24, z0: 14, z1: 28, top: '#39404a', left: '#272c33', right: '#1c2026' },
      { u0: 1.76, v0: 0.14, u1: 1.86, v1: 0.24, z0: 14, z1: 28, top: '#39404a', left: '#272c33', right: '#1c2026' },
      { u0: 0.08, v0: 0.16, u1: 1.92, v1: 0.26, z0: 17, z1: 21, top: '#9c6840', left: '#7a4e2e', right: '#5c3920' },
      { u0: 0.08, v0: 0.16, u1: 1.92, v1: 0.26, z0: 23, z1: 27, top: '#a87248', left: '#825533', right: '#633e24' },
      { u0: 0.16, v0: 0.15, u1: 1.68, v1: 0.27, z0: 27, z1: 29, top: '#f5faff', left: '#d9e8f5', right: '#bdd3e6', outline: '#8ba4ba' },
    ],
  },

  'firewood-stack': {
    cols: 1,
    rows: 1,
    boxes: [
      { u0: 0.08, v0: 0.16, u1: 0.92, v1: 0.84, z0: 0, z1: 3, top: '#6e472d', left: '#523420', right: '#3d2516' },
      { u0: 0.08, v0: 0.16, u1: 0.18, v1: 0.84, z0: 3, z1: 24, top: '#7d5234', left: '#5e3b24', right: '#452a19' },
      { u0: 0.82, v0: 0.16, u1: 0.92, v1: 0.84, z0: 3, z1: 24, top: '#7d5234', left: '#5e3b24', right: '#452a19' },
      { u0: 0.18, v0: 0.20, u1: 0.82, v1: 0.80, z0: 3, z1: 9, top: '#8c5a37', left: '#c99768', right: '#663f24' },
      { u0: 0.18, v0: 0.20, u1: 0.82, v1: 0.80, z0: 9, z1: 15, top: '#7a4d2e', left: '#bd8a5c', right: '#59361e' },
      { u0: 0.18, v0: 0.20, u1: 0.82, v1: 0.80, z0: 15, z1: 20, top: '#94613d', left: '#cfa072', right: '#6e4528' },
      { u0: 0.04, v0: 0.12, u1: 0.96, v1: 0.88, z0: 24, z1: 27, top: '#6e472d', left: '#523420', right: '#3d2516' },
      { u0: 0.04, v0: 0.12, u1: 0.96, v1: 0.88, z0: 27, z1: 30, top: '#f7fbff', left: '#dceaf6', right: '#c0d5e8', outline: '#8ba4ba' },
    ],
  },

  'winter-mailbox': {
    cols: 1,
    rows: 1,
    boxes: [
      { u0: 0.42, v0: 0.42, u1: 0.58, v1: 0.58, z0: 0, z1: 28, top: '#8c5d3c', left: '#6e472d', right: '#523420' },
      { u0: 0.26, v0: 0.20, u1: 0.74, v1: 0.82, z0: 28, z1: 40, top: '#c93844', left: '#a62934', right: '#801e27' },
      { u0: 0.36, v0: 0.80, u1: 0.64, v1: 0.84, z0: 34, z1: 36, top: '#f2ca78', left: '#d4a650', right: '#ad8438' },
      { u0: 0.74, v0: 0.46, u1: 0.80, v1: 0.54, z0: 33, z1: 42, top: '#f5d487', left: '#d4a650', right: '#ad8438' },
      { u0: 0.26, v0: 0.20, u1: 0.74, v1: 0.82, z0: 40, z1: 43, top: '#ffffff', left: '#dceaf6', right: '#c2d6e8', outline: '#8ba4ba' },
    ],
  },

  'wooden-sled': {
    cols: 1,
    rows: 1,
    boxes: [
      { u0: 0.18, v0: 0.10, u1: 0.26, v1: 0.90, z0: 0, z1: 4, top: '#98a6b5', left: '#73808f', right: '#55606e' },
      { u0: 0.74, v0: 0.10, u1: 0.82, v1: 0.90, z0: 0, z1: 4, top: '#98a6b5', left: '#73808f', right: '#55606e' },
      { u0: 0.18, v0: 0.26, u1: 0.82, v1: 0.36, z0: 4, z1: 7, top: '#784e31', left: '#5c3b24', right: '#422918' },
      { u0: 0.18, v0: 0.66, u1: 0.82, v1: 0.76, z0: 4, z1: 7, top: '#784e31', left: '#5c3b24', right: '#422918' },
      { u0: 0.16, v0: 0.16, u1: 0.36, v1: 0.86, z0: 7, z1: 10, top: '#b88254', left: '#91623c', right: '#6e482b' },
      { u0: 0.40, v0: 0.16, u1: 0.60, v1: 0.86, z0: 7, z1: 10, top: '#c43b46', left: '#9e2b34', right: '#781f26' },
      { u0: 0.64, v0: 0.16, u1: 0.84, v1: 0.86, z0: 7, z1: 10, top: '#b88254', left: '#91623c', right: '#6e482b' },
    ],
  },

  'holiday-arch': {
    cols: 2,
    rows: 1,
    boxes: [
      { u0: 0.06, v0: 0.32, u1: 0.34, v1: 0.68, z0: 0, z1: 8, top: '#8894a1', left: '#687380', right: '#4e5761' },
      { u0: 1.66, v0: 0.32, u1: 1.94, v1: 0.68, z0: 0, z1: 8, top: '#8894a1', left: '#687380', right: '#4e5761' },
      { u0: 0.10, v0: 0.36, u1: 0.30, v1: 0.64, z0: 8, z1: 52, top: '#2b6142', left: '#1f4a32', right: '#163624' },
      { u0: 1.70, v0: 0.36, u1: 1.90, v1: 0.64, z0: 8, z1: 52, top: '#2b6142', left: '#1f4a32', right: '#163624' },
      { u0: 0.06, v0: 0.34, u1: 1.94, v1: 0.66, z0: 50, z1: 60, top: '#35734f', left: '#245439', right: '#193d29' },
      { u0: 0.10, v0: 0.34, u1: 1.90, v1: 0.66, z0: 60, z1: 63, top: '#ffffff', left: '#dceaf6', right: '#c2d6e8', outline: '#8ba4ba' },
      { u0: 0.86, v0: 0.62, u1: 1.14, v1: 0.72, z0: 51, z1: 59, top: '#d63e4a', left: '#b02c37', right: '#851e27' },
      { u0: 0.48, v0: 0.62, u1: 0.58, v1: 0.70, z0: 52, z1: 56, top: '#ffd873', left: '#e6b447', right: '#bf902e', outline: '#8c6518' },
      { u0: 1.42, v0: 0.62, u1: 1.52, v1: 0.70, z0: 52, z1: 56, top: '#ffd873', left: '#e6b447', right: '#bf902e', outline: '#8c6518' },
    ],
  },

  'frozen-pond': {
    cols: 2,
    rows: 2,
    shadow: false,
    boxes: [
      { u0: 0.04, v0: 0.04, u1: 1.96, v1: 1.96, z0: 0, z1: 3, top: '#7f8b99', left: '#606b78', right: '#4a535e' },
      { u0: 0.16, v0: 0.16, u1: 1.84, v1: 1.84, z0: 3, z1: 4, top: '#9fd8f2', left: '#82c2e0', right: '#6aa9c7', outline: '#6eaac7' },
      { u0: 0.42, v0: 0.38, u1: 0.96, v1: 0.54, z0: 4, z1: 4, top: '#dff5ff', left: '#dff5ff', right: '#dff5ff', outline: '#bfe7fa' },
      { u0: 1.05, v0: 1.12, u1: 1.52, v1: 1.28, z0: 4, z1: 4, top: '#dff5ff', left: '#dff5ff', right: '#dff5ff', outline: '#bfe7fa' },
      { u0: 0.06, v0: 0.06, u1: 0.42, v1: 0.34, z0: 3, z1: 6, top: '#ffffff', left: '#dceaf6', right: '#c0d5e8', outline: '#8ba4ba' },
      { u0: 1.56, v0: 1.62, u1: 1.92, v1: 1.92, z0: 3, z1: 6, top: '#ffffff', left: '#dceaf6', right: '#c0d5e8', outline: '#8ba4ba' },
    ],
  },

  'lantern-post': {
    cols: 1,
    rows: 1,
    boxes: [
      { u0: 0.28, v0: 0.28, u1: 0.72, v1: 0.72, z0: 0, z1: 7, top: '#838f9c', left: '#646f7a', right: '#4d5660' },
      { u0: 0.42, v0: 0.42, u1: 0.58, v1: 0.58, z0: 7, z1: 48, top: '#6e472d', left: '#523420', right: '#3d2516' },
      { u0: 0.44, v0: 0.44, u1: 0.56, v1: 0.84, z0: 44, z1: 48, top: '#6e472d', left: '#523420', right: '#3d2516' },
      { u0: 0.36, v0: 0.64, u1: 0.64, v1: 0.88, z0: 34, z1: 43, top: '#ffebad', left: '#ffd470', right: '#e6ad3e', outline: '#6e472d' },
      { u0: 0.34, v0: 0.62, u1: 0.66, v1: 0.90, z0: 43, z1: 45, top: '#353a42', left: '#23272e', right: '#171a1f' },
      { u0: 0.36, v0: 0.64, u1: 0.64, v1: 0.88, z0: 45, z1: 47, top: '#ffffff', left: '#dceaf6', right: '#c2d6e8', outline: '#8ba4ba' },
    ],
  },

  'hot-cocoa-stand': {
    cols: 2,
    rows: 1,
    boxes: [
      { u0: 0.08, v0: 0.16, u1: 1.92, v1: 0.86, z0: 0, z1: 22, top: '#8c5a37', left: '#6e4427', right: '#52311b' },
      { u0: 0.04, v0: 0.12, u1: 1.96, v1: 0.92, z0: 22, z1: 25, top: '#b88254', left: '#91623c', right: '#6e482b' },
      { u0: 0.36, v0: 0.36, u1: 0.66, v1: 0.66, z0: 25, z1: 35, top: '#c93844', left: '#a62934', right: '#801e27' },
      { u0: 1.24, v0: 0.44, u1: 1.42, v1: 0.62, z0: 25, z1: 31, top: '#fff4dc', left: '#e6d5b5', right: '#c7b593' },
      { u0: 1.50, v0: 0.44, u1: 1.68, v1: 0.62, z0: 25, z1: 31, top: '#fff4dc', left: '#e6d5b5', right: '#c7b593' },
      { u0: 0.08, v0: 0.18, u1: 0.18, v1: 0.28, z0: 25, z1: 52, top: '#784c2d', left: '#5c3820', right: '#422715' },
      { u0: 1.82, v0: 0.18, u1: 1.92, v1: 0.28, z0: 25, z1: 52, top: '#784c2d', left: '#5c3820', right: '#422715' },
      { u0: 0.08, v0: 0.76, u1: 0.18, v1: 0.86, z0: 25, z1: 48, top: '#784c2d', left: '#5c3820', right: '#422715' },
      { u0: 1.82, v0: 0.76, u1: 1.92, v1: 0.86, z0: 25, z1: 48, top: '#784c2d', left: '#5c3820', right: '#422715' },
      { u0: 0.02, v0: 0.10, u1: 0.68, v1: 0.94, z0: 48, z1: 53, top: '#c43542', left: '#9e2631', right: '#781c24' },
      { u0: 0.68, v0: 0.10, u1: 1.32, v1: 0.94, z0: 48, z1: 53, top: '#f7ebd4', left: '#ded0b6', right: '#bfb299' },
      { u0: 1.32, v0: 0.10, u1: 1.98, v1: 0.94, z0: 48, z1: 53, top: '#c43542', left: '#9e2631', right: '#781c24' },
      { u0: 0.06, v0: 0.14, u1: 1.94, v1: 0.88, z0: 53, z1: 56, top: '#ffffff', left: '#dceaf6', right: '#c2d6e8', outline: '#8ba4ba' },
    ],
  },

  'fire-pit': {
    cols: 1,
    rows: 1,
    boxes: [
      { u0: 0.12, v0: 0.12, u1: 0.88, v1: 0.88, z0: 0, z1: 8, top: '#7c8794', left: '#606a75', right: '#49525c' },
      { u0: 0.24, v0: 0.24, u1: 0.76, v1: 0.76, z0: 8, z1: 9, top: '#2b201e', left: '#1f1715', right: '#171110' },
      { u0: 0.28, v0: 0.42, u1: 0.72, v1: 0.58, z0: 9, z1: 13, top: '#78482c', left: '#59341e', right: '#402414' },
      { u0: 0.42, v0: 0.28, u1: 0.58, v1: 0.72, z0: 9, z1: 13, top: '#6e4127', left: '#522f1b', right: '#3b2112' },
      { u0: 0.38, v0: 0.38, u1: 0.62, v1: 0.62, z0: 13, z1: 17, top: '#ffcf5c', left: '#ff9036', right: '#d95b1c', outline: '#b84312' },
    ],
  },

  'stone-well': {
    cols: 1,
    rows: 1,
    boxes: [
      { u0: 0.14, v0: 0.14, u1: 0.86, v1: 0.86, z0: 0, z1: 16, top: '#8c97a3', left: '#6c7682', right: '#515a66' },
      { u0: 0.28, v0: 0.28, u1: 0.72, v1: 0.72, z0: 16, z1: 17, top: '#3c6f8f', left: '#2b5570', right: '#214257' },
      { u0: 0.16, v0: 0.44, u1: 0.26, v1: 0.56, z0: 16, z1: 42, top: '#7d5032', left: '#613c24', right: '#472b19' },
      { u0: 0.74, v0: 0.44, u1: 0.84, v1: 0.56, z0: 16, z1: 42, top: '#7d5032', left: '#613c24', right: '#472b19' },
      { u0: 0.26, v0: 0.46, u1: 0.74, v1: 0.54, z0: 27, z1: 31, top: '#9c6840', left: '#784e2e', right: '#593820' },
      { u0: 0.42, v0: 0.42, u1: 0.58, v1: 0.58, z0: 18, z1: 24, top: '#a87248', left: '#825533', right: '#613d24' },
      { u0: 0.08, v0: 0.10, u1: 0.92, v1: 0.90, z0: 41, z1: 46, top: '#8c4239', left: '#6e312a', right: '#52221d' },
      { u0: 0.16, v0: 0.18, u1: 0.84, v1: 0.82, z0: 46, z1: 51, top: '#9e4c42', left: '#7d3931', right: '#5e2923' },
      { u0: 0.10, v0: 0.12, u1: 0.90, v1: 0.88, z0: 51, z1: 54, top: '#ffffff', left: '#dceaf6', right: '#c2d6e8', outline: '#8ba4ba' },
    ],
  },

  'wooden-bridge': {
    cols: 2,
    rows: 1,
    boxes: [
      { u0: 0.02, v0: 0.12, u1: 0.44, v1: 0.88, z0: 0, z1: 5, top: '#9c6840', left: '#784e2e', right: '#593820' },
      { u0: 1.56, v0: 0.12, u1: 1.98, v1: 0.88, z0: 0, z1: 5, top: '#9c6840', left: '#784e2e', right: '#593820' },
      { u0: 0.44, v0: 0.12, u1: 1.56, v1: 0.88, z0: 3, z1: 9, top: '#b0794d', left: '#8a5b37', right: '#664226' },
      { u0: 0.10, v0: 0.10, u1: 0.22, v1: 0.22, z0: 5, z1: 22, top: '#784c2d', left: '#5c3820', right: '#422715' },
      { u0: 0.94, v0: 0.10, u1: 1.06, v1: 0.22, z0: 9, z1: 25, top: '#784c2d', left: '#5c3820', right: '#422715' },
      { u0: 1.78, v0: 0.10, u1: 1.90, v1: 0.22, z0: 5, z1: 22, top: '#784c2d', left: '#5c3820', right: '#422715' },
      { u0: 0.10, v0: 0.78, u1: 0.22, v1: 0.90, z0: 5, z1: 22, top: '#784c2d', left: '#5c3820', right: '#422715' },
      { u0: 0.94, v0: 0.78, u1: 1.06, v1: 0.90, z0: 9, z1: 25, top: '#784c2d', left: '#5c3820', right: '#422715' },
      { u0: 1.78, v0: 0.78, u1: 1.90, v1: 0.90, z0: 5, z1: 22, top: '#784c2d', left: '#5c3820', right: '#422715' },
      { u0: 0.10, v0: 0.12, u1: 1.90, v1: 0.20, z0: 21, z1: 24, top: '#c48f60', left: '#9c6c43', right: '#78502f' },
      { u0: 0.10, v0: 0.80, u1: 1.90, v1: 0.88, z0: 21, z1: 24, top: '#c48f60', left: '#9c6c43', right: '#78502f' },
      { u0: 0.24, v0: 0.12, u1: 1.76, v1: 0.20, z0: 24, z1: 26, top: '#ffffff', left: '#dceaf6', right: '#c2d6e8', outline: '#8ba4ba' },
    ],
  },

  'winter-gazebo': {
    cols: 2,
    rows: 2,
    boxes: [
      { u0: 0.06, v0: 0.06, u1: 1.94, v1: 1.94, z0: 0, z1: 7, top: '#9c6840', left: '#784e2e', right: '#593820' },
      { u0: 0.12, v0: 0.12, u1: 1.88, v1: 0.22, z0: 7, z1: 19, top: '#8c5a37', left: '#6e452a', right: '#52321d' },
      { u0: 0.12, v0: 0.12, u1: 0.22, v1: 1.88, z0: 7, z1: 19, top: '#8c5a37', left: '#6e452a', right: '#52321d' },
      { u0: 1.78, v0: 0.12, u1: 1.88, v1: 1.88, z0: 7, z1: 19, top: '#8c5a37', left: '#6e452a', right: '#52321d' },
      { u0: 0.12, v0: 0.12, u1: 0.28, v1: 0.28, z0: 7, z1: 48, top: '#784c2d', left: '#5c3820', right: '#422715' },
      { u0: 1.72, v0: 0.12, u1: 1.88, v1: 0.28, z0: 7, z1: 48, top: '#784c2d', left: '#5c3820', right: '#422715' },
      { u0: 0.12, v0: 1.72, u1: 0.28, v1: 1.88, z0: 7, z1: 48, top: '#784c2d', left: '#5c3820', right: '#422715' },
      { u0: 1.72, v0: 1.72, u1: 1.88, v1: 1.88, z0: 7, z1: 48, top: '#784c2d', left: '#5c3820', right: '#422715' },
      { u0: 0.90, v0: 0.90, u1: 1.10, v1: 1.10, z0: 36, z1: 44, top: '#ffebad', left: '#ffd470', right: '#e6ad3e', outline: '#8c6518' },
      { u0: 0.02, v0: 0.02, u1: 1.98, v1: 1.98, z0: 48, z1: 54, top: '#2b5941', left: '#1f4230', right: '#153022' },
      { u0: 0.22, v0: 0.22, u1: 1.78, v1: 1.78, z0: 54, z1: 60, top: '#356e51', left: '#26523c', right: '#1a3b2a' },
      { u0: 0.06, v0: 0.06, u1: 1.94, v1: 1.94, z0: 60, z1: 63, top: '#ffffff', left: '#dceaf6', right: '#c2d6e8', outline: '#8ba4ba' },
      { u0: 0.56, v0: 0.56, u1: 1.44, v1: 1.44, z0: 63, z1: 68, top: '#f7fbff', left: '#dceaf6', right: '#c2d6e8', outline: '#8ba4ba' },
    ],
  },

  'ice-sculpture': {
    cols: 1,
    rows: 1,
    boxes: [
      { u0: 0.16, v0: 0.16, u1: 0.84, v1: 0.84, z0: 0, z1: 10, top: '#8c97a3', left: '#6d7782', right: '#525b66' },
      { u0: 0.22, v0: 0.22, u1: 0.78, v1: 0.78, z0: 10, z1: 14, top: '#a3aeb8', left: '#7f8a96', right: '#606a75' },
      { u0: 0.34, v0: 0.34, u1: 0.66, v1: 0.66, z0: 14, z1: 24, top: '#b8ecff', left: '#8cd6f5', right: '#64b8de', outline: '#4d9bc2' },
      { u0: 0.24, v0: 0.40, u1: 0.76, v1: 0.60, z0: 24, z1: 36, top: '#e3f7ff', left: '#a6e2fc', right: '#78c5e8', outline: '#52a3c9' },
      { u0: 0.40, v0: 0.24, u1: 0.60, v1: 0.76, z0: 24, z1: 36, top: '#e3f7ff', left: '#a6e2fc', right: '#78c5e8', outline: '#52a3c9' },
      { u0: 0.38, v0: 0.38, u1: 0.62, v1: 0.62, z0: 36, z1: 48, top: '#ffffff', left: '#c9f0ff', right: '#8fd5f5', outline: '#61b2d6' },
    ],
  },

  'wooden-signpost': {
    cols: 1,
    rows: 1,
    boxes: [
      { u0: 0.34, v0: 0.34, u1: 0.66, v1: 0.66, z0: 0, z1: 5, top: '#838f9c', left: '#646f7a', right: '#4d5660' },
      { u0: 0.44, v0: 0.44, u1: 0.56, v1: 0.56, z0: 5, z1: 46, top: '#8c5a37', left: '#6e452a', right: '#52321d' },
      { u0: 0.14, v0: 0.44, u1: 0.82, v1: 0.56, z0: 26, z1: 33, top: '#b88254', left: '#94643c', right: '#70492a' },
      { u0: 0.22, v0: 0.44, u1: 0.90, v1: 0.56, z0: 35, z1: 42, top: '#c48f60', left: '#9e6d44', right: '#78502f' },
      { u0: 0.24, v0: 0.44, u1: 0.88, v1: 0.56, z0: 42, z1: 44, top: '#ffffff', left: '#dceaf6', right: '#c2d6e8', outline: '#8ba4ba' },
    ],
  },

  'birdhouse-post': {
    cols: 1,
    rows: 1,
    boxes: [
      { u0: 0.44, v0: 0.44, u1: 0.56, v1: 0.56, z0: 0, z1: 30, top: '#7d5032', left: '#613c24', right: '#472b19' },
      { u0: 0.28, v0: 0.28, u1: 0.72, v1: 0.72, z0: 30, z1: 42, top: '#c43b46', left: '#9e2b34', right: '#781f26' },
      { u0: 0.44, v0: 0.70, u1: 0.56, v1: 0.74, z0: 34, z1: 38, top: '#241a16', left: '#1a120f', right: '#120c0a' },
      { u0: 0.46, v0: 0.72, u1: 0.54, v1: 0.82, z0: 32, z1: 34, top: '#d4a66a', left: '#ad824c', right: '#856136' },
      { u0: 0.22, v0: 0.22, u1: 0.78, v1: 0.78, z0: 42, z1: 46, top: '#6e452a', left: '#52321d', right: '#3d2414' },
      { u0: 0.24, v0: 0.24, u1: 0.76, v1: 0.76, z0: 46, z1: 49, top: '#ffffff', left: '#dceaf6', right: '#c2d6e8', outline: '#8ba4ba' },
    ],
  },

  'snow-fort': {
    cols: 2,
    rows: 1,
    boxes: [
      { u0: 0.06, v0: 0.24, u1: 1.94, v1: 0.78, z0: 0, z1: 16, top: '#f5faff', left: '#dceaf6', right: '#bfd5e8', outline: '#8ba4ba' },
      { u0: 0.08, v0: 0.24, u1: 0.46, v1: 0.78, z0: 16, z1: 23, top: '#ffffff', left: '#e3effa', right: '#c6daed', outline: '#8ba4ba' },
      { u0: 0.80, v0: 0.24, u1: 1.20, v1: 0.78, z0: 16, z1: 23, top: '#ffffff', left: '#e3effa', right: '#c6daed', outline: '#8ba4ba' },
      { u0: 1.54, v0: 0.24, u1: 1.92, v1: 0.78, z0: 16, z1: 23, top: '#ffffff', left: '#e3effa', right: '#c6daed', outline: '#8ba4ba' },
      { u0: 0.24, v0: 0.46, u1: 0.30, v1: 0.52, z0: 23, z1: 40, top: '#8c5a37', left: '#6e452a', right: '#52321d' },
      { u0: 0.30, v0: 0.46, u1: 0.60, v1: 0.52, z0: 33, z1: 39, top: '#d63e4a', left: '#b02c37', right: '#851e27' },
    ],
  },

  'market-cart': {
    cols: 2,
    rows: 1,
    boxes: [
      { u0: 0.32, v0: 0.08, u1: 0.62, v1: 0.20, z0: 0, z1: 14, top: '#6e452a', left: '#52321d', right: '#3d2414' },
      { u0: 0.32, v0: 0.80, u1: 0.62, v1: 0.92, z0: 0, z1: 14, top: '#6e452a', left: '#52321d', right: '#3d2414' },
      { u0: 1.62, v0: 0.20, u1: 1.74, v1: 0.32, z0: 0, z1: 10, top: '#6e452a', left: '#52321d', right: '#3d2414' },
      { u0: 1.62, v0: 0.68, u1: 1.74, v1: 0.80, z0: 0, z1: 10, top: '#6e452a', left: '#52321d', right: '#3d2414' },
      { u0: 0.14, v0: 0.18, u1: 1.82, v1: 0.82, z0: 9, z1: 24, top: '#9c6840', left: '#784e2e', right: '#593820' },
      { u0: 0.34, v0: 0.26, u1: 1.12, v1: 0.74, z0: 24, z1: 28, top: '#3d3433', left: '#2b2423', right: '#1f1a19' },
      { u0: 0.44, v0: 0.34, u1: 1.00, v1: 0.66, z0: 28, z1: 30, top: '#ff9442', left: '#e66e22', right: '#b84f14', outline: '#8c390b' },
      { u0: 1.82, v0: 0.24, u1: 1.98, v1: 0.32, z0: 18, z1: 21, top: '#784c2d', left: '#5c3820', right: '#422715' },
      { u0: 1.82, v0: 0.68, u1: 1.98, v1: 0.76, z0: 18, z1: 21, top: '#784c2d', left: '#5c3820', right: '#422715' },
      { u0: 0.18, v0: 0.20, u1: 0.26, v1: 0.28, z0: 24, z1: 48, top: '#784c2d', left: '#5c3820', right: '#422715' },
      { u0: 1.70, v0: 0.20, u1: 1.78, v1: 0.28, z0: 24, z1: 48, top: '#784c2d', left: '#5c3820', right: '#422715' },
      { u0: 0.08, v0: 0.12, u1: 1.88, v1: 0.88, z0: 47, z1: 52, top: '#2f6e4b', left: '#225438', right: '#183d28' },
      { u0: 0.12, v0: 0.16, u1: 1.84, v1: 0.84, z0: 52, z1: 54, top: '#ffffff', left: '#dceaf6', right: '#c2d6e8', outline: '#8ba4ba' },
    ],
  },

  'stone-pillar': {
    cols: 1,
    rows: 1,
    boxes: [
      { u0: 0.16, v0: 0.16, u1: 0.84, v1: 0.84, z0: 0, z1: 8, top: '#838f9c', left: '#646f7a', right: '#4d5660' },
      { u0: 0.24, v0: 0.24, u1: 0.76, v1: 0.76, z0: 8, z1: 34, top: '#94a0ad', left: '#737f8c', right: '#58626e' },
      { u0: 0.18, v0: 0.18, u1: 0.82, v1: 0.82, z0: 34, z1: 39, top: '#a3aeb8', left: '#7f8a96', right: '#606a75' },
      { u0: 0.34, v0: 0.34, u1: 0.66, v1: 0.66, z0: 39, z1: 48, top: '#ffebad', left: '#ffd470', right: '#e6ad3e', outline: '#6e472d' },
      { u0: 0.30, v0: 0.30, u1: 0.70, v1: 0.70, z0: 48, z1: 51, top: '#353a42', left: '#23272e', right: '#171a1f' },
    ],
  },

  'pine-planter': {
    cols: 1,
    rows: 1,
    boxes: [
      { u0: 0.16, v0: 0.16, u1: 0.84, v1: 0.84, z0: 0, z1: 14, top: '#8c5a37', left: '#6e452a', right: '#52321d' },
      { u0: 0.12, v0: 0.12, u1: 0.88, v1: 0.88, z0: 14, z1: 17, top: '#a67047', left: '#825533', right: '#613d24' },
      { u0: 0.20, v0: 0.20, u1: 0.80, v1: 0.80, z0: 17, z1: 27, top: '#2b6645', left: '#1f4d33', right: '#163825' },
      { u0: 0.28, v0: 0.28, u1: 0.72, v1: 0.72, z0: 27, z1: 36, top: '#357a53', left: '#275e3f', right: '#1b452d' },
      { u0: 0.38, v0: 0.38, u1: 0.62, v1: 0.62, z0: 36, z1: 44, top: '#439165', left: '#30704c', right: '#225237' },
      { u0: 0.44, v0: 0.44, u1: 0.56, v1: 0.56, z0: 44, z1: 48, top: '#ffe078', left: '#f2be49', right: '#cc9629', outline: '#8c6518' },
      { u0: 0.24, v0: 0.62, u1: 0.34, v1: 0.72, z0: 22, z1: 26, top: '#e03e4b', left: '#b82b37', right: '#8f1f28' },
      { u0: 0.60, v0: 0.30, u1: 0.70, v1: 0.40, z0: 30, z1: 34, top: '#e03e4b', left: '#b82b37', right: '#8f1f28' },
    ],
  },

  'barrel-cluster': {
    cols: 1,
    rows: 1,
    boxes: [
      { u0: 0.14, v0: 0.14, u1: 0.56, v1: 0.56, z0: 0, z1: 22, top: '#9c6840', left: '#7a4e2e', right: '#5c3920' },
      { u0: 0.13, v0: 0.13, u1: 0.57, v1: 0.57, z0: 5, z1: 8, top: '#424954', left: '#2f353d', right: '#22262c' },
      { u0: 0.13, v0: 0.13, u1: 0.57, v1: 0.57, z0: 15, z1: 18, top: '#424954', left: '#2f353d', right: '#22262c' },
      { u0: 0.46, v0: 0.44, u1: 0.88, v1: 0.86, z0: 0, z1: 19, top: '#a87248', left: '#825533', right: '#613d24' },
      { u0: 0.45, v0: 0.43, u1: 0.89, v1: 0.87, z0: 4, z1: 7, top: '#424954', left: '#2f353d', right: '#22262c' },
      { u0: 0.45, v0: 0.43, u1: 0.89, v1: 0.87, z0: 13, z1: 16, top: '#424954', left: '#2f353d', right: '#22262c' },
      { u0: 0.16, v0: 0.16, u1: 0.54, v1: 0.54, z0: 22, z1: 24, top: '#ffffff', left: '#dceaf6', right: '#c2d6e8', outline: '#8ba4ba' },
    ],
  },

  'outdoor-table': {
    cols: 2,
    rows: 1,
    boxes: [
      { u0: 0.14, v0: 0.06, u1: 1.86, v1: 0.26, z0: 9, z1: 12, top: '#9c6840', left: '#784e2e', right: '#593820' },
      { u0: 0.14, v0: 0.74, u1: 1.86, v1: 0.94, z0: 9, z1: 12, top: '#9c6840', left: '#784e2e', right: '#593820' },
      { u0: 0.28, v0: 0.16, u1: 0.42, v1: 0.84, z0: 0, z1: 18, top: '#784c2d', left: '#5c3820', right: '#422715' },
      { u0: 1.58, v0: 0.16, u1: 1.72, v1: 0.84, z0: 0, z1: 18, top: '#784c2d', left: '#5c3820', right: '#422715' },
      { u0: 0.08, v0: 0.28, u1: 1.92, v1: 0.72, z0: 18, z1: 22, top: '#b0794d', left: '#8a5b37', right: '#664226' },
      { u0: 0.14, v0: 0.30, u1: 0.68, v1: 0.64, z0: 22, z1: 24, top: '#ffffff', left: '#dceaf6', right: '#c2d6e8', outline: '#8ba4ba' },
      { u0: 1.38, v0: 0.42, u1: 1.56, v1: 0.60, z0: 22, z1: 30, top: '#ffebad', left: '#ffd470', right: '#e6ad3e', outline: '#6e472d' },
    ],
  },

  'upright-piano': {
    cols: 2,
    rows: 1,
    boxes: [
      { u0: 0.08, v0: 0.06, u1: 1.92, v1: 0.58, z0: 0, z1: 24, top: '#3d2419', left: '#2e1a12', right: '#21120c' },
      { u0: 0.82, v0: 0.56, u1: 0.94, v1: 0.66, z0: 1, z1: 4, top: '#f0c975', left: '#cfa44c', right: '#a68033' },
      { u0: 1.06, v0: 0.56, u1: 1.18, v1: 0.66, z0: 1, z1: 4, top: '#f0c975', left: '#cfa44c', right: '#a68033' },
      { u0: 0.06, v0: 0.54, u1: 1.94, v1: 0.88, z0: 21, z1: 25, top: '#4d2e20', left: '#382016', right: '#26150e' },
      { u0: 0.14, v0: 0.58, u1: 1.86, v1: 0.84, z0: 25, z1: 27, top: '#fcfaf2', left: '#e6e0d1', right: '#ccc5b4', outline: '#8c8473' },
      { u0: 0.24, v0: 0.58, u1: 0.52, v1: 0.72, z0: 27, z1: 29, top: '#24262b', left: '#181a1e', right: '#101215' },
      { u0: 0.68, v0: 0.58, u1: 1.06, v1: 0.72, z0: 27, z1: 29, top: '#24262b', left: '#181a1e', right: '#101215' },
      { u0: 1.24, v0: 0.58, u1: 1.72, v1: 0.72, z0: 27, z1: 29, top: '#24262b', left: '#181a1e', right: '#101215' },
      { u0: 0.08, v0: 0.06, u1: 1.92, v1: 0.54, z0: 24, z1: 48, top: '#4f2f21', left: '#3b2217', right: '#29170f' },
      { u0: 0.74, v0: 0.52, u1: 1.26, v1: 0.60, z0: 30, z1: 40, top: '#f7eedc', left: '#dfd3bc', right: '#c4b89f' },
      { u0: 0.04, v0: 0.04, u1: 1.96, v1: 0.58, z0: 48, z1: 51, top: '#5e3828', left: '#45281c', right: '#301b12' },
    ],
  },

  'study-desk': {
    cols: 2,
    rows: 1,
    boxes: [
      { u0: 0.08, v0: 0.10, u1: 0.66, v1: 0.86, z0: 0, z1: 22, top: '#784e31', left: '#613d25', right: '#472c1a' },
      { u0: 1.76, v0: 0.12, u1: 1.90, v1: 0.26, z0: 0, z1: 22, top: '#613d25', left: '#4a2e1c', right: '#382214' },
      { u0: 1.76, v0: 0.72, u1: 1.90, v1: 0.86, z0: 0, z1: 22, top: '#613d25', left: '#4a2e1c', right: '#382214' },
      { u0: 0.04, v0: 0.06, u1: 1.96, v1: 0.92, z0: 22, z1: 26, top: '#a87248', left: '#825533', right: '#613d24' },
      { u0: 0.76, v0: 0.34, u1: 1.24, v1: 0.74, z0: 26, z1: 28, top: '#fcf6e8', left: '#e3d8c1', right: '#c7bba3' },
      { u0: 1.48, v0: 0.24, u1: 1.72, v1: 0.48, z0: 26, z1: 29, top: '#cfa663', left: '#a68246', right: '#806232' },
      { u0: 1.56, v0: 0.32, u1: 1.64, v1: 0.40, z0: 29, z1: 38, top: '#cfa663', left: '#a68246', right: '#806232' },
      { u0: 1.44, v0: 0.24, u1: 1.76, v1: 0.50, z0: 38, z1: 43, top: '#3c855e', left: '#2c6948', right: '#1e4d34' },
    ],
  },

  'coffee-table': {
    cols: 1,
    rows: 1,
    boxes: [
      { u0: 0.14, v0: 0.14, u1: 0.26, v1: 0.26, z0: 0, z1: 11, top: '#5c3b25', left: '#472d1b', right: '#331f12' },
      { u0: 0.74, v0: 0.14, u1: 0.86, v1: 0.26, z0: 0, z1: 11, top: '#5c3b25', left: '#472d1b', right: '#331f12' },
      { u0: 0.14, v0: 0.74, u1: 0.26, v1: 0.86, z0: 0, z1: 11, top: '#5c3b25', left: '#472d1b', right: '#331f12' },
      { u0: 0.74, v0: 0.74, u1: 0.86, v1: 0.86, z0: 0, z1: 11, top: '#5c3b25', left: '#472d1b', right: '#331f12' },
      { u0: 0.08, v0: 0.08, u1: 0.92, v1: 0.92, z0: 11, z1: 14, top: '#9c6840', left: '#7a4e2e', right: '#5c3920' },
      { u0: 0.26, v0: 0.28, u1: 0.54, v1: 0.56, z0: 14, z1: 21, top: '#f5efe1', left: '#dbd2be', right: '#bfb6a1' },
      { u0: 0.62, v0: 0.32, u1: 0.76, v1: 0.46, z0: 14, z1: 18, top: '#d64b54', left: '#b33b43', right: '#8a2a31' },
      { u0: 0.56, v0: 0.60, u1: 0.70, v1: 0.74, z0: 14, z1: 18, top: '#d64b54', left: '#b33b43', right: '#8a2a31' },
    ],
  },

  wardrobe: {
    cols: 2,
    rows: 1,
    boxes: [
      { u0: 0.08, v0: 0.06, u1: 1.92, v1: 0.78, z0: 0, z1: 6, top: '#5e3c26', left: '#4a2e1c', right: '#362113' },
      { u0: 0.10, v0: 0.08, u1: 1.90, v1: 0.74, z0: 6, z1: 56, top: '#855738', left: '#6b442b', right: '#4f311e' },
      { u0: 0.20, v0: 0.72, u1: 0.94, v1: 0.77, z0: 12, z1: 50, top: '#784e31', left: '#5e3b24', right: '#472c1a' },
      { u0: 1.06, v0: 0.72, u1: 1.80, v1: 0.77, z0: 12, z1: 50, top: '#784e31', left: '#5e3b24', right: '#472c1a' },
      { u0: 0.84, v0: 0.77, u1: 0.90, v1: 0.81, z0: 28, z1: 34, top: '#f2ca78', left: '#cfa44c', right: '#a68033' },
      { u0: 1.10, v0: 0.77, u1: 1.16, v1: 0.81, z0: 28, z1: 34, top: '#f2ca78', left: '#cfa44c', right: '#a68033' },
      { u0: 0.04, v0: 0.04, u1: 1.96, v1: 0.82, z0: 56, z1: 61, top: '#9c6844', left: '#784e31', right: '#593822' },
    ],
  },

  gramophone: {
    cols: 1,
    rows: 1,
    boxes: [
      { u0: 0.18, v0: 0.18, u1: 0.82, v1: 0.82, z0: 0, z1: 20, top: '#784c2d', left: '#5c3820', right: '#422715' },
      { u0: 0.22, v0: 0.22, u1: 0.78, v1: 0.78, z0: 20, z1: 28, top: '#94603b', left: '#75492b', right: '#57351e' },
      { u0: 0.28, v0: 0.28, u1: 0.72, v1: 0.72, z0: 28, z1: 30, top: '#262930', left: '#1a1c21', right: '#121417' },
      { u0: 0.42, v0: 0.24, u1: 0.56, v1: 0.38, z0: 30, z1: 42, top: '#e6be6c', left: '#c49b49', right: '#9c7832' },
      { u0: 0.30, v0: 0.34, u1: 0.70, v1: 0.74, z0: 40, z1: 52, top: '#f5d282', left: '#d9b059', right: '#b38b3b', outline: '#6e521d' },
    ],
  },

  'grandfather-clock': {
    cols: 1,
    rows: 1,
    boxes: [
      { u0: 0.18, v0: 0.14, u1: 0.82, v1: 0.68, z0: 0, z1: 12, top: '#6e452a', left: '#54331d', right: '#3d2414' },
      { u0: 0.24, v0: 0.18, u1: 0.76, v1: 0.62, z0: 12, z1: 46, top: '#7d5032', left: '#613c24', right: '#472b19' },
      { u0: 0.36, v0: 0.60, u1: 0.64, v1: 0.64, z0: 18, z1: 40, top: '#2b2421', left: '#241e1b', right: '#1a1513' },
      { u0: 0.45, v0: 0.62, u1: 0.55, v1: 0.66, z0: 22, z1: 28, top: '#f5cf76', left: '#d4a64a', right: '#a67f32' },
      { u0: 0.18, v0: 0.14, u1: 0.82, v1: 0.68, z0: 46, z1: 62, top: '#8c5a38', left: '#6e452a', right: '#52321d' },
      { u0: 0.28, v0: 0.66, u1: 0.72, v1: 0.70, z0: 49, z1: 59, top: '#fcf5e3', left: '#f2e6cc', right: '#d9cbb0' },
      { u0: 0.24, v0: 0.18, u1: 0.76, v1: 0.64, z0: 62, z1: 67, top: '#9c6844', left: '#784e31', right: '#593822' },
    ],
  },

  'potted-plant': {
    cols: 1,
    rows: 1,
    boxes: [
      { u0: 0.26, v0: 0.26, u1: 0.74, v1: 0.74, z0: 0, z1: 14, top: '#b86144', left: '#964b32', right: '#733723' },
      { u0: 0.22, v0: 0.22, u1: 0.78, v1: 0.78, z0: 14, z1: 17, top: '#c96f51', left: '#a6553a', right: '#803e28' },
      { u0: 0.18, v0: 0.18, u1: 0.82, v1: 0.82, z0: 17, z1: 28, top: '#2f6e4b', left: '#225438', right: '#183d28' },
      { u0: 0.26, v0: 0.26, u1: 0.74, v1: 0.74, z0: 28, z1: 37, top: '#3c855c', left: '#2b6645', right: '#1e4a31' },
      { u0: 0.32, v0: 0.56, u1: 0.44, v1: 0.68, z0: 27, z1: 32, top: '#e03e4b', left: '#b82b37', right: '#8f1f28' },
      { u0: 0.56, v0: 0.34, u1: 0.68, v1: 0.46, z0: 34, z1: 39, top: '#e03e4b', left: '#b82b37', right: '#8f1f28' },
    ],
  },

  'velvet-pouf': {
    cols: 1,
    rows: 1,
    boxes: [
      { u0: 0.22, v0: 0.22, u1: 0.78, v1: 0.78, z0: 0, z1: 3, top: '#e6be6c', left: '#c49b49', right: '#9c7832' },
      { u0: 0.18, v0: 0.18, u1: 0.82, v1: 0.82, z0: 3, z1: 14, top: '#b03b4a', left: '#8f2c39', right: '#6b1e28' },
      { u0: 0.24, v0: 0.24, u1: 0.76, v1: 0.76, z0: 14, z1: 16, top: '#c44958', left: '#9e3341', right: '#78242f' },
    ],
  },

  'nordic-rug': {
    cols: 2,
    rows: 2,
    shadow: false,
    boxes: [
      { u0: 0.06, v0: 0.06, u1: 1.94, v1: 1.94, z0: 0, z1: 1, top: '#efe4cf', left: '#d4c6ad', right: '#b8a98f', outline: '#9e8f75' },
      { u0: 0.20, v0: 0.20, u1: 1.80, v1: 1.80, z0: 1, z1: 1, top: '#2f5947', left: '#2f5947', right: '#2f5947', outline: '#224234' },
      { u0: 0.36, v0: 0.36, u1: 1.64, v1: 1.64, z0: 1, z1: 1, top: '#efe4cf', left: '#efe4cf', right: '#efe4cf', outline: '#d4c6ad' },
      { u0: 0.62, v0: 0.62, u1: 1.38, v1: 1.38, z0: 1, z1: 1, top: '#a6343f', left: '#a6343f', right: '#a6343f', outline: '#7d242d' },
    ],
  },

  'dining-chair': {
    cols: 1,
    rows: 1,
    boxes: [
      { u0: 0.22, v0: 0.22, u1: 0.32, v1: 0.32, z0: 0, z1: 13, top: '#6e472d', left: '#543520', right: '#3d2516' },
      { u0: 0.68, v0: 0.22, u1: 0.78, v1: 0.32, z0: 0, z1: 13, top: '#6e472d', left: '#543520', right: '#3d2516' },
      { u0: 0.22, v0: 0.68, u1: 0.32, v1: 0.78, z0: 0, z1: 13, top: '#6e472d', left: '#543520', right: '#3d2516' },
      { u0: 0.68, v0: 0.68, u1: 0.78, v1: 0.78, z0: 0, z1: 13, top: '#6e472d', left: '#543520', right: '#3d2516' },
      { u0: 0.20, v0: 0.20, u1: 0.80, v1: 0.80, z0: 13, z1: 16, top: '#9c6840', left: '#784e2e', right: '#593820' },
      { u0: 0.24, v0: 0.28, u1: 0.76, v1: 0.76, z0: 16, z1: 18, top: '#f0e2c6', left: '#d6c6a7', right: '#b8a88a' },
      { u0: 0.20, v0: 0.18, u1: 0.80, v1: 0.28, z0: 16, z1: 32, top: '#8c5a37', left: '#6e452a', right: '#52321d' },
    ],
  },
};

export function createRotatedFurnitureTextures(
  id: string,
): [Texture, Texture, Texture, Texture] | null {
  const pineSpec = PINE_TREE_SPECS[id];
  if (pineSpec) {
    const tex = renderPixelPineTree(pineSpec);
    return [tex, tex, tex, tex];
  }

  const spec = MODELS[id];
  if (!spec) {
    return null;
  }

  return [
    renderIsoModel(spec, 0),
    renderIsoModel(spec, 1),
    renderIsoModel(spec, 2),
    renderIsoModel(spec, 3),
  ];
}