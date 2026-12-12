import type { Discipline } from './types';

export class DirtAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private engineOsc: OscillatorNode | null = null;
  private engineSubOsc: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private roostGain: GainNode | null = null;
  private roostFilter: BiquadFilterNode | null = null;
  private muted = false;
  private initialized = false;
  private lastHubClickTime = 0;

  public init(): void {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    this.ctx = ctx;

    const master = ctx.createGain();
    master.gain.value = this.muted ? 0 : 0.35;
    master.connect(ctx.destination);
    this.masterGain = master;

    // 1. MX Engine Oscillator Pair
    const engineFilter = ctx.createBiquadFilter();
    engineFilter.type = 'lowpass';
    engineFilter.frequency.value = 280;
    engineFilter.Q.value = 3.2;

    const engineGain = ctx.createGain();
    engineGain.gain.value = 0;

    const osc1 = ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc1.frequency.value = 55;

    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.value = 27.5;

    osc1.connect(engineFilter);
    osc2.connect(engineFilter);
    engineFilter.connect(engineGain);
    engineGain.connect(master);

    osc1.start();
    osc2.start();

    this.engineOsc = osc1;
    this.engineSubOsc = osc2;
    this.engineFilter = engineFilter;
    this.engineGain = engineGain;

    // 2. Shared Noise Buffer for Wind & Dirt Roost
    const bufferSize = ctx.sampleRate * 2;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1;
    }

    const windSource = ctx.createBufferSource();
    windSource.buffer = noiseBuffer;
    windSource.loop = true;

    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 400;
    windFilter.Q.value = 0.7;

    const windGain = ctx.createGain();
    windGain.gain.value = 0;

    windSource.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(master);
    windSource.start();

    this.windFilter = windFilter;
    this.windGain = windGain;

    const roostSource = ctx.createBufferSource();
    roostSource.buffer = noiseBuffer;
    roostSource.loop = true;

    const roostFilter = ctx.createBiquadFilter();
    roostFilter.type = 'bandpass';
    roostFilter.frequency.value = 950;
    roostFilter.Q.value = 1.1;

    const roostGain = ctx.createGain();
    roostGain.gain.value = 0;

    roostSource.connect(roostFilter);
    roostFilter.connect(roostGain);
    roostGain.connect(master);
    roostSource.start();

    this.roostFilter = roostFilter;
    this.roostGain = roostGain;

    this.initialized = true;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.35, this.ctx.currentTime, 0.04);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public update(params: {
    discipline: Discipline;
    speedNorm: number;
    throttle: boolean;
    airborne: boolean;
    roostIntensity: number;
    active: boolean;
  }): void {
    if (!this.initialized || !this.ctx || !this.engineGain || !this.engineOsc || !this.engineSubOsc || !this.engineFilter || !this.windGain || !this.windFilter || !this.roostGain || !this.roostFilter) {
      return;
    }

    const now = this.ctx.currentTime;
    if (!params.active) {
      this.engineGain.gain.setTargetAtTime(0, now, 0.08);
      this.windGain.gain.setTargetAtTime(0, now, 0.08);
      this.roostGain.gain.setTargetAtTime(0, now, 0.08);
      return;
    }

    const speedClamped = Math.max(0, Math.min(1.3, params.speedNorm));

    if (params.discipline === 'mx') {
      const targetRpm = 0.2 + speedClamped * 0.72 + (params.throttle ? 0.2 : 0) + (params.airborne && params.throttle ? 0.16 : 0);
      const baseFreq = 38 + targetRpm * 98;
      this.engineOsc.frequency.setTargetAtTime(baseFreq, now, 0.05);
      this.engineSubOsc.frequency.setTargetAtTime(baseFreq * 0.5, now, 0.05);
      this.engineFilter.frequency.setTargetAtTime(220 + targetRpm * 950, now, 0.06);
      this.engineGain.gain.setTargetAtTime(params.throttle ? 0.26 : 0.11, now, 0.06);
    } else if (params.discipline === 'snowboard') {
      // Snowboard: silent engine, crisp edge-carve hiss on snow
      this.engineGain.gain.setTargetAtTime(0, now, 0.05);
    } else {
      // MTB: silent engine, freehub buzz when coasting at speed!
      this.engineGain.gain.setTargetAtTime(0, now, 0.05);
      if (!params.throttle && speedClamped > 0.18 && !this.muted) {
        const clickInterval = Math.max(0.028, 0.095 - speedClamped * 0.065);
        if (now - this.lastHubClickTime > clickInterval) {
          this.lastHubClickTime = now;
          this.playFreehubTick(0.06 * Math.min(1, speedClamped));
        }
      }
    }

    // Wind rush scales with speed
    const windLevel = Math.max(0, speedClamped - 0.15) * (params.airborne ? 0.24 : 0.15);
    this.windGain.gain.setTargetAtTime(windLevel, now, 0.08);
    this.windFilter.frequency.setTargetAtTime(320 + speedClamped * 1100, now, 0.08);

    // Dirt tire noise when on ground
    const roostLevel = params.airborne ? 0 : Math.min(0.24, params.roostIntensity * 0.22);
    this.roostGain.gain.setTargetAtTime(roostLevel, now, 0.05);
    this.roostFilter.frequency.setTargetAtTime(650 + speedClamped * 600, now, 0.06);
  }

  private playFreehubTick(volume: number): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1950, now);
    osc.frequency.exponentialRampToValueAtTime(920, now + 0.014);
    g.gain.setValueAtTime(volume, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.016);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.018);
  }

  public playJump(): void {
    if (!this.initialized || !this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.18);
    g.gain.setValueAtTime(0.16, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.21);
  }

  public playLand(clean: boolean): void {
    if (!this.initialized || !this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;

    // Suspension thud
    const thud = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(125, now);
    thud.frequency.exponentialRampToValueAtTime(38, now + 0.16);
    g.gain.setValueAtTime(0.32, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    thud.connect(g);
    g.connect(this.masterGain);
    thud.start(now);
    thud.stop(now + 0.19);

    if (clean) {
      const chime = this.ctx.createOscillator();
      const cg = this.ctx.createGain();
      chime.type = 'triangle';
      chime.frequency.setValueAtTime(523.25, now);
      chime.frequency.setValueAtTime(659.25, now + 0.06);
      cg.gain.setValueAtTime(0.14, now);
      cg.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      chime.connect(cg);
      cg.connect(this.masterGain);
      chime.start(now);
      chime.stop(now + 0.25);
    }
  }

  public playCrash(): void {
    if (!this.initialized || !this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(130, now);
    osc.frequency.exponentialRampToValueAtTime(32, now + 0.35);
    g.gain.setValueAtTime(0.35, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.38);
  }

  public playCountdownBeep(finalGo: boolean): void {
    if (!this.initialized || !this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(finalGo ? 880 : 440, now);
    g.gain.setValueAtTime(0.22, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + (finalGo ? 0.32 : 0.15));
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + (finalGo ? 0.34 : 0.16));
  }

  public dispose(): void {
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
    this.initialized = false;
  }
}
