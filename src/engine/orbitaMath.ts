import {
  AutoOrbitCurve,
  COLOR_PALETTES,
  OrbitaSettings,
  RecursionMode,
} from '../types/orbita';

export const ART_SIZE = 2048;
export const ART_HALF = ART_SIZE / 2;
export const ART_RADIUS = 960;

export interface Point2D {
  x: number;
  y: number;
}

export interface StrokeSample {
  from: Point2D;
  to: Point2D;
  velocity: number;
  time: number;
  trail: Point2D[];
  stampAccum: number;
}

interface RecursiveNode {
  depth: number;
  tx: number;
  ty: number;
  rot: number;
  scale: number;
  flipX: boolean;
}

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5)); // ~137.508 deg

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(full, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

export function samplePaletteColor(
  paletteId: string,
  t: number
): { r: number; g: number; b: number; css: string } {
  const palette =
    COLOR_PALETTES.find((p) => p.id === paletteId) ?? COLOR_PALETTES[0];
  const stops = palette.stops;
  const wrapped = ((t % 1) + 1) % 1;
  const scaled = wrapped * stops.length;
  const idx = Math.floor(scaled) % stops.length;
  const nextIdx = (idx + 1) % stops.length;
  const frac = scaled - Math.floor(scaled);

  const [r1, g1, b1] = hexToRgb(stops[idx]);
  const [r2, g2, b2] = hexToRgb(stops[nextIdx]);

  const r = Math.round(r1 + (r2 - r1) * frac);
  const g = Math.round(g1 + (g2 - g1) * frac);
  const b = Math.round(b1 + (b2 - b1) * frac);

  return { r, g, b, css: `rgb(${r}, ${g}, ${b})` };
}

export function resolveStrokeColor(
  settings: OrbitaSettings,
  point: Point2D,
  depth: number,
  timeSec: number
): { r: number; g: number; b: number; css: string } {
  if (settings.colorMode === 'fixed') {
    const [r, g, b] = hexToRgb(settings.fixedColor);
    return { r, g, b, css: settings.fixedColor };
  }

  if (settings.colorMode === 'radial') {
    const dist = Math.hypot(point.x, point.y) / ART_RADIUS;
    return samplePaletteColor(
      settings.paletteId,
      dist * 1.15 + depth * 0.14
    );
  }

  if (settings.colorMode === 'depth') {
    const denom = Math.max(1, settings.recursionDepth + 1);
    return samplePaletteColor(
      settings.paletteId,
      depth / denom + timeSec * 0.04
    );
  }

  // 'cycle'
  return samplePaletteColor(
    settings.paletteId,
    timeSec * 0.12 * settings.cycleSpeed + depth * 0.16
  );
}

/**
 * Generates deterministic recursive transform nodes for a given recursion mode & depth.
 * Kept strictly bounded so even 36-fold mirrored strokes remain smooth at 60 FPS.
 */
export function buildRecursiveNodes(
  mode: RecursionMode,
  depth: number,
  scaleRatio: number,
  offsetFactor: number,
  twistDeg: number
): RecursiveNode[] {
  const nodes: RecursiveNode[] = [
    { depth: 0, tx: 0, ty: 0, rot: 0, scale: 1, flipX: false },
  ];

  if (depth <= 0) return nodes;

  const twistRad = (twistDeg * Math.PI) / 180;
  const clampedDepth = Math.min(4, Math.max(0, Math.round(depth)));

  if (mode === 'concentric') {
    let s = 1;
    let rot = 0;
    for (let d = 1; d <= clampedDepth; d++) {
      s *= scaleRatio;
      rot += twistRad;
      const radialPull = offsetFactor * 160 * Math.pow(0.7, d - 1);
      nodes.push({
        depth: d,
        tx: Math.cos(rot) * radialPull * 0.25,
        ty: Math.sin(rot) * radialPull * 0.25,
        rot,
        scale: s,
        flipX: d % 2 === 1 && offsetFactor > 0.55,
      });
    }
    return nodes;
  }

  if (mode === 'orbital') {
    let s = 1;
    for (let d = 1; d <= clampedDepth; d++) {
      s *= scaleRatio;
      const orbitDist = ART_RADIUS * 0.54 * offsetFactor * Math.pow(0.76, d - 1);
      const angle = twistRad * d;
      nodes.push({
        depth: d,
        tx: Math.cos(angle) * orbitDist,
        ty: Math.sin(angle) * orbitDist,
        rot: angle * 1.5,
        scale: s,
        flipX: false,
      });
      if (d <= 2) {
        nodes.push({
          depth: d,
          tx: Math.cos(angle + Math.PI) * orbitDist * 0.58,
          ty: Math.sin(angle + Math.PI) * orbitDist * 0.58,
          rot: -angle,
          scale: s * 0.82,
          flipX: true,
        });
      }
    }
    return nodes;
  }

  if (mode === 'fibonacci') {
    let s = 1;
    for (let d = 1; d <= clampedDepth; d++) {
      s *= scaleRatio;
      const phiAngle = d * GOLDEN_ANGLE + twistRad;
      const dist = ART_RADIUS * 0.42 * offsetFactor * Math.sqrt(d / clampedDepth);
      nodes.push({
        depth: d,
        tx: Math.cos(phiAngle) * dist,
        ty: Math.sin(phiAngle) * dist,
        rot: phiAngle,
        scale: s,
        flipX: false,
      });
    }
    return nodes;
  }

  // 'kaleido' — dual mirrored fractal sub-branches
  let frontier: RecursiveNode[] = [nodes[0]];
  for (let d = 1; d <= clampedDepth; d++) {
    const nextFrontier: RecursiveNode[] = [];
    const branchAngle = Math.max(0.22, Math.abs(twistRad) + 0.35);
    const stepDist = ART_RADIUS * 0.38 * offsetFactor * Math.pow(scaleRatio, d - 1);

    for (const parent of frontier) {
      const childScale = parent.scale * scaleRatio;
      const dirs = d <= 2 ? [-1, 1] : [d % 2 === 0 ? 1 : -1];
      for (const dir of dirs) {
        const nextRot = parent.rot + dir * branchAngle;
        const child: RecursiveNode = {
          depth: d,
          tx: parent.tx + Math.cos(nextRot) * stepDist,
          ty: parent.ty + Math.sin(nextRot) * stepDist,
          rot: nextRot,
          scale: childScale,
          flipX: dir < 0 ? !parent.flipX : parent.flipX,
        };
        nodes.push(child);
        nextFrontier.push(child);
      }
    }
    frontier = nextFrontier;
  }

  return nodes;
}

function drawPrimitiveSegment(
  ctx: CanvasRenderingContext2D,
  sample: StrokeSample,
  settings: OrbitaSettings,
  scale: number,
  color: { r: number; g: number; b: number; css: string },
  alpha: number
) {
  const { from, to, velocity, trail } = sample;
  const dist = Math.hypot(to.x - from.x, to.y - from.y);
  const baseWidth = Math.max(0.5, settings.brushSize * scale * 1.45);

  if (settings.brushType === 'eraser') {
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.strokeStyle = `rgba(0,0,0,${Math.min(1, alpha)})`;
    ctx.lineWidth = Math.max(2, baseWidth * 2.4);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();
    ctx.restore();
    return;
  }

  const glow = settings.glow * scale;

  if (settings.brushType === 'silk') {
    const velFactor = Math.max(0.45, Math.min(1.45, 1.25 - velocity * 0.012));
    const width = baseWidth * velFactor;

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (glow > 1) {
      ctx.strokeStyle = `rgba(${color.r}, ${color.g}, ${color.b}, ${alpha * 0.14})`;
      ctx.lineWidth = width + glow * 1.1;
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();

      ctx.strokeStyle = `rgba(${color.r}, ${color.g}, ${color.b}, ${alpha * 0.3})`;
      ctx.lineWidth = width + glow * 0.42;
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();
    }

    ctx.strokeStyle = `rgba(${color.r}, ${color.g}, ${color.b}, ${alpha})`;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();

    // Bright specular core
    ctx.strokeStyle = `rgba(255, 255, 255, ${alpha * 0.35})`;
    ctx.lineWidth = Math.max(0.5, width * 0.32);
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();
    return;
  }

  if (settings.brushType === 'ribbon') {
    const angle = Math.atan2(to.y - from.y, to.x - from.x);
    const calligraphicMod = 0.32 + Math.abs(Math.sin(angle + Math.PI / 4)) * 1.55;
    const width = baseWidth * calligraphicMod * Math.max(0.6, 1.3 - velocity * 0.01);

    const nx = -Math.sin(angle) * width * 0.5;
    const ny = Math.cos(angle) * width * 0.5;

    if (glow > 1) {
      ctx.strokeStyle = `rgba(${color.r}, ${color.g}, ${color.b}, ${alpha * 0.18})`;
      ctx.lineWidth = width + glow * 0.7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();
    }

    ctx.fillStyle = `rgba(${color.r}, ${color.g}, ${color.b}, ${alpha * 0.85})`;
    ctx.beginPath();
    ctx.moveTo(from.x - nx * 0.7, from.y - ny * 0.7);
    ctx.lineTo(from.x + nx * 0.7, from.y + ny * 0.7);
    ctx.lineTo(to.x + nx, to.y + ny);
    ctx.lineTo(to.x - nx, to.y - ny);
    ctx.closePath();
    ctx.fill();

    // Fine edge accent
    ctx.strokeStyle = `rgba(255, 255, 255, ${alpha * 0.38})`;
    ctx.lineWidth = Math.max(0.6, scale * 1.1);
    ctx.beginPath();
    ctx.moveTo(from.x + nx * 0.7, from.y + ny * 0.7);
    ctx.lineTo(to.x + nx, to.y + ny);
    ctx.stroke();
    return;
  }

  if (settings.brushType === 'crystal') {
    ctx.lineCap = 'round';
    ctx.strokeStyle = `rgba(${color.r}, ${color.g}, ${color.b}, ${alpha * 0.9})`;
    ctx.lineWidth = Math.max(0.7, baseWidth * 0.65);
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();

    // Connect nearby trail points into geometric web chords
    const maxChordDist = 115 + settings.brushSize * 6;
    const recentCount = Math.min(trail.length, 14);
    for (let i = trail.length - recentCount; i < trail.length - 1; i++) {
      if (i < 0) continue;
      const pt = trail[i];
      const d = Math.hypot(to.x - pt.x, to.y - pt.y);
      if (d > 14 && d < maxChordDist) {
        const chordAlpha = (1 - d / maxChordDist) * alpha * 0.32;
        ctx.strokeStyle = `rgba(${color.r}, ${color.g}, ${color.b}, ${chordAlpha})`;
        ctx.lineWidth = Math.max(0.45, scale * 0.85);
        ctx.beginPath();
        ctx.moveTo(to.x, to.y);
        ctx.lineTo(pt.x, pt.y);
        ctx.stroke();
      }
    }
    return;
  }

  if (settings.brushType === 'stardust') {
    const count = Math.max(2, Math.min(8, Math.ceil(dist / 6) + 1));
    const spread = baseWidth * 2.6;
    for (let i = 0; i < count; i++) {
      const t = i / count;
      const px = from.x + (to.x - from.x) * t;
      const py = from.y + (to.y - from.y) * t;
      // Deterministic pseudo-random scatter keyed by coordinates
      const seed = Math.sin(px * 12.9898 + py * 78.233 + i * 43.17) * 43758.5453;
      const r1 = seed - Math.floor(seed);
      const seed2 = Math.sin(py * 39.346 + px * 11.135 + i * 19.83) * 24634.6345;
      const r2 = seed2 - Math.floor(seed2);

      const angle = r1 * Math.PI * 2;
      const rad = Math.pow(r2, 1.4) * spread;
      const sx = px + Math.cos(angle) * rad;
      const sy = py + Math.sin(angle) * rad;
      const dotR = Math.max(0.7, (0.5 + (1 - r2) * 1.45) * baseWidth * 0.42);

      if (glow > 1) {
        ctx.fillStyle = `rgba(${color.r}, ${color.g}, ${color.b}, ${alpha * 0.2})`;
        ctx.beginPath();
        ctx.arc(sx, sy, dotR + glow * 0.22, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle =
        r1 > 0.72
          ? `rgba(255, 255, 255, ${alpha * 0.9})`
          : `rgba(${color.r}, ${color.g}, ${color.b}, ${alpha * 0.85})`;
      ctx.beginPath();
      ctx.arc(sx, sy, dotR, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }

  if (settings.brushType === 'geometry') {
    // Crisp sacred lotus diamond & concentric halo stamped along trajectory
    const spacing = Math.max(10, baseWidth * 2.5);
    if (sample.stampAccum < spacing && dist < spacing) {
      // Connect gently with a whisper-thin filament
      ctx.strokeStyle = `rgba(${color.r}, ${color.g}, ${color.b}, ${alpha * 0.35})`;
      ctx.lineWidth = Math.max(0.5, scale * 0.9);
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();
      return;
    }

    const angle = Math.atan2(to.y - from.y, to.x - from.x);
    const radius = baseWidth * 2.2;
    ctx.save();
    ctx.translate(to.x, to.y);
    ctx.rotate(angle);

    ctx.strokeStyle = `rgba(${color.r}, ${color.g}, ${color.b}, ${alpha * 0.85})`;
    ctx.lineWidth = Math.max(0.75, scale * 1.35);

    // Outer diamond petal
    ctx.beginPath();
    ctx.moveTo(radius * 1.25, 0);
    ctx.lineTo(0, radius * 0.62);
    ctx.lineTo(-radius * 1.25, 0);
    ctx.lineTo(0, -radius * 0.62);
    ctx.closePath();
    ctx.stroke();

    // Inner sacred ring
    ctx.strokeStyle = `rgba(255, 255, 255, ${alpha * 0.48})`;
    ctx.lineWidth = Math.max(0.5, scale * 0.9);
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.36, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  }
}

/**
 * Renders one brush segment across all symmetry folds, optional mirror reflections,
 * and recursive fractal generations onto the offscreen 2048x2048 artwork canvas.
 */
export function renderSymmetricalStroke(
  ctx: CanvasRenderingContext2D,
  sample: StrokeSample,
  settings: OrbitaSettings
) {
  const folds = Math.max(2, Math.min(36, Math.round(settings.folds)));
  const sectorAngle = (Math.PI * 2) / folds;

  const recursiveNodes = buildRecursiveNodes(
    settings.recursionMode,
    settings.recursionDepth,
    settings.recursionScale,
    settings.recursionOffset,
    settings.spiralTwist
  );

  ctx.save();
  ctx.translate(ART_HALF, ART_HALF);

  if (settings.brushType !== 'eraser') {
    ctx.globalCompositeOperation =
      settings.blendMode === 'additive' ? 'lighter' : 'source-over';
  }

  for (const node of recursiveNodes) {
    const color = resolveStrokeColor(
      settings,
      sample.to,
      node.depth,
      sample.time
    );
    const depthFade = Math.pow(0.84, node.depth);
    const alpha = Math.max(0.04, settings.opacity * depthFade);

    for (let i = 0; i < folds; i++) {
      const foldRot = i * sectorAngle;

      // Primary rotational sector
      ctx.save();
      ctx.rotate(foldRot);
      ctx.translate(node.tx, node.ty);
      ctx.rotate(node.rot);
      ctx.scale(node.flipX ? -node.scale : node.scale, node.scale);
      drawPrimitiveSegment(ctx, sample, settings, node.scale, color, alpha);
      ctx.restore();

      // Dihedral mirror reflection across sector bisector
      if (settings.mirror) {
        ctx.save();
        ctx.rotate(foldRot);
        ctx.scale(1, -1);
        ctx.translate(node.tx, node.ty);
        ctx.rotate(node.rot);
        ctx.scale(node.flipX ? -node.scale : node.scale, node.scale);
        drawPrimitiveSegment(ctx, sample, settings, node.scale, color, alpha);
        ctx.restore();
      }
    }
  }

  ctx.restore();
}

/**
 * Computes the parametric position in centered ART_RADIUS space for Auto-Orbit mode.
 */
export function sampleAutoOrbitPoint(
  curve: AutoOrbitCurve,
  phase: number,
  p: number,
  q: number
): Point2D {
  const maxR = ART_RADIUS * 0.78;
  const k = Math.max(1, p) / Math.max(1, q);

  if (curve === 'epitrochoid') {
    const R = maxR * 0.48;
    const r = R / Math.max(1.2, k);
    const d = r * (1.25 + 0.35 * Math.sin(phase * 0.23));
    const x = (R + r) * Math.cos(phase) - d * Math.cos(((R + r) / r) * phase);
    const y = (R + r) * Math.sin(phase) - d * Math.sin(((R + r) / r) * phase);
    const norm = Math.min(1, maxR / Math.max(1, R + r + d));
    return { x: x * norm, y: y * norm };
  }

  if (curve === 'hypotrochoid') {
    const R = maxR * 0.86;
    const r = R * (q / (p + q + 1));
    const d = r * (1.45 + 0.4 * Math.cos(phase * 0.19));
    const x = (R - r) * Math.cos(phase) + d * Math.cos(((R - r) / r) * phase);
    const y = (R - r) * Math.sin(phase) - d * Math.sin(((R - r) / r) * phase);
    return { x: x * 0.92, y: y * 0.92 };
  }

  if (curve === 'lissajous') {
    const breathe = 0.72 + 0.22 * Math.sin(phase * 0.17);
    const x = maxR * breathe * Math.sin(p * phase * 0.35 + Math.PI * 0.25);
    const y = maxR * breathe * Math.sin(q * phase * 0.35);
    return { x, y };
  }

  // 'pendulum' — harmonograph spiraling modulation
  const envelope = 0.25 + 0.7 * (0.5 + 0.5 * Math.sin(phase * 0.14));
  const x =
    maxR *
    envelope *
    (0.6 * Math.sin(phase * p * 0.32) + 0.4 * Math.cos(phase * q * 0.51));
  const y =
    maxR *
    envelope *
    (0.6 * Math.cos(phase * p * 0.32 + 0.7) +
      0.4 * Math.sin(phase * q * 0.51 + 1.2));
  return { x, y };
}

/**
 * Draws the subtle sacred geometry symmetry guide overlay & mirrored cursor preview.
 */
export function drawGuidesAndCursor(
  ctx: CanvasRenderingContext2D,
  viewWidth: number,
  viewHeight: number,
  displaySize: number,
  turntableAngle: number,
  settings: OrbitaSettings,
  hoverArtPoint: Point2D | null,
  orbitArtPoint: Point2D | null
) {
  const cx = viewWidth / 2;
  const cy = viewHeight / 2;
  const scale = displaySize / ART_SIZE;
  const radius = ART_RADIUS * scale;
  const folds = Math.max(2, Math.min(36, Math.round(settings.folds)));
  const sector = (Math.PI * 2) / folds;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(turntableAngle);

  if (settings.showGuides) {
    const op = settings.guideOpacity;

    // Concentric golden ratio guide rings
    const ringRatios = [0.236, 0.382, 0.618, 0.854, 1.0];
    ctx.strokeStyle = `rgba(139, 152, 176, ${op * 0.65})`;
    ctx.lineWidth = 1;
    for (const rFrac of ringRatios) {
      ctx.beginPath();
      ctx.arc(0, 0, radius * rFrac, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Radial fold axes
    for (let i = 0; i < folds; i++) {
      const a = i * sector;
      ctx.strokeStyle = `rgba(56, 189, 248, ${op * 0.75})`;
      ctx.lineWidth = 1;
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * radius, Math.sin(a) * radius);
      ctx.stroke();

      if (settings.mirror) {
        const mid = a + sector * 0.5;
        ctx.strokeStyle = `rgba(139, 152, 176, ${op * 0.45})`;
        ctx.setLineDash([4, 6]);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(mid) * radius, Math.sin(mid) * radius);
        ctx.stroke();
      }
    }
    ctx.setLineDash([]);

    // Center origin crosshair
    ctx.strokeStyle = `rgba(56, 189, 248, ${Math.min(0.65, op * 2.2)})`;
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Active pointer ghost cursors around symmetry ring
  const drawCursorPoints = (
    artPt: Point2D,
    primaryColor: string,
    ghostColor: string,
    dotRadius: number
  ) => {
    const px = artPt.x * scale;
    const py = artPt.y * scale;
    const r = Math.hypot(px, py);
    const baseAngle = Math.atan2(py, px);

    for (let i = 0; i < folds; i++) {
      const a = baseAngle + i * sector;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;

      ctx.beginPath();
      ctx.arc(x, y, i === 0 ? dotRadius + 1.5 : dotRadius, 0, Math.PI * 2);
      ctx.fillStyle = i === 0 ? primaryColor : ghostColor;
      ctx.fill();

      if (settings.mirror) {
        const ma = -baseAngle + i * sector;
        const mx = Math.cos(ma) * r;
        const my = Math.sin(ma) * r;
        ctx.beginPath();
        ctx.arc(mx, my, dotRadius * 0.85, 0, Math.PI * 2);
        ctx.fillStyle = ghostColor;
        ctx.fill();
      }
    }
  };

  if (hoverArtPoint) {
    const dotR = Math.max(2.2, Math.min(8, settings.brushSize * scale * 0.9));
    drawCursorPoints(
      hoverArtPoint,
      settings.brushType === 'eraser'
        ? 'rgba(244, 63, 94, 0.85)'
        : 'rgba(56, 189, 248, 0.9)',
      settings.brushType === 'eraser'
        ? 'rgba(244, 63, 94, 0.25)'
        : 'rgba(56, 189, 248, 0.28)',
      dotR
    );
  }

  if (orbitArtPoint && settings.autoOrbitActive) {
    drawCursorPoints(
      orbitArtPoint,
      'rgba(251, 191, 36, 0.95)',
      'rgba(251, 191, 36, 0.35)',
      3.5
    );
  }

  ctx.restore();
}
