import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AutoOrbitCurve,
  BrushType,
  COLOR_PALETTES,
  DEFAULT_SETTINGS,
  OrbitaSettings,
  RecursionMode,
  STUDIO_PRESETS,
  StudioPreset,
} from './types/orbita';
import {
  MandalaCanvas,
  MandalaCanvasHandle,
} from './components/MandalaCanvas';
import { Sidebar } from './components/Sidebar';
import { CanvasToolbar } from './components/CanvasToolbar';

const RECURSION_LIST: RecursionMode[] = [
  'orbital',
  'concentric',
  'fibonacci',
  'kaleido',
];
const BRUSH_LIST: BrushType[] = [
  'silk',
  'ribbon',
  'crystal',
  'stardust',
  'geometry',
];
const CURVE_LIST: AutoOrbitCurve[] = [
  'epitrochoid',
  'hypotrochoid',
  'lissajous',
  'pendulum',
];

function computeVisualSignature(s: OrbitaSettings): string {
  return [
    s.folds,
    s.mirror,
    s.spiralTwist,
    s.recursionDepth,
    s.recursionMode,
    s.recursionScale,
    s.recursionOffset,
    s.brushType,
    s.brushSize,
    s.opacity,
    s.glow,
    s.blendMode,
    s.paletteId,
    s.colorMode,
    s.fixedColor,
    s.cycleSpeed,
    s.autoOrbitCurve,
    s.orbitHarmonicP,
    s.orbitHarmonicQ,
    s.orbitSpeed,
  ].join('|');
}

const INITIAL_SETTINGS: OrbitaSettings = {
  ...DEFAULT_SETTINGS,
  ...STUDIO_PRESETS[0].settings,
};

export default function App() {
  const canvasRef = useRef<MandalaCanvasHandle | null>(null);
  const [settings, setSettings] = useState<OrbitaSettings>(INITIAL_SETTINGS);
  const [activePresetId, setActivePresetId] = useState<string | null>(
    STUDIO_PRESETS[0].id
  );
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(true);
  const [historyState, setHistoryState] = useState({
    canUndo: false,
    canRedo: false,
    count: 0,
  });

  // Tracks the last signature already rendered via mount/preset/reset/mutate/manual redraw
  const lastRenderedSigRef = useRef<string>(
    computeVisualSignature(INITIAL_SETTINGS)
  );

  // Trigger an initial Celestial Rose bloom on mount so the studio opens with live sacred geometry
  const hasBootedRef = useRef(false);
  useEffect(() => {
    if (hasBootedRef.current) return;
    hasBootedRef.current = true;
    const preset = STUDIO_PRESETS[0];
    const timer = window.setTimeout(() => {
      canvasRef.current?.runAutoBloom(preset.autoBloomFrames, INITIAL_SETTINGS);
    }, 80);
    return () => window.clearTimeout(timer);
  }, []);

  // Auto-refresh canvas live whenever any drawing-affecting parameter changes
  const visualParamsSignature = computeVisualSignature(settings);

  useEffect(() => {
    if (!settings.autoRefresh) return;
    if (visualParamsSignature === lastRenderedSigRef.current) return;

    const timer = window.setTimeout(() => {
      lastRenderedSigRef.current = visualParamsSignature;
      canvasRef.current?.redraw(settings, {
        animated: false,
        pushHistory: false,
        forceGenerateIfEmpty: false,
      });
    }, 80);

    return () => window.clearTimeout(timer);
  }, [visualParamsSignature, settings]);

  const handleSettingChange = useCallback(
    <K extends keyof OrbitaSettings>(key: K, value: OrbitaSettings[K]) => {
      setSettings((prev) => ({ ...prev, [key]: value }));
      if (
        key !== 'showGuides' &&
        key !== 'guideOpacity' &&
        key !== 'autoOrbitActive' &&
        key !== 'turntableSpeed' &&
        key !== 'autoRefresh'
      ) {
        setActivePresetId(null);
      }
    },
    []
  );

  const handleClear = useCallback(() => {
    setSettings((prev) =>
      prev.autoOrbitActive ? { ...prev, autoOrbitActive: false } : prev
    );
    canvasRef.current?.clear();
  }, []);

  const handleManualRedraw = useCallback(() => {
    lastRenderedSigRef.current = computeVisualSignature(settings);
    canvasRef.current?.redraw(settings, {
      animated: true,
      pushHistory: true,
      forceGenerateIfEmpty: true,
    });
  }, [settings]);

  const handleApplyPreset = useCallback((preset: StudioPreset) => {
    setSettings((prev) => {
      const merged: OrbitaSettings = {
        ...DEFAULT_SETTINGS,
        ...preset.settings,
        showGuides: prev.showGuides,
        autoRefresh: prev.autoRefresh,
        autoOrbitActive: false,
      };
      lastRenderedSigRef.current = computeVisualSignature(merged);
      canvasRef.current?.runAutoBloom(preset.autoBloomFrames, merged);
      return merged;
    });
    setActivePresetId(preset.id);
  }, []);

  const handleResetDefaults = useCallback(() => {
    const preset = STUDIO_PRESETS[0];
    setSettings((prev) => {
      const resetSettings: OrbitaSettings = {
        ...DEFAULT_SETTINGS,
        ...preset.settings,
        autoRefresh: prev.autoRefresh,
        autoOrbitActive: false,
      };
      lastRenderedSigRef.current = computeVisualSignature(resetSettings);
      canvasRef.current?.runAutoBloom(preset.autoBloomFrames, resetSettings);
      return resetSettings;
    });
    setActivePresetId(preset.id);
  }, []);

  const handleRandomizeHarmony = useCallback(() => {
    const foldsChoices = [6, 8, 10, 12, 14, 16, 18, 20, 24];
    const nextFolds =
      foldsChoices[Math.floor(Math.random() * foldsChoices.length)];
    const nextMode =
      RECURSION_LIST[Math.floor(Math.random() * RECURSION_LIST.length)];
    const nextBrush =
      BRUSH_LIST[Math.floor(Math.random() * BRUSH_LIST.length)];
    const nextPalette =
      COLOR_PALETTES[Math.floor(Math.random() * COLOR_PALETTES.length)];
    const nextCurve =
      CURVE_LIST[Math.floor(Math.random() * CURVE_LIST.length)];

    const nextSettings: OrbitaSettings = {
      ...settings,
      folds: nextFolds,
      mirror: Math.random() > 0.25,
      spiralTwist: Math.round((Math.random() - 0.5) * 44),
      recursionDepth: 1 + Math.floor(Math.random() * 3),
      recursionMode: nextMode,
      recursionScale: Number((0.44 + Math.random() * 0.28).toFixed(2)),
      recursionOffset: Number((0.28 + Math.random() * 0.48).toFixed(2)),
      brushType: nextBrush,
      paletteId: nextPalette.id,
      autoOrbitCurve: nextCurve,
      orbitHarmonicP: 2 + Math.floor(Math.random() * 8),
      orbitHarmonicQ: 2 + Math.floor(Math.random() * 7),
      autoOrbitActive: false,
    };

    lastRenderedSigRef.current = computeVisualSignature(nextSettings);
    setSettings(nextSettings);
    setActivePresetId(null);
    canvasRef.current?.runAutoBloom(95, nextSettings);
  }, [settings]);

  const handleToggleTurntable = useCallback(() => {
    setSettings((prev) => ({
      ...prev,
      turntableSpeed: Math.abs(prev.turntableSpeed) > 0.01 ? 0 : 0.25,
    }));
  }, []);

  const handleToggleAutoOrbit = useCallback(() => {
    setSettings((prev) => ({
      ...prev,
      autoOrbitActive: !prev.autoOrbitActive,
    }));
  }, []);

  const handleToggleGuides = useCallback(() => {
    setSettings((prev) => ({
      ...prev,
      showGuides: !prev.showGuides,
    }));
  }, []);

  // Studio keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'SELECT' ||
          target.tagName === 'TEXTAREA')
      ) {
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          canvasRef.current?.redo();
        } else {
          canvasRef.current?.undo();
        }
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        handleToggleAutoOrbit();
        return;
      }

      const key = e.key.toLowerCase();
      if (key === 'g') {
        e.preventDefault();
        handleToggleGuides();
      } else if (key === 'r' && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        handleManualRedraw();
      } else if (key === 'c' && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        handleClear();
      } else if (key === 'f') {
        e.preventDefault();
        setSidebarOpen((prev) => !prev);
      } else if (e.key === '[') {
        setSettings((prev) => ({
          ...prev,
          brushSize: Math.max(1, Number((prev.brushSize - 0.5).toFixed(1))),
        }));
      } else if (e.key === ']') {
        setSettings((prev) => ({
          ...prev,
          brushSize: Math.min(24, Number((prev.brushSize + 0.5).toFixed(1))),
        }));
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    handleClear,
    handleManualRedraw,
    handleToggleAutoOrbit,
    handleToggleGuides,
  ]);

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#0b0e14] text-[#e6edf7]">
      {/* Desktop persistent sidebar & mobile slide-over drawer */}
      {sidebarOpen && (
        <>
          <div
            className="fixed inset-0 z-30 bg-black/55 backdrop-blur-[2px] md:hidden"
            onClick={() => setSidebarOpen(false)}
          />
          <div className="fixed inset-y-0 left-0 z-40 h-full md:static md:z-10">
            <Sidebar
              settings={settings}
              activePresetId={activePresetId}
              onChange={handleSettingChange}
              onApplyPreset={handleApplyPreset}
              onRedraw={handleManualRedraw}
              onClear={handleClear}
              onResetDefaults={handleResetDefaults}
              onRandomizeHarmony={handleRandomizeHarmony}
              onCloseMobile={() => setSidebarOpen(false)}
            />
          </div>
        </>
      )}

      {/* Main Interactive Kaleidoscope Stage */}
      <main className="relative flex flex-1 h-full min-w-0 overflow-hidden bg-[#0b0e14]">
        <MandalaCanvas
          ref={canvasRef}
          settings={settings}
          onHistoryChange={setHistoryState}
        />

        <CanvasToolbar
          settings={settings}
          sidebarOpen={sidebarOpen}
          canUndo={historyState.canUndo}
          canRedo={historyState.canRedo}
          historyCount={historyState.count}
          onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
          onUndo={() => canvasRef.current?.undo()}
          onRedo={() => canvasRef.current?.redo()}
          onRedraw={handleManualRedraw}
          onClear={handleClear}
          onReset={handleResetDefaults}
          onToggleAutoOrbit={handleToggleAutoOrbit}
          onToggleGuides={handleToggleGuides}
          onToggleTurntable={handleToggleTurntable}
          onStampSeed={() => canvasRef.current?.stampSeedRing()}
          onExportPng={(transparentBg) =>
            canvasRef.current?.exportPng(transparentBg)
          }
        />
      </main>
    </div>
  );
}
