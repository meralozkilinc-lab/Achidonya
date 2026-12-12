import * as THREE from 'three';
import type { TrackConfig, TrackFeature, TrackId } from './types';

export const TRACK_CONFIGS: TrackConfig[] = [
  {
    id: 'redrock',
    name: 'Redrock Canyon MX',
    location: 'Moab Basin, Utah',
    description: 'High-speed red clay motocross circuit with sweeping banked berms, stadium tabletops, and a 5-pack whoop section.',
    recommendedDiscipline: 'mx',
    disciplines: ['mx', 'mtb'],
    closed: true,
    isDownhill: false,
    laps: 3,
    trackWidth: 11.5,
    skyTop: '#1e3a5f',
    skyHorizon: '#ea955e',
    fogColor: '#d98a5c',
    fogDensity: 0.0021,
    sunColor: '#ffe1b5',
    sunIntensity: 2.2,
    hemiSky: '#8bb4e8',
    hemiGround: '#8c3d23',
    dirtColor: '#9c4125',
    dirtAccent: '#6b2814',
    terrainColor: '#b35b38',
    terrainRidgeColor: '#7a3520',
    biome: 'canyon',
    features: [
      { sNorm: 0.08, lengthNorm: 0.045, type: 'tabletop', height: 2.8, label: 'Start Tabletop' },
      { sNorm: 0.24, lengthNorm: 0.055, type: 'whoops', height: 1.05, label: 'Canyon Whoops' },
      { sNorm: 0.43, lengthNorm: 0.05, type: 'stepup', height: 3.4, label: 'Mesa Step-Up' },
      { sNorm: 0.65, lengthNorm: 0.055, type: 'tabletop', height: 3.6, label: 'Big Air Double' },
      { sNorm: 0.85, lengthNorm: 0.045, type: 'tabletop', height: 2.4, label: 'Finish Tabletop' },
    ],
  },
  {
    id: 'pineridge',
    name: 'Pine Ridge Downhill',
    location: 'Whistler Valley, BC',
    description: 'Point-to-point downhill mountain bike descent packed with sculpted flow berms, North Shore timber bridges, and cedar drops.',
    recommendedDiscipline: 'mtb',
    disciplines: ['mtb'],
    closed: false,
    isDownhill: true,
    laps: 1,
    trackWidth: 8.6,
    skyTop: '#244b6e',
    skyHorizon: '#9ec4d8',
    fogColor: '#8eb1c2',
    fogDensity: 0.0022,
    sunColor: '#fff2d6',
    sunIntensity: 2.05,
    hemiSky: '#a8d5f2',
    hemiGround: '#3d3325',
    dirtColor: '#5c4028',
    dirtAccent: '#362314',
    terrainColor: '#37542b',
    terrainRidgeColor: '#273a22',
    biome: 'forest',
    features: [
      { sNorm: 0.14, lengthNorm: 0.045, type: 'bridge', height: 2.1, label: 'Upper North Shore' },
      { sNorm: 0.30, lengthNorm: 0.048, type: 'tabletop', height: 2.6, label: 'Loam Hip' },
      { sNorm: 0.49, lengthNorm: 0.048, type: 'drop', height: 2.9, label: 'Cedar Drop' },
      { sNorm: 0.67, lengthNorm: 0.052, type: 'whoops', height: 0.95, label: 'Pump Rollers' },
      { sNorm: 0.84, lengthNorm: 0.045, type: 'bridge', height: 2.2, label: 'Valley Timber Deck' },
    ],
  },
  {
    id: 'alpine',
    name: 'Alpine Summit Slopestyle',
    location: 'Dolomites Ridge, Italy',
    description: 'Steep high-altitude point-to-point downhill run linking massive airtime booters, switchback berms, and scree drops.',
    recommendedDiscipline: 'mtb',
    disciplines: ['mtb'],
    closed: false,
    isDownhill: true,
    laps: 1,
    trackWidth: 9.2,
    skyTop: '#16355e',
    skyHorizon: '#b9d6eb',
    fogColor: '#a6c6de',
    fogDensity: 0.0018,
    sunColor: '#fff8eb',
    sunIntensity: 2.35,
    hemiSky: '#b8dcf7',
    hemiGround: '#545b63',
    dirtColor: '#756352',
    dirtAccent: '#4a3d31',
    terrainColor: '#66755d',
    terrainRidgeColor: '#8d969e',
    biome: 'alpine',
    features: [
      { sNorm: 0.14, lengthNorm: 0.048, type: 'tabletop', height: 3.1, label: 'Summit Booter' },
      { sNorm: 0.32, lengthNorm: 0.048, type: 'drop', height: 2.8, label: 'Ridge Drop' },
      { sNorm: 0.50, lengthNorm: 0.052, type: 'whoops', height: 1.05, label: 'Scree Rhythm' },
      { sNorm: 0.69, lengthNorm: 0.052, type: 'tabletop', height: 3.6, label: 'Alpine Mega Jump' },
      { sNorm: 0.86, lengthNorm: 0.045, type: 'tabletop', height: 2.7, label: 'Base Booter' },
    ],
  },
  {
    id: 'hillclimb',
    name: 'Iron Peak Hill Climb',
    location: 'Wasatch Ridge, Utah',
    description: 'Point-to-point uphill motocross climb charging up steep canyon switchbacks, step-up ledges, and shale chutes to the summit finish.',
    recommendedDiscipline: 'mx',
    disciplines: ['mx'],
    closed: false,
    isDownhill: false,
    isUphill: true,
    isTimeTrial: true,
    laps: 1,
    trackWidth: 10.2,
    skyTop: '#1a2e4c',
    skyHorizon: '#e89d65',
    fogColor: '#cc895c',
    fogDensity: 0.0018,
    sunColor: '#ffe6bf',
    sunIntensity: 2.35,
    hemiSky: '#a2c6eb',
    hemiGround: '#7a3d24',
    dirtColor: '#8c4428',
    dirtAccent: '#592614',
    terrainColor: '#9c5c3e',
    terrainRidgeColor: '#663826',
    biome: 'canyon',
    features: [
      { sNorm: 0.14, lengthNorm: 0.046, type: 'stepup', height: 3.2, label: 'Foothill Step-Up' },
      { sNorm: 0.32, lengthNorm: 0.05, type: 'whoops', height: 1.05, label: 'Shale Rhythm' },
      { sNorm: 0.50, lengthNorm: 0.048, type: 'tabletop', height: 3.4, label: 'Canyon Ledge Jump' },
      { sNorm: 0.69, lengthNorm: 0.05, type: 'stepup', height: 3.8, label: 'Ridge Mega Step-Up' },
      { sNorm: 0.85, lengthNorm: 0.045, type: 'tabletop', height: 2.8, label: 'Summit Kicker' },
    ],
  },
  {
    id: 'supercross',
    name: 'Apex Stadium Supercross',
    location: 'Las Vegas Arena, NV',
    description: 'Tight stadium motocross circuit packed with 180-degree bowl berms, rhythm triples, infield step-ups, and technical 7-pack whoops.',
    recommendedDiscipline: 'mx',
    disciplines: ['mx'],
    closed: true,
    isDownhill: false,
    laps: 4,
    trackWidth: 10.5,
    skyTop: '#0f172a',
    skyHorizon: '#e08e45',
    fogColor: '#3b2b38',
    fogDensity: 0.0014,
    sunColor: '#fff2d6',
    sunIntensity: 2.55,
    hemiSky: '#94a3b8',
    hemiGround: '#542c1d',
    dirtColor: '#873d24',
    dirtAccent: '#4f2011',
    terrainColor: '#2d2623',
    terrainRidgeColor: '#423731',
    biome: 'canyon',
    features: [
      { sNorm: 0.09, lengthNorm: 0.045, type: 'tabletop', height: 3.1, label: 'Holeshot Triple' },
      { sNorm: 0.24, lengthNorm: 0.048, type: 'stepup', height: 3.5, label: 'Stadium Step-Up' },
      { sNorm: 0.42, lengthNorm: 0.058, type: 'whoops', height: 1.15, label: '7-Pack Rhythm Whoops' },
      { sNorm: 0.62, lengthNorm: 0.05, type: 'tabletop', height: 3.7, label: 'Infield Monster Double' },
      { sNorm: 0.81, lengthNorm: 0.052, type: 'whoops', height: 1.05, label: 'Backstretch Whoops' },
      { sNorm: 0.92, lengthNorm: 0.042, type: 'tabletop', height: 2.6, label: 'Finish Tabletop' },
    ],
  },
  {
    id: 'glacier',
    name: 'Glacier Peak Run',
    location: 'Zermatt, Switzerland',
    description: 'High-alpine snowboard descent dropping through deep glacier powder, sweeping snow berms, cornice drops, and alpine booters.',
    recommendedDiscipline: 'snowboard',
    disciplines: ['snowboard'],
    closed: false,
    isDownhill: true,
    laps: 1,
    trackWidth: 11.2,
    skyTop: '#0c2d57',
    skyHorizon: '#cfe8ff',
    fogColor: '#c7e0f7',
    fogDensity: 0.0017,
    sunColor: '#fffcf5',
    sunIntensity: 2.45,
    hemiSky: '#d6ecff',
    hemiGround: '#64748b',
    dirtColor: '#f1f5f9',
    dirtAccent: '#cbd5e1',
    terrainColor: '#e2e8f0',
    terrainRidgeColor: '#94a3b8',
    biome: 'snow',
    features: [
      { sNorm: 0.14, lengthNorm: 0.048, type: 'tabletop', height: 3.4, label: 'Glacier Booter' },
      { sNorm: 0.32, lengthNorm: 0.048, type: 'drop', height: 3.2, label: 'Cornice Drop' },
      { sNorm: 0.50, lengthNorm: 0.055, type: 'whoops', height: 1.1, label: 'Powder Rollers' },
      { sNorm: 0.70, lengthNorm: 0.054, type: 'tabletop', height: 4.0, label: 'Crevasse Mega Jump' },
      { sNorm: 0.86, lengthNorm: 0.045, type: 'tabletop', height: 2.9, label: 'Lodge Hip' },
    ],
  },
  {
    id: 'snowpark',
    name: 'X-Park Snow Slopestyle',
    location: 'Aspen Mountain, CO',
    description: 'Sunset snowboard slopestyle course stacked with massive snow kickers, timber rail bridges, and big-air double booters.',
    recommendedDiscipline: 'snowboard',
    disciplines: ['snowboard'],
    closed: false,
    isDownhill: true,
    laps: 1,
    trackWidth: 11.5,
    skyTop: '#1e1b4b',
    skyHorizon: '#fb923c',
    fogColor: '#d9b8aa',
    fogDensity: 0.0016,
    sunColor: '#ffe7c7',
    sunIntensity: 2.35,
    hemiSky: '#bfdbfe',
    hemiGround: '#475569',
    dirtColor: '#f8fafc',
    dirtAccent: '#bae6fd',
    terrainColor: '#dbeafe',
    terrainRidgeColor: '#64748b',
    biome: 'snow',
    features: [
      { sNorm: 0.13, lengthNorm: 0.046, type: 'bridge', height: 2.3, label: 'Pro Rail Deck' },
      { sNorm: 0.31, lengthNorm: 0.052, type: 'tabletop', height: 3.8, label: 'Sunset Mega Booter' },
      { sNorm: 0.50, lengthNorm: 0.05, type: 'stepup', height: 3.6, label: 'Slopestyle Step-Up' },
      { sNorm: 0.69, lengthNorm: 0.052, type: 'tabletop', height: 4.1, label: 'Big Air Finisher' },
      { sNorm: 0.86, lengthNorm: 0.045, type: 'bridge', height: 2.2, label: 'Plaza Timber Feature' },
    ],
  },
  {
    id: 'frostbite',
    name: 'Frostbite Boardercross',
    location: 'Whistler Glacier, BC',
    description: 'Closed 3-lap snowboard cross circuit with banked ice-wall berms, speed rollers, and head-to-head snow booters.',
    recommendedDiscipline: 'snowboard',
    disciplines: ['snowboard'],
    closed: true,
    isDownhill: false,
    laps: 3,
    trackWidth: 11.8,
    skyTop: '#0f2942',
    skyHorizon: '#b5dcf5',
    fogColor: '#b8d7eb',
    fogDensity: 0.0018,
    sunColor: '#f8fafc',
    sunIntensity: 2.4,
    hemiSky: '#cfe7fa',
    hemiGround: '#475569',
    dirtColor: '#eef6fc',
    dirtAccent: '#93c5fd',
    terrainColor: '#dcebf7',
    terrainRidgeColor: '#7c93ab',
    biome: 'snow',
    features: [
      { sNorm: 0.10, lengthNorm: 0.046, type: 'tabletop', height: 3.0, label: 'Gate Drop Double' },
      { sNorm: 0.28, lengthNorm: 0.055, type: 'whoops', height: 1.05, label: 'Ice Wave Rollers' },
      { sNorm: 0.48, lengthNorm: 0.05, type: 'stepup', height: 3.3, label: 'Glacier Step-Up' },
      { sNorm: 0.68, lengthNorm: 0.054, type: 'tabletop', height: 3.7, label: 'Arena Snow Double' },
      { sNorm: 0.87, lengthNorm: 0.044, type: 'tabletop', height: 2.5, label: 'Finish Tabletop' },
    ],
  },
  {
    id: 'parkour',
    name: 'Freeroam Parkour',
    location: 'Square Trick Arena',
    description: 'Open square stunt park with no timer and no bots—hit mega kickers, tabletops, spines, and bowl berms to practice tricks.',
    recommendedDiscipline: 'mtb',
    disciplines: ['mtb', 'mx', 'snowboard'],
    closed: false,
    isDownhill: false,
    isFreeroam: true,
    laps: 1,
    trackWidth: 180,
    skyTop: '#1b3b6f',
    skyHorizon: '#f2b880',
    fogColor: '#d9b596',
    fogDensity: 0.0014,
    sunColor: '#fff1d6',
    sunIntensity: 2.3,
    hemiSky: '#b5d8f7',
    hemiGround: '#574636',
    dirtColor: '#524942',
    dirtAccent: '#38322e',
    terrainColor: '#48593c',
    terrainRidgeColor: '#36422c',
    biome: 'forest',
    features: [],
  },
];

export interface ParkourRamp {
  cx: number;
  cz: number;
  halfW: number;
  halfL: number;
  rotY: number;
  height: number;
  type: 'tabletop' | 'kicker' | 'spine' | 'whoops';
}

export const PARKOUR_ARENA_HALF = 92;

export const PARKOUR_RAMPS: ParkourRamp[] = [
  // Center Mega 4-way Stunt Tabletop
  { cx: 0, cz: 0, halfW: 9.5, halfL: 11, rotY: 0, height: 3.3, type: 'tabletop' },
  // Center North & South Launch Kickers facing toward/away from spawn
  { cx: 0, cz: 27, halfW: 7.5, halfL: 7.5, rotY: Math.PI, height: 2.7, type: 'kicker' },
  { cx: 0, cz: -34, halfW: 8.5, halfL: 8.5, rotY: Math.PI, height: 4.1, type: 'kicker' },
  { cx: 0, cz: -62, halfW: 9, halfL: 7.5, rotY: 0, height: 3.5, type: 'kicker' },
  // West Lane: Parkour Rhythm & Box Jumps
  { cx: -42, cz: 36, halfW: 7, halfL: 7.5, rotY: Math.PI, height: 2.6, type: 'kicker' },
  { cx: -42, cz: 0, halfW: 7, halfL: 16, rotY: 0, height: 1.35, type: 'whoops' },
  { cx: -42, cz: -38, halfW: 8, halfL: 9.5, rotY: 0, height: 3.6, type: 'tabletop' },
  // East Lane: Slopestyle Spines & Mega Booters
  { cx: 42, cz: 36, halfW: 7, halfL: 7.5, rotY: Math.PI, height: 2.8, type: 'kicker' },
  { cx: 42, cz: 0, halfW: 8.5, halfL: 8, rotY: Math.PI / 2, height: 3.2, type: 'spine' },
  { cx: 42, cz: -38, halfW: 8, halfL: 8, rotY: 0, height: 3.9, type: 'kicker' },
  // Cross Spines connecting lanes
  { cx: -22, cz: -18, halfW: 6.5, halfL: 6.5, rotY: Math.PI / 4, height: 2.5, type: 'spine' },
  { cx: 22, cz: 18, halfW: 6.5, halfL: 6.5, rotY: -Math.PI / 4, height: 2.5, type: 'spine' },
];

function evaluateParkourRampHeight(x: number, z: number, ramp: ParkourRamp): number {
  const dx = x - ramp.cx;
  const dz = z - ramp.cz;
  const c = Math.cos(-ramp.rotY);
  const s = Math.sin(-ramp.rotY);
  const lx = dx * c - dz * s;
  const lz = dx * s + dz * c;

  if (Math.abs(lx) >= ramp.halfW || Math.abs(lz) >= ramp.halfL) {
    return 0;
  }

  const nx = Math.abs(lx) / ramp.halfW;
  const xEnv = 1 - smoothstep(0.76, 1.0, nx);
  const u = lz / ramp.halfL; // -1..+1

  if (ramp.type === 'tabletop') {
    const zEnv = 1 - smoothstep(0.38, 1.0, Math.abs(u));
    return ramp.height * xEnv * zEnv;
  }
  if (ramp.type === 'spine') {
    const zRatio = Math.abs(u);
    const curve = Math.pow(1 - zRatio, 1.45);
    return ramp.height * xEnv * curve;
  }
  if (ramp.type === 'whoops') {
    const t = (u + 1) * 0.5; // 0..1
    const env = Math.sin(t * Math.PI);
    const wave = Math.pow(Math.sin(t * Math.PI * 4), 2);
    return ramp.height * xEnv * env * wave;
  }
  // kicker: smooth concave ramp from u=-1 up to lip at u=0.5, sharp drop to u=1
  if (u <= 0.5) {
    const t = (u + 1) / 1.5; // 0..1
    return ramp.height * xEnv * Math.pow(t, 1.35);
  }
  const backT = (u - 0.5) / 0.5; // 0..1
  return ramp.height * xEnv * (1 - smoothstep(0.0, 1.0, backT));
}

export interface TrackSample {
  sNorm: number;
  point: THREE.Vector3;
  tangent: THREE.Vector3;
  right: THREE.Vector3;
  bankAngle: number; // positive = right side higher
  featureHeight: number;
  surfaceType: 'dirt' | 'wood';
}

export interface GroundQueryResult {
  height: number;
  normal: THREE.Vector3;
  sNorm: number;
  lateral: number;
  onTrack: boolean;
  bankAngle: number;
  surfaceType: 'dirt' | 'wood' | 'rough';
  trackForward: THREE.Vector3;
  trackCenter: THREE.Vector3;
}

const SAMPLE_COUNT = 640;

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function evaluateFeatureHeight(
  sNorm: number,
  feature: TrackFeature,
  closed: boolean,
): { h: number; isWood: boolean } {
  const half = feature.lengthNorm * 0.5;
  let ds = sNorm - feature.sNorm;
  if (closed) {
    if (ds > 0.5) ds -= 1;
    if (ds < -0.5) ds += 1;
  }

  if (Math.abs(ds) > half) {
    return { h: 0, isWood: false };
  }

  const u = (ds + half) / feature.lengthNorm;

  switch (feature.type) {
    case 'tabletop': {
      const up = smoothstep(0.0, 0.28, u);
      const down = 1 - smoothstep(0.72, 1.0, u);
      const deckCrown = Math.sin(u * Math.PI) * 0.14;
      return { h: feature.height * (up * down + deckCrown * 0.3), isWood: false };
    }
    case 'stepup': {
      const up = smoothstep(0.0, 0.34, u);
      const down = 1 - smoothstep(0.68, 1.0, u);
      const lipBoost = Math.exp(-Math.pow((u - 0.33) / 0.08, 2)) * 0.22;
      return { h: feature.height * (up * down + lipBoost), isWood: false };
    }
    case 'whoops': {
      const env = Math.sin(u * Math.PI);
      const wave = Math.pow(Math.sin(u * Math.PI * 5), 2);
      return { h: feature.height * env * wave, isWood: false };
    }
    case 'drop': {
      const rampUp = smoothstep(0.0, 0.38, u);
      const sharpDrop = 1 - smoothstep(0.42, 0.58, u);
      const landing = (1 - smoothstep(0.58, 1.0, u)) * 0.35;
      return { h: feature.height * (rampUp * sharpDrop + landing * (u > 0.45 ? 1 : 0)), isWood: false };
    }
    case 'bridge': {
      const up = smoothstep(0.0, 0.22, u);
      const down = 1 - smoothstep(0.78, 1.0, u);
      const isWood = u > 0.14 && u < 0.86;
      return { h: feature.height * up * down, isWood };
    }
  }
}

function getControlPoints(trackId: TrackId): THREE.Vector3[] {
  if (trackId === 'redrock') {
    return [
      new THREE.Vector3(0, 2, 115),
      new THREE.Vector3(55, 3, 112),
      new THREE.Vector3(115, 7, 88),
      new THREE.Vector3(135, 11, 25),
      new THREE.Vector3(95, 8, -22),
      new THREE.Vector3(38, 6, -12),
      new THREE.Vector3(12, 12, -62),
      new THREE.Vector3(58, 16, -118),
      new THREE.Vector3(0, 14, -142),
      new THREE.Vector3(-76, 10, -122),
      new THREE.Vector3(-124, 6, -65),
      new THREE.Vector3(-82, 5, -8),
      new THREE.Vector3(-125, 8, 52),
      new THREE.Vector3(-92, 4, 104),
      new THREE.Vector3(-42, 2, 116),
    ];
  }
  if (trackId === 'pineridge') {
    // True summit-to-valley downhill MTB flow trail (66m down to 3.5m)
    return [
      new THREE.Vector3(-138, 68, -150),
      new THREE.Vector3(-96, 62, -134),
      new THREE.Vector3(-42, 56, -120),
      new THREE.Vector3(-94, 50, -80),
      new THREE.Vector3(-124, 44, -32),
      new THREE.Vector3(-54, 38, -12),
      new THREE.Vector3(24, 32, -34),
      new THREE.Vector3(76, 26, -8),
      new THREE.Vector3(36, 20, 42),
      new THREE.Vector3(-34, 15, 64),
      new THREE.Vector3(18, 11, 108),
      new THREE.Vector3(82, 7, 130),
      new THREE.Vector3(126, 4.2, 148),
      new THREE.Vector3(148, 3.5, 156),
    ];
  }
  if (trackId === 'hillclimb') {
    // Point-to-point steep MX uphill climb (4m base up to 78m summit)
    return [
      new THREE.Vector3(-144, 4, 152),
      new THREE.Vector3(-98, 10, 134),
      new THREE.Vector3(-42, 16, 118),
      new THREE.Vector3(-96, 23, 76),
      new THREE.Vector3(-126, 30, 26),
      new THREE.Vector3(-52, 37, 8),
      new THREE.Vector3(26, 44, 30),
      new THREE.Vector3(78, 51, 4),
      new THREE.Vector3(34, 57, -46),
      new THREE.Vector3(-34, 62, -68),
      new THREE.Vector3(20, 67, -110),
      new THREE.Vector3(84, 72, -132),
      new THREE.Vector3(126, 76, -146),
      new THREE.Vector3(148, 78, -148),
    ];
  }
  if (trackId === 'supercross') {
    // Closed stadium Supercross circuit with sweeping bowls and an infield S-section
    return [
      new THREE.Vector3(-45, 1.5, 74),
      new THREE.Vector3(45, 1.5, 74),
      new THREE.Vector3(108, 2.2, 60),
      new THREE.Vector3(124, 2.5, 14),
      new THREE.Vector3(108, 2.2, -48),
      new THREE.Vector3(52, 2.0, -72),
      new THREE.Vector3(8, 2.2, -32),
      new THREE.Vector3(-38, 2.0, -70),
      new THREE.Vector3(-98, 2.4, -56),
      new THREE.Vector3(-122, 2.6, -4),
      new THREE.Vector3(-104, 2.2, 56),
    ];
  }
  if (trackId === 'glacier') {
    return [
      new THREE.Vector3(-146, 82, -150),
      new THREE.Vector3(-92, 74, -132),
      new THREE.Vector3(-28, 66, -112),
      new THREE.Vector3(-96, 58, -68),
      new THREE.Vector3(-128, 50, -14),
      new THREE.Vector3(-46, 42, 10),
      new THREE.Vector3(34, 35, -20),
      new THREE.Vector3(92, 28, 12),
      new THREE.Vector3(44, 21, 62),
      new THREE.Vector3(-30, 15, 86),
      new THREE.Vector3(26, 10, 122),
      new THREE.Vector3(88, 6.5, 140),
      new THREE.Vector3(132, 4.5, 152),
      new THREE.Vector3(152, 4.0, 158),
    ];
  }
  if (trackId === 'snowpark') {
    return [
      new THREE.Vector3(142, 72, -148),
      new THREE.Vector3(86, 65, -128),
      new THREE.Vector3(20, 58, -106),
      new THREE.Vector3(82, 51, -60),
      new THREE.Vector3(114, 44, -8),
      new THREE.Vector3(34, 37, 14),
      new THREE.Vector3(-46, 31, -18),
      new THREE.Vector3(-98, 25, 16),
      new THREE.Vector3(-44, 19, 64),
      new THREE.Vector3(38, 14, 88),
      new THREE.Vector3(-22, 10, 124),
      new THREE.Vector3(-86, 7, 142),
      new THREE.Vector3(-130, 5.5, 152),
      new THREE.Vector3(-150, 5.0, 158),
    ];
  }
  if (trackId === 'frostbite') {
    return [
      new THREE.Vector3(-35, 2.5, 92),
      new THREE.Vector3(45, 2.8, 92),
      new THREE.Vector3(110, 4.5, 68),
      new THREE.Vector3(128, 7.5, 14),
      new THREE.Vector3(95, 9.5, -44),
      new THREE.Vector3(28, 11.5, -86),
      new THREE.Vector3(-42, 10.5, -106),
      new THREE.Vector3(-108, 7.5, -72),
      new THREE.Vector3(-124, 5.5, -12),
      new THREE.Vector3(-88, 3.8, 48),
      new THREE.Vector3(-74, 2.8, 82),
    ];
  }
  if (trackId === 'parkour') {
    return [
      new THREE.Vector3(0, 0, 56),
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0, -56),
    ];
  }
  // alpine: high-altitude summit-to-base downhill slopestyle run (76m down to 4.5m)
  return [
    new THREE.Vector3(138, 76, -148),
    new THREE.Vector3(92, 69, -134),
    new THREE.Vector3(32, 62, -118),
    new THREE.Vector3(92, 55, -70),
    new THREE.Vector3(118, 47, -18),
    new THREE.Vector3(44, 40, 2),
    new THREE.Vector3(-38, 34, -26),
    new THREE.Vector3(-90, 27, 4),
    new THREE.Vector3(-42, 21, 52),
    new THREE.Vector3(34, 16, 76),
    new THREE.Vector3(-24, 11, 116),
    new THREE.Vector3(-88, 7, 136),
    new THREE.Vector3(-126, 5.2, 150),
    new THREE.Vector3(-148, 4.5, 158),
  ];
}

export class CompiledTrack {
  public readonly config: TrackConfig;
  public readonly curve: THREE.CatmullRomCurve3;
  public readonly samples: TrackSample[] = [];
  public readonly totalLength: number;

  constructor(config: TrackConfig) {
    this.config = config;
    const pts = getControlPoints(config.id);
    this.curve = new THREE.CatmullRomCurve3(pts, config.closed, 'centripetal', 0.5);
    this.totalLength = this.curve.getLength();

    const rawPoints: THREE.Vector3[] = [];
    const rawTangents: THREE.Vector3[] = [];
    for (let i = 0; i < SAMPLE_COUNT; i++) {
      const s = config.closed ? i / SAMPLE_COUNT : i / (SAMPLE_COUNT - 1);
      rawPoints.push(this.curve.getPointAt(s));
      rawTangents.push(this.curve.getTangentAt(s).normalize());
    }

    const idxAt = (idx: number) =>
      config.closed
        ? ((idx % SAMPLE_COUNT) + SAMPLE_COUNT) % SAMPLE_COUNT
        : THREE.MathUtils.clamp(idx, 0, SAMPLE_COUNT - 1);

    const rawBanks: number[] = new Array(SAMPLE_COUNT).fill(0);
    for (let i = 0; i < SAMPLE_COUNT; i++) {
      const prev = rawTangents[idxAt(i - 4)];
      const next = rawTangents[idxAt(i + 4)];
      const crossY = prev.z * next.x - prev.x * next.z;
      rawBanks[i] = THREE.MathUtils.clamp(crossY * 2.6, -0.34, 0.34);
    }

    const smoothBanks: number[] = new Array(SAMPLE_COUNT).fill(0);
    for (let i = 0; i < SAMPLE_COUNT; i++) {
      let sum = 0;
      for (let k = -6; k <= 6; k++) {
        sum += rawBanks[idxAt(i + k)];
      }
      smoothBanks[i] = sum / 13;
    }

    for (let i = 0; i < SAMPLE_COUNT; i++) {
      const sNorm = config.closed ? i / SAMPLE_COUNT : i / (SAMPLE_COUNT - 1);
      const t = rawTangents[i];
      const right = new THREE.Vector3(-t.z, 0, t.x).normalize();

      let featH = 0;
      let isWood = false;
      for (const feat of config.features) {
        const res = evaluateFeatureHeight(sNorm, feat, config.closed);
        featH += res.h;
        if (res.isWood) isWood = true;
      }

      const pt = rawPoints[i].clone();
      pt.y += featH;

      this.samples.push({
        sNorm,
        point: pt,
        tangent: t,
        right,
        bankAngle: smoothBanks[i],
        featureHeight: featH,
        surfaceType: isWood ? 'wood' : 'dirt',
      });
    }
  }

  public getSampleAt(sNorm: number): TrackSample {
    const clamped = this.config.closed
      ? ((sNorm % 1) + 1) % 1
      : THREE.MathUtils.clamp(sNorm, 0, 0.9999);
    const maxIdx = this.config.closed ? SAMPLE_COUNT : SAMPLE_COUNT - 1;
    const fIdx = clamped * maxIdx;
    const i0 = Math.floor(fIdx);
    const i1 = this.config.closed ? (i0 + 1) % SAMPLE_COUNT : Math.min(SAMPLE_COUNT - 1, i0 + 1);
    const alpha = fIdx - i0;

    const a = this.samples[i0 % SAMPLE_COUNT];
    const b = this.samples[i1];

    return {
      sNorm: clamped,
      point: new THREE.Vector3().lerpVectors(a.point, b.point, alpha),
      tangent: new THREE.Vector3().lerpVectors(a.tangent, b.tangent, alpha).normalize(),
      right: new THREE.Vector3().lerpVectors(a.right, b.right, alpha).normalize(),
      bankAngle: THREE.MathUtils.lerp(a.bankAngle, b.bankAngle, alpha),
      featureHeight: THREE.MathUtils.lerp(a.featureHeight, b.featureHeight, alpha),
      surfaceType: alpha < 0.5 ? a.surfaceType : b.surfaceType,
    };
  }

  public findClosestSampleIndex(x: number, z: number, hintSNorm?: number): number {
    let bestIdx = 0;
    let bestDistSq = Infinity;

    if (hintSNorm !== undefined) {
      const clampedHint = this.config.closed
        ? ((hintSNorm % 1) + 1) % 1
        : THREE.MathUtils.clamp(hintSNorm, 0, 1);
      const centerIdx = Math.floor(clampedHint * (SAMPLE_COUNT - 1));
      const windowRadius = 48;
      for (let offset = -windowRadius; offset <= windowRadius; offset++) {
        const idx = this.config.closed
          ? (centerIdx + offset + SAMPLE_COUNT) % SAMPLE_COUNT
          : THREE.MathUtils.clamp(centerIdx + offset, 0, SAMPLE_COUNT - 1);
        const p = this.samples[idx].point;
        const dx = x - p.x;
        const dz = z - p.z;
        const dSq = dx * dx + dz * dz;
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          bestIdx = idx;
        }
      }
      if (bestDistSq < 1400) {
        return bestIdx;
      }
    }

    for (let i = 0; i < SAMPLE_COUNT; i += 4) {
      const p = this.samples[i].point;
      const dx = x - p.x;
      const dz = z - p.z;
      const dSq = dx * dx + dz * dz;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestIdx = i;
      }
    }
    const coarseIdx = bestIdx;
    for (let offset = -5; offset <= 5; offset++) {
      const idx = this.config.closed
        ? (coarseIdx + offset + SAMPLE_COUNT) % SAMPLE_COUNT
        : THREE.MathUtils.clamp(coarseIdx + offset, 0, SAMPLE_COUNT - 1);
      const p = this.samples[idx].point;
      const dx = x - p.x;
      const dz = z - p.z;
      const dSq = dx * dx + dz * dz;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestIdx = idx;
      }
    }
    return bestIdx;
  }

  public evaluateSurfaceHeight(
    x: number,
    z: number,
    hintSNorm?: number,
  ): {
    height: number;
    sNorm: number;
    lateral: number;
    onTrack: boolean;
    bankAngle: number;
    surfaceType: 'dirt' | 'wood' | 'rough';
    sample: TrackSample;
  } {
    if (this.config.isFreeroam) {
      let rampH = 0;
      for (let i = 0; i < PARKOUR_RAMPS.length; i++) {
        const h = evaluateParkourRampHeight(x, z, PARKOUR_RAMPS[i]);
        if (h > rampH) rampH = h;
      }
      // Concave perimeter berm around the square arena (starts at 78m, peaks at 94m)
      const maxAxis = Math.max(Math.abs(x), Math.abs(z));
      let bowlH = 0;
      if (maxAxis > 78) {
        const t = THREE.MathUtils.clamp((maxAxis - 78) / 16, 0, 1.35);
        bowlH = Math.pow(t, 1.7) * 5.2;
      }
      const height = Math.max(rampH, bowlH);
      const insideSquare = maxAxis <= PARKOUR_ARENA_HALF + 4;
      const surfaceType: 'dirt' | 'wood' | 'rough' =
        rampH > 0.14 ? 'wood' : insideSquare ? 'dirt' : 'rough';
      return {
        height,
        sNorm: 0.5,
        lateral: 0,
        onTrack: insideSquare,
        bankAngle: 0,
        surfaceType,
        sample: this.samples[0],
      };
    }

    const bestIdx = this.findClosestSampleIndex(x, z, hintSNorm);
    const prevIdx = this.config.closed
      ? (bestIdx - 1 + SAMPLE_COUNT) % SAMPLE_COUNT
      : Math.max(0, bestIdx - 1);
    const nextIdx = this.config.closed
      ? (bestIdx + 1) % SAMPLE_COUNT
      : Math.min(SAMPLE_COUNT - 1, bestIdx + 1);

    const sA = this.samples[prevIdx];
    const sB = this.samples[bestIdx];
    const sC = this.samples[nextIdx];

    const toPointX = x - sB.point.x;
    const toPointZ = z - sB.point.z;
    const segStepLen = this.totalLength / SAMPLE_COUNT;
    const along = toPointX * sB.tangent.x + toPointZ * sB.tangent.z;
    const subOffset = THREE.MathUtils.clamp(along / segStepLen, -1, 1);

    let interpSample: TrackSample;
    if (subOffset >= 0) {
      const alpha = subOffset;
      interpSample = {
        sNorm: this.config.closed
          ? (sB.sNorm + alpha / SAMPLE_COUNT) % 1
          : THREE.MathUtils.clamp(sB.sNorm + alpha / (SAMPLE_COUNT - 1), 0, 1),
        point: new THREE.Vector3().lerpVectors(sB.point, sC.point, alpha),
        tangent: new THREE.Vector3().lerpVectors(sB.tangent, sC.tangent, alpha).normalize(),
        right: new THREE.Vector3().lerpVectors(sB.right, sC.right, alpha).normalize(),
        bankAngle: THREE.MathUtils.lerp(sB.bankAngle, sC.bankAngle, alpha),
        featureHeight: THREE.MathUtils.lerp(sB.featureHeight, sC.featureHeight, alpha),
        surfaceType: alpha < 0.5 ? sB.surfaceType : sC.surfaceType,
      };
    } else {
      const alpha = -subOffset;
      interpSample = {
        sNorm: this.config.closed
          ? (sB.sNorm - alpha / SAMPLE_COUNT + 1) % 1
          : THREE.MathUtils.clamp(sB.sNorm - alpha / (SAMPLE_COUNT - 1), 0, 1),
        point: new THREE.Vector3().lerpVectors(sB.point, sA.point, alpha),
        tangent: new THREE.Vector3().lerpVectors(sB.tangent, sA.tangent, alpha).normalize(),
        right: new THREE.Vector3().lerpVectors(sB.right, sA.right, alpha).normalize(),
        bankAngle: THREE.MathUtils.lerp(sB.bankAngle, sA.bankAngle, alpha),
        featureHeight: THREE.MathUtils.lerp(sB.featureHeight, sA.featureHeight, alpha),
        surfaceType: alpha < 0.5 ? sB.surfaceType : sA.surfaceType,
      };
    }

    const dx = x - interpSample.point.x;
    const dz = z - interpSample.point.z;
    const lateral = dx * interpSample.right.x + dz * interpSample.right.z;

    const halfW = this.config.trackWidth * 0.5;
    const absLat = Math.abs(lateral);

    const bankSlope = interpSample.bankAngle;
    const bankLift = lateral * bankSlope * 1.15;
    const edgeRatio = THREE.MathUtils.clamp(absLat / halfW, 0, 1.3);
    const bermLip =
      Math.abs(bankSlope) > 0.06 && Math.sign(lateral) === Math.sign(bankSlope)
        ? Math.pow(Math.min(1, edgeRatio), 2) * Math.abs(bankSlope) * 2.4
        : 0;

    const trackSurfaceY = interpSample.point.y + bankLift + bermLip;

    const rollingNoise =
      Math.sin(x * 0.025) * Math.cos(z * 0.025) * 3.8 +
      Math.sin(x * 0.06 + 1.2) * Math.sin(z * 0.055) * 1.8 +
      Math.cos((x + z) * 0.014) * 4.2;

    const radialDist = Math.hypot(x, z);
    const perimeterRise = radialDist > 195 ? Math.pow((radialDist - 195) * 0.09, 1.55) * 2.2 : 0;

    let naturalTerrainY: number;
    if (this.config.isDownhill || this.config.isUphill) {
      // Follow the mountainside slope anchored to the trail elevation at this point
      const trailBaseY = interpSample.point.y - interpSample.featureHeight;
      const sideRidge = Math.max(0, absLat - halfW - 4) * 0.14;
      naturalTerrainY = trailBaseY + rollingNoise * 0.55 + sideRidge + perimeterRise;
    } else if (this.config.id === 'supercross') {
      // Flat stadium arena floor inside, raised stadium bowl rim outside
      const arenaEdge = Math.max(Math.abs(x) / 138, Math.abs(z) / 92);
      const bowlRim = arenaEdge > 1 ? Math.pow((arenaEdge - 1) * 2.2, 1.4) * 6.5 : 0;
      naturalTerrainY = 1.1 + bowlRim + perimeterRise;
    } else {
      const biomeBase =
        this.config.biome === 'canyon'
          ? 4.0 + rollingNoise * 0.85
          : this.config.biome === 'forest'
            ? 7.5 + rollingNoise * 1.15
            : 11.0 + rollingNoise * 1.35;
      naturalTerrainY = biomeBase + perimeterRise;
    }

    const blend = smoothstep(halfW * 0.92, halfW + 15.5, absLat);
    const height = THREE.MathUtils.lerp(trackSurfaceY, naturalTerrainY, blend);

    const onTrack = absLat <= halfW * 1.08;
    const surfaceType: 'dirt' | 'wood' | 'rough' = !onTrack
      ? 'rough'
      : interpSample.surfaceType;

    return {
      height,
      sNorm: interpSample.sNorm,
      lateral,
      onTrack,
      bankAngle: bankSlope,
      surfaceType,
      sample: interpSample,
    };
  }

  public queryGround(x: number, z: number, hintSNorm?: number): GroundQueryResult {
    const center = this.evaluateSurfaceHeight(x, z, hintSNorm);
    const eps = 0.65;
    const hR = this.evaluateSurfaceHeight(x + eps, z, center.sNorm).height;
    const hL = this.evaluateSurfaceHeight(x - eps, z, center.sNorm).height;
    const hF = this.evaluateSurfaceHeight(x, z + eps, center.sNorm).height;
    const hB = this.evaluateSurfaceHeight(x, z - eps, center.sNorm).height;

    const normal = new THREE.Vector3(hL - hR, 2 * eps, hB - hF).normalize();

    return {
      height: center.height,
      normal,
      sNorm: center.sNorm,
      lateral: center.lateral,
      onTrack: center.onTrack,
      bankAngle: center.bankAngle,
      surfaceType: center.surfaceType,
      trackForward: center.sample.tangent,
      trackCenter: center.sample.point,
    };
  }
}
