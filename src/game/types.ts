export type Discipline = 'mx' | 'mtb' | 'snowboard';

export const MX_UNLOCK_SCORE = 100_000;
export const SNOWBOARD_UNLOCK_SCORE = 250_000;

export type TrackId =
  | 'redrock'
  | 'pineridge'
  | 'alpine'
  | 'hillclimb'
  | 'supercross'
  | 'glacier'
  | 'snowpark'
  | 'frostbite'
  | 'parkour';

export type CameraMode = 'chase' | 'helmet' | 'orbit';

export type GamePhase = 'menu' | 'countdown' | 'racing' | 'paused' | 'finished';

export interface BikeSpec {
  id: string;
  discipline: Discipline;
  name: string;
  subtitle: string;
  primaryColor: string;
  accentColor: string;
  frameColor: string;
  maxSpeed: number;        // m/s
  accel: number;           // m/s^2
  turnRate: number;        // rad/s
  jumpBoost: number;       // m/s vertical impulse
  airSpinRate: number;     // rad/s
  suspensionTravel: number;
  massLabel: string;
  powerLabel: string;
  agilityLabel: string;
}

export interface TrackFeature {
  sNorm: number;           // 0..1 position along track
  lengthNorm: number;      // span along track
  type: 'tabletop' | 'stepup' | 'whoops' | 'drop' | 'bridge';
  height: number;
  label?: string;
}

export interface TrackConfig {
  id: TrackId;
  name: string;
  location: string;
  description: string;
  recommendedDiscipline: Discipline;
  closed: boolean;
  isDownhill: boolean;
  isUphill?: boolean;
  isTimeTrial?: boolean;
  isFreeroam?: boolean;
  disciplines?: Discipline[];
  laps: number;
  trackWidth: number;
  skyTop: string;
  skyHorizon: string;
  fogColor: string;
  fogDensity: number;
  sunColor: string;
  sunIntensity: number;
  hemiSky: string;
  hemiGround: string;
  dirtColor: string;
  dirtAccent: string;
  terrainColor: string;
  terrainRidgeColor: string;
  biome: 'canyon' | 'forest' | 'alpine' | 'snow';
  features: TrackFeature[];
}

export interface ActiveTrick {
  name: string;
  points: number;
  multiplier: number;
  airtime: number;
  landedState?: 'airborne' | 'stomped' | 'clean' | 'bailed';
}

export interface HudState {
  phase: GamePhase;
  countdownValue: number;
  speedKmh: number;
  rpmNorm: number;
  flowBoost: number;       // 0..100 boost/stamina bar
  isAirborne: boolean;
  isBoosting: boolean;
  isWheelie: boolean;
  airtime: number;
  lap: number;
  totalLaps: number;
  position: number;
  totalRiders: number;
  raceTimeMs: number;
  lapTimeMs: number;
  bestLapMs: number | null;
  score: number;
  comboCount: number;
  activeTrick: ActiveTrick | null;
  recentCallout: { text: string; points: number; tone: 'gold' | 'emerald' | 'red' } | null;
  wrongWay: boolean;
  offTrack: boolean;
  crashed: boolean;
  isFreeroam: boolean;
  isTimeTrial: boolean;
}

export interface TrackRecord {
  bestLapMs: number | null;
  bestRaceMs: number | null;
  highScore: number;
}

export type RecordsMap = Record<string, TrackRecord>;

export interface ControlInputState {
  throttle: boolean;
  brake: boolean;
  left: boolean;
  right: boolean;
  trickFrontflip: boolean;
  trickBackflip: boolean;
  trickWhipLeft: boolean;
  trickWhipRight: boolean;
  pump: boolean;
  whip: boolean;
  boost: boolean;
}

export const BIKE_SPECS: BikeSpec[] = [
  {
    id: 'mx-450',
    discipline: 'mx',
    name: 'KXF 450 Works',
    subtitle: 'Factory 4-Stroke Motocross',
    primaryColor: '#ef4444',
    accentColor: '#f59e0b',
    frameColor: '#d4d4d8',
    maxSpeed: 39, // ~140 km/h
    accel: 24,
    turnRate: 2.35,
    jumpBoost: 6.2,
    airSpinRate: 3.9,
    suspensionTravel: 0.28,
    massLabel: '104 kg',
    powerLabel: '58 hp',
    agilityLabel: 'High Torque',
  },
  {
    id: 'mx-250',
    discipline: 'mx',
    name: 'Vortex 250SX',
    subtitle: 'Lightweight 2-Stroke Ripper',
    primaryColor: '#f97316',
    accentColor: '#fef08a',
    frameColor: '#27272a',
    maxSpeed: 36.5,
    accel: 26,
    turnRate: 2.65,
    jumpBoost: 6.7,
    airSpinRate: 4.4,
    suspensionTravel: 0.27,
    massLabel: '96 kg',
    powerLabel: '47 hp',
    agilityLabel: 'Whip Ready',
  },
  {
    id: 'mtb-dh',
    discipline: 'mtb',
    name: 'Summit Carbon DH',
    subtitle: '200mm Dual-Crown Downhill',
    primaryColor: '#06b6d4',
    accentColor: '#f59e0b',
    frameColor: '#18181b',
    maxSpeed: 16.67, // 60 km/h max
    accel: 14.5,
    turnRate: 3.1,
    jumpBoost: 7.8,
    airSpinRate: 5.2,
    suspensionTravel: 0.22,
    massLabel: '15.8 kg',
    powerLabel: '60 km/h Max',
    agilityLabel: 'Ultra Nimble',
  },
  {
    id: 'mtb-slopestyle',
    discipline: 'mtb',
    name: 'Apex Trail Slopestyle',
    subtitle: 'Freeride Dirt-Jump Hardtail/Short-Travel',
    primaryColor: '#84cc16',
    accentColor: '#18181b',
    frameColor: '#e4e4e7',
    maxSpeed: 16.67, // 60 km/h max
    accel: 15.8,
    turnRate: 3.4,
    jumpBoost: 8.5,
    airSpinRate: 5.8,
    suspensionTravel: 0.16,
    massLabel: '12.4 kg',
    powerLabel: '60 km/h Max',
    agilityLabel: 'Pro Aerial',
  },
  {
    id: 'sb-freeride',
    discipline: 'snowboard',
    name: 'Glacier Carve 159',
    subtitle: 'Big-Mountain Powder & Bordercross Deck',
    primaryColor: '#0ea5e9',
    accentColor: '#f8fafc',
    frameColor: '#0f172a',
    maxSpeed: 28, // ~100 km/h
    accel: 21,
    turnRate: 2.95,
    jumpBoost: 7.5,
    airSpinRate: 5.5,
    suspensionTravel: 0.14,
    massLabel: '3.1 kg',
    powerLabel: '100 km/h',
    agilityLabel: 'Deep Carve',
  },
  {
    id: 'sb-park',
    discipline: 'snowboard',
    name: 'Nova Twin Park 154',
    subtitle: 'Slopestyle & Big-Air Freestyle Twin',
    primaryColor: '#a855f7',
    accentColor: '#facc15',
    frameColor: '#18181b',
    maxSpeed: 25.5, // ~92 km/h
    accel: 22.5,
    turnRate: 3.35,
    jumpBoost: 8.6,
    airSpinRate: 6.4,
    suspensionTravel: 0.12,
    massLabel: '2.7 kg',
    powerLabel: '92 km/h',
    agilityLabel: 'Cork Ready',
  },
];
