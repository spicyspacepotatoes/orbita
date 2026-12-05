import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
} from 'react';
import {
  ART_HALF,
  ART_RADIUS,
  ART_SIZE,
  drawGuidesAndCursor,
  Point2D,
  renderSymmetricalStroke,
  sampleAutoOrbitPoint,
} from '../engine/orbitaMath';
import { OrbitaSettings } from '../types/orbita';

export interface RedrawOptions {
  animated?: boolean;
  pushHistory?: boolean;
  forceGenerateIfEmpty?: boolean;
}

export interface MandalaCanvasHandle {
  clear: () => void;
  undo: () => void;
  redo: () => void;
  exportPng: (transparentBg: boolean) => void;
  runAutoBloom: (frames: number, overrideSettings?: OrbitaSettings) => void;
  redraw: (overrideSettings?: OrbitaSettings, options?: RedrawOptions) => void;
  stampSeedRing: () => void;
}

interface MandalaCanvasProps {
  settings: OrbitaSettings;
  onHistoryChange: (state: {
    canUndo: boolean;
    canRedo: boolean;
    count: number;
  }) => void;
  onFirstInteract?: () => void;
}

interface RecordedPoint {
  x: number;
  y: number;
  velocity: number;
  timeOffset: number;
}

interface RecordedStroke {
  points: RecordedPoint[];
}

interface HistoryEntry {
  canvas: HTMLCanvasElement;
  strokeCount: number;
  hasBloom: boolean;
  bloomSeed: number;
  bloomFrames: number;
}

const MAX_HISTORY = 14;
const DEFAULT_BLOOM_FRAMES = 110;

export const MandalaCanvas = forwardRef<MandalaCanvasHandle, MandalaCanvasProps>(
  function MandalaCanvas({ settings, onHistoryChange, onFirstInteract }, ref) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const viewCanvasRef = useRef<HTMLCanvasElement | null>(null);
    const artCanvasRef = useRef<HTMLCanvasElement | null>(null);

    const settingsRef = useRef<OrbitaSettings>(settings);
    settingsRef.current = settings;

    const historyRef = useRef<HistoryEntry[]>([]);
    const historyIndexRef = useRef<number>(-1);

    // Recorded vector strokes & deterministic bloom seed so parameter changes can live-redraw
    const recordedStrokesRef = useRef<RecordedStroke[]>([]);
    const activeStrokeRef = useRef<RecordedStroke | null>(null);
    const strokeStartTimeRef = useRef<number>(0);

    const bloomMetaRef = useRef<{
      hasBloom: boolean;
      seedPhase: number;
      frames: number;
    }>({
      hasBloom: false,
      seedPhase: 0.72,
      frames: DEFAULT_BLOOM_FRAMES,
    });

    // Drawing pointer state
    const isDrawingRef = useRef(false);
    const smoothedPtRef = useRef<Point2D | null>(null);
    const hoverPtRef = useRef<Point2D | null>(null);
    const trailRef = useRef<Point2D[]>([]);
    const stampAccumRef = useRef<number>(0);
    const lastMoveTimeRef = useRef<number>(0);

    // Animation & auto-orbit state
    const turntableAngleRef = useRef<number>(0);
    const orbitPhaseRef = useRef<number>(0);
    const orbitLastPtRef = useRef<Point2D | null>(null);
    const orbitTrailRef = useRef<Point2D[]>([]);
    const orbitStampAccumRef = useRef<number>(0);
    const wasAutoOrbitRef = useRef<boolean>(false);

    // Preset opening bloom queue
    const bloomRef = useRef<{
      remaining: number;
      phase: number;
      lastPt: Point2D | null;
      trail: Point2D[];
      stampAccum: number;
      config: OrbitaSettings;
    } | null>(null);

    // Viewport geometry
    const layoutRef = useRef<{
      width: number;
      height: number;
      displaySize: number;
    }>({ width: 800, height: 800, displaySize: 760 });

    const ensureArtCanvas = useCallback((): HTMLCanvasElement => {
      if (!artCanvasRef.current) {
        const c = document.createElement('canvas');
        c.width = ART_SIZE;
        c.height = ART_SIZE;
        artCanvasRef.current = c;
      }
      return artCanvasRef.current;
    }, []);

    const notifyHistory = useCallback(() => {
      const idx = historyIndexRef.current;
      const len = historyRef.current.length;
      onHistoryChange({
        canUndo: idx > 0,
        canRedo: idx >= 0 && idx < len - 1,
        count: Math.max(0, idx),
      });
    }, [onHistoryChange]);

    const pushHistorySnapshot = useCallback(() => {
      const art = ensureArtCanvas();
      const snap = document.createElement('canvas');
      snap.width = ART_SIZE;
      snap.height = ART_SIZE;
      const sctx = snap.getContext('2d');
      if (sctx) {
        sctx.drawImage(art, 0, 0);
      }

      // Discard redo tail
      const idx = historyIndexRef.current;
      if (idx < historyRef.current.length - 1) {
        const removed = historyRef.current.splice(idx + 1);
        for (const r of removed) {
          r.canvas.width = 0;
          r.canvas.height = 0;
        }
      }

      historyRef.current.push({
        canvas: snap,
        strokeCount: recordedStrokesRef.current.length,
        hasBloom: bloomMetaRef.current.hasBloom,
        bloomSeed: bloomMetaRef.current.seedPhase,
        bloomFrames: bloomMetaRef.current.frames,
      });

      if (historyRef.current.length > MAX_HISTORY) {
        const evicted = historyRef.current.shift();
        if (evicted) {
          evicted.canvas.width = 0;
          evicted.canvas.height = 0;
        }
      }
      historyIndexRef.current = historyRef.current.length - 1;
      notifyHistory();
    }, [ensureArtCanvas, notifyHistory]);

    const restoreHistoryIndex = useCallback(
      (targetIndex: number) => {
        const entry = historyRef.current[targetIndex];
        if (!entry) return;
        bloomRef.current = null;
        const art = ensureArtCanvas();
        const actx = art.getContext('2d');
        if (!actx) return;
        actx.clearRect(0, 0, ART_SIZE, ART_SIZE);
        actx.drawImage(entry.canvas, 0, 0);

        recordedStrokesRef.current = recordedStrokesRef.current.slice(
          0,
          entry.strokeCount
        );
        bloomMetaRef.current = {
          hasBloom: entry.hasBloom,
          seedPhase: entry.bloomSeed,
          frames: entry.bloomFrames,
        };

        historyIndexRef.current = targetIndex;
        notifyHistory();
      },
      [ensureArtCanvas, notifyHistory]
    );

    const clearCanvas = useCallback(() => {
      bloomRef.current = null;
      orbitLastPtRef.current = null;
      orbitTrailRef.current = [];
      recordedStrokesRef.current = [];
      activeStrokeRef.current = null;
      bloomMetaRef.current = {
        hasBloom: false,
        seedPhase: bloomMetaRef.current.seedPhase,
        frames: DEFAULT_BLOOM_FRAMES,
      };
      const art = ensureArtCanvas();
      const actx = art.getContext('2d');
      if (actx) {
        actx.clearRect(0, 0, ART_SIZE, ART_SIZE);
      }
      pushHistorySnapshot();
    }, [ensureArtCanvas, pushHistorySnapshot]);

    const exportPng = useCallback(
      (transparentBg: boolean) => {
        const art = ensureArtCanvas();
        const out = document.createElement('canvas');
        out.width = ART_SIZE;
        out.height = ART_SIZE;
        const octx = out.getContext('2d');
        if (!octx) return;

        if (!transparentBg) {
          const grad = octx.createRadialGradient(
            ART_HALF,
            ART_HALF,
            80,
            ART_HALF,
            ART_HALF,
            ART_HALF
          );
          grad.addColorStop(0, '#101622');
          grad.addColorStop(1, '#0b0e14');
          octx.fillStyle = grad;
          octx.fillRect(0, 0, ART_SIZE, ART_SIZE);
        }

        octx.drawImage(art, 0, 0);

        const link = document.createElement('a');
        const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
        link.download = `orbita-mandala-${stamp}.png`;
        link.href = out.toDataURL('image/png');
        link.click();

        out.width = 0;
        out.height = 0;
      },
      [ensureArtCanvas]
    );

    /**
     * Synchronously renders a deterministic bloom onto the art canvas in one pass
     * for instant Auto-Refresh feedback when sliders or parameter buttons change.
     */
    const renderBloomInstant = useCallback(
      (
        actx: CanvasRenderingContext2D,
        cfg: OrbitaSettings,
        seedPhase: number,
        frames: number
      ) => {
        let phase = seedPhase;
        let lastPt = sampleAutoOrbitPoint(
          cfg.autoOrbitCurve,
          phase,
          cfg.orbitHarmonicP,
          cfg.orbitHarmonicQ
        );
        const trail: Point2D[] = [lastPt];
        let stampAccum = 0;

        for (let f = 0; f < frames; f++) {
          phase += 0.055 * cfg.orbitSpeed;
          const nextPt = sampleAutoOrbitPoint(
            cfg.autoOrbitCurve,
            phase,
            cfg.orbitHarmonicP,
            cfg.orbitHarmonicQ
          );
          const dist = Math.hypot(nextPt.x - lastPt.x, nextPt.y - lastPt.y);
          stampAccum += dist;
          renderSymmetricalStroke(
            actx,
            {
              from: lastPt,
              to: nextPt,
              velocity: dist * 0.45,
              time: 1.5 + phase * 0.25,
              trail,
              stampAccum,
            },
            cfg
          );
          if (stampAccum > cfg.brushSize * 3.5) {
            stampAccum = 0;
          }
          trail.push(nextPt);
          if (trail.length > 18) trail.shift();
          lastPt = nextPt;
        }
      },
      []
    );

    /**
     * Replays all recorded freehand strokes using the provided settings.
     */
    const renderRecordedStrokes = useCallback(
      (actx: CanvasRenderingContext2D, cfg: OrbitaSettings) => {
        for (const stroke of recordedStrokesRef.current) {
          const pts = stroke.points;
          if (pts.length === 0) continue;

          const trail: Point2D[] = [{ x: pts[0].x, y: pts[0].y }];
          let stampAccum = 0;

          if (pts.length === 1) {
            renderSymmetricalStroke(
              actx,
              {
                from: pts[0],
                to: { x: pts[0].x + 0.4, y: pts[0].y + 0.4 },
                velocity: 0,
                time: 1.0 + pts[0].timeOffset,
                trail,
                stampAccum: 999,
              },
              cfg
            );
            continue;
          }

          for (let i = 1; i < pts.length; i++) {
            const prev = pts[i - 1];
            const curr = pts[i];
            const dist = Math.hypot(curr.x - prev.x, curr.y - prev.y);
            stampAccum += dist;
            renderSymmetricalStroke(
              actx,
              {
                from: prev,
                to: curr,
                velocity: curr.velocity,
                time: 1.0 + curr.timeOffset,
                trail,
                stampAccum,
              },
              cfg
            );
            if (stampAccum > cfg.brushSize * 3.5) {
              stampAccum = 0;
            }
            trail.push({ x: curr.x, y: curr.y });
            if (trail.length > 18) trail.shift();
          }
        }
      },
      []
    );

    const runAutoBloom = useCallback(
      (frames: number, overrideSettings?: OrbitaSettings) => {
        const art = ensureArtCanvas();
        const actx = art.getContext('2d');
        if (actx) {
          actx.clearRect(0, 0, ART_SIZE, ART_SIZE);
        }
        orbitLastPtRef.current = null;
        orbitTrailRef.current = [];
        recordedStrokesRef.current = [];
        activeStrokeRef.current = null;

        const cfg = overrideSettings ?? settingsRef.current;
        if (frames <= 0) {
          bloomRef.current = null;
          bloomMetaRef.current = {
            hasBloom: false,
            seedPhase: bloomMetaRef.current.seedPhase,
            frames: DEFAULT_BLOOM_FRAMES,
          };
          pushHistorySnapshot();
          return;
        }

        const startPhase = Math.random() * Math.PI * 2;
        bloomMetaRef.current = {
          hasBloom: true,
          seedPhase: startPhase,
          frames,
        };

        const startPt = sampleAutoOrbitPoint(
          cfg.autoOrbitCurve,
          startPhase,
          cfg.orbitHarmonicP,
          cfg.orbitHarmonicQ
        );

        bloomRef.current = {
          remaining: frames,
          phase: startPhase,
          lastPt: startPt,
          trail: [startPt],
          stampAccum: 0,
          config: { ...cfg },
        };
      },
      [ensureArtCanvas, pushHistorySnapshot]
    );

    const redraw = useCallback(
      (overrideSettings?: OrbitaSettings, options?: RedrawOptions) => {
        const cfg = overrideSettings ?? settingsRef.current;
        const animated = options?.animated ?? false;
        const shouldPushHistory = options?.pushHistory ?? true;
        const forceGenerateIfEmpty = options?.forceGenerateIfEmpty ?? true;

        const hasStrokes = recordedStrokesRef.current.length > 0;
        const hasBloom = bloomMetaRef.current.hasBloom;

        // If canvas was explicitly cleared and auto-refresh is firing passively, keep canvas clean
        if (!hasStrokes && !hasBloom && !forceGenerateIfEmpty) {
          return;
        }

        // Do not wipe canvas into invisible erased lines when user switches to eraser
        if (cfg.brushType === 'eraser' && !forceGenerateIfEmpty) {
          return;
        }

        const art = ensureArtCanvas();
        const actx = art.getContext('2d');
        if (!actx) return;

        bloomRef.current = null;
        orbitLastPtRef.current = null;
        orbitTrailRef.current = [];
        actx.clearRect(0, 0, ART_SIZE, ART_SIZE);

        if (hasStrokes) {
          // If bloom was underneath freehand strokes, redraw bloom first if it exists
          if (hasBloom) {
            renderBloomInstant(
              actx,
              cfg,
              bloomMetaRef.current.seedPhase,
              bloomMetaRef.current.frames
            );
          }
          renderRecordedStrokes(actx, cfg);
          if (shouldPushHistory) {
            pushHistorySnapshot();
          }
          return;
        }

        // Generative redraw using deterministic seed (or new seed if canvas was blank)
        const frames = bloomMetaRef.current.frames || DEFAULT_BLOOM_FRAMES;
        const seedPhase = hasBloom
          ? bloomMetaRef.current.seedPhase
          : Math.random() * Math.PI * 2;

        bloomMetaRef.current = {
          hasBloom: true,
          seedPhase,
          frames,
        };

        if (animated) {
          const startPt = sampleAutoOrbitPoint(
            cfg.autoOrbitCurve,
            seedPhase,
            cfg.orbitHarmonicP,
            cfg.orbitHarmonicQ
          );
          bloomRef.current = {
            remaining: frames,
            phase: seedPhase,
            lastPt: startPt,
            trail: [startPt],
            stampAccum: 0,
            config: { ...cfg },
          };
        } else {
          renderBloomInstant(actx, cfg, seedPhase, frames);
          if (shouldPushHistory) {
            pushHistorySnapshot();
          }
        }
      },
      [
        ensureArtCanvas,
        pushHistorySnapshot,
        renderBloomInstant,
        renderRecordedStrokes,
      ]
    );

    const stampSeedRing = useCallback(() => {
      const art = ensureArtCanvas();
      const actx = art.getContext('2d');
      if (!actx) return;

      const cfg = settingsRef.current;
      const steps = 48;
      const baseRadius = ART_RADIUS * (0.24 + Math.random() * 0.44);
      const waveAmp = ART_RADIUS * (0.06 + Math.random() * 0.14);
      const lobes = 2 + Math.floor(Math.random() * 4);
      const startAngle = Math.random() * Math.PI * 2;
      const nowSec = performance.now() / 1000;

      let prev: Point2D | null = null;
      const trail: Point2D[] = [];
      const strokePoints: RecordedPoint[] = [];
      let accum = 0;

      for (let i = 0; i <= steps; i++) {
        const t =
          ((i / steps) * (Math.PI * 2)) / Math.max(2, cfg.folds) * 2.2;
        const r = baseRadius + Math.sin(t * lobes * 2) * waveAmp;
        const pt: Point2D = {
          x: Math.cos(startAngle + t) * r,
          y: Math.sin(startAngle + t) * r,
        };
        const vel = prev ? Math.hypot(pt.x - prev.x, pt.y - prev.y) * 0.5 : 0;
        strokePoints.push({
          x: pt.x,
          y: pt.y,
          velocity: vel,
          timeOffset: i * 0.04,
        });

        if (prev) {
          const dist = Math.hypot(pt.x - prev.x, pt.y - prev.y);
          accum += dist;
          renderSymmetricalStroke(
            actx,
            {
              from: prev,
              to: pt,
              velocity: vel,
              time: nowSec + i * 0.04,
              trail,
              stampAccum: accum,
            },
            cfg
          );
          if (accum > cfg.brushSize * 3.5) accum = 0;
        }
        trail.push(pt);
        if (trail.length > 18) trail.shift();
        prev = pt;
      }

      recordedStrokesRef.current.push({ points: strokePoints });
      pushHistorySnapshot();
    }, [ensureArtCanvas, pushHistorySnapshot]);

    useImperativeHandle(
      ref,
      () => ({
        clear: clearCanvas,
        undo: () => {
          if (historyIndexRef.current > 0) {
            restoreHistoryIndex(historyIndexRef.current - 1);
          }
        },
        redo: () => {
          if (historyIndexRef.current < historyRef.current.length - 1) {
            restoreHistoryIndex(historyIndexRef.current + 1);
          }
        },
        exportPng,
        runAutoBloom,
        redraw,
        stampSeedRing,
      }),
      [
        clearCanvas,
        exportPng,
        redraw,
        restoreHistoryIndex,
        runAutoBloom,
        stampSeedRing,
      ]
    );

    // Convert viewport client coordinates into centered ART_SIZE coordinates (compensating for turntable rotation)
    const clientToArtPoint = useCallback(
      (clientX: number, clientY: number): Point2D | null => {
        const canvas = viewCanvasRef.current;
        if (!canvas) return null;
        const rect = canvas.getBoundingClientRect();
        const { width, height, displaySize } = layoutRef.current;
        const vx = clientX - rect.left - width / 2;
        const vy = clientY - rect.top - height / 2;

        // Inverse turntable rotation
        const angle = -turntableAngleRef.current;
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        const rx = vx * cos - vy * sin;
        const ry = vx * sin + vy * cos;

        const scale = ART_SIZE / Math.max(1, displaySize);
        return { x: rx * scale, y: ry * scale };
      },
      []
    );

    // Resize observer for crisp HiDPI canvas
    useEffect(() => {
      const container = containerRef.current;
      const viewCanvas = viewCanvasRef.current;
      if (!container || !viewCanvas) return;

      const resize = () => {
        const rect = container.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = Math.max(100, Math.floor(rect.width));
        const h = Math.max(100, Math.floor(rect.height));

        viewCanvas.width = Math.floor(w * dpr);
        viewCanvas.height = Math.floor(h * dpr);
        viewCanvas.style.width = `${w}px`;
        viewCanvas.style.height = `${h}px`;

        const minSide = Math.min(w, h);
        layoutRef.current = {
          width: w,
          height: h,
          displaySize: Math.max(240, minSide - 36),
        };
      };

      resize();
      const observer = new ResizeObserver(resize);
      observer.observe(container);
      return () => observer.disconnect();
    }, []);

    // Initialize empty baseline snapshot once
    useEffect(() => {
      ensureArtCanvas();
      if (historyRef.current.length === 0) {
        pushHistorySnapshot();
      }
    }, [ensureArtCanvas, pushHistorySnapshot]);

    // Main 60 FPS render & auto-orbit animation loop
    useEffect(() => {
      let rafId = 0;
      let lastFrameTs = performance.now();

      const tick = (now: number) => {
        const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTs) / 1000));
        lastFrameTs = now;
        const timeSec = now / 1000;

        const cfg = settingsRef.current;
        const art = ensureArtCanvas();
        const actx = art.getContext('2d');

        // Turntable continuous rotation
        if (Math.abs(cfg.turntableSpeed) > 0.001) {
          turntableAngleRef.current =
            (turntableAngleRef.current + cfg.turntableSpeed * dt) %
            (Math.PI * 2);
        }

        // Optional fade trails persistence decay
        if (cfg.fadeTrails && actx) {
          actx.save();
          actx.globalCompositeOperation = 'destination-out';
          actx.fillStyle = 'rgba(0, 0, 0, 0.022)';
          actx.fillRect(0, 0, ART_SIZE, ART_SIZE);
          actx.restore();
        }

        // Preset bloom step
        if (bloomRef.current && actx) {
          const bloom = bloomRef.current;
          const stepsPerFrame = 2;
          for (let s = 0; s < stepsPerFrame && bloom.remaining > 0; s++) {
            bloom.phase += 0.055 * bloom.config.orbitSpeed;
            const nextPt = sampleAutoOrbitPoint(
              bloom.config.autoOrbitCurve,
              bloom.phase,
              bloom.config.orbitHarmonicP,
              bloom.config.orbitHarmonicQ
            );
            if (bloom.lastPt) {
              const dist = Math.hypot(
                nextPt.x - bloom.lastPt.x,
                nextPt.y - bloom.lastPt.y
              );
              bloom.stampAccum += dist;
              renderSymmetricalStroke(
                actx,
                {
                  from: bloom.lastPt,
                  to: nextPt,
                  velocity: dist * 0.45,
                  time: 1.5 + bloom.phase * 0.25,
                  trail: bloom.trail,
                  stampAccum: bloom.stampAccum,
                },
                bloom.config
              );
              if (bloom.stampAccum > bloom.config.brushSize * 3.5) {
                bloom.stampAccum = 0;
              }
            }
            bloom.trail.push(nextPt);
            if (bloom.trail.length > 18) bloom.trail.shift();
            bloom.lastPt = nextPt;
            bloom.remaining -= 1;
          }

          if (bloom.remaining <= 0) {
            bloomRef.current = null;
            pushHistorySnapshot();
          }
        }

        // Continuous Auto-Orbit mode
        if (cfg.autoOrbitActive && actx) {
          wasAutoOrbitRef.current = true;
          orbitPhaseRef.current += dt * 1.45 * cfg.orbitSpeed;
          const nextPt = sampleAutoOrbitPoint(
            cfg.autoOrbitCurve,
            orbitPhaseRef.current,
            cfg.orbitHarmonicP,
            cfg.orbitHarmonicQ
          );

          if (orbitLastPtRef.current) {
            const dist = Math.hypot(
              nextPt.x - orbitLastPtRef.current.x,
              nextPt.y - orbitLastPtRef.current.y
            );
            if (dist > 0.5 && dist < 420) {
              orbitStampAccumRef.current += dist;
              renderSymmetricalStroke(
                actx,
                {
                  from: orbitLastPtRef.current,
                  to: nextPt,
                  velocity: (dist / Math.max(0.016, dt)) * 0.015,
                  time: timeSec,
                  trail: orbitTrailRef.current,
                  stampAccum: orbitStampAccumRef.current,
                },
                cfg
              );
              if (orbitStampAccumRef.current > cfg.brushSize * 3.5) {
                orbitStampAccumRef.current = 0;
              }
            }
          }
          orbitTrailRef.current.push(nextPt);
          if (orbitTrailRef.current.length > 18) orbitTrailRef.current.shift();
          orbitLastPtRef.current = nextPt;
        } else if (wasAutoOrbitRef.current) {
          wasAutoOrbitRef.current = false;
          orbitLastPtRef.current = null;
          orbitTrailRef.current = [];
          pushHistorySnapshot();
        }

        // Composite onto display canvas
        const viewCanvas = viewCanvasRef.current;
        const vctx = viewCanvas?.getContext('2d');
        if (viewCanvas && vctx) {
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          const { width, height, displaySize } = layoutRef.current;

          vctx.save();
          vctx.setTransform(dpr, 0, 0, dpr, 0, 0);

          // Studio dark backdrop with subtle optical vignette
          const bgGrad = vctx.createRadialGradient(
            width / 2,
            height / 2,
            displaySize * 0.05,
            width / 2,
            height / 2,
            Math.max(width, height) * 0.72
          );
          bgGrad.addColorStop(0, '#101622');
          bgGrad.addColorStop(0.68, '#0b0e14');
          bgGrad.addColorStop(1, '#080a0f');
          vctx.fillStyle = bgGrad;
          vctx.fillRect(0, 0, width, height);

          // Subtle circular optical rim boundary
          vctx.beginPath();
          vctx.arc(
            width / 2,
            height / 2,
            (displaySize / ART_SIZE) * ART_RADIUS,
            0,
            Math.PI * 2
          );
          vctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
          vctx.lineWidth = 1;
          vctx.stroke();

          // Draw artwork layer (rotated by turntable angle)
          vctx.save();
          vctx.translate(width / 2, height / 2);
          vctx.rotate(turntableAngleRef.current);
          vctx.drawImage(
            art,
            -displaySize / 2,
            -displaySize / 2,
            displaySize,
            displaySize
          );
          vctx.restore();

          // Draw symmetry guides and live mirrored cursor dots
          drawGuidesAndCursor(
            vctx,
            width,
            height,
            displaySize,
            turntableAngleRef.current,
            cfg,
            hoverPtRef.current,
            orbitLastPtRef.current
          );

          vctx.restore();
        }

        rafId = requestAnimationFrame(tick);
      };

      rafId = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(rafId);
    }, [ensureArtCanvas, pushHistorySnapshot]);

    // Pointer interaction handlers
    const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      e.currentTarget.setPointerCapture(e.pointerId);

      // Cancel active opening bloom if user immediately draws
      if (bloomRef.current) {
        bloomRef.current = null;
      }

      const pt = clientToArtPoint(e.clientX, e.clientY);
      if (!pt) return;

      const now = performance.now();
      onFirstInteract?.();
      isDrawingRef.current = true;
      smoothedPtRef.current = pt;
      hoverPtRef.current = pt;
      trailRef.current = [pt];
      stampAccumRef.current = 0;
      lastMoveTimeRef.current = now;
      strokeStartTimeRef.current = now;

      if (settingsRef.current.brushType !== 'eraser') {
        activeStrokeRef.current = {
          points: [{ x: pt.x, y: pt.y, velocity: 0, timeOffset: 0 }],
        };
      } else {
        activeStrokeRef.current = null;
      }

      // Draw initial dot touch so single clicks leave a symmetrical star mark
      const actx = ensureArtCanvas().getContext('2d');
      if (actx) {
        renderSymmetricalStroke(
          actx,
          {
            from: pt,
            to: { x: pt.x + 0.4, y: pt.y + 0.4 },
            velocity: 0,
            time: now / 1000,
            trail: trailRef.current,
            stampAccum: 999,
          },
          settingsRef.current
        );
      }
    };

    const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
      const rawPt = clientToArtPoint(e.clientX, e.clientY);
      if (!rawPt) return;

      hoverPtRef.current = rawPt;

      if (!isDrawingRef.current || !smoothedPtRef.current) return;

      const cfg = settingsRef.current;
      const prev = smoothedPtRef.current;
      const alpha = Math.max(0.1, 1 - cfg.smoothing);
      const next: Point2D = {
        x: prev.x + (rawPt.x - prev.x) * alpha,
        y: prev.y + (rawPt.y - prev.y) * alpha,
      };

      const dist = Math.hypot(next.x - prev.x, next.y - prev.y);
      if (dist < 1.2) return;

      const now = performance.now();
      const dtMs = Math.max(4, now - lastMoveTimeRef.current);
      const velocity = (dist / dtMs) * 16;
      lastMoveTimeRef.current = now;

      if (activeStrokeRef.current) {
        activeStrokeRef.current.points.push({
          x: next.x,
          y: next.y,
          velocity,
          timeOffset: (now - strokeStartTimeRef.current) / 1000,
        });
      }

      stampAccumRef.current += dist;

      const actx = ensureArtCanvas().getContext('2d');
      if (actx) {
        renderSymmetricalStroke(
          actx,
          {
            from: prev,
            to: next,
            velocity,
            time: now / 1000,
            trail: trailRef.current,
            stampAccum: stampAccumRef.current,
          },
          cfg
        );
      }

      if (stampAccumRef.current > cfg.brushSize * 3.5) {
        stampAccumRef.current = 0;
      }

      trailRef.current.push(next);
      if (trailRef.current.length > 18) trailRef.current.shift();
      smoothedPtRef.current = next;
    };

    const finishStroke = (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
      if (!isDrawingRef.current) return;
      isDrawingRef.current = false;
      smoothedPtRef.current = null;
      trailRef.current = [];
      if (activeStrokeRef.current && activeStrokeRef.current.points.length > 0) {
        recordedStrokesRef.current.push(activeStrokeRef.current);
      }
      activeStrokeRef.current = null;
      pushHistorySnapshot();
    };

    const handlePointerLeave = () => {
      if (!isDrawingRef.current) {
        hoverPtRef.current = null;
      }
    };

    return (
      <div
        ref={containerRef}
        className="relative flex-1 h-full w-full overflow-hidden bg-[#0b0e14]"
      >
        <canvas
          ref={viewCanvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishStroke}
          onPointerCancel={finishStroke}
          onPointerLeave={handlePointerLeave}
          className="block h-full w-full cursor-crosshair touch-none"
          aria-label="ORBITA Recursive Mandala Drawing Canvas"
        />
      </div>
    );
  }
);
