import React, { useState } from 'react';
import {
  Download,
  Eye,
  EyeOff,
  PanelLeftClose,
  PanelLeftOpen,
  Pause,
  Play,
  Redo2,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Sparkles,
  Trash2,
  Undo2,
} from 'lucide-react';
import { OrbitaSettings } from '../types/orbita';

interface CanvasToolbarProps {
  settings: OrbitaSettings;
  sidebarOpen: boolean;
  canUndo: boolean;
  canRedo: boolean;
  historyCount: number;
  onToggleSidebar: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onRedraw: () => void;
  onClear: () => void;
  onReset: () => void;
  onToggleAutoOrbit: () => void;
  onToggleGuides: () => void;
  onToggleTurntable: () => void;
  onStampSeed: () => void;
  onExportPng: (transparentBg: boolean) => void;
}

export function CanvasToolbar({
  settings,
  sidebarOpen,
  canUndo,
  canRedo,
  historyCount,
  onToggleSidebar,
  onUndo,
  onRedo,
  onRedraw,
  onClear,
  onReset,
  onToggleAutoOrbit,
  onToggleGuides,
  onToggleTurntable,
  onStampSeed,
  onExportPng,
}: CanvasToolbarProps) {
  const [exportMenuOpen, setExportMenuOpen] = useState(false);

  const isSpinning = Math.abs(settings.turntableSpeed) > 0.01;

  return (
    <>
      {/* Top-left floating toggle when sidebar is collapsed or on mobile */}
      <div className="pointer-events-none absolute top-4 left-4 right-4 z-20 flex items-center justify-between gap-3">
        <div className="pointer-events-auto flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onToggleSidebar}
            title={sidebarOpen ? 'Hide controls (F)' : 'Show controls (F)'}
            aria-label={sidebarOpen ? 'Hide controls' : 'Show controls'}
            className="flex h-10 items-center gap-2 rounded-lg border border-[#232b3b] bg-[#131822]/90 px-3 text-xs font-medium text-[#e6edf7] backdrop-blur-md transition-colors hover:bg-[#1c2433] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38bdf8] whitespace-nowrap shrink-0"
          >
            {sidebarOpen ? (
              <PanelLeftClose className="h-4 w-4 text-[#8b98b0]" />
            ) : (
              <PanelLeftOpen className="h-4 w-4 text-[#38bdf8]" />
            )}
            <span className="hidden sm:inline">
              {sidebarOpen ? 'Focus' : 'Controls'}
            </span>
          </button>

          {/* Quiet unboxed geometry readout */}
          <div className="hidden xl:flex items-center gap-2 px-2 text-xs text-[#8b98b0] font-mono tabular-nums whitespace-nowrap">
            <span>{settings.folds}-fold</span>
            <span aria-hidden="true">·</span>
            <span>{settings.mirror ? 'Dihedral mirror' : 'Cyclic rotation'}</span>
            <span aria-hidden="true">·</span>
            <span>Depth {settings.recursionDepth}</span>
            {historyCount > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span>{historyCount} {historyCount === 1 ? 'stroke' : 'strokes'}</span>
              </>
            )}
          </div>
        </div>

        {/* Right studio action bar */}
        <div className="pointer-events-auto flex items-center gap-1 rounded-xl border border-[#232b3b] bg-[#131822]/90 p-1.5 backdrop-blur-md">
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            title="Undo (Ctrl+Z)"
            aria-label="Undo"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[#e6edf7] transition-colors hover:bg-[#1c2433] disabled:opacity-35 disabled:hover:bg-transparent focus-visible:outline-2 focus-visible:outline-[#38bdf8]"
          >
            <Undo2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo}
            title="Redo (Ctrl+Shift+Z)"
            aria-label="Redo"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[#e6edf7] transition-colors hover:bg-[#1c2433] disabled:opacity-35 disabled:hover:bg-transparent focus-visible:outline-2 focus-visible:outline-[#38bdf8]"
          >
            <Redo2 className="h-4 w-4" />
          </button>

          <div className="mx-0.5 h-5 w-px bg-[#232b3b]" aria-hidden="true" />

          <button
            type="button"
            onClick={onToggleAutoOrbit}
            title="Play or pause auto-orbit spirograph (Space)"
            className={`flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#38bdf8] ${
              settings.autoOrbitActive
                ? 'bg-[#38bdf8] text-[#0b0e14] hover:bg-[#7dd3fc]'
                : 'text-[#e6edf7] hover:bg-[#1c2433]'
            }`}
          >
            {settings.autoOrbitActive ? (
              <Pause className="h-3.5 w-3.5" />
            ) : (
              <Play className="h-3.5 w-3.5" />
            )}
            <span className="hidden md:inline">
              {settings.autoOrbitActive ? 'Pause' : 'Orbit'}
            </span>
          </button>

          <button
            type="button"
            onClick={onRedraw}
            title="Manual redraw with current parameters (R)"
            className={`flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#38bdf8] ${
              !settings.autoRefresh
                ? 'bg-[#38bdf8]/18 text-[#38bdf8] hover:bg-[#38bdf8]/28'
                : 'text-[#e6edf7] hover:bg-[#1c2433]'
            }`}
          >
            <RefreshCw className="h-3.5 w-3.5 text-[#38bdf8]" />
            <span className="hidden sm:inline">Redraw</span>
          </button>

          <button
            type="button"
            onClick={onStampSeed}
            title="Add harmonic seed ring"
            className="flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-[#e6edf7] transition-colors hover:bg-[#1c2433] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#38bdf8]"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#38bdf8]" />
            <span className="hidden 2xl:inline">Add Ring</span>
          </button>

          <button
            type="button"
            onClick={onToggleTurntable}
            title={isSpinning ? 'Stop kaleidoscope spin' : 'Spin kaleidoscope'}
            aria-label={isSpinning ? 'Stop kaleidoscope spin' : 'Spin kaleidoscope'}
            className={`flex h-9 w-9 items-center justify-center rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-[#38bdf8] ${
              isSpinning
                ? 'bg-[#38bdf8]/18 text-[#38bdf8]'
                : 'text-[#8b98b0] hover:bg-[#1c2433] hover:text-[#e6edf7]'
            }`}
          >
            <RotateCw
              className={`h-4 w-4 ${isSpinning ? 'animate-spin' : ''}`}
              style={isSpinning ? { animationDuration: '6s' } : undefined}
            />
          </button>

          <button
            type="button"
            onClick={onToggleGuides}
            title="Toggle symmetry guides (G)"
            aria-label="Toggle symmetry guides"
            className={`flex h-9 w-9 items-center justify-center rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-[#38bdf8] ${
              settings.showGuides
                ? 'bg-[#1c2433] text-[#38bdf8]'
                : 'text-[#8b98b0] hover:bg-[#1c2433] hover:text-[#e6edf7]'
            }`}
          >
            {settings.showGuides ? (
              <Eye className="h-4 w-4" />
            ) : (
              <EyeOff className="h-4 w-4" />
            )}
          </button>

          <div className="mx-0.5 h-5 w-px bg-[#232b3b]" aria-hidden="true" />

          <button
            type="button"
            onClick={onClear}
            title="Clear screen (C)"
            className="flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-[#e6edf7] transition-colors hover:bg-[#f43f5e]/15 hover:text-[#fb7185] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#f43f5e]"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Clear</span>
          </button>

          <button
            type="button"
            onClick={onReset}
            title="Reset all parameters and canvas"
            className="flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-[#8b98b0] transition-colors hover:bg-[#1c2433] hover:text-[#e6edf7] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#38bdf8]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden lg:inline">Reset</span>
          </button>

          <div className="mx-0.5 h-5 w-px bg-[#232b3b]" aria-hidden="true" />

          {/* Export PNG menu */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setExportMenuOpen((prev) => !prev)}
              className="flex h-9 items-center gap-1.5 rounded-lg bg-[#1c2433] px-3 text-xs font-semibold text-[#e6edf7] transition-colors hover:bg-[#263145] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#38bdf8]"
            >
              <Download className="h-3.5 w-3.5 text-[#38bdf8]" />
              <span>Export</span>
            </button>

            {exportMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-20"
                  onClick={() => setExportMenuOpen(false)}
                />
                <div className="absolute right-0 top-11 z-30 w-52 rounded-xl border border-[#232b3b] bg-[#131822] p-1.5 shadow-2xl">
                  <button
                    type="button"
                    onClick={() => {
                      onExportPng(false);
                      setExportMenuOpen(false);
                    }}
                    className="flex w-full flex-col items-start rounded-lg px-3 py-2 text-left transition-colors hover:bg-[#1c2433]"
                  >
                    <span className="text-xs font-medium text-[#e6edf7]">
                      PNG · Studio Dark
                    </span>
                    <span className="text-[11px] text-[#8b98b0] font-mono tabular-nums">
                      2048 × 2048 px
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onExportPng(true);
                      setExportMenuOpen(false);
                    }}
                    className="flex w-full flex-col items-start rounded-lg px-3 py-2 text-left transition-colors hover:bg-[#1c2433]"
                  >
                    <span className="text-xs font-medium text-[#e6edf7]">
                      PNG · Transparent
                    </span>
                    <span className="text-[11px] text-[#8b98b0] font-mono tabular-nums">
                      Alpha channel · 2048 px
                    </span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Subtle bottom-center keyboard hints */}
      <div className="pointer-events-none absolute bottom-4 left-1/2 z-10 -translate-x-1/2 hidden sm:flex items-center gap-3 text-[11px] text-[#8b98b0]/80 font-mono whitespace-nowrap">
        <span>Drag to draw</span>
        <span aria-hidden="true">·</span>
        <span>R: Redraw</span>
        <span aria-hidden="true">·</span>
        <span>C: Clear</span>
        <span aria-hidden="true">·</span>
        <span>Space: Orbit</span>
        <span aria-hidden="true">·</span>
        <span>G: Guides</span>
      </div>
    </>
  );
}
