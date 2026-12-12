import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { DirtAudioEngine } from './audio';
import { buildBikeAndRider, buildStartGantry, type BikeRig } from './models';
import {
  createContactShadowTexture,
  createDirtTrackTexture,
  createStartBannerTexture,
  createTerrainTexture,
  createWoodPlankTexture,
} from './textures';
import { CompiledTrack, PARKOUR_ARENA_HALF, TRACK_CONFIGS } from './tracks';
import {
  BIKE_SPECS,
  type ActiveTrick,
  type BikeSpec,
  type CameraMode,
  type ControlInputState,
  type GamePhase,
  type HudState,
  type TrackId,
} from './types';

// Pre-allocated math helpers (zero GC inside render loop)
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _camTargetPos = new THREE.Vector3();
const _camLookTarget = new THREE.Vector3();
const _dummy = new THREE.Object3D();
const _color = new THREE.Color();
const _qSlope = new THREE.Quaternion();
const _qYaw = new THREE.Quaternion();
const _qArmTrick = new THREE.Quaternion();
const _eulArmTrick = new THREE.Euler();
const _mRot = new THREE.Matrix4();

interface Particle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  size: number;
  color: THREE.Color;
}

interface AiRacer {
  rig: BikeRig;
  spec: BikeSpec;
  sNorm: number;
  lap: number;
  lateralOffset: number;
  targetLateral: number;
  speed: number;
  baseSpeedFactor: number;
  y: number;
  vy: number;
  airborne: boolean;
  wheelAngle: number;
  pitch: number;
  roll: number;
  progressTotal: number;
}

export interface EngineCallbacks {
  onHudUpdate: (hud: HudState) => void;
  onRaceFinish: (summary: {
    raceTimeMs: number;
    bestLapMs: number | null;
    score: number;
    position: number;
    trackId: TrackId;
    bikeId: string;
  }) => void;
  onContextLost: (lost: boolean) => void;
}

export class DirtGameEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private audio = new DirtAudioEngine();

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;

  private track: CompiledTrack;
  private bikeSpec: BikeSpec;
  private cameraMode: CameraMode = 'chase';
  private phase: GamePhase = 'menu';

  private worldGroup = new THREE.Group();
  private disposables: Array<{ dispose: () => void }> = [];
  private contactShadowTex: THREE.CanvasTexture;

  private playerRig!: BikeRig;
  private aiRacers: AiRacer[] = [];

  // Particle system
  private particleMesh!: THREE.InstancedMesh;
  private particles: Particle[] = [];
  private particleCursor = 0;

  // Player physics state
  private px = 0;
  private py = 0;
  private pz = 0;
  private vy = 0;
  private speed = 0;
  private yaw = 0;
  private pitch = 0;
  private roll = 0;
  private airSpinYaw = 0;
  private airWhipRoll = 0;
  private steerAngle = 0;
  private wheelAngle = 0;
  private airborne = false;
  private airtime = 0;
  private suspComp = 0;
  private preloadCharge = 0;
  private wasPumpHeld = false;
  private flowBoost = 35;
  private boostTimer = 0;
  private wheelieActive = false;
  private trickExtProgress = 0;
  private trickStyle: 'none' | 'nohander' | 'nacnac' = 'none';

  // Trick tracking during jump
  private airFlipAccum = 0;
  private airSpinAccum = 0;
  private airWhipMax = 0;
  private airDidNoHander = false;
  private airDidNacNac = false;
  private currentTrick: ActiveTrick | null = null;
  private recentCallout: { text: string; points: number; tone: 'gold' | 'emerald' | 'red'; timer: number } | null = null;

  // Race progress
  private sNorm = 0;
  private prevSNorm = 0;
  private lap = 1;
  private maxProgressTotal = 0;
  private raceTimeMs = 0;
  private lapTimeMs = 0;
  private bestLapMs: number | null = null;
  private score = 0;
  private comboCount = 0;
  private countdownTimer = 0;
  private lastCountdownBeep = -1;
  private crashTimer = 0;
  private wrongWay = false;
  private offTrack = false;
  private offTrackTimer = 0;
  private lastOnTrackSNorm = 0;
  private lastOnTrackLateral = 0;
  private orbitAngle = 0.6;

  // Input state
  private input: ControlInputState = {
    throttle: false,
    brake: false,
    left: false,
    right: false,
    trickFrontflip: false,
    trickBackflip: false,
    trickWhipLeft: false,
    trickWhipRight: false,
    pump: false,
    whip: false,
    boost: false,
  };
  private keyMap = new Set<string>();

  // Loop & timing
  private clock = new THREE.Clock();
  private frameId = 0;
  private disposed = false;
  private hudEmitAccum = 0;
  private sunLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private skyMat!: THREE.ShaderMaterial;

  constructor(
    container: HTMLElement,
    initialTrackId: TrackId,
    initialBikeId: string,
    callbacks: EngineCallbacks,
  ) {
    this.container = container;
    this.callbacks = callbacks;

    this.isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = envTex;
    this.disposables.push(envTex);
    pmrem.dispose();

    const aspect = (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(64, aspect, 0.15, 650);

    this.contactShadowTex = createContactShadowTexture();

    this.setupLighting();
    this.setupSkyDome();
    this.setupParticles();
    this.scene.add(this.worldGroup);

    const trackCfg = TRACK_CONFIGS.find((t) => t.id === initialTrackId) ?? TRACK_CONFIGS[0];
    this.track = new CompiledTrack(trackCfg);
    this.bikeSpec = BIKE_SPECS.find((b) => b.id === initialBikeId) ?? BIKE_SPECS[0];

    this.buildWorld();
    this.spawnVehicles();
    this.resetPlayerToStart();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.clock.start();
    this.tick();
  }

  private setupLighting(): void {
    this.hemiLight = new THREE.HemisphereLight(0xa8d5f2, 0x6b3a24, 0.72);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffe7c2, 2.2);
    this.sunLight.position.set(80, 120, 60);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.width = 2048;
    this.sunLight.shadow.mapSize.height = 2048;
    const d = 55;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 280;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.03;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // Subtle cool rim fill from opposite horizon
    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.45);
    rimLight.position.set(-70, 45, -80);
    this.scene.add(rimLight);
  }

  private setupSkyDome(): void {
    const skyGeo = new THREE.SphereGeometry(520, 24, 16);
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        topColor: { value: new THREE.Color('#1e3a5f') },
        horizonColor: { value: new THREE.Color('#ea955e') },
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 horizonColor;
        varying vec3 vWorldPos;
        void main() {
          float h = normalize(vWorldPos).y;
          float t = pow(clamp(h, 0.0, 1.0), 0.55);
          gl_FragColor = vec4(mix(horizonColor, topColor, t), 1.0);
        }
      `,
    });
    const sky = new THREE.Mesh(skyGeo, this.skyMat);
    this.scene.add(sky);
    this.disposables.push(skyGeo, this.skyMat);
  }

  private setupParticles(): void {
    const count = 180;
    const geo = new THREE.DodecahedronGeometry(0.18, 0);
    const mat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.95,
      metalness: 0,
    });
    this.particleMesh = new THREE.InstancedMesh(geo, mat, count);
    this.particleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.particleMesh.frustumCulled = false;

    for (let i = 0; i < count; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: -100,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 0.5,
        size: 1,
        color: new THREE.Color(0x9c4125),
      });
      _dummy.position.set(0, -100, 0);
      _dummy.scale.setScalar(0.001);
      _dummy.updateMatrix();
      this.particleMesh.setMatrixAt(i, _dummy.matrix);
      this.particleMesh.setColorAt(i, new THREE.Color(0x9c4125));
    }
    this.particleMesh.instanceMatrix.needsUpdate = true;
    if (this.particleMesh.instanceColor) this.particleMesh.instanceColor.needsUpdate = true;

    this.scene.add(this.particleMesh);
    this.disposables.push(geo, mat);
  }

  private clearWorld(): void {
    while (this.worldGroup.children.length > 0) {
      const child = this.worldGroup.children[0];
      this.worldGroup.remove(child);
      child.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry.dispose();
          if (Array.isArray(m.material)) {
            m.material.forEach((mat) => mat.dispose());
          } else {
            m.material.dispose();
          }
        }
      });
    }
  }

  private buildWorld(): void {
    this.clearWorld();

    const cfg = this.track.config;
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();

    // Update atmosphere & lighting
    this.scene.background = new THREE.Color(cfg.fogColor);
    this.scene.fog = new THREE.FogExp2(cfg.fogColor, cfg.fogDensity);
    this.skyMat.uniforms.topColor.value.set(cfg.skyTop);
    this.skyMat.uniforms.horizonColor.value.set(cfg.skyHorizon);
    this.sunLight.color.set(cfg.sunColor);
    this.sunLight.intensity = cfg.sunIntensity;
    this.hemiLight.color.set(cfg.hemiSky);
    this.hemiLight.groundColor.set(cfg.hemiGround);

    if (cfg.isFreeroam) {
      // 1a. Outer scenic grass skirt extending to horizon
      const skirtGeo = new THREE.PlaneGeometry(480, 480, 12, 12);
      skirtGeo.rotateX(-Math.PI / 2);
      const skirtMat = new THREE.MeshStandardMaterial({
        color: cfg.terrainColor,
        roughness: 0.95,
        metalness: 0.02,
      });
      const skirtMesh = new THREE.Mesh(skirtGeo, skirtMat);
      skirtMesh.position.y = -0.18;
      skirtMesh.receiveShadow = true;
      this.worldGroup.add(skirtMesh);

      // 1b. High-resolution Square Parkour Arena (204x204m, 164x164 segs)
      const arenaSize = 204;
      const arenaSegs = 164;
      const arenaGeo = new THREE.PlaneGeometry(arenaSize, arenaSize, arenaSegs, arenaSegs);
      arenaGeo.rotateX(-Math.PI / 2);

      const posAttr = arenaGeo.attributes.position;
      const colors = new Float32Array(posAttr.count * 3);
      const floorCol = new THREE.Color('#47413c');
      const gridCol = new THREE.Color('#5c534b');
      const rampBaseCol = new THREE.Color('#b86b28');
      const rampLipCol = new THREE.Color('#f59e0b');
      const bermCol = new THREE.Color('#70442c');

      for (let i = 0; i < posAttr.count; i++) {
        const x = posAttr.getX(i);
        const z = posAttr.getZ(i);
        const info = this.track.evaluateSurfaceHeight(x, z);
        posAttr.setY(i, info.height);

        const maxAxis = Math.max(Math.abs(x), Math.abs(z));
        if (info.surfaceType === 'wood') {
          const hNorm = THREE.MathUtils.clamp(info.height / 3.8, 0, 1);
          _color.copy(rampBaseCol).lerp(rampLipCol, hNorm);
        } else if (maxAxis > 78) {
          _color.copy(bermCol);
        } else {
          const onGrid = Math.abs((x + 128) % 16) < 0.85 || Math.abs((z + 128) % 16) < 0.85;
          _color.copy(onGrid ? gridCol : floorCol);
        }
        colors[i * 3] = _color.r;
        colors[i * 3 + 1] = _color.g;
        colors[i * 3 + 2] = _color.b;
      }
      arenaGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      arenaGeo.computeVertexNormals();

      const arenaTex = createTerrainTexture('#ffffff', '#e7e5e4', maxAniso);
      const arenaMat = new THREE.MeshStandardMaterial({
        map: arenaTex,
        vertexColors: true,
        roughness: 0.88,
        metalness: 0.04,
      });
      const arenaMesh = new THREE.Mesh(arenaGeo, arenaMat);
      arenaMesh.receiveShadow = true;
      this.worldGroup.add(arenaMesh);

      // 1c. Square Perimeter Guard Posts around the Parkour Arena
      const postPositions: Array<{ x: number; y: number; z: number }> = [];
      const edge = PARKOUR_ARENA_HALF + 3;
      for (let p = -edge; p <= edge; p += 12) {
        const coords: Array<[number, number]> = [
          [p, -edge],
          [p, edge],
          [-edge, p],
          [edge, p],
        ];
        for (const [px, pz] of coords) {
          const py = this.track.evaluateSurfaceHeight(px, pz).height;
          postPositions.push({ x: px, y: py, z: pz });
        }
      }
      const postGeo = new THREE.CylinderGeometry(0.14, 0.14, 1.5, 8);
      postGeo.translate(0, 0.75, 0);
      const postMat = new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        roughness: 0.35,
        metalness: 0.25,
      });
      const postMesh = new THREE.InstancedMesh(postGeo, postMat, postPositions.length);
      postMesh.castShadow = true;
      for (let i = 0; i < postPositions.length; i++) {
        const pt = postPositions[i];
        _dummy.position.set(pt.x, pt.y, pt.z);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        postMesh.setMatrixAt(i, _dummy.matrix);
      }
      postMesh.instanceMatrix.needsUpdate = true;
      postMesh.computeBoundingSphere();
      this.worldGroup.add(postMesh);

      // Scenic outer trees/boulders only outside the square park
      this.buildBiomeScenery(cfg.biome);
      return;
    }

    // 1. Sculpted Off-Track Terrain Mesh (480x480m)
    const terrainSize = 480;
    const terrainSegs = 148;
    const terrainGeo = new THREE.PlaneGeometry(terrainSize, terrainSize, terrainSegs, terrainSegs);
    terrainGeo.rotateX(-Math.PI / 2);

    const posAttr = terrainGeo.attributes.position;
    const colors = new Float32Array(posAttr.count * 3);
    const baseCol = new THREE.Color(cfg.terrainColor);
    const ridgeCol = new THREE.Color(cfg.terrainRidgeColor);
    const dirtCol = new THREE.Color(cfg.dirtAccent);

    for (let i = 0; i < posAttr.count; i++) {
      const x = posAttr.getX(i);
      const z = posAttr.getZ(i);
      const info = this.track.evaluateSurfaceHeight(x, z);
      const subOffset = info.onTrack ? -0.06 : 0;
      posAttr.setY(i, info.height + subOffset);

      if (info.onTrack) {
        _color.copy(dirtCol);
      } else {
        const elevFactor = THREE.MathUtils.clamp((info.height - 6) / 36, 0, 1);
        _color.copy(baseCol).lerp(ridgeCol, elevFactor);
      }
      colors[i * 3] = _color.r;
      colors[i * 3 + 1] = _color.g;
      colors[i * 3 + 2] = _color.b;
    }
    terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    terrainGeo.computeVertexNormals();

    const terrainTex = createTerrainTexture(cfg.terrainColor, cfg.terrainRidgeColor, maxAniso);
    const terrainMat = new THREE.MeshStandardMaterial({
      map: terrainTex,
      vertexColors: true,
      roughness: 0.94,
      metalness: 0.02,
    });
    const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
    terrainMesh.receiveShadow = true;
    this.worldGroup.add(terrainMesh);

    // 2. High-Resolution Track Ribbon Mesh (follows spline + berm banking + jump profiles)
    const samples = this.track.samples;
    const nSamples = samples.length;
    const crossSegs = 8;
    const ribbonVerts: number[] = [];
    const ribbonUvs: number[] = [];
    const ribbonIndices: number[] = [];
    const halfW = cfg.trackWidth * 0.56;
    const rowCount = cfg.closed ? nSamples : nSamples - 1;

    for (let i = 0; i <= rowCount; i++) {
      const s = samples[cfg.closed ? i % nSamples : Math.min(i, nSamples - 1)];
      const vCoord = (i / nSamples) * 34;

      for (let j = 0; j <= crossSegs; j++) {
        const u = j / crossSegs;
        const lateral = (u - 0.5) * 2 * halfW;
        const wx = s.point.x + s.right.x * lateral;
        const wz = s.point.z + s.right.z * lateral;
        const evalRes = this.track.evaluateSurfaceHeight(wx, wz, s.sNorm);
        ribbonVerts.push(wx, evalRes.height + 0.03, wz);
        ribbonUvs.push(u, vCoord);
      }
    }

    const rowStride = crossSegs + 1;
    for (let i = 0; i < rowCount; i++) {
      for (let j = 0; j < crossSegs; j++) {
        const a = i * rowStride + j;
        const b = a + 1;
        const c = (i + 1) * rowStride + j;
        const d = c + 1;
        ribbonIndices.push(a, c, b);
        ribbonIndices.push(b, c, d);
      }
    }

    const ribbonGeo = new THREE.BufferGeometry();
    ribbonGeo.setAttribute('position', new THREE.Float32BufferAttribute(ribbonVerts, 3));
    ribbonGeo.setAttribute('uv', new THREE.Float32BufferAttribute(ribbonUvs, 2));
    ribbonGeo.setIndex(ribbonIndices);
    ribbonGeo.computeVertexNormals();

    const dirtTex = createDirtTrackTexture(cfg.dirtColor, cfg.dirtAccent, maxAniso);
    const ribbonMat = new THREE.MeshStandardMaterial({
      map: dirtTex,
      roughness: 0.88,
      metalness: 0.03,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const ribbonMesh = new THREE.Mesh(ribbonGeo, ribbonMat);
    ribbonMesh.receiveShadow = true;
    this.worldGroup.add(ribbonMesh);

    // 3. North Shore Timber Bridge Decks (for bridge features)
    const woodTex = createWoodPlankTexture(maxAniso);
    const woodMat = new THREE.MeshStandardMaterial({
      map: woodTex,
      roughness: 0.82,
      metalness: 0.04,
    });
    for (const feat of cfg.features) {
      if (feat.type !== 'bridge') continue;
      const steps = 18;
      for (let k = 0; k < steps; k++) {
        const u = (k + 0.5) / steps;
        const s = (feat.sNorm - feat.lengthNorm * 0.38 + u * feat.lengthNorm * 0.76 + 1) % 1;
        const sample = this.track.getSampleAt(s);
        const deckGeo = new THREE.BoxGeometry(cfg.trackWidth * 0.68, 0.22, 2.2);
        const deck = new THREE.Mesh(deckGeo, woodMat);
        deck.position.copy(sample.point).addScaledVector(_up, 0.06);
        deck.lookAt(
          sample.point.x + sample.tangent.x,
          sample.point.y + sample.tangent.y + 0.06,
          sample.point.z + sample.tangent.z,
        );
        deck.castShadow = true;
        deck.receiveShadow = true;
        this.worldGroup.add(deck);
      }
    }

    // 4. Start / Finish Gantry
    const startSample = this.track.getSampleAt(cfg.closed ? 0 : 0.018);
    const bannerTex = createStartBannerTexture(cfg.closed ? cfg.name : `${cfg.name} Start`, maxAniso);
    const gantry = buildStartGantry(cfg.trackWidth, bannerTex);
    gantry.position.copy(startSample.point);
    gantry.lookAt(
      startSample.point.x + startSample.tangent.x,
      startSample.point.y,
      startSample.point.z + startSample.tangent.z,
    );
    this.worldGroup.add(gantry);

    if (!cfg.closed) {
      const finishSample = this.track.getSampleAt(0.96);
      const finishBannerTex = createStartBannerTexture('Finish', maxAniso);
      const finishGantry = buildStartGantry(cfg.trackWidth, finishBannerTex);
      finishGantry.position.copy(finishSample.point);
      finishGantry.lookAt(
        finishSample.point.x + finishSample.tangent.x,
        finishSample.point.y,
        finishSample.point.z + finishSample.tangent.z,
      );
      this.worldGroup.add(finishGantry);
    }

    // 5. Trackside Corner Stakes / Hay Bales (InstancedMesh)
    const stakePositions: Array<{ pos: THREE.Vector3; rotY: number; isCorner: boolean }> = [];
    for (let i = 0; i < nSamples; i += 9) {
      const s = samples[i];
      const isCorner = Math.abs(s.bankAngle) > 0.08;
      if (!isCorner && i % 27 !== 0) continue;

      const side = isCorner ? -Math.sign(s.bankAngle) : (i % 2 === 0 ? 1 : -1);
      const lat = side * (halfW + 0.85);
      const wx = s.point.x + s.right.x * lat;
      const wz = s.point.z + s.right.z * lat;
      const wy = this.track.evaluateSurfaceHeight(wx, wz, s.sNorm).height;
      stakePositions.push({
        pos: new THREE.Vector3(wx, wy, wz),
        rotY: Math.atan2(s.tangent.x, s.tangent.z),
        isCorner,
      });
    }

    if (stakePositions.length > 0) {
      const stakeGeo = new THREE.CylinderGeometry(0.08, 0.08, 1.35, 8);
      stakeGeo.translate(0, 0.675, 0);
      const stakeMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.4,
        metalness: 0.1,
      });
      const stakeMesh = new THREE.InstancedMesh(stakeGeo, stakeMat, stakePositions.length);
      stakeMesh.castShadow = true;

      for (let i = 0; i < stakePositions.length; i++) {
        const sp = stakePositions[i];
        _dummy.position.copy(sp.pos);
        _dummy.rotation.set(0, sp.rotY, 0);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        stakeMesh.setMatrixAt(i, _dummy.matrix);
        const gateColor =
          cfg.biome === 'snow'
            ? sp.isCorner
              ? 0x06b6d4
              : 0xf43f5e
            : sp.isCorner
              ? 0xf59e0b
              : 0xef4444;
        stakeMesh.setColorAt(i, _color.set(gateColor));
      }
      stakeMesh.instanceMatrix.needsUpdate = true;
      if (stakeMesh.instanceColor) stakeMesh.instanceColor.needsUpdate = true;
      stakeMesh.computeBoundingSphere();
      this.worldGroup.add(stakeMesh);
    }

    // 6. Supercross Stadium Light Towers (when on supercross)
    if (cfg.id === 'supercross') {
      const towerCoords: Array<[number, number]> = [
        [-144, -96],
        [0, -104],
        [144, -96],
        [148, 0],
        [144, 96],
        [0, 104],
        [-144, 96],
        [-148, 0],
      ];
      const poleGeo = new THREE.CylinderGeometry(0.45, 0.7, 26, 8);
      poleGeo.translate(0, 13, 0);
      const poleMat = new THREE.MeshStandardMaterial({
        color: 0x3f3f46,
        roughness: 0.5,
        metalness: 0.7,
      });
      const headGeo = new THREE.BoxGeometry(7.5, 2.2, 1.4);
      const headMat = new THREE.MeshStandardMaterial({
        color: 0xfff7ed,
        emissive: 0xffd599,
        emissiveIntensity: 1.5,
        roughness: 0.2,
      });
      const poleMesh = new THREE.InstancedMesh(poleGeo, poleMat, towerCoords.length);
      const headMesh = new THREE.InstancedMesh(headGeo, headMat, towerCoords.length);
      for (let i = 0; i < towerCoords.length; i++) {
        const [tx, tz] = towerCoords[i];
        const ty = this.track.evaluateSurfaceHeight(tx, tz).height;
        const lookYaw = Math.atan2(-tx, -tz);
        _dummy.position.set(tx, ty, tz);
        _dummy.rotation.set(0, lookYaw, 0);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        poleMesh.setMatrixAt(i, _dummy.matrix);

        _dummy.position.set(tx, ty + 25.5, tz);
        _dummy.rotation.set(0.32, lookYaw, 0);
        _dummy.updateMatrix();
        headMesh.setMatrixAt(i, _dummy.matrix);
      }
      poleMesh.instanceMatrix.needsUpdate = true;
      headMesh.instanceMatrix.needsUpdate = true;
      this.worldGroup.add(poleMesh, headMesh);
    }

    // 7. Biome Foliage & Boulders (InstancedMesh)
    this.buildBiomeScenery(cfg.biome);
  }

  private buildBiomeScenery(biome: 'canyon' | 'forest' | 'alpine' | 'snow'): void {
    const rockPositions: Array<{ x: number; y: number; z: number; scale: number; rot: number }> = [];
    const treePositions: Array<{ x: number; y: number; z: number; scale: number; rot: number }> = [];

    let seed = biome === 'canyon' ? 913 : biome === 'forest' ? 407 : biome === 'snow' ? 619 : 733;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    const totalCandidates = 520;
    for (let i = 0; i < totalCandidates; i++) {
      const angle = rand() * Math.PI * 2;
      const radius = 16 + rand() * 208;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      if (this.track.config.isFreeroam) {
        if (Math.max(Math.abs(x), Math.abs(z)) <= PARKOUR_ARENA_HALF + 14) continue;
      } else if (this.track.config.id === 'supercross') {
        if (Math.abs(x) < 146 && Math.abs(z) < 100) continue;
      } else {
        const info = this.track.evaluateSurfaceHeight(x, z);
        const safeDist = this.track.config.trackWidth * 0.72 + 4.5;
        if (Math.abs(info.lateral) < safeDist) continue;
      }
      const info = this.track.evaluateSurfaceHeight(x, z);

      if (biome === 'canyon') {
        if (rand() > 0.35) {
          rockPositions.push({ x, y: info.height - 0.3, z, scale: 1.2 + rand() * 3.8, rot: rand() * Math.PI * 2 });
        } else {
          treePositions.push({ x, y: info.height - 0.1, z, scale: 0.8 + rand() * 0.7, rot: rand() * Math.PI * 2 });
        }
      } else if (biome === 'forest') {
        if (rand() > 0.18) {
          treePositions.push({ x, y: info.height - 0.2, z, scale: 0.85 + rand() * 0.9, rot: rand() * Math.PI * 2 });
        } else {
          rockPositions.push({ x, y: info.height - 0.25, z, scale: 0.9 + rand() * 2.2, rot: rand() * Math.PI * 2 });
        }
      } else if (biome === 'snow') {
        if (rand() > 0.3) {
          treePositions.push({ x, y: info.height - 0.2, z, scale: 0.85 + rand() * 0.85, rot: rand() * Math.PI * 2 });
        } else {
          rockPositions.push({ x, y: info.height - 0.3, z, scale: 1.3 + rand() * 3.2, rot: rand() * Math.PI * 2 });
        }
      } else {
        if (rand() > 0.45) {
          treePositions.push({ x, y: info.height - 0.2, z, scale: 0.7 + rand() * 0.75, rot: rand() * Math.PI * 2 });
        } else {
          rockPositions.push({ x, y: info.height - 0.3, z, scale: 1.4 + rand() * 3.5, rot: rand() * Math.PI * 2 });
        }
      }
    }

    // Boulders
    if (rockPositions.length > 0) {
      const rockGeo = new THREE.DodecahedronGeometry(1.1, 1);
      const rockMat = new THREE.MeshStandardMaterial({
        color: biome === 'canyon' ? 0x994a2d : biome === 'snow' ? 0x94a3b8 : 0x6b7280,
        roughness: 0.9,
        metalness: 0.04,
      });
      const rockMesh = new THREE.InstancedMesh(rockGeo, rockMat, rockPositions.length);
      rockMesh.castShadow = true;
      rockMesh.receiveShadow = true;
      for (let i = 0; i < rockPositions.length; i++) {
        const r = rockPositions[i];
        _dummy.position.set(r.x, r.y, r.z);
        _dummy.rotation.set(r.rot * 0.3, r.rot, 0);
        _dummy.scale.set(r.scale, r.scale * 0.72, r.scale * 0.9);
        _dummy.updateMatrix();
        rockMesh.setMatrixAt(i, _dummy.matrix);
        const shade = 0.82 + (i % 7) * 0.05;
        rockMesh.setColorAt(i, _color.setRGB(shade, shade, shade));
      }
      rockMesh.instanceMatrix.needsUpdate = true;
      if (rockMesh.instanceColor) rockMesh.instanceColor.needsUpdate = true;
      rockMesh.computeBoundingSphere();
      this.worldGroup.add(rockMesh);
    }

    // Trees or Cacti
    if (treePositions.length > 0) {
      if (biome === 'canyon') {
        const cactusGeo = new THREE.CapsuleGeometry(0.32, 3.2, 4, 8);
        cactusGeo.translate(0, 1.8, 0);
        const cactusMat = new THREE.MeshStandardMaterial({
          color: 0x3f6b34,
          roughness: 0.85,
          metalness: 0.02,
        });
        const mesh = new THREE.InstancedMesh(cactusGeo, cactusMat, treePositions.length);
        mesh.castShadow = true;
        for (let i = 0; i < treePositions.length; i++) {
          const t = treePositions[i];
          _dummy.position.set(t.x, t.y, t.z);
          _dummy.rotation.set(0, t.rot, 0);
          _dummy.scale.setScalar(t.scale);
          _dummy.updateMatrix();
          mesh.setMatrixAt(i, _dummy.matrix);
        }
        mesh.instanceMatrix.needsUpdate = true;
        mesh.computeBoundingSphere();
        this.worldGroup.add(mesh);
      } else {
        // Multi-part pine trees (trunk InstancedMesh + canopy InstancedMesh)
        const trunkGeo = new THREE.CylinderGeometry(0.22, 0.34, 3.0, 6);
        trunkGeo.translate(0, 1.5, 0);
        const trunkMat = new THREE.MeshStandardMaterial({
          color: 0x4b3321,
          roughness: 0.92,
          metalness: 0.02,
        });
        const trunkMesh = new THREE.InstancedMesh(trunkGeo, trunkMat, treePositions.length);
        trunkMesh.castShadow = true;

        const crownGeo = new THREE.ConeGeometry(2.15, 7.6, 7);
        crownGeo.translate(0, 5.8, 0);
        const crownMat = new THREE.MeshStandardMaterial({
          color: biome === 'forest' ? 0x264a22 : biome === 'snow' ? 0x3b6e5c : 0x2d4f33,
          roughness: 0.88,
          metalness: 0.02,
        });
        const crownMesh = new THREE.InstancedMesh(crownGeo, crownMat, treePositions.length);
        crownMesh.castShadow = true;

        for (let i = 0; i < treePositions.length; i++) {
          const t = treePositions[i];
          _dummy.position.set(t.x, t.y, t.z);
          _dummy.rotation.set(0, t.rot, 0);
          _dummy.scale.setScalar(t.scale);
          _dummy.updateMatrix();
          trunkMesh.setMatrixAt(i, _dummy.matrix);
          crownMesh.setMatrixAt(i, _dummy.matrix);
          const tint = 0.84 + (i % 5) * 0.08;
          crownMesh.setColorAt(i, _color.setRGB(tint, tint, tint));
        }
        trunkMesh.instanceMatrix.needsUpdate = true;
        crownMesh.instanceMatrix.needsUpdate = true;
        if (crownMesh.instanceColor) crownMesh.instanceColor.needsUpdate = true;
        trunkMesh.computeBoundingSphere();
        crownMesh.computeBoundingSphere();
        this.worldGroup.add(trunkMesh);
        this.worldGroup.add(crownMesh);
      }
    }
  }

  private spawnVehicles(): void {
    if (this.playerRig) {
      this.scene.remove(this.playerRig.root);
    }
    for (const ai of this.aiRacers) {
      this.scene.remove(ai.rig.root);
    }
    this.aiRacers = [];

    this.playerRig = buildBikeAndRider(this.bikeSpec, this.contactShadowTex, true);
    this.scene.add(this.playerRig.root);

    // No AI bots in Freeroam Parkour or solo Time Trial tracks (Hill Climb)
    if (this.track.config.isFreeroam || this.track.config.isTimeTrial) {
      return;
    }

    // 3 AI Rivals matching the player's discipline
    // MTB: ~57 km/h; Snowboard: ~90 km/h (25 m/s); MX: ~130 km/h (36.11 m/s)
    const sameDisc = BIKE_SPECS.filter((b) => b.discipline === this.bikeSpec.discipline);
    const rivalPool = sameDisc.length >= 2 ? sameDisc : BIKE_SPECS;
    const rivalSpecs: BikeSpec[] = [];
    for (let i = 0; i < 3; i++) {
      const candidate = rivalPool.filter((b) => b.id !== this.bikeSpec.id)[i % Math.max(1, rivalPool.length - 1)] ?? rivalPool[i % rivalPool.length];
      rivalSpecs.push(candidate);
    }

    const lateralSlots = [-2.4, 2.3, -1.2];
    const startOffsets = this.track.config.closed ? [0.006, 0.011, 0.016] : [0.016, 0.022, 0.028];
    const isMx = this.bikeSpec.discipline === 'mx';
    const isSnow = this.bikeSpec.discipline === 'snowboard';
    const difficultyFactors = isMx
      ? [0.985, 1.0, 1.015]
      : isSnow
        ? [0.98, 1.0, 1.02]
        : [0.92, 0.95, 0.975];

    rivalSpecs.forEach((spec, idx) => {
      const rig = buildBikeAndRider(spec, this.contactShadowTex, false);
      this.scene.add(rig.root);
      const baseTop =
        spec.discipline === 'mx'
          ? 130 / 3.6
          : spec.discipline === 'snowboard'
            ? 90 / 3.6
            : spec.maxSpeed;
      this.aiRacers.push({
        rig,
        spec,
        sNorm: startOffsets[idx],
        lap: 1,
        lateralOffset: lateralSlots[idx],
        targetLateral: lateralSlots[idx],
        speed: baseTop * (isMx ? 0.92 : isSnow ? 0.9 : 0.85),
        baseSpeedFactor: difficultyFactors[idx] ?? (isMx || isSnow ? 1.0 : 0.95),
        y: 0,
        vy: 0,
        airborne: false,
        wheelAngle: 0,
        pitch: 0,
        roll: 0,
        progressTotal: startOffsets[idx],
      });
    });
  }

  public setTrackAndBike(trackId: TrackId, bikeId: string): void {
    const trackChanged = this.track.config.id !== trackId;
    const bikeChanged = this.bikeSpec.id !== bikeId;

    if (trackChanged) {
      const cfg = TRACK_CONFIGS.find((t) => t.id === trackId) ?? TRACK_CONFIGS[0];
      this.track = new CompiledTrack(cfg);
      this.buildWorld();
    }
    if (bikeChanged) {
      this.bikeSpec = BIKE_SPECS.find((b) => b.id === bikeId) ?? BIKE_SPECS[0];
      this.spawnVehicles();
    } else if (trackChanged) {
      this.spawnVehicles();
    }
    this.resetPlayerToStart();
  }

  public startRace(): void {
    this.audio.init();
    this.resetPlayerToStart();
    if (this.track.config.isFreeroam) {
      this.phase = 'racing';
      this.countdownTimer = 0;
    } else {
      this.phase = 'countdown';
      this.countdownTimer = 3.2;
      this.lastCountdownBeep = 4;
    }
    this.emitHud();
  }

  public resumeRace(): void {
    if (this.phase === 'paused') {
      this.audio.init();
      this.phase = 'racing';
      this.emitHud();
    }
  }

  public pauseRace(): void {
    if (this.phase === 'racing') {
      this.phase = 'paused';
      this.emitHud();
    }
  }

  public returnToMenu(): void {
    const wasFreeroamActive =
      Boolean(this.track.config.isFreeroam) &&
      (this.phase === 'racing' || this.phase === 'paused');
    if (wasFreeroamActive && this.score > 0) {
      this.callbacks.onRaceFinish({
        raceTimeMs: 0,
        bestLapMs: null,
        score: this.score,
        position: 1,
        trackId: this.track.config.id,
        bikeId: this.bikeSpec.id,
      });
    }
    this.phase = 'menu';
    this.resetPlayerToStart();
    this.emitHud();
  }

  public setCameraMode(mode: CameraMode): void {
    this.cameraMode = mode;
  }

  public getCameraMode(): CameraMode {
    return this.cameraMode;
  }

  public setMuted(muted: boolean): void {
    this.audio.init();
    this.audio.setMuted(muted);
  }

  public setTouchInput(partial: Partial<ControlInputState>): void {
    Object.assign(this.input, partial);
  }

  private resetPlayerToStart(): void {
    const isFreeroam = Boolean(this.track.config.isFreeroam);
    const isClosed = this.track.config.closed;
    const initS = isClosed ? 0.992 : 0.01;
    const startSample = this.track.getSampleAt(initS);
    if (isFreeroam) {
      this.px = 0;
      this.pz = 58;
      this.yaw = Math.PI; // Facing -Z straight toward the central ramps
    } else {
      this.px = startSample.point.x;
      this.pz = startSample.point.z;
      this.yaw = Math.atan2(startSample.tangent.x, startSample.tangent.z);
    }
    const g = this.track.queryGround(this.px, this.pz, initS);
    this.py = g.height;
    this.vy = 0;
    this.speed = 0;
    this.pitch = 0;
    this.roll = 0;
    this.airSpinYaw = 0;
    this.airWhipRoll = 0;
    this.steerAngle = 0;
    this.airborne = false;
    this.airtime = 0;
    this.suspComp = 0;
    this.preloadCharge = 0;
    this.wasPumpHeld = false;
    this.flowBoost = 40;
    this.boostTimer = 0;
    this.wheelieActive = false;

    this.airFlipAccum = 0;
    this.airSpinAccum = 0;
    this.airWhipMax = 0;
    this.airDidNoHander = false;
    this.airDidNacNac = false;
    this.currentTrick = null;
    this.recentCallout = null;

    this.sNorm = initS;
    this.prevSNorm = initS;
    this.lap = 1;
    this.maxProgressTotal = 0;
    this.raceTimeMs = 0;
    this.lapTimeMs = 0;
    this.bestLapMs = null;
    this.score = 0;
    this.comboCount = 0;
    this.crashTimer = 0;
    this.wrongWay = false;
    this.offTrack = false;
    this.offTrackTimer = 0;
    this.lastOnTrackSNorm = initS;
    this.lastOnTrackLateral = 0;

    // Reset AI positions on starting grid
    const lateralSlots = [-2.6, 2.5, -1.3];
    const startOffsets = isClosed ? [0.005, 0.009, 0.013] : [0.016, 0.022, 0.028];
    this.aiRacers.forEach((ai, idx) => {
      ai.sNorm = startOffsets[idx];
      ai.lap = 1;
      ai.lateralOffset = lateralSlots[idx];
      const baseTop =
        ai.spec.discipline === 'mx'
          ? 130 / 3.6
          : ai.spec.discipline === 'snowboard'
            ? 90 / 3.6
            : ai.spec.maxSpeed;
      ai.speed = baseTop * (ai.spec.discipline === 'mx' ? 0.92 : ai.spec.discipline === 'snowboard' ? 0.9 : 0.78);
      ai.progressTotal = startOffsets[idx];
      const s = this.track.getSampleAt(ai.sNorm);
      ai.y = s.point.y;
      ai.vy = 0;
      ai.airborne = false;
      this.positionAiRig(ai, s.point, s.tangent, s.right);
    });

    this.syncPlayerRigTransforms(g.normal);
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestored);
  }

  private handleResize = (): void => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (
      (this.phase === 'racing' || this.phase === 'countdown') &&
      (e.code === 'Space' ||
        e.code === 'ArrowUp' ||
        e.code === 'ArrowDown' ||
        e.code === 'ArrowLeft' ||
        e.code === 'ArrowRight')
    ) {
      e.preventDefault();
    }
    this.keyMap.add(e.code);
    if (e.code === 'KeyR' && this.phase === 'racing') {
      this.respawnOnTrack();
    }
    if (e.code === 'KeyC' && this.phase === 'racing') {
      const order: CameraMode[] = ['chase', 'helmet', 'orbit'];
      const next = order[(order.indexOf(this.cameraMode) + 1) % order.length];
      this.cameraMode = next;
    }
    if (e.code === 'Escape') {
      if (this.phase === 'racing') this.pauseRace();
      else if (this.phase === 'paused') this.resumeRace();
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keyMap.delete(e.code);
  };

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.callbacks.onContextLost(true);
  };

  private handleContextRestored = (): void => {
    this.callbacks.onContextLost(false);
  };

  private getEffectiveInput(): ControlInputState {
    const k = this.keyMap;
    return {
      throttle: this.input.throttle || k.has('KeyW'),
      brake: this.input.brake || k.has('KeyS'),
      left: this.input.left || k.has('KeyA'),
      right: this.input.right || k.has('KeyD'),
      trickFrontflip: this.input.trickFrontflip || k.has('ArrowUp'),
      trickBackflip: this.input.trickBackflip || k.has('ArrowDown'),
      trickWhipLeft: this.input.trickWhipLeft || k.has('ArrowLeft'),
      trickWhipRight: this.input.trickWhipRight || k.has('ArrowRight'),
      pump: this.input.pump || k.has('Space'),
      whip: this.input.whip || k.has('ShiftLeft') || k.has('ShiftRight') || k.has('KeyE'),
      boost: this.input.boost || k.has('KeyF') || k.has('KeyQ'),
    };
  }

  private respawnOnTrack(calloutText?: string): void {
    if (this.track.config.isFreeroam) {
      this.px = 0;
      this.pz = 58;
      this.yaw = Math.PI;
      const g = this.track.queryGround(this.px, this.pz, 0.5);
      this.py = g.height + 0.08;
      this.vy = 0;
      this.speed = 0;
      this.pitch = 0;
      this.roll = 0;
      this.airSpinYaw = 0;
      this.airWhipRoll = 0;
      this.airFlipAccum = 0;
      this.airSpinAccum = 0;
      this.airWhipMax = 0;
      this.airDidNoHander = false;
      this.airDidNacNac = false;
      this.trickStyle = 'none';
      this.trickExtProgress = 0;
      this.airborne = false;
      this.airtime = 0;
      this.currentTrick = null;
      this.crashTimer = 0;
      this.offTrack = false;
      this.offTrackTimer = 0;
      if (calloutText) {
        this.recentCallout = { text: calloutText, points: 0, tone: 'emerald', timer: 1.5 };
      }
      this.syncPlayerRigTransforms(g.normal);
      return;
    }

    const targetS = this.lastOnTrackSNorm;
    const sample = this.track.getSampleAt(targetS);
    const maxSafeLat = this.track.config.trackWidth * 0.25;
    const safeLat = THREE.MathUtils.clamp(this.lastOnTrackLateral, -maxSafeLat, maxSafeLat);
    this.px = sample.point.x + sample.right.x * safeLat;
    this.pz = sample.point.z + sample.right.z * safeLat;
    const g = this.track.queryGround(this.px, this.pz, targetS);
    this.py = g.height + 0.08;
    this.vy = 0;
    this.speed = Math.min(Math.max(this.speed, 6), 10);
    this.yaw = Math.atan2(sample.tangent.x, sample.tangent.z);
    this.pitch = 0;
    this.roll = 0;
    this.airSpinYaw = 0;
    this.airWhipRoll = 0;
    this.airFlipAccum = 0;
    this.airSpinAccum = 0;
    this.airWhipMax = 0;
    this.airDidNoHander = false;
    this.airDidNacNac = false;
    this.trickStyle = 'none';
    this.trickExtProgress = 0;
    this.airborne = false;
    this.airtime = 0;
    this.currentTrick = null;
    this.crashTimer = 0;
    this.offTrack = false;
    this.offTrackTimer = 0;
    this.sNorm = g.sNorm;
    this.prevSNorm = g.sNorm;
    if (calloutText) {
      this.recentCallout = { text: calloutText, points: 0, tone: 'emerald', timer: 1.5 };
    }
    this.syncPlayerRigTransforms(g.normal);
  }

  private emitRoost(x: number, y: number, z: number, vx: number, vy: number, vz: number, count: number, size = 1): void {
    const dirtColorHex =
      this.track.config.biome === 'snow' || this.bikeSpec.discipline === 'snowboard'
        ? '#f1f5f9'
        : this.track.config.dirtColor;
    for (let i = 0; i < count; i++) {
      const p = this.particles[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % this.particles.length;
      p.active = true;
      p.x = x + (Math.random() - 0.5) * 0.4;
      p.y = y + Math.random() * 0.2;
      p.z = z + (Math.random() - 0.5) * 0.4;
      p.vx = vx + (Math.random() - 0.5) * 3.5;
      p.vy = vy + 1.4 + Math.random() * 2.8;
      p.vz = vz + (Math.random() - 0.5) * 3.5;
      p.life = 0;
      p.maxLife = 0.35 + Math.random() * 0.32;
      p.size = (0.7 + Math.random() * 0.9) * size;
      p.color.set(dirtColorHex);
    }
  }

  private updateParticles(dt: number): void {
    let anyUpdated = false;
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      anyUpdated = true;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        _dummy.position.set(0, -100, 0);
        _dummy.scale.setScalar(0.001);
        _dummy.updateMatrix();
        this.particleMesh.setMatrixAt(i, _dummy.matrix);
        continue;
      }
      p.vy -= 12 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      const t = p.life / p.maxLife;
      const scale = p.size * (1 - t * 0.7);
      _dummy.position.set(p.x, p.y, p.z);
      _dummy.rotation.set(t * 3, t * 2, 0);
      _dummy.scale.setScalar(Math.max(0.01, scale));
      _dummy.updateMatrix();
      this.particleMesh.setMatrixAt(i, _dummy.matrix);
      this.particleMesh.setColorAt(i, p.color);
    }
    if (anyUpdated) {
      this.particleMesh.instanceMatrix.needsUpdate = true;
      if (this.particleMesh.instanceColor) {
        this.particleMesh.instanceColor.needsUpdate = true;
      }
    }
  }

  private updatePhysics(dt: number): void {
    const inp = this.getEffectiveInput();
    const spec = this.bikeSpec;

    if (this.recentCallout) {
      this.recentCallout.timer -= dt;
      if (this.recentCallout.timer <= 0) this.recentCallout = null;
    }

    // Crash recovery state
    if (this.crashTimer > 0) {
      this.crashTimer -= dt;
      this.speed = THREE.MathUtils.damp(this.speed, 0, 6, dt);
      if (this.crashTimer <= 0) {
        this.respawnOnTrack();
      }
      const g = this.track.queryGround(this.px, this.pz, this.sNorm);
      this.syncPlayerRigTransforms(g.normal);
      return;
    }

    // Boosting (Flow Boost)
    const wantsBoost = inp.boost && this.flowBoost > 4 && this.speed > 5;
    if (wantsBoost) {
      this.flowBoost = Math.max(0, this.flowBoost - 30 * dt);
      this.boostTimer = 0.15;
    } else if (this.boostTimer > 0) {
      this.boostTimer = Math.max(0, this.boostTimer - dt);
    }
    const isBoosting = this.boostTimer > 0;

    const gInfo = this.track.queryGround(this.px, this.pz, this.sNorm);
    const groundY = gInfo.height;
    const sinYaw = Math.sin(this.yaw);
    const cosYaw = Math.cos(this.yaw);

    // Forward slope along heading
    const forwardSlope = sinYaw * gInfo.normal.x + cosYaw * gInfo.normal.z; // negative = going uphill

    if (!this.airborne) {
      // Grounded controls
      const surfacePenalty = gInfo.onTrack ? 1.0 : 0.78;
      const boostFactor = spec.discipline === 'mtb' ? 1.0 : (isBoosting ? 1.24 : 1.0);
      const rawMax = spec.maxSpeed * surfacePenalty * boostFactor;
      const effectiveMax = spec.discipline === 'mtb' ? Math.min(16.67, rawMax) : rawMax;
      const effectiveAccel = spec.accel * (isBoosting ? 1.5 : 1.0);

      if (inp.throttle) {
        this.speed += effectiveAccel * dt;
      } else if (inp.brake) {
        if (this.speed > 1.5) {
          this.speed -= spec.accel * 1.45 * dt;
        } else {
          this.speed -= spec.accel * 0.4 * dt; // slow reverse
        }
      } else {
        // Natural rolling resistance
        const drag = gInfo.onTrack ? 1.35 : 4.0;
        this.speed = THREE.MathUtils.damp(this.speed, 0, drag, dt);
      }

      // Gravity slope acceleration (downhill speeds up, uphill drags slightly)
      this.speed += forwardSlope * 11.5 * dt;
      this.speed = THREE.MathUtils.clamp(this.speed, -6, effectiveMax);

      // Steering (WASD A/D)
      const steerInput = (inp.left ? 1 : 0) - (inp.right ? 1 : 0);
      const speedFactor = THREE.MathUtils.clamp(Math.abs(this.speed) / 11, 0.28, 1.0);
      const bermGrip = Math.abs(gInfo.bankAngle) > 0.06 && gInfo.onTrack ? 1.18 : 1.0;
      this.yaw += steerInput * spec.turnRate * speedFactor * bermGrip * dt * (this.speed >= -0.1 ? 1 : -1);
      this.steerAngle = THREE.MathUtils.damp(this.steerAngle, steerInput * 0.42, 12, dt);

      // Dynamic lean angle into turns
      const targetRoll = -steerInput * 0.56 * speedFactor;
      this.roll = THREE.MathUtils.damp(this.roll, targetRoll, 9, dt);

      // Wheelie on ground when holding brake + throttle (bikes only)
      this.wheelieActive =
        spec.discipline !== 'snowboard' && inp.brake && inp.throttle && this.speed > 7 && !inp.pump;
      const targetPitch = this.wheelieActive ? -0.44 : 0;
      this.pitch = THREE.MathUtils.damp(this.pitch, targetPitch, 8, dt);
      if (this.wheelieActive) {
        this.flowBoost = Math.min(100, this.flowBoost + 8 * dt);
        this.score += Math.round(60 * dt);
      }

      // Bunny Hop / Preload mechanic on Space
      if (inp.pump) {
        this.preloadCharge = Math.min(1, this.preloadCharge + 3.4 * dt);
        this.suspComp = THREE.MathUtils.damp(this.suspComp, 0.16 * this.preloadCharge, 16, dt);
      } else {
        if (this.wasPumpHeld) {
          // Instant Bunny Hop on Space release (even quick tap!)
          this.vy = spec.jumpBoost * (0.72 + 0.35 * this.preloadCharge);
          this.airborne = true;
          this.airtime = 0;
          this.audio.playJump();
        }
        this.preloadCharge = THREE.MathUtils.damp(this.preloadCharge, 0, 10, dt);
        this.suspComp = THREE.MathUtils.damp(this.suspComp, 0, 10, dt);
      }
      this.wasPumpHeld = inp.pump;

      // Move horizontally
      this.px += Math.sin(this.yaw) * this.speed * dt;
      this.pz += Math.cos(this.yaw) * this.speed * dt;

      // Check new terrain height & slope launch
      const nextG = this.track.queryGround(this.px, this.pz, gInfo.sNorm);
      const heightDiff = nextG.height - groundY;
      const slopeVy = heightDiff / Math.max(0.001, dt);

      // Launch into air if cresting a steep jump lip at speed
      if (!this.airborne) {
        if (slopeVy < -2.9 && this.vy > -1.0 && this.speed > 8.5) {
          this.vy = Math.max(
            3.2,
            Math.min(14.5, Math.max(this.vy * 1.18, (groundY - this.py) / Math.max(0.01, dt) + 3.2)),
          );
          this.airborne = true;
          this.airtime = 0;
          this.audio.playJump();
        } else {
          this.py = nextG.height;
          this.vy = Math.max(0, slopeVy * 0.72);
        }
      }

      // Dirt Roost particles when accelerating / carving
      if ((inp.throttle || Math.abs(steerInput) > 0.5) && this.speed > 5 && !this.airborne) {
        const roostRate = isBoosting ? 3 : Math.abs(steerInput) > 0.5 ? 2 : 1;
        if (Math.random() < 0.65) {
          this.emitRoost(
            this.px - Math.sin(this.yaw) * 0.75,
            this.py + 0.12,
            this.pz - Math.cos(this.yaw) * 0.75,
            -Math.sin(this.yaw) * 3.5,
            1.2,
            -Math.cos(this.yaw) * 3.5,
            roostRate,
            isBoosting ? 1.3 : 0.95,
          );
        }
      }

      if (gInfo.onTrack && this.speed > 10 && !isBoosting) {
        this.flowBoost = Math.min(100, this.flowBoost + 2.5 * dt);
      }
    } else {
      // AIRBORNE PHYSICS & TRICK SYSTEM (Arrow keys = flips & whips, WASD = air steering)
      this.airtime += dt;
      this.vy -= 18.8 * dt;
      this.px += Math.sin(this.yaw) * this.speed * dt;
      this.pz += Math.cos(this.yaw) * this.speed * dt;
      this.py += this.vy * dt;

      // Arrow Up / Down = Frontflip / Backflip
      const flipInput = (inp.trickFrontflip ? 1 : 0) - (inp.trickBackflip ? 1 : 0);
      if (flipInput !== 0) {
        const dPitch = flipInput * spec.airSpinRate * dt;
        this.pitch += dPitch;
        this.airFlipAccum += dPitch;
      }

      // Arrow Left / Right = Whip Left / Right (plus 360 spin if held)
      const arrowWhipDir = (inp.trickWhipLeft ? 1 : 0) - (inp.trickWhipRight ? 1 : 0);
      const steerInput = (inp.left ? 1 : 0) - (inp.right ? 1 : 0);

      if (arrowWhipDir !== 0 || inp.whip) {
        const whipDir = arrowWhipDir !== 0 ? arrowWhipDir : (steerInput !== 0 ? steerInput : 1);
        const targetWhip = -whipDir * 1.15;
        this.airWhipRoll = THREE.MathUtils.damp(this.airWhipRoll, targetWhip, 12, dt);
        this.airWhipMax = Math.max(this.airWhipMax, Math.abs(this.airWhipRoll));
        this.airSpinYaw += whipDir * spec.airSpinRate * 0.9 * dt;
        this.airSpinAccum += whipDir * spec.airSpinRate * 0.9 * dt;
      } else {
        this.airWhipRoll = THREE.MathUtils.damp(this.airWhipRoll, 0, 7, dt);
        // Subtle mid-air steering from A/D
        if (steerInput !== 0) {
          this.yaw += steerInput * 1.1 * dt;
        }
      }

      // Style grab / extension (Boost/F or Pump/Space while airborne)
      if (inp.boost && this.airtime > 0.15) {
        this.trickStyle = 'nohander';
        this.airDidNoHander = true;
      } else if (inp.pump && this.airtime > 0.15) {
        this.trickStyle = 'nacnac';
        this.airDidNacNac = true;
      } else {
        this.trickStyle = 'none';
      }

      this.trickExtProgress = THREE.MathUtils.damp(
        this.trickExtProgress,
        this.trickStyle !== 'none' ? 1 : 0,
        12,
        dt,
      );

      // Build live trick label
      const isSnowboard = spec.discipline === 'snowboard';
      const labels: string[] = [];
      let pts = Math.round(this.airtime * 120);
      const flips = Math.floor(Math.abs(this.airFlipAccum) / (Math.PI * 1.6));
      if (flips > 0) {
        const dir = isSnowboard
          ? this.airFlipAccum < 0
            ? 'Wildcat'
            : 'Tamedog'
          : this.airFlipAccum < 0
            ? 'Backflip'
            : 'Frontflip';
        labels.push(flips > 1 ? `${flips}x ${dir}` : dir);
        pts += flips * 450;
      }
      const spins = Math.floor(Math.abs(this.airSpinAccum) / (Math.PI * 1.65));
      if (spins > 0) {
        labels.push(`${spins * 360} Spin`);
        pts += spins * 350;
      }
      if (this.airWhipMax > 0.55) {
        labels.push(isSnowboard ? 'Shifty' : 'Tabletop Whip');
        pts += 220;
      }
      if (this.airDidNoHander) {
        labels.push(isSnowboard ? 'Indy Grab' : 'No-Hander');
        pts += 240;
      }
      if (this.airDidNacNac) {
        labels.push(isSnowboard ? 'Method Grab' : 'Nac-Nac');
        pts += 240;
      }

      if (labels.length > 0 || this.airtime > 0.4) {
        this.currentTrick = {
          name: labels.length > 0 ? labels.join(' + ') : 'Big Air',
          points: pts,
          multiplier: Math.max(1, labels.length),
          airtime: this.airtime,
          landedState: 'airborne',
        };
      }

      // Check landing
      const landG = this.track.queryGround(this.px, this.pz, gInfo.sNorm);
      if (this.py <= landG.height) {
        this.py = landG.height;
        this.airborne = false;

        const normPitch = Math.atan2(Math.sin(this.pitch), Math.cos(this.pitch));
        const normWhip = Math.atan2(Math.sin(this.airWhipRoll), Math.cos(this.airWhipRoll));
        const crashed = Math.abs(normPitch) > 1.52 || Math.abs(normWhip) > 1.4;

        if (crashed && this.airtime > 0.45) {
          this.crashTimer = 0.95;
          this.comboCount = 0;
          this.audio.playCrash();
          this.emitRoost(this.px, this.py + 0.3, this.pz, 0, 2.5, 0, 24, 1.8);
          this.recentCallout = { text: 'Wiped Out!', points: 0, tone: 'red', timer: 1.6 };
        } else {
          this.suspComp = Math.min(0.24, Math.abs(this.vy) * 0.015);
          const hadTrick = this.currentTrick !== null && this.currentTrick.points > 80;
          const clean = Math.abs(normPitch) < 0.48 && hadTrick;
          this.audio.playLand(clean);
          this.emitRoost(this.px, this.py + 0.1, this.pz, 0, 1.5, 0, 12, 1.3);

          if (hadTrick && this.currentTrick) {
            const totalPts = this.currentTrick.points * (clean ? 2 : 1);
            this.score += totalPts;
            this.comboCount += 1;
            this.flowBoost = Math.min(100, this.flowBoost + (clean ? 26 : 14));
            if (clean) {
              const cap = spec.discipline === 'mtb' ? 16.67 : spec.maxSpeed * 1.24;
              this.speed = Math.min(cap, this.speed + 4.5);
              this.boostTimer = 0.45;
            }
            this.recentCallout = {
              text: clean ? `Stomped! ${this.currentTrick.name}` : this.currentTrick.name,
              points: totalPts,
              tone: clean ? 'gold' : 'emerald',
              timer: 1.9,
            };
          }
        }

        this.vy = 0;
        this.pitch = 0;
        this.airSpinYaw = 0;
        this.airWhipRoll = 0;
        this.airFlipAccum = 0;
        this.airSpinAccum = 0;
        this.airWhipMax = 0;
        this.airDidNoHander = false;
        this.airDidNacNac = false;
        this.trickStyle = 'none';
        this.trickExtProgress = 0;
        this.currentTrick = null;
        this.airtime = 0;
      }
    }

    // Clamp to outer boundary (square arena in Freeroam, 480x480 terrain otherwise)
    const maxBound = this.track.config.isFreeroam ? PARKOUR_ARENA_HALF + 2 : 232;
    if (Math.abs(this.px) > maxBound) {
      this.px = THREE.MathUtils.clamp(this.px, -maxBound, maxBound);
      this.speed *= 0.65;
    }
    if (Math.abs(this.pz) > maxBound) {
      this.pz = THREE.MathUtils.clamp(this.pz, -maxBound, maxBound);
      this.speed *= 0.65;
    }

    // Wheel spin
    const wheelRadius = spec.discipline === 'mx' ? 0.36 : 0.35;
    this.wheelAngle += (this.speed / wheelRadius) * dt;

    // Progress & Lap / Finish counting
    const finalG = this.track.queryGround(this.px, this.pz, gInfo.sNorm);

    if (this.track.config.isFreeroam) {
      this.wrongWay = false;
      this.offTrack = false;
      this.offTrackTimer = 0;
      this.syncPlayerRigTransforms(finalG.normal);
    } else {
      this.prevSNorm = this.sNorm;
      this.sNorm = finalG.sNorm;

      const dotForward =
        Math.sin(this.yaw) * finalG.trackForward.x + Math.cos(this.yaw) * finalG.trackForward.z;
      this.wrongWay = this.speed > 5 && dotForward < -0.35;

      if (this.track.config.closed) {
        if (this.prevSNorm > 0.85 && this.sNorm < 0.15) {
          if (this.lapTimeMs > 6000) {
            if (this.bestLapMs === null || this.lapTimeMs < this.bestLapMs) {
              this.bestLapMs = this.lapTimeMs;
            }
            this.lapTimeMs = 0;
            if (this.lap >= this.track.config.laps) {
              this.audio.playLand(true);
              this.callbacks.onRaceFinish({
                raceTimeMs: this.raceTimeMs,
                bestLapMs: this.bestLapMs,
                score: this.score,
                position: this.computePosition(),
                trackId: this.track.config.id,
                bikeId: this.bikeSpec.id,
              });
              this.returnToMenu();
              return;
            } else {
              this.lap += 1;
              this.recentCallout = {
                text: this.lap === this.track.config.laps ? 'Final Lap!' : `Lap ${this.lap}`,
                points: 250,
                tone: 'emerald',
                timer: 2.0,
              };
              this.score += 250;
            }
          }
        } else if (this.prevSNorm < 0.15 && this.sNorm > 0.85) {
          this.lap = Math.max(1, this.lap - 1);
        }
      } else {
        // Point-to-point downhill finish at sNorm >= 0.96 (matches finish gantry)
        if (this.sNorm >= 0.96 && this.raceTimeMs > 2000) {
          this.bestLapMs = this.raceTimeMs;
          this.audio.playLand(true);
          this.callbacks.onRaceFinish({
            raceTimeMs: this.raceTimeMs,
            bestLapMs: this.bestLapMs,
            score: this.score,
            position: this.computePosition(),
            trackId: this.track.config.id,
            bikeId: this.bikeSpec.id,
          });
          this.returnToMenu();
          return;
        }
      }

      const totalProg = (this.lap - 1) + this.sNorm;
      if (totalProg > this.maxProgressTotal && totalProg - this.maxProgressTotal < 0.4) {
        this.maxProgressTotal = totalProg;
      }

      // Track last safe on-path spot and return rider if straying off the trail
      if (finalG.onTrack) {
        this.lastOnTrackSNorm = finalG.sNorm;
        this.lastOnTrackLateral = finalG.lateral;
        this.offTrack = false;
        this.offTrackTimer = 0;
        this.syncPlayerRigTransforms(finalG.normal);
      } else {
        this.offTrack = true;
        this.offTrackTimer += dt;
        const farOffGround = !this.airborne && (this.offTrackTimer >= 0.45 || Math.abs(finalG.lateral) > this.track.config.trackWidth * 0.72);
        const farOffAir = this.airborne && Math.abs(finalG.lateral) > this.track.config.trackWidth * 0.95;
        if (farOffGround || farOffAir) {
          this.respawnOnTrack('Back on Track');
        } else {
          this.syncPlayerRigTransforms(finalG.normal);
        }
      }
    }

    this.audio.update({
      discipline: spec.discipline,
      speedNorm: Math.abs(this.speed) / spec.maxSpeed,
      throttle: inp.throttle,
      airborne: this.airborne,
      roostIntensity: inp.throttle || Math.abs(this.roll) > 0.25 ? Math.abs(this.speed) / spec.maxSpeed : 0,
      active: this.phase === 'racing',
    });
  }

  private syncPlayerRigTransforms(groundNormal: THREE.Vector3): void {
    const rig = this.playerRig;
    rig.root.position.set(this.px, this.py, this.pz);

    _qYaw.setFromAxisAngle(_up, this.yaw + this.airSpinYaw);
    if (!this.airborne) {
      _qSlope.setFromUnitVectors(_up, groundNormal);
      rig.root.quaternion.copy(_qSlope).multiply(_qYaw);
    } else {
      rig.root.quaternion.slerp(_qYaw, 0.12);
    }

    rig.bodyPivot.rotation.set(this.pitch, 0, this.roll + this.airWhipRoll);
    rig.chassisGroup.position.y = -this.suspComp;
    rig.swingarmGroup.rotation.x = this.suspComp * 0.7;

    rig.steerGroup.rotation.y = this.steerAngle;
    rig.frontWheel.rotation.x = this.wheelAngle;
    rig.rearWheel.rotation.x = this.wheelAngle;

    const ext = this.trickExtProgress;
    rig.riderTorso.rotation.z = this.roll * 0.25;
    rig.riderTorso.rotation.x = this.airborne ? -0.15 : (this.preloadCharge * 0.3);

    if (this.bikeSpec.discipline === 'snowboard') {
      if (this.trickStyle === 'nohander' || this.trickStyle === 'nacnac') {
        // Grab down toward board edge
        _eulArmTrick.set(0.75 * ext, 0, -0.55 * ext);
        _qArmTrick.setFromEuler(_eulArmTrick);
        rig.riderLeftArm.quaternion.copy(rig.leftArmRestQuat).multiply(_qArmTrick);
        rig.riderRightArm.quaternion.copy(rig.rightArmRestQuat);
      } else {
        rig.riderLeftArm.quaternion.copy(rig.leftArmRestQuat);
        rig.riderRightArm.quaternion.copy(rig.rightArmRestQuat);
      }
      rig.riderLeftLeg.rotation.set(0, 0, 0);
      rig.riderRightLeg.rotation.set(0, 0, 0);
    } else if (this.trickStyle === 'nohander') {
      _eulArmTrick.set(-0.6 * ext, 0, -1.2 * ext);
      _qArmTrick.setFromEuler(_eulArmTrick);
      rig.riderLeftArm.quaternion.copy(rig.leftArmRestQuat).multiply(_qArmTrick);

      _eulArmTrick.set(-0.6 * ext, 0, 1.2 * ext);
      _qArmTrick.setFromEuler(_eulArmTrick);
      rig.riderRightArm.quaternion.copy(rig.rightArmRestQuat).multiply(_qArmTrick);

      rig.riderLeftLeg.rotation.set(0, 0, 0);
      rig.riderRightLeg.rotation.set(0, 0, 0);
    } else if (this.trickStyle === 'nacnac') {
      rig.riderLeftArm.quaternion.copy(rig.leftArmRestQuat);
      rig.riderRightArm.quaternion.copy(rig.rightArmRestQuat);
      rig.riderRightLeg.rotation.set(0.8 * ext, 0, -0.7 * ext);
      rig.riderLeftLeg.rotation.set(-0.3 * ext, 0, 0.4 * ext);
    } else {
      rig.riderLeftArm.quaternion.copy(rig.leftArmRestQuat);
      rig.riderRightArm.quaternion.copy(rig.rightArmRestQuat);
      rig.riderLeftLeg.rotation.set(0, 0, 0);
      rig.riderRightLeg.rotation.set(0, 0, 0);
    }

    const gNow = this.track.evaluateSurfaceHeight(this.px, this.pz, this.sNorm);
    const heightAboveGround = Math.max(0, this.py - gNow.height);
    const shadowMat = rig.contactShadow.material as THREE.MeshBasicMaterial;
    shadowMat.opacity = Math.max(0.08, 0.58 - heightAboveGround * 0.08);
    rig.contactShadow.position.y = -heightAboveGround + 0.03;
    const shadowScale = 1 + heightAboveGround * 0.14;
    rig.contactShadow.scale.set(shadowScale, 1, shadowScale);
  }

  private updateAiRacers(dt: number): void {
    const playerProg = (this.lap - 1) + this.sNorm;

    for (const ai of this.aiRacers) {
      // Constant competitive pace (~57 km/h MTB, ~90 km/h Snowboard, ~130 km/h MX)
      const diff = playerProg - ai.progressTotal;
      const isMx = ai.spec.discipline === 'mx';
      const isSnow = ai.spec.discipline === 'snowboard';
      const baseTop = isMx
        ? 130 / 3.6
        : isSnow
          ? 90 / 3.6
          : ai.spec.maxSpeed;
      const rubberBand = isMx
        ? THREE.MathUtils.clamp(diff * 0.65, -0.02, 0.08)
        : isSnow
          ? THREE.MathUtils.clamp(diff * 0.45, -0.02, 0.06)
          : THREE.MathUtils.clamp(diff * 0.35, -0.02, 0.045);
      const maxCap = isMx ? baseTop * 1.08 : isSnow ? baseTop * 1.06 : baseTop * 0.985;
      const targetSpeed = Math.min(maxCap, baseTop * (ai.baseSpeedFactor + rubberBand));
      ai.speed = THREE.MathUtils.damp(ai.speed, targetSpeed, isMx ? 5.5 : isSnow ? 4.5 : 3.6, dt);

      const ds = (ai.speed * dt) / this.track.totalLength;
      const prevS = ai.sNorm;
      if (this.track.config.closed) {
        ai.sNorm = (ai.sNorm + ds) % 1;
        if (prevS > 0.85 && ai.sNorm < 0.15) {
          ai.lap += 1;
        }
      } else {
        ai.sNorm = Math.min(0.995, ai.sNorm + ds);
      }
      ai.progressTotal = (ai.lap - 1) + ai.sNorm;

      // Subtle racing line weave
      if (Math.random() < 0.015) {
        ai.targetLateral = (Math.random() - 0.5) * this.track.config.trackWidth * 0.58;
      }
      ai.lateralOffset = THREE.MathUtils.damp(ai.lateralOffset, ai.targetLateral, 1.8, dt);

      const sample = this.track.getSampleAt(ai.sNorm);
      const wx = sample.point.x + sample.right.x * ai.lateralOffset;
      const wz = sample.point.z + sample.right.z * ai.lateralOffset;
      const g = this.track.evaluateSurfaceHeight(wx, wz, ai.sNorm);

      // Simple vertical jump arc for AI over lips
      if (g.height < ai.y - 0.15 && !ai.airborne) {
        ai.airborne = true;
        ai.vy = 4.2;
      }
      if (ai.airborne) {
        ai.vy -= 18.8 * dt;
        ai.y += ai.vy * dt;
        if (ai.y <= g.height) {
          ai.y = g.height;
          ai.vy = 0;
          ai.airborne = false;
        }
      } else {
        ai.y = g.height;
      }

      ai.wheelAngle += (ai.speed / 0.35) * dt;
      ai.roll = THREE.MathUtils.damp(ai.roll, sample.bankAngle * 1.4, 6, dt);

      this.positionAiRig(ai, _v1.set(wx, ai.y, wz), sample.tangent, sample.right);
    }
  }

  private positionAiRig(
    ai: AiRacer,
    pos: THREE.Vector3,
    tangent: THREE.Vector3,
    _right: THREE.Vector3,
  ): void {
    ai.rig.root.position.copy(pos);
    const yaw = Math.atan2(tangent.x, tangent.z);
    _qYaw.setFromAxisAngle(_up, yaw);
    _v2.copy(tangent).normalize();
    const slopePitch = -Math.asin(THREE.MathUtils.clamp(_v2.y, -0.7, 0.7));
    ai.rig.root.quaternion.copy(_qYaw);
    ai.rig.bodyPivot.rotation.set(ai.airborne ? -0.15 : slopePitch, 0, ai.roll);
    ai.rig.frontWheel.rotation.x = ai.wheelAngle;
    ai.rig.rearWheel.rotation.x = ai.wheelAngle;
  }

  private computePosition(): number {
    const startWrapOffset =
      this.track.config.closed && this.sNorm > 0.9 && this.lap === 1 && this.raceTimeMs < 5000
        ? 0
        : this.sNorm;
    const playerProg = (this.lap - 1) + startWrapOffset;
    let ahead = 0;
    for (const ai of this.aiRacers) {
      if (ai.progressTotal > playerProg) ahead += 1;
    }
    return 1 + ahead;
  }

  private updateCamera(dt: number): void {
    const cam = this.camera;
    const speedRatio = THREE.MathUtils.clamp(Math.abs(this.speed) / this.bikeSpec.maxSpeed, 0, 1.2);

    if (this.phase === 'menu' || this.cameraMode === 'orbit') {
      this.orbitAngle += dt * 0.36;
      const dist = 4.6;
      _camTargetPos.set(
        this.px + Math.sin(this.orbitAngle) * dist,
        this.py + 1.85,
        this.pz + Math.cos(this.orbitAngle) * dist,
      );
      _camLookTarget.set(this.px, this.py + 0.9, this.pz);
      cam.position.lerp(_camTargetPos, 1 - Math.exp(-5 * dt));
      cam.lookAt(_camLookTarget);
      cam.fov = THREE.MathUtils.damp(cam.fov, 54, 6, dt);
      cam.updateProjectionMatrix();
      return;
    }

    if (this.cameraMode === 'helmet') {
      this.playerRig.root.updateMatrixWorld(true);
      this.playerRig.helmetCameraAnchor.getWorldPosition(_camTargetPos);
      const lookDist = 14;
      _camLookTarget.set(
        this.px + Math.sin(this.yaw + this.airSpinYaw) * lookDist,
        this.py + 1.15 - Math.sin(this.pitch) * 6,
        this.pz + Math.cos(this.yaw + this.airSpinYaw) * lookDist,
      );
      cam.position.copy(_camTargetPos);
      cam.lookAt(_camLookTarget);
      const targetFov = 74 + speedRatio * 12;
      cam.fov = THREE.MathUtils.damp(cam.fov, targetFov, 7, dt);
      cam.updateProjectionMatrix();
      return;
    }

    // Dynamic third-person chase camera
    const camYaw = this.yaw;
    const backDist = 5.4 + speedRatio * 1.1;
    const heightOff = 2.45 + (this.airborne ? 0.55 : 0);

    _camTargetPos.set(
      this.px - Math.sin(camYaw) * backDist,
      this.py + heightOff,
      this.pz - Math.cos(camYaw) * backDist,
    );

    // Ensure chase camera never clips underground
    const camGround = this.track.evaluateSurfaceHeight(_camTargetPos.x, _camTargetPos.z, this.sNorm).height;
    if (_camTargetPos.y < camGround + 0.9) {
      _camTargetPos.y = camGround + 0.9;
    }

    const posLambda = this.isSoftwareGl ? 10 : 8.5;
    cam.position.lerp(_camTargetPos, 1 - Math.exp(-posLambda * dt));

    _camLookTarget.set(
      this.px + Math.sin(camYaw) * 4.5,
      this.py + 1.25,
      this.pz + Math.cos(camYaw) * 4.5,
    );
    cam.lookAt(_camLookTarget);

    // Dynamic speed FOV widening
    const targetFov = 62 + speedRatio * 14 + (this.boostTimer > 0 ? 5 : 0);
    cam.fov = THREE.MathUtils.damp(cam.fov, targetFov, 6, dt);
    cam.updateProjectionMatrix();

    // Keep directional sun shadow frustum centered on player
    this.sunLight.position.set(this.px + 65, this.py + 95, this.pz + 45);
    this.sunLight.target.position.set(this.px, this.py, this.pz);
  }

  private emitHud(): void {
    const spec = this.bikeSpec;
    this.callbacks.onHudUpdate({
      phase: this.phase,
      countdownValue: Math.ceil(this.countdownTimer),
      speedKmh: Math.round(Math.abs(this.speed) * 3.6),
      rpmNorm: THREE.MathUtils.clamp(Math.abs(this.speed) / spec.maxSpeed, 0, 1),
      flowBoost: Math.round(this.flowBoost),
      isAirborne: this.airborne,
      isBoosting: this.boostTimer > 0,
      isWheelie: this.wheelieActive,
      airtime: this.airtime,
      lap: this.lap,
      totalLaps: this.track.config.laps,
      position: this.computePosition(),
      totalRiders: 1 + this.aiRacers.length,
      raceTimeMs: this.raceTimeMs,
      lapTimeMs: this.lapTimeMs,
      bestLapMs: this.bestLapMs,
      score: this.score,
      comboCount: this.comboCount,
      activeTrick: this.currentTrick ? { ...this.currentTrick } : null,
      recentCallout: this.recentCallout
        ? {
            text: this.recentCallout.text,
            points: this.recentCallout.points,
            tone: this.recentCallout.tone,
          }
        : null,
      wrongWay: this.wrongWay,
      offTrack: this.offTrack,
      crashed: this.crashTimer > 0,
      isFreeroam: Boolean(this.track.config.isFreeroam),
      isTimeTrial: Boolean(this.track.config.isTimeTrial),
    });
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = (): void => {
    if (this.disposed) return;

    const rawDt = this.clock.getDelta();
    const dt = Math.min(rawDt, 0.05);

    if (this.phase === 'countdown') {
      this.countdownTimer -= dt;
      const ceilVal = Math.ceil(this.countdownTimer);
      if (ceilVal !== this.lastCountdownBeep && ceilVal >= 0 && ceilVal <= 3) {
        this.lastCountdownBeep = ceilVal;
        this.audio.playCountdownBeep(ceilVal === 0);
      }
      if (this.countdownTimer <= 0) {
        this.phase = 'racing';
      }
    } else if (this.phase === 'racing') {
      this.raceTimeMs += dt * 1000;
      this.lapTimeMs += dt * 1000;
      this.updatePhysics(dt);
      this.updateAiRacers(dt);
      this.updateParticles(dt);
    } else {
      this.audio.update({
        discipline: this.bikeSpec.discipline,
        speedNorm: 0,
        throttle: false,
        airborne: false,
        roostIntensity: 0,
        active: false,
      });
    }

    this.updateCamera(dt);
    this.renderer.render(this.scene, this.camera);

    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.05) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.audio.dispose();
    this.clearWorld();
    this.contactShadowTex.dispose();
    for (const d of this.disposables) {
      d.dispose();
    }

    if (this.renderer.domElement.parentNode) {
      this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
    }
    this.renderer.dispose();
  }
}

// Keep unused vector helper reference clean
void _v3;
void _mRot;
