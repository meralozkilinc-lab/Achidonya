import { Lock, Play, RotateCcw, Trophy } from 'lucide-react';
import { TRACK_CONFIGS } from '../game/tracks';
import {
  BIKE_SPECS,
  MX_UNLOCK_SCORE,
  SNOWBOARD_UNLOCK_SCORE,
  type Discipline,
  type GamePhase,
  type RecordsMap,
  type TrackId,
} from '../game/types';
import { formatRaceTime } from './GameHud';

interface GarageOverlayProps {
  phase: GamePhase;
  selectedDiscipline: Discipline;
  selectedBikeId: string;
  selectedTrackId: TrackId;
  totalScore: number;
  mxUnlocked: boolean;
  snowboardUnlocked: boolean;
  records: RecordsMap;
  lastFinish: {
    raceTimeMs: number;
    bestLapMs: number | null;
    score: number;
    position: number;
    justUnlockedMx: boolean;
    justUnlockedSnowboard: boolean;
    isFreeroam: boolean;
    isTimeTrial: boolean;
  } | null;
  onSelectDiscipline: (d: Discipline) => void;
  onSelectBike: (id: string) => void;
  onSelectTrack: (id: TrackId) => void;
  onStartRace: () => void;
  onResumeRace: () => void;
  onReturnToMenu: () => void;
}

export function GarageOverlay({
  phase,
  selectedDiscipline,
  selectedBikeId,
  selectedTrackId,
  totalScore,
  mxUnlocked,
  snowboardUnlocked,
  records,
  lastFinish,
  onSelectDiscipline,
  onSelectBike,
  onSelectTrack,
  onStartRace,
  onResumeRace,
  onReturnToMenu,
}: GarageOverlayProps) {
  if (phase === 'paused') {
    return (
      <div className="fixed inset-0 z-20 flex items-center justify-center bg-stone-950/65 p-6">
        <div className="w-full max-w-md rounded-2xl border border-white/10 bg-stone-950/95 p-6 shadow-2xl">
          <h2 className="font-display text-2xl font-bold text-white">Race Paused</h2>
          <p className="mt-1 text-sm text-stone-400">
            Adjust your line or jump back onto the dirt.
          </p>
          <div className="mt-6 flex flex-col gap-3">
            <button
              type="button"
              onClick={onResumeRace}
              className="flex h-11 items-center justify-center gap-2 rounded-lg bg-amber-500 px-5 font-display text-sm font-bold text-stone-950 transition-colors hover:bg-amber-400 whitespace-nowrap"
            >
              <Play className="h-4 w-4 fill-current" />
              Resume Race
            </button>
            <button
              type="button"
              onClick={onStartRace}
              className="flex h-11 items-center justify-center gap-2 rounded-lg border border-white/15 bg-stone-900 px-5 text-sm font-medium text-stone-100 transition-colors hover:bg-stone-800 whitespace-nowrap"
            >
              <RotateCcw className="h-4 w-4" />
              Restart Track
            </button>
            <button
              type="button"
              onClick={onReturnToMenu}
              className="flex h-11 items-center justify-center rounded-lg border border-white/10 px-5 text-sm font-medium text-stone-300 transition-colors hover:bg-stone-900 hover:text-white whitespace-nowrap"
            >
              Change Bike or Track
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'finished' && lastFinish) {
    const track = TRACK_CONFIGS.find((t) => t.id === selectedTrackId) ?? TRACK_CONFIGS[0];
    return (
      <div className="fixed inset-0 z-20 flex items-center justify-center bg-stone-950/70 p-6">
        <div className="w-full max-w-lg rounded-2xl border border-white/10 bg-stone-950/95 p-7 shadow-2xl">
          <div className="flex items-center gap-3 text-amber-400">
            <Trophy className="h-6 w-6" />
            <span className="text-xs font-medium text-stone-400">{track.name} · Final Results</span>
          </div>
          <h2 className="font-display mt-2 text-3xl font-bold text-white">
            Finished P{lastFinish.position}
          </h2>

          {lastFinish.justUnlockedMx && (
            <div className="mt-3 rounded-xl border border-amber-400/40 bg-amber-500/10 px-4 py-2.5 text-sm font-semibold text-amber-300">
              Motocross (MX) Unlocked — 100,000 Score Reached
            </div>
          )}

          <div className="mt-5 grid grid-cols-3 gap-4 border-y border-white/10 py-4">
            <div>
              <div className="text-xs text-stone-400">Total Time</div>
              <div className="font-display mt-1 text-xl font-bold tabular-nums text-white">
                {formatRaceTime(lastFinish.raceTimeMs)}
              </div>
            </div>
            <div>
              <div className="text-xs text-stone-400">Best Lap</div>
              <div className="font-display mt-1 text-xl font-bold tabular-nums text-stone-100">
                {formatRaceTime(lastFinish.bestLapMs)}
              </div>
            </div>
            <div>
              <div className="text-xs text-stone-400">Run Score</div>
              <div className="font-display mt-1 text-xl font-bold tabular-nums text-amber-400">
                +{lastFinish.score.toLocaleString()}
              </div>
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between text-xs text-stone-400">
            <span>Career Score</span>
            <span className="font-display font-semibold tabular-nums text-stone-200">
              {totalScore.toLocaleString()} / {MX_UNLOCK_SCORE.toLocaleString()}
            </span>
          </div>

          <div className="mt-5 flex items-center gap-3">
            <button
              type="button"
              onClick={onStartRace}
              className="flex h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-amber-500 px-5 font-display text-sm font-bold text-stone-950 transition-colors hover:bg-amber-400 whitespace-nowrap"
            >
              <RotateCcw className="h-4 w-4" />
              Race Again
            </button>
            <button
              type="button"
              onClick={onReturnToMenu}
              className="flex h-11 flex-1 items-center justify-center rounded-lg border border-white/15 bg-stone-900 px-5 text-sm font-medium text-stone-100 transition-colors hover:bg-stone-800 whitespace-nowrap"
            >
              Back to Garage
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (phase !== 'menu') return null;

  const filteredBikes = BIKE_SPECS.filter((b) => b.discipline === selectedDiscipline);
  const activeBike = BIKE_SPECS.find((b) => b.id === selectedBikeId) ?? filteredBikes[0];
  const visibleTracks = TRACK_CONFIGS.filter(
    (t) => !t.disciplines || t.disciplines.includes(selectedDiscipline),
  );
  const activeTrack =
    visibleTracks.find((t) => t.id === selectedTrackId) ?? visibleTracks[0] ?? TRACK_CONFIGS[0];
  const recordKey = `${selectedTrackId}:${selectedDiscipline}`;
  const rec = records[recordKey];
  const isMxLockedSelected = selectedDiscipline === 'mx' && !mxUnlocked;
  const isSnowboardLockedSelected = selectedDiscipline === 'snowboard' && !snowboardUnlocked;
  const isLockedDisciplineSelected = isMxLockedSelected || isSnowboardLockedSelected;
  const activeGoalScore = !mxUnlocked ? MX_UNLOCK_SCORE : SNOWBOARD_UNLOCK_SCORE;
  const remainingScore = isSnowboardLockedSelected
    ? Math.max(0, SNOWBOARD_UNLOCK_SCORE - totalScore)
    : Math.max(0, MX_UNLOCK_SCORE - totalScore);
  const unlockPct = Math.min(100, (totalScore / activeGoalScore) * 100);

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-4 sm:p-8">
      {/* Top Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Achi Runner
          </h1>
          <p className="mt-1 text-sm text-stone-300">
            Motocross, Downhill MTB &amp; Alpine Snowboard
          </p>
        </div>
      </div>

      {/* Left-Docked Compact Garage Panel (leaves center/right 3D bike showcase open) */}
      <div className="pointer-events-auto my-auto w-full max-w-md rounded-2xl border border-white/10 bg-stone-950/90 p-5 shadow-2xl">
        {lastFinish && (
          <div className="mb-3 rounded-xl border border-emerald-500/40 bg-emerald-950/50 px-3.5 py-2 text-xs">
            <div className="flex items-center justify-between font-display font-bold text-emerald-300">
              <span className="flex items-center gap-1.5">
                <Trophy className="h-3.5 w-3.5 text-amber-400" />
                {lastFinish.isFreeroam
                  ? 'Freeroam Parkour · Trick Session'
                  : lastFinish.isTimeTrial
                    ? 'Hill Climb · Time Trial Complete'
                    : `Run Complete · P${lastFinish.position}`}
              </span>
              <span className="tabular-nums text-amber-400">
                +{lastFinish.score.toLocaleString()} pts
              </span>
            </div>
            <div className="mt-1 flex items-center justify-between text-stone-300">
              <span>
                {lastFinish.isFreeroam
                  ? 'Points banked to Career Score'
                  : `Time: ${formatRaceTime(lastFinish.raceTimeMs)}`}
              </span>
              {lastFinish.justUnlockedMx && (
                <span className="font-semibold text-amber-300">MX Unlocked!</span>
              )}
              {lastFinish.justUnlockedSnowboard && (
                <span className="font-semibold text-cyan-300">Snowboard Unlocked!</span>
              )}
            </div>
          </div>
        )}

        {/* Career Score & Unlock Progress */}
        <div className="mb-4">
          <div className="flex items-center justify-between text-xs">
            <span className="text-stone-400">Career Score</span>
            <span className="font-display font-semibold tabular-nums text-amber-400">
              {totalScore.toLocaleString()}
              {!mxUnlocked && (
                <span className="text-stone-400"> / {MX_UNLOCK_SCORE.toLocaleString()}</span>
              )}
              {mxUnlocked && !snowboardUnlocked && (
                <span className="text-stone-400">
                  {' '}
                  / {SNOWBOARD_UNLOCK_SCORE.toLocaleString()}
                </span>
              )}
              {mxUnlocked && !snowboardUnlocked && (
                <span className="text-emerald-400"> · MX Open</span>
              )}
              {snowboardUnlocked && (
                <span className="text-emerald-400"> · All Disciplines Open</span>
              )}
            </span>
          </div>
          {!snowboardUnlocked && (
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-stone-800">
              <div
                className="h-full bg-amber-500 transition-all duration-300"
                style={{ width: `${unlockPct}%` }}
              />
            </div>
          )}
        </div>

        {/* Discipline Switcher */}
        <div className="flex items-center gap-1 rounded-lg bg-stone-900 p-1">
          <button
            type="button"
            onClick={() => onSelectDiscipline('mtb')}
            className={`flex-1 rounded-md px-2.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
              selectedDiscipline === 'mtb'
                ? 'bg-amber-500 text-stone-950'
                : 'text-stone-300 hover:text-white'
            }`}
          >
            MTB
          </button>
          <button
            type="button"
            onClick={() => onSelectDiscipline('mx')}
            className={`flex flex-1 items-center justify-center gap-1 rounded-md px-2.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
              selectedDiscipline === 'mx'
                ? 'bg-amber-500 text-stone-950'
                : 'text-stone-300 hover:text-white'
            }`}
          >
            {!mxUnlocked && <Lock className="h-3 w-3" />}
            <span>MX</span>
          </button>
          <button
            type="button"
            onClick={() => onSelectDiscipline('snowboard')}
            className={`flex flex-1 items-center justify-center gap-1 rounded-md px-2.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
              selectedDiscipline === 'snowboard'
                ? 'bg-amber-500 text-stone-950'
                : 'text-stone-300 hover:text-white'
            }`}
          >
            {!snowboardUnlocked && <Lock className="h-3 w-3" />}
            <span>Snowboard</span>
          </button>
        </div>

        {/* Bike / Board Selector */}
        <div className="mt-4">
          <div className="flex items-center justify-between text-xs font-medium text-stone-400">
            <span>{selectedDiscipline === 'snowboard' ? 'Select Board' : 'Select Machine'}</span>
            {isLockedDisciplineSelected && (
              <span className="text-amber-400 tabular-nums">
                {remainingScore.toLocaleString()} pts to unlock
              </span>
            )}
          </div>
          <div className="mt-1.5 grid grid-cols-2 gap-2">
            {filteredBikes.map((bike) => {
              const selected = bike.id === activeBike.id;
              return (
                <button
                  key={bike.id}
                  type="button"
                  onClick={() => onSelectBike(bike.id)}
                  className={`rounded-xl border p-2.5 text-left transition-colors ${
                    selected
                      ? 'border-amber-500 bg-stone-900 text-white'
                      : 'border-white/10 bg-stone-900/50 text-stone-300 hover:border-white/25 hover:text-white'
                  } ${isLockedDisciplineSelected ? 'opacity-75' : ''}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-sm font-bold truncate">{bike.name}</span>
                    <span
                      className="h-3 w-3 shrink-0 rounded-full border border-white/20"
                      style={{ backgroundColor: bike.primaryColor }}
                    />
                  </div>
                  <div className="mt-1 text-[11px] text-stone-400">
                    {bike.powerLabel} · {bike.massLabel}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Track Selector */}
        <div className="mt-4">
          <div className="text-xs font-medium text-stone-400">Select Trail &amp; Circuit</div>
          <div className="mt-1.5 flex flex-col gap-1.5">
            {visibleTracks.map((track) => {
              const selected = track.id === activeTrack.id;
              return (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => onSelectTrack(track.id)}
                  className={`rounded-xl border px-3.5 py-2 text-left transition-colors ${
                    selected
                      ? 'border-amber-500 bg-stone-900 text-white'
                      : 'border-white/10 bg-stone-900/50 text-stone-300 hover:border-white/25 hover:text-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-sm font-bold">{track.name}</span>
                    <span className="text-[11px] text-stone-400 whitespace-nowrap">
                      {track.location} ·{' '}
                      {track.isFreeroam
                        ? 'Square Arena · No Timer'
                        : track.isUphill
                          ? 'Hill Climb · Time Trial'
                          : track.isDownhill
                            ? 'Downhill Run'
                            : `${track.laps} laps`}
                    </span>
                  </div>
                  {selected && (
                    <p className="mt-1 text-xs leading-relaxed text-stone-400">
                      {track.description}
                    </p>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Saved Local Record for Track + Discipline */}
        <div className="mt-3.5 flex items-center justify-between border-t border-white/10 pt-2.5 text-xs text-stone-400">
          {activeTrack.isFreeroam ? (
            <span>
              Mode:{' '}
              <strong className="font-display text-emerald-400">Free Stunts · No Bots</strong>
            </span>
          ) : (
            <span>
              Best Time:{' '}
              <strong className="font-display tabular-nums text-stone-200">
                {rec?.bestLapMs ? formatRaceTime(rec.bestLapMs) : '--:--.--'}
              </strong>
            </span>
          )}
          <span>
            High Score:{' '}
            <strong className="font-display tabular-nums text-amber-400">
              {rec?.highScore ? rec.highScore.toLocaleString() : '0'}
            </strong>
          </span>
        </div>

        {/* Primary Launch Action */}
        {isLockedDisciplineSelected ? (
          <button
            type="button"
            onClick={() => onSelectDiscipline(isSnowboardLockedSelected && mxUnlocked ? 'mx' : 'mtb')}
            className="mt-3.5 flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-amber-500/40 bg-stone-900 px-6 font-display text-sm font-bold text-amber-400 transition-colors hover:bg-stone-800 whitespace-nowrap"
          >
            <Lock className="h-4 w-4" />
            {isSnowboardLockedSelected
              ? 'Reach 250,000 Score to Open Snowboard'
              : 'Reach 100,000 Score in MTB to Open MX'}
          </button>
        ) : (
          <button
            type="button"
            onClick={onStartRace}
            className="mt-3.5 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-6 font-display text-base font-bold text-stone-950 transition-colors hover:bg-amber-400 focus-visible:outline-2 focus-visible:outline-white whitespace-nowrap"
          >
            <Play className="h-4 w-4 fill-current" />
            {activeTrack.isFreeroam ? 'Enter Parkour Arena' : 'Drop the Gate'}
          </button>
        )}
      </div>

      {/* Quiet bottom helper line */}
      <div className="text-xs text-stone-400">
        Click Drop the Gate (or the 3D scene) or press Enter to start · WASD to ride · Space to bunny hop · Arrow keys for whips (←/→) &amp; flips (↑/↓) · F for boost
      </div>
    </div>
  );
}
