import React from 'react';
import {
  AutoOrbitCurve,
  BlendMode,
  BrushType,
  COLOR_PALETTES,
  ColorMode,
  OrbitaSettings,
  QUICK_FOLD_COUNTS,
  RecursionMode,
  STUDIO_PRESETS,
  StudioPreset,
} from '../types/orbita';
import { RefreshCw, RotateCcw, Shuffle, Trash2, X } from 'lucide-react';

interface SidebarProps {
  settings: OrbitaSettings;
  activePresetId: string | null;
  onChange: <K extends keyof OrbitaSettings>(
    key: K,
    value: OrbitaSettings[K]
  ) => void;
  onApplyPreset: (preset: StudioPreset) => void;
  onRedraw: () => void;
  onClear: () => void;
  onResetDefaults: () => void;
  onRandomizeHarmony: () => void;
  onCloseMobile?: () => void;
}

const RECURSION_MODES: { id: RecursionMode; label: string }[] = [
  { id: 'orbital', label: 'Orbital' },
  { id: 'concentric', label: 'Concentric' },
  { id: 'fibonacci', label: 'Fibonacci' },
  { id: 'kaleido', label: 'Kaleido' },
];

const BRUSH_TYPES: { id: BrushType; label: string }[] = [
  { id: 'silk', label: 'Silk' },
  { id: 'ribbon', label: 'Ribbon' },
  { id: 'crystal', label: 'Crystal' },
  { id: 'stardust', label: 'Stardust' },
  { id: 'geometry', label: 'Geometry' },
  { id: 'eraser', label: 'Eraser' },
];

const COLOR_MODES: { id: ColorMode; label: string }[] = [
  { id: 'cycle', label: 'Cycle' },
  { id: 'radial', label: 'Radial' },
  { id: 'depth', label: 'Depth' },
  { id: 'fixed', label: 'Fixed' },
];

const ORBIT_CURVES: { id: AutoOrbitCurve; label: string }[] = [
  { id: 'epitrochoid', label: 'Epitrochoid' },
  { id: 'hypotrochoid', label: 'Hypotrochoid' },
  { id: 'lissajous', label: 'Lissajous' },
  { id: 'pendulum', label: 'Pendulum' },
];

interface SliderControlProps {
  id: string;
  label: string;
  valueDisplay: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (value: number) => void;
}

function SliderControl({
  id,
  label,
  valueDisplay,
  min,
  max,
  step,
  value,
  onChange,
}: SliderControlProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-xs font-medium text-[#cbd5e1]">
          {label}
        </label>
        <span className="font-mono text-xs tabular-nums text-[#8b98b0]">
          {valueDisplay}
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="orbita-slider"
      />
    </div>
  );
}

interface ToggleRowProps {
  label: string;
  description?: string;
  statusText?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

function ToggleRow({
  label,
  description,
  statusText,
  checked,
  onChange,
}: ToggleRowProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex w-full items-center justify-between gap-3 rounded-lg py-1.5 text-left transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-[#38bdf8]"
    >
      <div className="min-w-0">
        <div className="text-xs font-medium text-[#e6edf7]">{label}</div>
        {description && (
          <div className="text-[11px] text-[#8b98b0]">{description}</div>
        )}
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {statusText && (
          <span
            className={`font-mono text-[11px] ${
              checked ? 'text-[#38bdf8]' : 'text-[#8b98b0]'
            }`}
          >
            {statusText}
          </span>
        )}
        <span
          className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors ${
            checked
              ? 'border-[#38bdf8] bg-[#38bdf8]/25'
              : 'border-[#2b3548] bg-[#1c2433]'
          }`}
        >
          <span
            className={`inline-block h-3.5 w-3.5 transform rounded-full transition-transform ${
              checked
                ? 'translate-x-4 bg-[#38bdf8]'
                : 'translate-x-0.5 bg-[#8b98b0]'
            }`}
          />
        </span>
      </div>
    </button>
  );
}

export function Sidebar({
  settings,
  activePresetId,
  onChange,
  onApplyPreset,
  onRedraw,
  onClear,
  onResetDefaults,
  onRandomizeHarmony,
  onCloseMobile,
}: SidebarProps) {
  return (
    <aside className="flex h-full w-[340px] max-w-[88vw] shrink-0 flex-col border-r border-[#232b3b] bg-[#131822] text-[#e6edf7] select-none">
      {/* Studio Header */}
      <header className="flex items-center justify-between gap-3 border-b border-[#232b3b] px-5 py-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            className="shrink-0 text-[#38bdf8]"
          >
            <circle
              cx="12"
              cy="12"
              r="9.25"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeOpacity="0.45"
            />
            <circle
              cx="12"
              cy="12"
              r="4.75"
              stroke="currentColor"
              strokeWidth="1.5"
            />
            <path
              d="M12 2.75V21.25M2.75 12H21.25M5.46 5.46L18.54 18.54M18.54 5.46L5.46 18.54"
              stroke="currentColor"
              strokeWidth="1.2"
              strokeOpacity="0.65"
            />
          </svg>
          <h1 className="text-[16px] font-bold tracking-[0.12em] text-[#e6edf7] whitespace-nowrap">
            ORBITA
          </h1>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onRandomizeHarmony}
            title="Randomize harmonic parameters"
            className="flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-[#8b98b0] transition-colors hover:bg-[#1c2433] hover:text-[#e6edf7] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#38bdf8]"
          >
            <Shuffle className="h-3.5 w-3.5" />
            <span>Mutate</span>
          </button>
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close controls"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-[#8b98b0] transition-colors hover:bg-[#1c2433] hover:text-[#e6edf7] md:hidden"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </header>

      {/* Pinned Canvas & Refresh Controls */}
      <div className="border-b border-[#232b3b] px-5 py-3 space-y-2.5">
        <div className="grid grid-cols-3 gap-1.5">
          <button
            type="button"
            onClick={onRedraw}
            title="Redraw mandala with current parameters (R)"
            className={`flex h-9 items-center justify-center gap-1.5 rounded-lg border px-2 text-xs font-semibold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-[#38bdf8] ${
              !settings.autoRefresh
                ? 'border-[#38bdf8] bg-[#38bdf8] text-[#0b0e14] hover:bg-[#7dd3fc]'
                : 'border-[#38bdf8]/45 bg-[#38bdf8]/12 text-[#38bdf8] hover:bg-[#38bdf8]/20'
            }`}
          >
            <RefreshCw className="h-3.5 w-3.5 shrink-0" />
            <span>Redraw</span>
          </button>
          <button
            type="button"
            onClick={onClear}
            title="Clear the screen while keeping settings (C)"
            className="flex h-9 items-center justify-center gap-1.5 rounded-lg border border-[#232b3b] bg-[#1c2433] px-2 text-xs font-medium text-[#e6edf7] whitespace-nowrap transition-colors hover:border-[#f43f5e]/45 hover:bg-[#f43f5e]/15 hover:text-[#fb7185] focus-visible:outline-2 focus-visible:outline-[#f43f5e]"
          >
            <Trash2 className="h-3.5 w-3.5 shrink-0" />
            <span>Clear</span>
          </button>
          <button
            type="button"
            onClick={onResetDefaults}
            title="Reset all parameters and canvas to defaults"
            className="flex h-9 items-center justify-center gap-1.5 rounded-lg border border-[#232b3b] bg-[#1c2433] px-2 text-xs font-medium text-[#e6edf7] whitespace-nowrap transition-colors hover:bg-[#263145] focus-visible:outline-2 focus-visible:outline-[#38bdf8]"
          >
            <RotateCcw className="h-3.5 w-3.5 shrink-0" />
            <span>Reset</span>
          </button>
        </div>

        <ToggleRow
          label="Auto-Refresh"
          description={
            settings.autoRefresh
              ? 'Redraws live as parameters change'
              : 'Use Redraw button to apply changes'
          }
          statusText={settings.autoRefresh ? 'Auto' : 'Manual'}
          checked={settings.autoRefresh}
          onChange={(v) => onChange('autoRefresh', v)}
        />
      </div>

      {/* Scrollable Control Deck */}
      <div className="orbita-scroll flex-1 overflow-y-auto px-5 py-4 space-y-6">
        {/* Studio Presets */}
        <section aria-labelledby="sec-presets">
          <div className="mb-2.5 flex items-center justify-between">
            <h2
              id="sec-presets"
              className="text-xs font-semibold text-[#8b98b0]"
            >
              Studio Presets
            </h2>
            <span className="text-[11px] text-[#8b98b0]/75">
              One-click bloom
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {STUDIO_PRESETS.map((preset) => {
              const active = activePresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onApplyPreset(preset)}
                  className={`flex flex-col items-start rounded-lg border px-3 py-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-[#38bdf8] ${
                    active
                      ? 'border-[#38bdf8]/60 bg-[#38bdf8]/12 text-[#e6edf7]'
                      : 'border-[#232b3b] bg-[#1c2433] text-[#e6edf7] hover:bg-[#263145]'
                  }`}
                >
                  <span className="text-xs font-semibold truncate w-full">
                    {preset.name}
                  </span>
                  <span className="mt-0.5 text-[11px] text-[#8b98b0] truncate w-full">
                    {preset.subtitle}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Symmetry & Mirrors */}
        <section
          aria-labelledby="sec-symmetry"
          className="border-t border-[#232b3b] pt-5 space-y-3.5"
        >
          <div className="flex items-center justify-between">
            <h2
              id="sec-symmetry"
              className="text-xs font-semibold text-[#8b98b0]"
            >
              Symmetry &amp; Mirrors
            </h2>
            <span className="font-mono text-[11px] tabular-nums text-[#38bdf8]">
              {settings.mirror ? `D${settings.folds}` : `C${settings.folds}`}
            </span>
          </div>

          <SliderControl
            id="slider-folds"
            label="Radial Folds"
            valueDisplay={`${settings.folds} axes`}
            min={2}
            max={36}
            step={1}
            value={settings.folds}
            onChange={(v) => onChange('folds', Math.round(v))}
          />

          <div className="grid grid-cols-5 gap-1.5">
            {QUICK_FOLD_COUNTS.map((count) => {
              const active = settings.folds === count;
              return (
                <button
                  key={count}
                  type="button"
                  onClick={() => onChange('folds', count)}
                  className={`h-8 rounded-lg border font-mono text-xs tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-[#38bdf8] ${
                    active
                      ? 'border-[#38bdf8]/60 bg-[#38bdf8]/15 font-semibold text-[#38bdf8]'
                      : 'border-[#232b3b] bg-[#1c2433] text-[#cbd5e1] hover:bg-[#263145]'
                  }`}
                >
                  {count}
                </button>
              );
            })}
          </div>

          <ToggleRow
            label="Kaleidoscope Mirror"
            description="Reflect strokes across each sector bisector"
            checked={settings.mirror}
            onChange={(v) => onChange('mirror', v)}
          />

          <SliderControl
            id="slider-twist"
            label="Spiral Twist"
            valueDisplay={`${settings.spiralTwist > 0 ? '+' : ''}${settings.spiralTwist}°`}
            min={-45}
            max={45}
            step={1}
            value={settings.spiralTwist}
            onChange={(v) => onChange('spiralTwist', Math.round(v))}
          />
        </section>

        {/* Recursive Fractal Echoes */}
        <section
          aria-labelledby="sec-recursion"
          className="border-t border-[#232b3b] pt-5 space-y-3.5"
        >
          <div className="flex items-center justify-between">
            <h2
              id="sec-recursion"
              className="text-xs font-semibold text-[#8b98b0]"
            >
              Recursive Echoes
            </h2>
            <span className="font-mono text-[11px] tabular-nums text-[#8b98b0]">
              {settings.recursionDepth === 0
                ? 'Off'
                : `${settings.recursionDepth} ${settings.recursionDepth === 1 ? 'level' : 'levels'}`}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            {RECURSION_MODES.map((m) => {
              const active = settings.recursionMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onChange('recursionMode', m.id)}
                  className={`h-8 rounded-lg border px-2.5 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-[#38bdf8] ${
                    active
                      ? 'border-[#38bdf8]/60 bg-[#38bdf8]/15 text-[#38bdf8]'
                      : 'border-[#232b3b] bg-[#1c2433] text-[#cbd5e1] hover:bg-[#263145]'
                  }`}
                >
                  {m.label}
                </button>
              );
            })}
          </div>

          <SliderControl
            id="slider-depth"
            label="Recursion Depth"
            valueDisplay={`Level ${settings.recursionDepth}`}
            min={0}
            max={4}
            step={1}
            value={settings.recursionDepth}
            onChange={(v) => onChange('recursionDepth', Math.round(v))}
          />

          <SliderControl
            id="slider-rscale"
            label="Child Scale Ratio"
            valueDisplay={`${Math.round(settings.recursionScale * 100)}%`}
            min={0.25}
            max={0.85}
            step={0.01}
            value={settings.recursionScale}
            onChange={(v) => onChange('recursionScale', v)}
          />

          <SliderControl
            id="slider-roffset"
            label="Orbital Offset"
            valueDisplay={`${Math.round(settings.recursionOffset * 100)}%`}
            min={0.05}
            max={1.0}
            step={0.01}
            value={settings.recursionOffset}
            onChange={(v) => onChange('recursionOffset', v)}
          />
        </section>

        {/* Brush & Ink Dynamics */}
        <section
          aria-labelledby="sec-brush"
          className="border-t border-[#232b3b] pt-5 space-y-3.5"
        >
          <div className="flex items-center justify-between">
            <h2
              id="sec-brush"
              className="text-xs font-semibold text-[#8b98b0]"
            >
              Brush &amp; Ink
            </h2>
            <div className="flex items-center gap-1 rounded-md bg-[#1c2433] p-0.5">
              {(['additive', 'pigment'] as BlendMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onChange('blendMode', mode)}
                  className={`rounded px-2 py-0.5 text-[11px] font-medium capitalize transition-colors ${
                    settings.blendMode === mode
                      ? 'bg-[#263145] text-[#e6edf7]'
                      : 'text-[#8b98b0] hover:text-[#e6edf7]'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            {BRUSH_TYPES.map((b) => {
              const active = settings.brushType === b.id;
              const isEraser = b.id === 'eraser';
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => onChange('brushType', b.id)}
                  className={`h-8 rounded-lg border px-2 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-[#38bdf8] ${
                    active
                      ? isEraser
                        ? 'border-[#f43f5e]/60 bg-[#f43f5e]/15 text-[#fb7185]'
                        : 'border-[#38bdf8]/60 bg-[#38bdf8]/15 text-[#38bdf8]'
                      : 'border-[#232b3b] bg-[#1c2433] text-[#cbd5e1] hover:bg-[#263145]'
                  }`}
                >
                  {b.label}
                </button>
              );
            })}
          </div>

          <SliderControl
            id="slider-size"
            label="Brush Width"
            valueDisplay={`${settings.brushSize.toFixed(1)} px`}
            min={1}
            max={24}
            step={0.5}
            value={settings.brushSize}
            onChange={(v) => onChange('brushSize', v)}
          />

          <SliderControl
            id="slider-opacity"
            label="Ink Opacity"
            valueDisplay={`${Math.round(settings.opacity * 100)}%`}
            min={0.08}
            max={1}
            step={0.02}
            value={settings.opacity}
            onChange={(v) => onChange('opacity', v)}
          />

          <SliderControl
            id="slider-glow"
            label="Luminance Glow"
            valueDisplay={`${Math.round(settings.glow)} px`}
            min={0}
            max={28}
            step={1}
            value={settings.glow}
            onChange={(v) => onChange('glow', v)}
          />

          <SliderControl
            id="slider-smooth"
            label="Stroke Smoothing"
            valueDisplay={`${Math.round(settings.smoothing * 100)}%`}
            min={0}
            max={0.86}
            step={0.02}
            value={settings.smoothing}
            onChange={(v) => onChange('smoothing', v)}
          />
        </section>

        {/* Color & Palette */}
        <section
          aria-labelledby="sec-color"
          className="border-t border-[#232b3b] pt-5 space-y-3.5"
        >
          <h2 id="sec-color" className="text-xs font-semibold text-[#8b98b0]">
            Color &amp; Palette
          </h2>

          <div className="grid grid-cols-4 gap-1.5">
            {COLOR_MODES.map((cm) => {
              const active = settings.colorMode === cm.id;
              return (
                <button
                  key={cm.id}
                  type="button"
                  onClick={() => onChange('colorMode', cm.id)}
                  className={`h-8 rounded-lg border px-1.5 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-[#38bdf8] ${
                    active
                      ? 'border-[#38bdf8]/60 bg-[#38bdf8]/15 text-[#38bdf8]'
                      : 'border-[#232b3b] bg-[#1c2433] text-[#cbd5e1] hover:bg-[#263145]'
                  }`}
                >
                  {cm.label}
                </button>
              );
            })}
          </div>

          {settings.colorMode === 'fixed' ? (
            <div className="flex items-center justify-between gap-3 rounded-lg border border-[#232b3b] bg-[#1c2433] px-3 py-2">
              <label
                htmlFor="fixed-color-picker"
                className="text-xs font-medium text-[#e6edf7]"
              >
                Stroke Color
              </label>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs uppercase text-[#8b98b0]">
                  {settings.fixedColor}
                </span>
                <input
                  id="fixed-color-picker"
                  type="color"
                  value={settings.fixedColor}
                  onChange={(e) => onChange('fixedColor', e.target.value)}
                  className="h-7 w-9 cursor-pointer rounded border border-[#232b3b] bg-transparent p-0"
                />
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              {COLOR_PALETTES.map((pal) => {
                const active = settings.paletteId === pal.id;
                const gradient = `linear-gradient(90deg, ${pal.stops.join(', ')})`;
                return (
                  <button
                    key={pal.id}
                    type="button"
                    onClick={() => onChange('paletteId', pal.id)}
                    className={`flex flex-col gap-1.5 rounded-lg border p-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-[#38bdf8] ${
                      active
                        ? 'border-[#38bdf8]/70 bg-[#38bdf8]/10'
                        : 'border-[#232b3b] bg-[#1c2433] hover:bg-[#263145]'
                    }`}
                  >
                    <span
                      className="h-2.5 w-full rounded-sm"
                      style={{ background: gradient }}
                    />
                    <span className="text-[11px] font-medium text-[#e6edf7] truncate w-full">
                      {pal.name}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {settings.colorMode === 'cycle' && (
            <SliderControl
              id="slider-cyclespeed"
              label="Cycle Speed"
              valueDisplay={`${settings.cycleSpeed.toFixed(1)}×`}
              min={0.1}
              max={3.0}
              step={0.1}
              value={settings.cycleSpeed}
              onChange={(v) => onChange('cycleSpeed', v)}
            />
          )}
        </section>

        {/* Auto-Orbit & Motion */}
        <section
          aria-labelledby="sec-orbit"
          className="border-t border-[#232b3b] pt-5 pb-6 space-y-3.5"
        >
          <div className="flex items-center justify-between">
            <h2
              id="sec-orbit"
              className="text-xs font-semibold text-[#8b98b0]"
            >
              Auto-Orbit &amp; Motion
            </h2>
            <span className="font-mono text-[11px] tabular-nums text-[#8b98b0]">
              {settings.orbitHarmonicP}:{settings.orbitHarmonicQ} ratio
            </span>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            {ORBIT_CURVES.map((c) => {
              const active = settings.autoOrbitCurve === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onChange('autoOrbitCurve', c.id)}
                  className={`h-8 rounded-lg border px-2 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-[#38bdf8] ${
                    active
                      ? 'border-[#38bdf8]/60 bg-[#38bdf8]/15 text-[#38bdf8]'
                      : 'border-[#232b3b] bg-[#1c2433] text-[#cbd5e1] hover:bg-[#263145]'
                  }`}
                >
                  {c.label}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <SliderControl
              id="slider-p"
              label="Harmonic P"
              valueDisplay={`${settings.orbitHarmonicP}`}
              min={1}
              max={12}
              step={1}
              value={settings.orbitHarmonicP}
              onChange={(v) => onChange('orbitHarmonicP', Math.round(v))}
            />
            <SliderControl
              id="slider-q"
              label="Harmonic Q"
              valueDisplay={`${settings.orbitHarmonicQ}`}
              min={1}
              max={12}
              step={1}
              value={settings.orbitHarmonicQ}
              onChange={(v) => onChange('orbitHarmonicQ', Math.round(v))}
            />
          </div>

          <SliderControl
            id="slider-orbitspeed"
            label="Orbit Speed"
            valueDisplay={`${settings.orbitSpeed.toFixed(1)}×`}
            min={0.2}
            max={2.6}
            step={0.1}
            value={settings.orbitSpeed}
            onChange={(v) => onChange('orbitSpeed', v)}
          />

          <SliderControl
            id="slider-turntable"
            label="Kaleidoscope Spin"
            valueDisplay={
              Math.abs(settings.turntableSpeed) < 0.02
                ? 'Static'
                : `${settings.turntableSpeed > 0 ? '+' : ''}${settings.turntableSpeed.toFixed(2)} rad/s`
            }
            min={-1.2}
            max={1.2}
            step={0.05}
            value={settings.turntableSpeed}
            onChange={(v) => onChange('turntableSpeed', v)}
          />

          <ToggleRow
            label="Bioluminescent Fade Trails"
            description="Gently dissolve older ink over time"
            checked={settings.fadeTrails}
            onChange={(v) => onChange('fadeTrails', v)}
          />

          <SliderControl
            id="slider-guide-opacity"
            label="Guide Axis Opacity"
            valueDisplay={`${Math.round(settings.guideOpacity * 100)}%`}
            min={0.04}
            max={0.45}
            step={0.01}
            value={settings.guideOpacity}
            onChange={(v) => onChange('guideOpacity', v)}
          />
        </section>
      </div>
    </aside>
  );
}
