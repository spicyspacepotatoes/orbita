export type RecursionMode = 'concentric' | 'orbital' | 'fibonacci' | 'kaleido';

export type BrushType =
  | 'silk'
  | 'ribbon'
  | 'crystal'
  | 'stardust'
  | 'geometry'
  | 'eraser';

export type BlendMode = 'additive' | 'pigment';

export type ColorMode = 'cycle' | 'radial' | 'depth' | 'fixed';

export type AutoOrbitCurve = 'epitrochoid' | 'hypotrochoid' | 'lissajous' | 'pendulum';

export interface ColorPalette {
  id: string;
  name: string;
  stops: string[];
}

export interface OrbitaSettings {
  // Symmetry & Mirrors
  folds: number;
  mirror: boolean;
  spiralTwist: number; // degrees per recursion level

  // Recursive Echoes
  recursionDepth: number; // 0 to 4
  recursionMode: RecursionMode;
  recursionScale: number; // 0.25 to 0.85
  recursionOffset: number; // 0 to 1.0

  // Brush & Ink
  brushType: BrushType;
  brushSize: number; // 1 to 28
  opacity: number; // 0.08 to 1.0
  glow: number; // 0 to 28
  smoothing: number; // 0 to 0.88
  blendMode: BlendMode;

  // Color & Luminance
  paletteId: string;
  colorMode: ColorMode;
  fixedColor: string;
  cycleSpeed: number; // 0.1 to 3.0

  // Auto-Orbit & Motion
  autoOrbitActive: boolean;
  autoOrbitCurve: AutoOrbitCurve;
  orbitHarmonicP: number; // 1 to 12
  orbitHarmonicQ: number; // 1 to 12
  orbitSpeed: number; // 0.2 to 3.0
  turntableSpeed: number; // -1.5 to 1.5 rad/s
  fadeTrails: boolean;

  // Guides & Refresh
  showGuides: boolean;
  guideOpacity: number; // 0.05 to 0.5
  autoRefresh: boolean;
}

export interface StudioPreset {
  id: string;
  name: string;
  subtitle: string;
  settings: Partial<OrbitaSettings>;
  autoBloomFrames: number;
}

export const COLOR_PALETTES: ColorPalette[] = [
  {
    id: 'celestial',
    name: 'Celestial Azure',
    stops: ['#38bdf8', '#60a5fa', '#818cf8', '#e0f2fe', '#0284c7'],
  },
  {
    id: 'obsidian-gold',
    name: 'Obsidian Gold',
    stops: ['#fde68a', '#f59e0b', '#d97706', '#fffbeb', '#b45309'],
  },
  {
    id: 'aurora',
    name: 'Aurora Borealis',
    stops: ['#34d399', '#2dd4bf', '#38bdf8', '#a78bfa', '#6ee7b7'],
  },
  {
    id: 'solar-rose',
    name: 'Solar Rose',
    stops: ['#fb7185', '#f472b6', '#fbbf24', '#ffe4e6', '#e11d48'],
  },
  {
    id: 'glacial-jade',
    name: 'Glacial Jade',
    stops: ['#67e8f9', '#22d3ee', '#10b981', '#ecfeff', '#0ea5e9'],
  },
  {
    id: 'prismatic',
    name: 'Prismatic Spectrum',
    stops: ['#38bdf8', '#a78bfa', '#fb7185', '#fbbf24', '#34d399'],
  },
];

export const DEFAULT_SETTINGS: OrbitaSettings = {
  folds: 12,
  mirror: true,
  spiralTwist: 12,

  recursionDepth: 2,
  recursionMode: 'orbital',
  recursionScale: 0.56,
  recursionOffset: 0.48,

  brushType: 'silk',
  brushSize: 3.5,
  opacity: 0.85,
  glow: 12,
  smoothing: 0.45,
  blendMode: 'additive',

  paletteId: 'celestial',
  colorMode: 'cycle',
  fixedColor: '#38bdf8',
  cycleSpeed: 0.8,

  autoOrbitActive: false,
  autoOrbitCurve: 'epitrochoid',
  orbitHarmonicP: 5,
  orbitHarmonicQ: 3,
  orbitSpeed: 1.0,
  turntableSpeed: 0,
  fadeTrails: false,

  showGuides: true,
  guideOpacity: 0.16,
  autoRefresh: true,
};

export const STUDIO_PRESETS: StudioPreset[] = [
  {
    id: 'celestial-rose',
    name: 'Celestial Rose',
    subtitle: '12-fold · Orbital depth 2',
    autoBloomFrames: 115,
    settings: {
      folds: 12,
      mirror: true,
      spiralTwist: 10,
      recursionDepth: 2,
      recursionMode: 'orbital',
      recursionScale: 0.55,
      recursionOffset: 0.46,
      brushType: 'silk',
      brushSize: 3.2,
      opacity: 0.82,
      glow: 12,
      blendMode: 'additive',
      paletteId: 'celestial',
      colorMode: 'cycle',
      autoOrbitCurve: 'epitrochoid',
      orbitHarmonicP: 5,
      orbitHarmonicQ: 3,
      orbitSpeed: 1.1,
      fadeTrails: false,
    },
  },
  {
    id: 'golden-lotus',
    name: 'Golden Lotus',
    subtitle: '16-fold · Concentric depth 3',
    autoBloomFrames: 110,
    settings: {
      folds: 16,
      mirror: true,
      spiralTwist: 15,
      recursionDepth: 3,
      recursionMode: 'concentric',
      recursionScale: 0.64,
      recursionOffset: 0.32,
      brushType: 'ribbon',
      brushSize: 4.5,
      opacity: 0.78,
      glow: 10,
      blendMode: 'additive',
      paletteId: 'obsidian-gold',
      colorMode: 'depth',
      autoOrbitCurve: 'hypotrochoid',
      orbitHarmonicP: 7,
      orbitHarmonicQ: 4,
      orbitSpeed: 1.0,
      fadeTrails: false,
    },
  },
  {
    id: 'prism-web',
    name: 'Prism Web',
    subtitle: '8-fold · Kaleido fractal',
    autoBloomFrames: 95,
    settings: {
      folds: 8,
      mirror: true,
      spiralTwist: 22,
      recursionDepth: 2,
      recursionMode: 'kaleido',
      recursionScale: 0.58,
      recursionOffset: 0.52,
      brushType: 'crystal',
      brushSize: 2.6,
      opacity: 0.8,
      glow: 14,
      blendMode: 'additive',
      paletteId: 'aurora',
      colorMode: 'radial',
      autoOrbitCurve: 'lissajous',
      orbitHarmonicP: 4,
      orbitHarmonicQ: 3,
      orbitSpeed: 1.2,
      fadeTrails: false,
    },
  },
  {
    id: 'astral-spiro',
    name: 'Astral Spire',
    subtitle: '24-fold · Fibonacci spiral',
    autoBloomFrames: 125,
    settings: {
      folds: 24,
      mirror: false,
      spiralTwist: 18,
      recursionDepth: 2,
      recursionMode: 'fibonacci',
      recursionScale: 0.62,
      recursionOffset: 0.4,
      brushType: 'stardust',
      brushSize: 3.4,
      opacity: 0.88,
      glow: 14,
      blendMode: 'additive',
      paletteId: 'solar-rose',
      colorMode: 'cycle',
      autoOrbitCurve: 'pendulum',
      orbitHarmonicP: 6,
      orbitHarmonicQ: 5,
      orbitSpeed: 1.15,
      fadeTrails: false,
    },
  },
];

export const QUICK_FOLD_COUNTS = [6, 8, 12, 16, 24] as const;
