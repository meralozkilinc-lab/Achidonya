/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { GarageOverlay } from './components/GarageOverlay';
import { GameHud } from './components/GameHud';
import { DirtGameEngine } from './game/engine';
import { TRACK_CONFIGS } from './game/tracks';
import {
  BIKE_SPECS,
  MX_UNLOCK_SCORE,
  SNOWBOARD_UNLOCK_SCORE,
  type CameraMode,
  type ControlInputState,
  type Discipline,
  type HudState,
  type RecordsMap,
  type TrackId,
} from './game/types';

const STORAGE_KEY = 'apex-dirt-3d-records-v1';
const SCORE_STORAGE_KEY = 'apex-dirt-3d-total-score-v1';

function loadRecords(): RecordsMap {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as RecordsMap) : {};
  } catch {
    return {};
  }
}

function loadTotalScore(): number {
  try {
    const raw = localStorage.getItem(SCORE_STORAGE_KEY);
    const parsed = raw ? Number(raw) : 0;
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

const INITIAL_HUD: HudState = {
  phase: 'menu',
  countdownValue: 3,
  speedKmh: 0,
  rpmNorm: 0,
  flowBoost: 40,
  isAirborne: false,
  isBoosting: false,
  isWheelie: false,
  airtime: 0,
  lap: 1,
  totalLaps: 1,
  position: 1,
  totalRiders: 4,
  raceTimeMs: 0,
  lapTimeMs: 0,
  bestLapMs: null,
  score: 0,
  comboCount: 0,
  activeTrick: null,
  recentCallout: null,
  wrongWay: false,
  offTrack: false,
  crashed: false,
  isFreeroam: false,
  isTimeTrial: false,
};

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<DirtGameEngine | null>(null);

  const [totalScore, setTotalScore] = useState<number>(loadTotalScore);
  const mxUnlocked = totalScore >= MX_UNLOCK_SCORE;
  const snowboardUnlocked = totalScore >= SNOWBOARD_UNLOCK_SCORE;

  const [discipline, setDiscipline] = useState<Discipline>('mtb');
  const [bikeId, setBikeId] = useState<string>('mtb-dh');
  const [trackId, setTrackId] = useState<TrackId>('pineridge');
  const [cameraMode, setCameraMode] = useState<CameraMode>('chase');
  const [muted, setMuted] = useState<boolean>(false);
  const [hud, setHud] = useState<HudState>(INITIAL_HUD);
  const [records, setRecords] = useState<RecordsMap>(loadRecords);
  const [contextLost, setContextLost] = useState<boolean>(false);
  const [lastFinish, setLastFinish] = useState<{
    raceTimeMs: number;
    bestLapMs: number | null;
    score: number;
    position: number;
    justUnlockedMx: boolean;
    justUnlockedSnowboard: boolean;
    isFreeroam: boolean;
    isTimeTrial: boolean;
  } | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const engine = new DirtGameEngine(container, 'pineridge', 'mtb-dh', {
      onHudUpdate: (nextHud) => {
        setHud(nextHud);
      },
      onRaceFinish: (summary) => {
        const isFreeroam = summary.trackId === 'parkour';
        const isTimeTrial = summary.trackId === 'hillclimb';
        setTotalScore((prevTotal) => {
          const nextTotal = prevTotal + summary.score;
          const justUnlockedMx = prevTotal < MX_UNLOCK_SCORE && nextTotal >= MX_UNLOCK_SCORE;
          const justUnlockedSnowboard =
            prevTotal < SNOWBOARD_UNLOCK_SCORE && nextTotal >= SNOWBOARD_UNLOCK_SCORE;
          try {
            localStorage.setItem(SCORE_STORAGE_KEY, String(nextTotal));
          } catch {
            // ignore storage errors
          }
          setLastFinish({
            raceTimeMs: summary.raceTimeMs,
            bestLapMs: summary.bestLapMs,
            score: summary.score,
            position: summary.position,
            justUnlockedMx,
            justUnlockedSnowboard,
            isFreeroam,
            isTimeTrial,
          });
          return nextTotal;
        });

        const bike = BIKE_SPECS.find((b) => b.id === summary.bikeId);
        const key = `${summary.trackId}:${bike?.discipline ?? 'mtb'}`;
        setRecords((prev) => {
          const existing = prev[key] ?? { bestLapMs: null, bestRaceMs: null, highScore: 0 };
          const updated: RecordsMap = {
            ...prev,
            [key]: {
              bestLapMs:
                !isFreeroam &&
                summary.bestLapMs !== null &&
                (existing.bestLapMs === null || summary.bestLapMs < existing.bestLapMs)
                  ? summary.bestLapMs
                  : existing.bestLapMs,
              bestRaceMs:
                !isFreeroam &&
                (existing.bestRaceMs === null || summary.raceTimeMs < existing.bestRaceMs)
                  ? summary.raceTimeMs
                  : existing.bestRaceMs,
              highScore: Math.max(existing.highScore, summary.score),
            },
          };
          try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
          } catch {
            // ignore storage errors
          }
          return updated;
        });
      },
      onContextLost: (lost) => {
        setContextLost(lost);
      },
    });

    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const handleSelectDiscipline = useCallback(
    (nextDisc: Discipline) => {
      setDiscipline(nextDisc);
      const firstBike = BIKE_SPECS.find((b) => b.discipline === nextDisc) ?? BIKE_SPECS[0];
      setBikeId(firstBike.id);
      const validTracks = TRACK_CONFIGS.filter(
        (t) => !t.disciplines || t.disciplines.includes(nextDisc),
      );
      const recTrack =
        validTracks.find((t) => t.recommendedDiscipline === nextDisc)?.id ??
        validTracks[0]?.id ??
        trackId;
      setTrackId(recTrack);
      engineRef.current?.setTrackAndBike(recTrack, firstBike.id);
    },
    [trackId],
  );

  const handleSelectBike = useCallback(
    (nextBikeId: string) => {
      setBikeId(nextBikeId);
      engineRef.current?.setTrackAndBike(trackId, nextBikeId);
    },
    [trackId],
  );

  const handleSelectTrack = useCallback(
    (nextTrackId: TrackId) => {
      setTrackId(nextTrackId);
      engineRef.current?.setTrackAndBike(nextTrackId, bikeId);
    },
    [bikeId],
  );

  const handleStartRace = useCallback(() => {
    if (
      (discipline === 'mx' && !mxUnlocked) ||
      (discipline === 'snowboard' && !snowboardUnlocked)
    ) {
      return;
    }
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    setLastFinish(null);
    engineRef.current?.setCameraMode('chase');
    setCameraMode('chase');
    engineRef.current?.startRace();
  }, [discipline, mxUnlocked, snowboardUnlocked]);

  useEffect(() => {
    if (hud.phase !== 'menu') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Enter' || e.code === 'NumpadEnter') {
        e.preventDefault();
        handleStartRace();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [hud.phase, handleStartRace]);

  const handleCycleCamera = useCallback(() => {
    const order: CameraMode[] = ['chase', 'helmet', 'orbit'];
    const next = order[(order.indexOf(cameraMode) + 1) % order.length];
    setCameraMode(next);
    engineRef.current?.setCameraMode(next);
  }, [cameraMode]);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      engineRef.current?.setMuted(next);
      return next;
    });
  }, []);

  const handleTouchInput = useCallback((partial: Partial<ControlInputState>) => {
    engineRef.current?.setTouchInput(partial);
  }, []);

  const activeTrack = TRACK_CONFIGS.find((t) => t.id === trackId) ?? TRACK_CONFIGS[0];

  return (
    <div className="relative h-full w-full overflow-hidden bg-stone-950">
      {/* Isolated WebGL Viewport Container */}
      <div
        ref={mountRef}
        onClick={hud.phase === 'menu' ? handleStartRace : undefined}
        className={`h-full w-full ${hud.phase === 'menu' ? 'cursor-pointer' : ''}`}
      />

      {contextLost && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-stone-950/90 p-6 text-center">
          <div className="max-w-sm rounded-2xl border border-white/10 bg-stone-900 p-6">
            <h2 className="font-display text-xl font-bold text-white">Graphics Context Paused</h2>
            <p className="mt-2 text-sm text-stone-300">
              WebGL context was interrupted. Reload the page if rendering does not resume.
            </p>
          </div>
        </div>
      )}

      {(hud.phase === 'countdown' || hud.phase === 'racing') && (
        <GameHud
          hud={hud}
          discipline={discipline}
          trackName={activeTrack.name}
          cameraMode={cameraMode}
          muted={muted}
          onCycleCamera={handleCycleCamera}
          onToggleMute={handleToggleMute}
          onPause={() => engineRef.current?.pauseRace()}
          onRespawn={() => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyR' }))}
          onTouchInput={handleTouchInput}
        />
      )}

      <GarageOverlay
        phase={hud.phase}
        selectedDiscipline={discipline}
        selectedBikeId={bikeId}
        selectedTrackId={trackId}
        totalScore={totalScore}
        mxUnlocked={mxUnlocked}
        snowboardUnlocked={snowboardUnlocked}
        records={records}
        lastFinish={lastFinish}
        onSelectDiscipline={handleSelectDiscipline}
        onSelectBike={handleSelectBike}
        onSelectTrack={handleSelectTrack}
        onStartRace={handleStartRace}
        onResumeRace={() => engineRef.current?.resumeRace()}
        onReturnToMenu={() => engineRef.current?.returnToMenu()}
      />
    </div>
  );
}

