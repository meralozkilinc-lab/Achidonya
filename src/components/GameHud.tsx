import { useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { CameraMode, ControlInputState, Discipline, HudState } from '../game/types';

interface GameHudProps {
  hud: HudState;
  discipline: Discipline;
  trackName: string;
  cameraMode: CameraMode;
  muted: boolean;
  onCycleCamera: () => void;
  onToggleMute: () => void;
  onPause: () => void;
  onRespawn: () => void;
  onTouchInput: (partial: Partial<ControlInputState>) => void;
}

export function formatRaceTime(ms: number | null): string {
  if (ms === null || !Number.isFinite(ms) || ms <= 0) return '--:--.--';
  const totalSec = ms / 1000;
  const mins = Math.floor(totalSec / 60);
  const secs = Math.floor(totalSec % 60);
  const hundredths = Math.floor((ms % 1000) / 10);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(hundredths).padStart(2, '0')}`;
}

export function GameHud({
  hud,
  discipline,
  trackName,
  cameraMode,
  muted,
  onCycleCamera,
  onToggleMute,
  onPause,
  onRespawn,
  onTouchInput,
}: GameHudProps) {
  const [controlsCollapsed, setControlsCollapsed] = useState(false);

  const cameraLabel =
    cameraMode === 'chase' ? 'Chase Cam' : cameraMode === 'helmet' ? 'Helmet Cam' : 'Orbit Cam';

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-4 sm:p-6">
      {/* Top Row: Telemetry Left, Utility Actions Right */}
      <div className="flex items-start justify-between gap-4">
        <div className="pointer-events-auto rounded-xl border border-white/10 bg-stone-950/85 px-4 py-3 text-stone-100 shadow-lg">
          <div className="flex items-center gap-2 text-xs text-stone-400">
            <span className="font-medium text-amber-400">{trackName}</span>
            <span aria-hidden="true">·</span>
            <span>
              {discipline === 'mx'
                ? 'Motocross'
                : discipline === 'snowboard'
                  ? 'Snowboard'
                  : 'Enduro MTB'}
            </span>
            {hud.isFreeroam && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-emerald-400">No Timer · No Bots</span>
              </>
            )}
            {hud.isTimeTrial && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-amber-300">Time Trial · No Bots</span>
              </>
            )}
          </div>
          {hud.isFreeroam ? (
            <div className="mt-1.5 flex items-baseline gap-5">
              <div>
                <span className="text-[11px] font-medium text-stone-400">Score</span>
                <div className="font-display text-2xl font-bold tabular-nums leading-none text-amber-400">
                  {hud.score.toLocaleString()}
                </div>
              </div>
              <div>
                <span className="text-[11px] font-medium text-stone-400">Tricks</span>
                <div className="font-display text-2xl font-bold tabular-nums leading-none text-white">
                  {hud.comboCount}
                </div>
              </div>
              <div>
                <span className="text-[11px] font-medium text-stone-400">Session</span>
                <div className="font-display text-sm font-semibold leading-none text-stone-200">
                  Trick Arena
                </div>
              </div>
            </div>
          ) : hud.isTimeTrial ? (
            <div className="mt-1.5 flex items-baseline gap-5">
              <div>
                <span className="text-[11px] font-medium text-stone-400">Time</span>
                <div className="font-display text-2xl font-bold tabular-nums leading-none text-white">
                  {formatRaceTime(hud.lapTimeMs)}
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-1.5 flex items-baseline gap-5">
              <div>
                <span className="text-[11px] font-medium text-stone-400">Pos</span>
                <div className="font-display text-2xl font-bold tabular-nums leading-none text-white">
                  {hud.position}
                  <span className="text-sm font-medium text-stone-400">/{hud.totalRiders}</span>
                </div>
              </div>
              <div>
                <span className="text-[11px] font-medium text-stone-400">Lap</span>
                <div className="font-display text-2xl font-bold tabular-nums leading-none text-white">
                  {hud.lap}
                  <span className="text-sm font-medium text-stone-400">/{hud.totalLaps}</span>
                </div>
              </div>
              <div>
                <span className="text-[11px] font-medium text-stone-400">Time</span>
                <div className="font-display text-xl font-semibold tabular-nums leading-none text-stone-100">
                  {formatRaceTime(hud.lapTimeMs)}
                </div>
              </div>
              <div>
                <span className="text-[11px] font-medium text-stone-400">Score</span>
                <div className="font-display text-xl font-semibold tabular-nums leading-none text-amber-400">
                  {hud.score.toLocaleString()}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Top-Right Functional Controls */}
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={onRespawn}
            title="Reset to track (R)"
            className="flex h-10 items-center gap-2 rounded-lg border border-white/10 bg-stone-950/85 px-3 text-xs font-medium text-stone-200 transition-colors hover:border-amber-500/50 hover:text-white focus-visible:outline-2 focus-visible:outline-amber-500 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Reset</span>
          </button>
          <button
            type="button"
            onClick={onCycleCamera}
            title="Switch camera (C)"
            className="flex h-10 items-center gap-2 rounded-lg border border-white/10 bg-stone-950/85 px-3 text-xs font-medium text-stone-200 transition-colors hover:border-amber-500/50 hover:text-white focus-visible:outline-2 focus-visible:outline-amber-500 whitespace-nowrap shrink-0"
          >
            <Camera className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{cameraLabel}</span>
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-stone-950/85 text-stone-200 transition-colors hover:border-amber-500/50 hover:text-white focus-visible:outline-2 focus-visible:outline-amber-500"
          >
            {muted ? <VolumeX className="h-4 w-4 text-stone-400" /> : <Volume2 className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={onPause}
            aria-label="Pause race"
            className="flex h-10 items-center gap-2 rounded-lg border border-white/10 bg-stone-950/85 px-3 text-xs font-medium text-stone-200 transition-colors hover:border-amber-500/50 hover:text-white focus-visible:outline-2 focus-visible:outline-amber-500 whitespace-nowrap shrink-0"
          >
            <Pause className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Pause</span>
          </button>
        </div>
      </div>

      {/* Center Warnings & Countdown (Never obstructs normal riding) */}
      <div className="flex flex-col items-center justify-center">
        {hud.phase === 'countdown' && (
          <div className="rounded-2xl border border-white/10 bg-stone-950/85 px-10 py-6 text-center shadow-2xl">
            <div className="text-xs font-medium text-stone-400">Gate Drop In</div>
            <div className="font-display mt-1 text-6xl font-bold tabular-nums text-amber-400">
              {hud.countdownValue > 0 ? hud.countdownValue : 'GO!'}
            </div>
          </div>
        )}

        {hud.phase === 'racing' && !hud.isFreeroam && hud.wrongWay && (
          <div className="rounded-xl border border-red-500/40 bg-red-950/90 px-5 py-2 text-center shadow-lg">
            <div className="font-display text-lg font-bold text-red-200">Wrong Way — Turn Around</div>
          </div>
        )}

        {hud.phase === 'racing' && !hud.isFreeroam && !hud.wrongWay && hud.offTrack && (
          <div className="rounded-xl border border-amber-500/40 bg-stone-950/90 px-5 py-2 text-center shadow-lg">
            <div className="font-display text-base font-bold text-amber-300">
              Off Trail — Returning to Path
            </div>
          </div>
        )}
      </div>

      {/* Bottom Row: Touch Controls (mobile) + Trick Callout + Collapsible Controls Dock + Speedometer */}
      <div className="flex flex-col gap-3">
        {/* Airborne Live Trick / Landing Callout */}
        <div className="flex justify-center">
          {hud.activeTrick && (
            <div className="rounded-xl border border-amber-500/40 bg-stone-950/90 px-5 py-2 text-center shadow-lg">
              <div className="font-display text-lg font-bold text-amber-400">
                {hud.activeTrick.name}
              </div>
              <div className="text-xs font-medium tabular-nums text-stone-300">
                +{hud.activeTrick.points} pts · {hud.activeTrick.airtime.toFixed(2)}s air
              </div>
            </div>
          )}

          {!hud.activeTrick && hud.recentCallout && (
            <div
              className={`rounded-xl border px-5 py-2 text-center shadow-lg ${
                hud.recentCallout.tone === 'red'
                  ? 'border-red-500/40 bg-red-950/90 text-red-200'
                  : hud.recentCallout.tone === 'gold'
                    ? 'border-amber-400/50 bg-stone-950/90 text-amber-300'
                    : 'border-emerald-500/40 bg-stone-950/90 text-emerald-300'
              }`}
            >
              <div className="font-display text-base font-bold">{hud.recentCallout.text}</div>
              {hud.recentCallout.points > 0 && (
                <div className="text-xs font-medium tabular-nums">
                  +{hud.recentCallout.points} pts
                </div>
              )}
            </div>
          )}
        </div>

        {/* Mobile Touch Controls (shown on touch/small screens) */}
        <div className="flex items-end justify-between gap-2 md:hidden">
          <div className="pointer-events-auto flex gap-2">
            <button
              type="button"
              onPointerDown={() => onTouchInput({ left: true })}
              onPointerUp={() => onTouchInput({ left: false })}
              onPointerLeave={() => onTouchInput({ left: false })}
              className="flex h-14 w-14 items-center justify-center rounded-xl border border-white/15 bg-stone-950/85 font-display text-lg font-bold text-white active:bg-amber-500 active:text-stone-950"
            >
              L
            </button>
            <button
              type="button"
              onPointerDown={() => onTouchInput({ right: true })}
              onPointerUp={() => onTouchInput({ right: false })}
              onPointerLeave={() => onTouchInput({ right: false })}
              className="flex h-14 w-14 items-center justify-center rounded-xl border border-white/15 bg-stone-950/85 font-display text-lg font-bold text-white active:bg-amber-500 active:text-stone-950"
            >
              R
            </button>
          </div>
          <div className="pointer-events-auto flex gap-2">
            <button
              type="button"
              onPointerDown={() => onTouchInput({ pump: true })}
              onPointerUp={() => onTouchInput({ pump: false })}
              onPointerLeave={() => onTouchInput({ pump: false })}
              className="flex h-14 items-center justify-center rounded-xl border border-white/15 bg-stone-950/85 px-3 font-display text-xs font-bold text-stone-200 active:bg-amber-500 active:text-stone-950"
            >
              Jump
            </button>
            <button
              type="button"
              onPointerDown={() => onTouchInput({ whip: true })}
              onPointerUp={() => onTouchInput({ whip: false })}
              onPointerLeave={() => onTouchInput({ whip: false })}
              className="flex h-14 items-center justify-center rounded-xl border border-white/15 bg-stone-950/85 px-3 font-display text-xs font-bold text-stone-200 active:bg-amber-500 active:text-stone-950"
            >
              Whip
            </button>
            <button
              type="button"
              onPointerDown={() => onTouchInput({ brake: true })}
              onPointerUp={() => onTouchInput({ brake: false })}
              onPointerLeave={() => onTouchInput({ brake: false })}
              className="flex h-14 items-center justify-center rounded-xl border border-white/15 bg-stone-950/85 px-3 font-display text-xs font-bold text-stone-200 active:bg-red-500 active:text-white"
            >
              Brake
            </button>
            <button
              type="button"
              onPointerDown={() => onTouchInput({ throttle: true })}
              onPointerUp={() => onTouchInput({ throttle: false })}
              onPointerLeave={() => onTouchInput({ throttle: false })}
              className="flex h-14 items-center justify-center rounded-xl border border-amber-500/40 bg-amber-500/90 px-4 font-display text-xs font-bold text-stone-950 active:bg-amber-400"
            >
              Gas
            </button>
          </div>
        </div>

        {/* Desktop Bottom Bar: Collapsible Controls Dock + Speedometer */}
        <div className="flex items-end justify-between gap-4">
          <div className="hidden md:block" />

          {/* Collapsible Controls Legend Dock */}
          <div className="pointer-events-auto hidden flex-col items-center md:flex">
            <button
              type="button"
              onClick={() => setControlsCollapsed((v) => !v)}
              className="flex items-center gap-1.5 rounded-t-lg border border-b-0 border-white/10 bg-stone-950/85 px-3 py-1 text-[11px] font-medium text-stone-300 transition-colors hover:text-white whitespace-nowrap shrink-0"
            >
              {controlsCollapsed ? (
                <>
                  <ChevronUp className="h-3 w-3" />
                  Show Controls
                </>
              ) : (
                <>
                  <ChevronDown className="h-3 w-3" />
                  Hide Controls
                </>
              )}
            </button>
            {!controlsCollapsed && (
              <div className="flex items-center gap-4 rounded-xl border border-white/10 bg-stone-950/85 px-4 py-2 text-xs text-stone-300 shadow-lg">
                <span>
                  <strong className="font-semibold text-white">WASD</strong> Ride
                </span>
                <span aria-hidden="true" className="text-stone-600">·</span>
                <span>
                  <strong className="font-semibold text-white">Space</strong> Bunny Hop
                </span>
                <span aria-hidden="true" className="text-stone-600">·</span>
                <span>
                  <strong className="font-semibold text-white">←/→</strong>{' '}
                  {discipline === 'snowboard' ? 'Spin / Shifty' : 'Whip'}
                </span>
                <span aria-hidden="true" className="text-stone-600">·</span>
                <span>
                  <strong className="font-semibold text-white">↑/↓</strong> Flips
                </span>
                <span aria-hidden="true" className="text-stone-600">·</span>
                <span>
                  <strong className="font-semibold text-white">F</strong>{' '}
                  {discipline === 'snowboard' ? 'Boost / Grab' : 'Boost / No-Hander'}
                </span>
                <span aria-hidden="true" className="text-stone-600">·</span>
                <span>
                  <strong className="font-semibold text-white">C</strong> Cam
                </span>
              </div>
            )}
          </div>

          {/* Speedometer & Flow Boost Gauge */}
          <div className="pointer-events-auto ml-auto min-w-[168px] rounded-xl border border-white/10 bg-stone-950/85 px-4 py-3 text-right shadow-lg">
            <div className="flex items-baseline justify-end gap-1.5">
              <span className="font-display text-4xl font-bold tabular-nums leading-none text-white">
                {hud.speedKmh}
              </span>
              <span className="text-xs font-medium text-stone-400">km/h</span>
            </div>
            <div className="mt-2.5 flex items-center justify-between text-[11px] text-stone-400">
              <span>{hud.isBoosting ? 'Boosting' : 'Flow Boost'}</span>
              <span className="tabular-nums text-stone-200">{hud.flowBoost}%</span>
            </div>
            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-stone-800">
              <div
                className={`h-full transition-all duration-100 ${
                  hud.isBoosting ? 'bg-amber-400' : 'bg-amber-500'
                }`}
                style={{ width: `${hud.flowBoost}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
