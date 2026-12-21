import { AbilityKind, FighterId } from './types';

export class RiftAudioEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private noiseBuffer: AudioBuffer | null = null;

  public unlock() {
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();
        this.noiseBuffer = this.buildNoiseBuffer(this.ctx);
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }
    } catch {
      // Ignore audio initialization failures on restricted browsers
    }
  }

  public setMuted(m: boolean) {
    this.muted = m;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private buildNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = ctx.sampleRate * 0.6;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  public playSwing(heavy = false) {
    if (this.muted || !this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(heavy ? 320 : 620, now);
    filter.frequency.exponentialRampToValueAtTime(heavy ? 110 : 210, now + (heavy ? 0.24 : 0.14));
    filter.Q.value = 1.8;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(heavy ? 0.26 : 0.16, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.26 : 0.15));

    src.connect(filter).connect(gain).connect(this.ctx.destination);
    src.start(now);
    src.stop(now + (heavy ? 0.28 : 0.16));
  }

  public playHit(heavy = false) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;

    // Low punch thud
    const osc = this.ctx.createOscillator();
    osc.type = heavy ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(heavy ? 165 : 210, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + (heavy ? 0.22 : 0.13));

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(heavy ? 0.36 : 0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.24 : 0.14));

    osc.connect(gain).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + (heavy ? 0.25 : 0.15));

    // Metallic/crimson crunch burst
    if (this.noiseBuffer) {
      const n = this.ctx.createBufferSource();
      n.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'highpass';
      bp.frequency.value = heavy ? 900 : 1400;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(heavy ? 0.24 : 0.14, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.14 : 0.08));
      n.connect(bp).connect(ng).connect(this.ctx.destination);
      n.start(now);
      n.stop(now + 0.15);
    }
  }

  public playParry(perfect = false) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const freqs = perfect ? [1080, 1620, 2440, 3240] : [920, 1480, 2240];
    for (let i = 0; i < freqs.length; i++) {
      const f = freqs[i];
      const osc = this.ctx.createOscillator();
      osc.type = perfect && i >= 2 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * (perfect ? 1.04 : 0.92), now + (perfect ? 0.36 : 0.28));
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(perfect ? 0.11 : 0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + (perfect ? 0.38 : 0.3));
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.4);
    }
  }

  public playGuardBreak() {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const thud = this.ctx.createOscillator();
    thud.type = 'sawtooth';
    thud.frequency.setValueAtTime(190, now);
    thud.frequency.exponentialRampToValueAtTime(38, now + 0.34);
    const tGain = this.ctx.createGain();
    tGain.gain.setValueAtTime(0.32, now);
    tGain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    thud.connect(tGain).connect(this.ctx.destination);
    thud.start(now);
    thud.stop(now + 0.38);

    for (const [idx, freq] of [1420, 1980, 2680].entries()) {
      const ping = this.ctx.createOscillator();
      ping.type = 'triangle';
      ping.frequency.setValueAtTime(freq, now + idx * 0.02);
      ping.frequency.exponentialRampToValueAtTime(freq * 0.62, now + 0.26);
      const pg = this.ctx.createGain();
      pg.gain.setValueAtTime(0.11, now + idx * 0.02);
      pg.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      ping.connect(pg).connect(this.ctx.destination);
      ping.start(now + idx * 0.02);
      ping.stop(now + 0.3);
    }
  }

  public playTransformChime() {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    for (const [idx, freq] of [440, 660, 880, 1320].entries()) {
      const offset = idx * 0.055;
      const osc = this.ctx.createOscillator();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now + offset);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.03, now + offset + 0.45);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, now + offset);
      gain.gain.linearRampToValueAtTime(0.085 / (1 + idx * 0.22), now + offset + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.52);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.55);
    }
  }

  public playDash() {
    if (this.muted || !this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'bandpass';
    lp.frequency.setValueAtTime(1100, now);
    lp.frequency.exponentialRampToValueAtTime(260, now + 0.16);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    src.connect(lp).connect(gain).connect(this.ctx.destination);
    src.start(now);
    src.stop(now + 0.2);
  }

  public playSpecial() {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.12);
    osc.frequency.exponentialRampToValueAtTime(65, now + 0.42);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1800, now);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
    osc.connect(lp).connect(gain).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.46);
  }

  public playBeam() {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(860, now + 0.08);
    osc.frequency.exponentialRampToValueAtTime(185, now + 0.5);
    const shimmer = this.ctx.createOscillator();
    shimmer.type = 'triangle';
    shimmer.frequency.setValueAtTime(560, now);
    shimmer.frequency.exponentialRampToValueAtTime(1280, now + 0.1);
    shimmer.frequency.exponentialRampToValueAtTime(360, now + 0.5);
    const sub = this.ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(140, now);
    sub.frequency.exponentialRampToValueAtTime(64, now + 0.5);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2900, now);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.26, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.52);
    const shimGain = this.ctx.createGain();
    shimGain.gain.setValueAtTime(0.1, now);
    shimGain.gain.exponentialRampToValueAtTime(0.001, now + 0.46);
    osc.connect(lp).connect(gain).connect(this.ctx.destination);
    shimmer.connect(shimGain).connect(this.ctx.destination);
    sub.connect(gain);
    osc.start(now);
    shimmer.start(now);
    sub.start(now);
    osc.stop(now + 0.54);
    shimmer.stop(now + 0.54);
    sub.stop(now + 0.54);
  }

  public playOutburst() {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const boom = this.ctx.createOscillator();
    boom.type = 'triangle';
    boom.frequency.setValueAtTime(195, now);
    boom.frequency.exponentialRampToValueAtTime(34, now + 0.52);
    const boomGain = this.ctx.createGain();
    boomGain.gain.setValueAtTime(0.36, now);
    boomGain.gain.exponentialRampToValueAtTime(0.001, now + 0.54);
    boom.connect(boomGain).connect(this.ctx.destination);
    boom.start(now);
    boom.stop(now + 0.56);

    const chime = this.ctx.createOscillator();
    chime.type = 'sine';
    chime.frequency.setValueAtTime(660, now);
    chime.frequency.exponentialRampToValueAtTime(1320, now + 0.25);
    const chimeGain = this.ctx.createGain();
    chimeGain.gain.setValueAtTime(0.14, now);
    chimeGain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    chime.connect(chimeGain).connect(this.ctx.destination);
    chime.start(now);
    chime.stop(now + 0.38);
  }

  public playGong() {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    for (const [f, amp] of [
      [98, 0.26],
      [147, 0.18],
      [221, 0.1],
    ]) {
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 0.96, now + 1.2);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(amp, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.25);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 1.3);
    }
  }

  public playFinisher() {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(26, now + 0.95);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.4, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.0);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 1.02);
    this.playHit(true);
  }

  public playHeartRip() {
    if (this.muted || !this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(480, now);
    bp.frequency.exponentialRampToValueAtTime(140, now + 0.38);
    bp.Q.value = 1.4;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.36, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    src.connect(bp).connect(gain).connect(this.ctx.destination);
    src.start(now);
    src.stop(now + 0.44);

    // Slow heavy heartbeat thump
    for (const offset of [0.22, 0.55]) {
      const beat = this.ctx.createOscillator();
      beat.type = 'sine';
      beat.frequency.setValueAtTime(75, now + offset);
      beat.frequency.exponentialRampToValueAtTime(32, now + offset + 0.16);
      const bg = this.ctx.createGain();
      bg.gain.setValueAtTime(0.32, now + offset);
      bg.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.18);
      beat.connect(bg).connect(this.ctx.destination);
      beat.start(now + offset);
      beat.stop(now + offset + 0.2);
    }
  }

  public playSever() {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.45);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.38, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.5);
    this.playHit(true);
  }

  public playShatter() {
    if (this.muted || !this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(1800, now);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.34, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    src.connect(hp).connect(gain).connect(this.ctx.destination);
    src.start(now);
    src.stop(now + 0.44);

    for (const freq of [1320, 1980, 2640]) {
      const ping = this.ctx.createOscillator();
      ping.type = 'triangle';
      ping.frequency.setValueAtTime(freq, now);
      ping.frequency.exponentialRampToValueAtTime(freq * 0.72, now + 0.22);
      const pg = this.ctx.createGain();
      pg.gain.setValueAtTime(0.11, now);
      pg.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      ping.connect(pg).connect(this.ctx.destination);
      ping.start(now);
      ping.stop(now + 0.25);
    }
  }

  public playFireEffect(heavy = false, kind?: AbilityKind | 'dash' | 'impact') {
    if (this.muted || !this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const isBeam = kind === 'beam' || kind === 'ultimate';
    const dur = isBeam ? 0.68 : heavy ? 0.56 : 0.36;

    // Deep combustion flame bloom
    const sub = this.ctx.createOscillator();
    sub.type = 'triangle';
    sub.frequency.setValueAtTime(heavy ? 128 : 152, now);
    sub.frequency.exponentialRampToValueAtTime(42, now + dur * 0.72);
    const subGain = this.ctx.createGain();
    subGain.gain.setValueAtTime(heavy ? 0.24 : 0.16, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + dur * 0.75);
    sub.connect(subGain).connect(this.ctx.destination);
    sub.start(now);
    sub.stop(now + dur * 0.8);

    // Roaring flame whoosh
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(240, now);
    bp.frequency.exponentialRampToValueAtTime(heavy || isBeam ? 1320 : 900, now + 0.14);
    bp.frequency.exponentialRampToValueAtTime(300, now + dur);
    bp.Q.value = 1.25;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(heavy ? 0.34 : 0.24, now + 0.045);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(bp).connect(gain).connect(this.ctx.destination);
    src.start(now);
    src.stop(now + dur + 0.02);

    // Crisp ember crackles
    const popCount = heavy || isBeam ? 4 : 2;
    for (let i = 0; i < popCount; i++) {
      const t = now + 0.045 + i * 0.085;
      const pop = this.ctx.createOscillator();
      pop.type = 'triangle';
      pop.frequency.setValueAtTime(1450 + i * 340, t);
      pop.frequency.exponentialRampToValueAtTime(460, t + 0.042);
      const pg = this.ctx.createGain();
      pg.gain.setValueAtTime(0.085, t);
      pg.gain.exponentialRampToValueAtTime(0.001, t + 0.048);
      pop.connect(pg).connect(this.ctx.destination);
      pop.start(t);
      pop.stop(t + 0.055);
    }
  }

  public playWaterEffect(heavy = false, kind?: AbilityKind | 'dash' | 'impact') {
    if (this.muted || !this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const isBeam = kind === 'beam' || kind === 'ultimate';
    const dur = isBeam ? 0.72 : heavy ? 0.6 : 0.42;

    // Deep surging ocean current + turbulent splash noise
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(360, now);
    bp.frequency.exponentialRampToValueAtTime(1680, now + 0.16);
    bp.frequency.exponentialRampToValueAtTime(460, now + dur);
    bp.Q.value = 1.05;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(heavy ? 0.28 : 0.21, now + 0.055);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(bp).connect(gain).connect(this.ctx.destination);
    src.start(now);
    src.stop(now + dur + 0.02);

    // Rich cascading bubbling water resonance (rapid pitch-rising liquid bubble pops)
    const bubbles: [number, number, number, number][] = isBeam || heavy
      ? [
          [0.02, 340, 860, 0.075],
          [0.07, 460, 1140, 0.075],
          [0.12, 390, 980, 0.085],
          [0.18, 580, 1380, 0.07],
          [0.24, 490, 1220, 0.08],
          [0.31, 650, 1520, 0.07],
          [0.39, 440, 1080, 0.08],
          [0.47, 530, 1310, 0.075],
        ]
      : [
          [0.02, 380, 920, 0.075],
          [0.08, 540, 1260, 0.075],
          [0.15, 430, 1060, 0.08],
          [0.22, 620, 1420, 0.07],
          [0.29, 510, 1190, 0.075],
        ];

    for (const [offset, f0, f1, popDur] of bubbles) {
      const drop = this.ctx.createOscillator();
      drop.type = 'sine';
      drop.frequency.setValueAtTime(f0, now + offset);
      drop.frequency.exponentialRampToValueAtTime(f1, now + offset + popDur);
      const dg = this.ctx.createGain();
      dg.gain.setValueAtTime(0.001, now + offset);
      dg.gain.linearRampToValueAtTime(heavy ? 0.11 : 0.085, now + offset + 0.012);
      dg.gain.exponentialRampToValueAtTime(0.001, now + offset + popDur + 0.015);
      drop.connect(dg).connect(this.ctx.destination);
      drop.start(now + offset);
      drop.stop(now + offset + popDur + 0.025);
    }
  }

  public playAirEffect(heavy = false, kind?: AbilityKind | 'dash' | 'impact') {
    if (this.muted || !this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const isBeam = kind === 'beam' || kind === 'ultimate';
    const dur = isBeam ? 0.68 : heavy ? 0.56 : 0.38;

    // Dual-layer rushing wind gusts
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(heavy ? 540 : 720, now);
    bp.frequency.exponentialRampToValueAtTime(heavy || isBeam ? 2150 : 1650, now + dur * 0.36);
    bp.frequency.exponentialRampToValueAtTime(320, now + dur);
    bp.Q.value = 3.0;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(heavy ? 0.36 : 0.27, now + 0.045);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(bp).connect(gain).connect(this.ctx.destination);
    src.start(now);
    src.stop(now + dur + 0.02);

    // Secondary airy rushing draft tail
    const draft = this.ctx.createBufferSource();
    draft.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.setValueAtTime(1400, now + 0.04);
    hp.frequency.exponentialRampToValueAtTime(640, now + dur);
    hp.Q.value = 1.6;
    const dg = this.ctx.createGain();
    dg.gain.setValueAtTime(0.001, now);
    dg.gain.linearRampToValueAtTime(heavy ? 0.2 : 0.14, now + 0.08);
    dg.gain.exponentialRampToValueAtTime(0.001, now + dur);
    draft.connect(hp).connect(dg).connect(this.ctx.destination);
    draft.start(now);
    draft.stop(now + dur + 0.02);

    // Whistling gale harmonic tone
    const whistle = this.ctx.createOscillator();
    whistle.type = 'sine';
    whistle.frequency.setValueAtTime(510, now);
    whistle.frequency.exponentialRampToValueAtTime(heavy || isBeam ? 1060 : 820, now + dur * 0.42);
    whistle.frequency.exponentialRampToValueAtTime(350, now + dur);
    const wg = this.ctx.createGain();
    wg.gain.setValueAtTime(0.001, now);
    wg.gain.linearRampToValueAtTime(heavy ? 0.088 : 0.062, now + 0.065);
    wg.gain.exponentialRampToValueAtTime(0.001, now + dur);
    whistle.connect(wg).connect(this.ctx.destination);
    whistle.start(now);
    whistle.stop(now + dur + 0.02);
  }

  public playEarthEffect(heavy = false, kind?: AbilityKind | 'dash' | 'impact') {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const isBeam = kind === 'beam' || kind === 'ultimate';
    const dur = isBeam ? 0.72 : heavy ? 0.62 : 0.44;

    // Deep tectonic seismic sub-bass rumble
    const sub = this.ctx.createOscillator();
    sub.type = 'triangle';
    sub.frequency.setValueAtTime(heavy ? 94 : 114, now);
    sub.frequency.exponentialRampToValueAtTime(26, now + dur);
    const sg = this.ctx.createGain();
    sg.gain.setValueAtTime(heavy ? 0.4 : 0.29, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + dur);
    sub.connect(sg).connect(this.ctx.destination);
    sub.start(now);
    sub.stop(now + dur + 0.02);

    // Secondary low tremor
    const rumble = this.ctx.createOscillator();
    rumble.type = 'sawtooth';
    rumble.frequency.setValueAtTime(66, now);
    rumble.frequency.exponentialRampToValueAtTime(32, now + dur * 0.85);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(220, now);
    const rg = this.ctx.createGain();
    rg.gain.setValueAtTime(heavy ? 0.2 : 0.13, now);
    rg.gain.exponentialRampToValueAtTime(0.001, now + dur);
    rumble.connect(lp).connect(rg).connect(this.ctx.destination);
    rumble.start(now);
    rumble.stop(now + dur + 0.02);

    // Crushing rock / gravel crunch burst
    if (this.noiseBuffer) {
      const rock = this.ctx.createBufferSource();
      rock.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'lowpass';
      bp.frequency.setValueAtTime(640, now);
      bp.frequency.exponentialRampToValueAtTime(150, now + dur);
      const rkg = this.ctx.createGain();
      rkg.gain.setValueAtTime(heavy ? 0.28 : 0.2, now);
      rkg.gain.exponentialRampToValueAtTime(0.001, now + dur * 0.9);
      rock.connect(bp).connect(rkg).connect(this.ctx.destination);
      rock.start(now);
      rock.stop(now + dur);

      // Crackling earth fissure snaps (sharp crisp gravel fractures)
      const cracks = heavy || isBeam ? [0.02, 0.08, 0.16, 0.25, 0.36] : [0.02, 0.1, 0.21];
      for (const offset of cracks) {
        const snap = this.ctx.createBufferSource();
        snap.buffer = this.noiseBuffer;
        const hp = this.ctx.createBiquadFilter();
        hp.type = 'bandpass';
        hp.frequency.setValueAtTime(1100 + offset * 950, now + offset);
        hp.Q.value = 2.4;
        const cGain = this.ctx.createGain();
        cGain.gain.setValueAtTime(heavy ? 0.22 : 0.16, now + offset);
        cGain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.065);
        snap.connect(hp).connect(cGain).connect(this.ctx.destination);
        snap.start(now + offset);
        snap.stop(now + offset + 0.075);
      }
    }
  }

  public playGlacierEffect(heavy = false, kind?: AbilityKind | 'dash' | 'impact') {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const isBeam = kind === 'beam' || kind === 'ultimate';
    const dur = isBeam ? 0.72 : heavy ? 0.64 : 0.45;

    // Deep glacier shelf fracture & arctic sub-groan
    const crack = this.ctx.createOscillator();
    crack.type = 'triangle';
    crack.frequency.setValueAtTime(heavy ? 185 : 215, now);
    crack.frequency.exponentialRampToValueAtTime(32, now + 0.28);
    const cg = this.ctx.createGain();
    cg.gain.setValueAtTime(heavy ? 0.35 : 0.25, now);
    cg.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    crack.connect(cg).connect(this.ctx.destination);
    crack.start(now);
    crack.stop(now + 0.32);

    // High crystalline glacier ice fractures & frost chimes
    const chimes: [number, number][] = heavy || isBeam
      ? [
          [0.01, 1780],
          [0.05, 2420],
          [0.10, 3060],
          [0.16, 3680],
        ]
      : [
          [0.01, 1850],
          [0.06, 2520],
          [0.12, 3140],
        ];
    for (const [offset, freq] of chimes) {
      const chime = this.ctx.createOscillator();
      chime.type = 'sine';
      chime.frequency.setValueAtTime(freq, now + offset);
      chime.frequency.exponentialRampToValueAtTime(freq * 0.91, now + offset + 0.24);
      const hg = this.ctx.createGain();
      hg.gain.setValueAtTime(0.001, now + offset);
      hg.gain.linearRampToValueAtTime(heavy ? 0.085 : 0.06, now + offset + 0.014);
      hg.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.28);
      chime.connect(hg).connect(this.ctx.destination);
      chime.start(now + offset);
      chime.stop(now + offset + 0.3);
    }

    // Freezing snowstorm / arctic glacier wind hiss
    if (this.noiseBuffer) {
      const snow = this.ctx.createBufferSource();
      snow.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2400, now);
      bp.frequency.exponentialRampToValueAtTime(920, now + dur);
      bp.Q.value = 1.75;
      const sg = this.ctx.createGain();
      sg.gain.setValueAtTime(0.001, now);
      sg.gain.linearRampToValueAtTime(heavy ? 0.22 : 0.15, now + 0.04);
      sg.gain.exponentialRampToValueAtTime(0.001, now + dur);
      snow.connect(bp).connect(sg).connect(this.ctx.destination);
      snow.start(now);
      snow.stop(now + dur + 0.02);
    }
  }

  public playDarkEffect(heavy = false, kind?: AbilityKind | 'dash' | 'impact') {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const isBeam = kind === 'beam' || kind === 'ultimate';
    const dur = isBeam ? 0.72 : heavy ? 0.64 : 0.45;

    // Deep abyssal void sub-bass
    const sub = this.ctx.createOscillator();
    sub.type = 'triangle';
    sub.frequency.setValueAtTime(heavy ? 95 : 108, now);
    sub.frequency.exponentialRampToValueAtTime(26, now + dur);
    const sg = this.ctx.createGain();
    sg.gain.setValueAtTime(heavy ? 0.38 : 0.28, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + dur);
    sub.connect(sg).connect(this.ctx.destination);
    sub.start(now);
    sub.stop(now + dur + 0.02);

    // Ominous dark magic sawtooth drone
    const omen = this.ctx.createOscillator();
    omen.type = 'sawtooth';
    omen.frequency.setValueAtTime(132, now);
    omen.frequency.exponentialRampToValueAtTime(36, now + dur * 0.9);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(340, now);
    lp.frequency.exponentialRampToValueAtTime(120, now + dur);
    const og = this.ctx.createGain();
    og.gain.setValueAtTime(heavy ? 0.16 : 0.11, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + dur);
    omen.connect(lp).connect(og).connect(this.ctx.destination);
    omen.start(now);
    omen.stop(now + dur + 0.02);

    // Whispering shadow smoke whoosh
    if (this.noiseBuffer) {
      const smoke = this.ctx.createBufferSource();
      smoke.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(540, now);
      bp.frequency.exponentialRampToValueAtTime(210, now + dur);
      bp.Q.value = 1.9;
      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.001, now);
      nGain.gain.linearRampToValueAtTime(heavy ? 0.24 : 0.17, now + 0.05);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      smoke.connect(bp).connect(nGain).connect(this.ctx.destination);
      smoke.start(now);
      smoke.stop(now + dur + 0.02);
    }
  }

  public playPoisonEffect(heavy = false, kind?: AbilityKind | 'dash' | 'impact') {
    if (this.muted || !this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const isBeam = kind === 'beam' || kind === 'ultimate';
    const dur = isBeam ? 0.66 : heavy ? 0.56 : 0.4;

    // Serpent hiss (sharp high-Q sibilance)
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(3200, now);
    bp.frequency.exponentialRampToValueAtTime(1800, now + dur);
    bp.Q.value = 3.2;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(heavy ? 0.24 : 0.17, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(bp).connect(gain).connect(this.ctx.destination);
    src.start(now);
    src.stop(now + dur + 0.02);

    // Venomous strike sweep
    const venom = this.ctx.createOscillator();
    venom.type = 'sawtooth';
    venom.frequency.setValueAtTime(heavy ? 240 : 280, now);
    venom.frequency.exponentialRampToValueAtTime(75, now + dur * 0.75);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(780, now);
    const vg = this.ctx.createGain();
    vg.gain.setValueAtTime(heavy ? 0.15 : 0.1, now);
    vg.gain.exponentialRampToValueAtTime(0.001, now + dur * 0.8);
    venom.connect(lp).connect(vg).connect(this.ctx.destination);
    venom.start(now);
    venom.stop(now + dur);
  }

  public playDivineEffect(heavy = false, kind?: AbilityKind | 'dash' | 'impact') {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const isBeam = kind === 'beam' || kind === 'ultimate';
    const dur = isBeam ? 0.88 : heavy ? 0.74 : 0.52;

    // Warm resonant Devas divine hums (layered fundamental + fifth + octave with subtle shimmer)
    const humBus = this.ctx.createGain();
    humBus.gain.setValueAtTime(0.001, now);
    humBus.gain.linearRampToValueAtTime(heavy || isBeam ? 0.18 : 0.13, now + 0.07);
    humBus.gain.exponentialRampToValueAtTime(0.001, now + dur);
    humBus.connect(this.ctx.destination);

    // Subtle harmonic shimmer modulation on the hum bus
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.frequency.value = 6.5;
    lfoGain.gain.value = 0.035;
    lfo.connect(lfoGain).connect(humBus.gain);
    lfo.start(now);
    lfo.stop(now + dur + 0.03);

    for (const [idx, freq] of [196, 294, 392, 588].entries()) {
      const hum = this.ctx.createOscillator();
      hum.type = idx === 0 ? 'triangle' : 'sine';
      hum.frequency.setValueAtTime(freq, now);
      hum.frequency.exponentialRampToValueAtTime(freq * 1.008, now + dur);
      const voiceGain = this.ctx.createGain();
      voiceGain.gain.value = 0.52 / (idx + 1);
      hum.connect(voiceGain).connect(humBus);
      hum.start(now);
      hum.stop(now + dur + 0.03);
    }

    // Sacred harmonic temple chord shimmer (528 Hz, 792 Hz, 1056 Hz)
    for (const [idx, freq] of [528, 792, 1056].entries()) {
      const osc = this.ctx.createOscillator();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.02);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.012, now + dur * 0.9);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, now + idx * 0.02);
      gain.gain.linearRampToValueAtTime((heavy ? 0.085 : 0.06) / (idx + 1), now + idx * 0.02 + 0.045);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur * 0.92);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(now + idx * 0.02);
      osc.stop(now + dur + 0.02);
    }
  }

  public playElementalSound(
    fighterId: FighterId,
    heavy = false,
    kind?: AbilityKind | 'dash' | 'impact',
  ) {
    if (
      fighterId === 'pirena' ||
      fighterId === 'alipato' ||
      fighterId === 'arde' ||
      fighterId === 'lavanea' ||
      fighterId === 'mira'
    ) {
      this.playFireEffect(heavy, kind);
    } else if (fighterId === 'alena' || fighterId === 'agua' || fighterId === 'celebes') {
      this.playWaterEffect(heavy, kind);
    } else if (
      fighterId === 'amihan' ||
      fighterId === 'avilan' ||
      fighterId === 'erenea' ||
      fighterId === 'lira'
    ) {
      this.playAirEffect(heavy, kind);
    } else if (fighterId === 'danaya' || fighterId === 'sari_a' || fighterId === 'harahem') {
      this.playEarthEffect(heavy, kind);
    } else if (fighterId === 'mitena') {
      this.playGlacierEffect(heavy, kind);
    } else if (fighterId === 'ether') {
      this.playPoisonEffect(heavy, kind);
    } else if (fighterId === 'gargan' || fighterId === 'adhara' || fighterId === 'avria') {
      this.playDarkEffect(heavy, kind);
    } else if (
      fighterId === 'emre' ||
      fighterId === 'cassiopea' ||
      fighterId === 'minea' ||
      fighterId === 'haliya'
    ) {
      this.playDivineEffect(heavy, kind);
    }
  }

  public dispose() {
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}

export type VoiceActionType =
  | 'light'
  | 'light1'
  | 'light2'
  | 'light3'
  | 'heavy'
  | 'special'
  | 'ability1'
  | 'ability2'
  | 'ability3'
  | 'ability4'
  | 'ability5'
  | 'wave'
  | 'strike'
  | 'beam'
  | 'outburst'
  | 'ultimate'
  | 'finisher'
  | 'death'
  | 'bark'
  | 'victory';

export interface VoiceQueueItem {
  fighterId: FighterId;
  action: VoiceActionType;
  audioUrl?: string;
  transcript?: string;
  priority: number;
}

export class VoiceManager {
  private static instance: VoiceManager;
  private voiceMap: Record<string, string> = {};
  private transcriptMap: Record<string, string> = {};
  private audioElements: Record<string, HTMLAudioElement> = {};
  private queue: VoiceQueueItem[] = [];
  private currentAudio: HTMLAudioElement | null = null;
  private currentItem: VoiceQueueItem | null = null;
  private isPlaying = false;
  private enabled = true;
  private volume = 0.95;

  private constructor() {
    this.initDefaultTranscripts();
  }

  public static getInstance(): VoiceManager {
    if (!VoiceManager.instance) {
      VoiceManager.instance = new VoiceManager();
    }
    return VoiceManager.instance;
  }

  public setEnabled(flag: boolean) {
    this.enabled = flag;
    if (!flag) {
      this.clearQueue();
    }
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.currentAudio) {
      this.currentAudio.volume = this.volume;
    }
  }

  public setVoiceUrl(fighterId: FighterId, action: VoiceActionType, url: string, transcript?: string) {
    const key = `${fighterId}:${action}`;
    const trimmed = url.trim();
    if (trimmed) {
      this.voiceMap[key] = trimmed;
      if (transcript) this.transcriptMap[key] = transcript;
      const audio = new Audio(trimmed);
      audio.preload = 'auto';
      this.audioElements[key] = audio;
    } else {
      delete this.voiceMap[key];
      delete this.audioElements[key];
      if (transcript) delete this.transcriptMap[key];
    }
  }

  public getVoiceUrl(fighterId: FighterId, action: VoiceActionType): string {
    return this.voiceMap[`${fighterId}:${action}`] || '';
  }

  public getTranscript(fighterId: FighterId, action: VoiceActionType): string {
    return this.transcriptMap[`${fighterId}:${action}`] || '';
  }

  /**
   * Enqueues a voice bark or death line for sequential playback.
   * If priority >= 9 (death / finisher), can interrupt or precede lower priority barks.
   */
  public queueVoice(fighterId: FighterId, action: VoiceActionType, priority = 5, customUrl?: string) {
    if (!this.enabled) return;

    const key = `${fighterId}:${action}`;
    const url = customUrl || this.voiceMap[key];
    const transcript = this.transcriptMap[key];

    const item: VoiceQueueItem = {
      fighterId,
      action,
      audioUrl: url,
      transcript,
      priority,
    };

    if (priority >= 9 && this.isPlaying && this.currentItem && this.currentItem.priority < 8) {
      if (this.currentAudio) {
        this.currentAudio.pause();
        this.currentAudio = null;
      }
      this.isPlaying = false;
      this.queue.unshift(item);
      this.processQueue();
      return;
    }

    if (priority >= 8) {
      const idx = this.queue.findIndex((q) => q.priority < priority);
      if (idx !== -1) {
        this.queue.splice(idx, 0, item);
      } else {
        this.queue.push(item);
      }
    } else {
      if (this.queue.length >= 4) {
        this.queue.shift();
      }
      this.queue.push(item);
    }

    if (!this.isPlaying) {
      this.processQueue();
    }
  }

  public playVoice(fighterId: FighterId, action: VoiceActionType, priority = 5) {
    this.queueVoice(fighterId, action, priority);
  }

  /**
   * Maps an ability type or action to an audio file path/URL.
   */
  public mapAbilityAudio(
    characterId: FighterId,
    abilityType: AbilityKind | VoiceActionType,
    audioUrl: string,
    transcript?: string,
  ) {
    this.setVoiceUrl(characterId, abilityType as VoiceActionType, audioUrl, transcript);
  }

  /**
   * Plays or queues an ability audio shout sequentially.
   */
  public playAbility(characterId: FighterId, abilityType: AbilityKind | VoiceActionType, priority = 6) {
    this.queueVoice(characterId, abilityType as VoiceActionType, priority);
  }

  /**
   * Sequentially plays a combat bark for the character.
   */
  public playCombatBark(characterId: FighterId, customUrl?: string) {
    this.queueVoice(characterId, 'bark', 4, customUrl);
  }

  /**
   * Sequentially plays a death line when a character falls or is executed.
   */
  public playDeathLine(characterId: FighterId, customUrl?: string) {
    this.queueVoice(characterId, 'death', 10, customUrl);
  }

  /**
   * Sequentially plays a victory line upon match conclusion.
   */
  public playVictoryLine(characterId: FighterId, customUrl?: string) {
    this.queueVoice(characterId, 'victory', 9, customUrl);
  }

  private processQueue() {
    if (!this.enabled || this.queue.length === 0) {
      this.isPlaying = false;
      this.currentItem = null;
      this.currentAudio = null;
      return;
    }

    this.isPlaying = true;
    const nextItem = this.queue.shift()!;
    this.currentItem = nextItem;

    if (nextItem.audioUrl) {
      try {
        const audio = new Audio(nextItem.audioUrl);
        audio.volume = this.volume;
        this.currentAudio = audio;

        const onDone = () => {
          audio.removeEventListener('ended', onDone);
          audio.removeEventListener('error', onDone);
          setTimeout(() => this.processQueue(), 120);
        };

        audio.addEventListener('ended', onDone);
        audio.addEventListener('error', onDone);

        void audio.play().catch(() => {
          onDone();
        });
        return;
      } catch {
        // Fallback
      }
    }

    // Default duration for simulated pacing when raw clip URL is pending
    setTimeout(() => {
      this.processQueue();
    }, 450);
  }

  public clearQueue() {
    this.queue = [];
    if (this.currentAudio) {
      this.currentAudio.pause();
      this.currentAudio = null;
    }
    this.isPlaying = false;
    this.currentItem = null;
  }

  public isSpeaking(): boolean {
    return this.isPlaying;
  }

  public getCurrentItem(): VoiceQueueItem | null {
    return this.currentItem;
  }

  public exportMappings(): string {
    return JSON.stringify(this.voiceMap, null, 2);
  }

  public importMappings(jsonStr: string) {
    try {
      const parsed = JSON.parse(jsonStr) as Record<string, string>;
      this.voiceMap = parsed;
      this.audioElements = {};
      for (const [key, url] of Object.entries(parsed)) {
        if (url) {
          const audio = new Audio(url);
          audio.preload = 'auto';
          this.audioElements[key] = audio;
        }
      }
    } catch {
      // ignore
    }
  }

  private initDefaultTranscripts() {
    const t = this.transcriptMap;
    // Pirena
    t['pirena:bark'] = 'Hathoria ang maghahari sa buong Encantadia!';
    t['pirena:wave'] = 'Apoy ng Hathoria!';
    t['pirena:strike'] = 'Liyab ng mga patalim!';
    t['pirena:beam'] = 'Brilyante ng Apoy, sunugin ang aking kaaway!';
    t['pirena:outburst'] = 'Pashnea! Hindi mo ako matatalo!';
    t['pirena:ultimate'] = 'Supernova ng Hathoria!';
    t['pirena:finisher'] = 'Maglaho ka sa abo!';
    t['pirena:death'] = 'Hindi ito maaari... Lireo...';
    t['pirena:victory'] = 'Walang makapipigil sa Reyna ng Apoy!';

    // Amihan
    t['amihan:bark'] = 'Para sa kapayapaan ng Lireo at Encantadia!';
    t['amihan:wave'] = 'Hampas ng hangin!';
    t['amihan:strike'] = 'Lipad ng Lireo!';
    t['amihan:beam'] = 'Brilyante ng Hangin, gabayan mo ako!';
    t['amihan:outburst'] = 'Bagyo ng katarungan!';
    t['amihan:ultimate'] = 'Tawag ng Amihan!';
    t['amihan:finisher'] = 'Ito ang hatol ng Lireo!';
    t['amihan:death'] = 'Lira... Encantadia... patawad...';
    t['amihan:victory'] = 'Mananatiling malaya ang Encantadia!';

    // Danaya
    t['danaya:bark'] = 'Ipagtatanggol ko ang Inang Lupa!';
    t['danaya:wave'] = 'Bato ng Sapiro!';
    t['danaya:strike'] = 'Lakas ng lupa!';
    t['danaya:beam'] = 'Brilyante ng Lupa, panatilihin ang katatagan!';
    t['danaya:outburst'] = 'Lindol ng Encantadia!';
    t['danaya:ultimate'] = 'Paggising ng kabundukan!';
    t['danaya:finisher'] = 'Bumalik ka sa alabok!';
    t['danaya:death'] = 'Inang Lupa...';
    t['danaya:victory'] = 'Matatag ang Sapiro at Lireo!';

    // Alena
    t['alena:bark'] = 'Dinggin ninyo ang tinig ng karagatan!';
    t['alena:wave'] = 'Agos ng tubig!';
    t['alena:strike'] = 'Daluyong ng Adamya!';
    t['alena:beam'] = 'Brilyante ng Tubig, hugasan ang kasamaan!';
    t['alena:outburst'] = 'Awit ng pag-ibig at kapayapaan!';
    t['alena:ultimate'] = 'Delubyo ng karagatan!';
    t['alena:finisher'] = 'Lulunurin ka sa kawalan!';
    t['alena:death'] = 'Kahlil... aking anak...';
    t['alena:victory'] = 'Tahimik na muli ang katubigan.';

    // Mitena
    t['mitena:bark'] = 'Yeyelo ang buong Encantadia sa aking kapangyarihan!';
    t['mitena:beam'] = 'Esperanto! Yelo ng Mine-a-ve!';
    t['mitena:outburst'] = 'Mamatay kayo sa lamig!';
    t['mitena:ultimate'] = 'Absolute Zero!';
    t['mitena:finisher'] = 'Maging yelong basag ka magpakailanman!';
    t['mitena:death'] = 'Hindi matutunaw ang aking poot...';
    t['mitena:victory'] = 'Mine-a-ve ang maghahari sa mundo!';

    // Minea
    t['minea:bark'] = 'Sa bisa ng apat na brilyante, ako ang Ynang Reyna!';
    t['minea:beam'] = 'Apat na elemento, magkaisa!';
    t['minea:outburst'] = 'Hatol ng Inang Reyna!';
    t['minea:ultimate'] = 'Liwanag ng apat na hiyas!';
    t['minea:finisher'] = 'Ito ang kaparusahan sa nagtaksil!';
    t['minea:death'] = 'Mga anak ko... magkaisa kayo...';
    t['minea:victory'] = 'Payapa ang kaharian ng Lireo!';

    // Cassiopea
    t['cassiopea:bark'] = 'Nakatala na sa mga bituin ang iyong kapalaran!';
    t['cassiopea:beam'] = 'Tusok ng Kabilan!';
    t['cassiopea:outburst'] = 'Mata ng Encantadia!';
    t['cassiopea:ultimate'] = 'Propesiya ng kadiliman at liwanag!';
    t['cassiopea:finisher'] = 'Hatiin ang iyong kaluluwa!';
    t['cassiopea:death'] = 'Ang propesiya... matutupad pa rin...';
    t['cassiopea:victory'] = 'Nakita ko na ang tagumpay na ito.';

    // Gargan
    t['gargan:bark'] = 'Lalamunin ka ng Brilyante ng Kadiliman!';
    t['gargan:beam'] = 'Kera! Dilim!';
    t['gargan:finisher'] = 'Hatiin sa dalawa ang iyong laman!';
    t['gargan:death'] = 'Kadiliman... sumpain ka...';
    t['gargan:victory'] = 'Nanginginig kayo sa takot!';

    // Adhara
    t['adhara:bark'] = 'Akin ang iyong kaluluwa!';
    t['adhara:finisher'] = 'Dudukutin ko ang iyong puso!';
    t['adhara:death'] = 'Babalik ako mula sa Balaak...';
    t['adhara:victory'] = 'Puno na ang aking soul cage!';

    // Avria
    t['avria:bark'] = 'Muling babangon ang dakilang Etheria!';
    t['avria:beam'] = 'Sumpa ng mga Hera!';
    t['avria:finisher'] = 'Putulin ang ulo ng lapastangan!';
    t['avria:death'] = 'Etheria... kailanman hindi mamamatay!';
    t['avria:victory'] = 'Nakatayo ang imperyo ng Etheria!';

    // Ether
    t['ether:bark'] = 'Lalaganap ang aking lason sa lahat ng sulok!';
    t['ether:beam'] = 'Tuklaw ng ahas!';
    t['ether:finisher'] = 'Lason ang kikitil sa iyong hininga!';
    t['ether:death'] = 'Emre... isinusumpa kita...';
    t['ether:victory'] = 'Yuyukod ang lahat sa bathaluman ng lason!';

    // Emre
    t['emre:bark'] = 'Maging saksi sa banal na liwanag ng Devas!';
    t['emre:beam'] = 'Banal na hatol ng Bathala!';
    t['emre:finisher'] = 'Dudurugin ka ng banal na liwanag!';
    t['emre:death'] = 'Nagdilim ang kalangitan...';
    t['emre:victory'] = 'Mapanatili ang kaayusan sa Encantadia!';

    // Arde
    t['arde:bark'] = 'Masusunog kayo sa impiyerno ng Balaak!';
    t['arde:beam'] = 'Buga ng Dragon!';
    t['arde:finisher'] = 'Lalamunin ka ng apoy ng dragon!';
    t['arde:death'] = 'Muling mag-aapoy ang Balaak!';
    t['arde:victory'] = 'Abo na lamang ang natira sa iyo!';

    // Haliya
    t['haliya:bark'] = 'Liwanag ng kambal na buwan, pawiin ang kadiliman!';
    t['haliya:beam'] = 'Sinag ng buwan!';
    t['haliya:finisher'] = 'Eclipse ang tatapos sa iyo!';
    t['haliya:death'] = 'Nalubog ang buwan...';
    t['haliya:victory'] = 'Maliwanag ang gabi ng tagumpay.';

    // Agua
    t['agua:bark'] = 'Ako ang diwa ng Brilyante ng Tubig!';
    t['agua:beam'] = 'Maelstrom torrent!';
    t['agua:finisher'] = 'Lunurin at basagin!';
    t['agua:death'] = 'Natuyo ang agos...';
    t['agua:victory'] = 'Malinis at malalim ang karagatan!';

    // Alipato
    t['alipato:bark'] = 'Kislap ng apoy, tupukin ang kalaban!';
    t['alipato:beam'] = 'Bagot ng apoy!';
    t['alipato:finisher'] = 'Tupok ang iyong ulo!';
    t['alipato:death'] = 'Namatay ang ningas...';
    t['alipato:victory'] = 'Nagliliyab ang tagumpay!';

    // Sari-a
    t['sari_a:bark'] = 'Ang kagubatan ay laging magtatanggol!';
    t['sari_a:beam'] = 'Ugat ng kalikasan!';
    t['sari_a:finisher'] = 'Balutin ka ng mga tinik!';
    t['sari_a:death'] = 'Nalanta ang bulaklak...';
    t['sari_a:victory'] = 'Namumulaklak ang kapayapaan!';

    // Avilan
    t['avilan:bark'] = 'Sa ngalan ng mga Mulawin, lilipad ang katarungan!';
    t['avilan:beam'] = 'Hagupit ng mga pakpak sa kalangitan!';
    t['avilan:outburst'] = 'Bagyo ng mga balahibo!';
    t['avilan:ultimate'] = 'Banal na paghusga ng Mulawin!';
    t['avilan:finisher'] = 'Puputulin ng aking pakpak ang iyong kasamaan!';
    t['avilan:death'] = 'Babagsak man ang mga pakpak ko...';
    t['avilan:victory'] = 'Naghari ang kalayaan ng himpapawid!';

    // Lavanea
    t['lavanea:bark'] = 'Ako si Lavanea, ang sinaunang kambal-diwa ng Apoy!';
    t['lavanea:beam'] = 'Unang apoy ng Brilyante, magliyab!';
    t['lavanea:finisher'] = 'Maging abo ka sa sinaunang apoy!';
    t['lavanea:death'] = 'Bababalik ang liyab sa Brilyante...';
    t['lavanea:victory'] = 'Walang hihigit sa unang ningas ng apoy!';

    // Celebes
    t['celebes:bark'] = 'Ako si Celebes, ang sinaunang kambal-diwa ng Tubig!';
    t['celebes:beam'] = 'Agos ng unang karagatan, bumugso!';
    t['celebes:finisher'] = 'Lulunurin ka ng sinaunang tubig!';
    t['celebes:death'] = 'Huhupa ang alon ngunit hindi mawawala...';
    t['celebes:victory'] = 'Payapa ngunit makapangyarihan ang karagatan!';

    // Harahem
    t['harahem:bark'] = 'Ako si Harahem, ang sinaunang kambal-diwa ng Lupa!';
    t['harahem:beam'] = 'Kapangyarihan ng unang kabundukan!';
    t['harahem:finisher'] = 'Babagsak sa iyo ang bigat ng lupa!';
    t['harahem:death'] = 'Sa alabok ng lupa ako magpapahinga...';
    t['harahem:victory'] = 'Hindi matitinag ang haligi ng lupa!';

    // Erenea
    t['erenea:bark'] = 'Ako si Erenea, ang sinaunang kambal-diwa ng Hangin!';
    t['erenea:beam'] = 'Unang hangin ng Encantadia, umihip!';
    t['erenea:finisher'] = 'Pupunitin ka ng sinaunang bagyo!';
    t['erenea:death'] = 'Maglalaho ako kasabay ng hangin...';
    t['erenea:victory'] = 'Malaya ang himpapawid sa habang panahon!';

    // Lira
    t['lira:bark'] = 'Para kay Inang Amihan at sa kaharian ng Lireo!';
    t['lira:beam'] = 'Brilyante ng Hangin, pakinggan ang aking awit!';
    t['lira:finisher'] = 'Para sa kapayapaan ng Encantadia!';
    t['lira:death'] = 'Ina... patawad...';
    t['lira:victory'] = 'Lagi akong mananatili para sa Lireo!';

    // Mira
    t['mira:bark'] = 'Taglay ko ang apoy ni Pirena at puso ng Lireo!';
    t['mira:beam'] = 'Liyab ng Brilyante ng Apoy!';
    t['mira:finisher'] = 'Matutupok ang kasamaan sa aking apoy!';
    t['mira:death'] = 'Lira... Inang Pirena...';
    t['mira:victory'] = 'Apoy at tapang ang nagtagumpay!';
  }
}

export const voiceManager = VoiceManager.getInstance();
