/**
 * Original procedural birthday instrumental soundtrack & sound effects engine.
 * Warm F-major piano-led melody, lush soft orchestral strings, sparkling bells/chimes,
 * and gentle celebratory percussion — 100% Web Audio API, zero copyrighted songs or 404 assets.
 */

export type MusicMood = 'gentle' | 'celebration' | 'finale';

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// Original 8-bar magical birthday progression in F major (4/4 feel, gentle 92 BPM)
interface BarChord {
  pad: number[]; // warm string voicing
  bass: number;
  melody: Array<{ beat: number; midi: number; dur: number; vel?: number }>;
  bells: Array<{ beat: number; midi: number }>;
}

const SCORE_BARS: BarChord[] = [
  {
    // Bar 1: Fmaj9 — warm wonder
    pad: [53, 57, 60, 64, 67],
    bass: 41,
    melody: [
      { beat: 0, midi: 69, dur: 1.5, vel: 0.9 },
      { beat: 1.5, midi: 72, dur: 0.5, vel: 0.72 },
      { beat: 2, midi: 76, dur: 1.5, vel: 0.95 },
      { beat: 3.5, midi: 74, dur: 0.5, vel: 0.75 },
    ],
    bells: [{ beat: 0, midi: 81 }, { beat: 2, midi: 84 }],
  },
  {
    // Bar 2: Dm9 — tender warmth
    pad: [50, 57, 60, 64, 69],
    bass: 38,
    melody: [
      { beat: 0, midi: 72, dur: 1.0, vel: 0.85 },
      { beat: 1, midi: 69, dur: 1.0, vel: 0.8 },
      { beat: 2, midi: 72, dur: 2.0, vel: 0.88 },
    ],
    bells: [{ beat: 2, midi: 81 }],
  },
  {
    // Bar 3: Bbmaj7 — hopeful lift
    pad: [46, 53, 57, 62, 65],
    bass: 34,
    melody: [
      { beat: 0, midi: 74, dur: 1.5, vel: 0.92 },
      { beat: 1.5, midi: 77, dur: 0.5, vel: 0.78 },
      { beat: 2, midi: 76, dur: 1.0, vel: 0.88 },
      { beat: 3, midi: 74, dur: 1.0, vel: 0.82 },
    ],
    bells: [{ beat: 0, midi: 86 }, { beat: 3, midi: 82 }],
  },
  {
    // Bar 4: C9sus4 -> C7 — gentle anticipation
    pad: [48, 55, 58, 62, 65],
    bass: 36,
    melody: [
      { beat: 0, midi: 72, dur: 1.5, vel: 0.85 },
      { beat: 1.5, midi: 74, dur: 0.5, vel: 0.75 },
      { beat: 2, midi: 72, dur: 1.0, vel: 0.84 },
      { beat: 3, midi: 67, dur: 1.0, vel: 0.74 },
    ],
    bells: [{ beat: 0, midi: 84 }, { beat: 2, midi: 79 }],
  },
  {
    // Bar 5: Am7 — sparkling rise
    pad: [52, 55, 60, 64, 67],
    bass: 45,
    melody: [
      { beat: 0, midi: 72, dur: 1.0, vel: 0.9 },
      { beat: 1, midi: 76, dur: 1.0, vel: 0.92 },
      { beat: 2, midi: 79, dur: 1.5, vel: 1.0 },
      { beat: 3.5, midi: 77, dur: 0.5, vel: 0.82 },
    ],
    bells: [{ beat: 0, midi: 84 }, { beat: 2, midi: 88 }],
  },
  {
    // Bar 6: Dm7 — heart-smile phrase
    pad: [50, 53, 57, 60, 64],
    bass: 38,
    melody: [
      { beat: 0, midi: 76, dur: 1.0, vel: 0.9 },
      { beat: 1, midi: 74, dur: 1.0, vel: 0.86 },
      { beat: 2, midi: 69, dur: 1.5, vel: 0.88 },
      { beat: 3.5, midi: 72, dur: 0.5, vel: 0.8 },
    ],
    bells: [{ beat: 2, midi: 81 }, { beat: 3.5, midi: 84 }],
  },
  {
    // Bar 7: Gm9 — joyous sweep
    pad: [43, 50, 53, 58, 62],
    bass: 43,
    melody: [
      { beat: 0, midi: 74, dur: 1.0, vel: 0.94 },
      { beat: 1, midi: 77, dur: 1.0, vel: 0.96 },
      { beat: 2, midi: 81, dur: 1.0, vel: 1.0 },
      { beat: 3, midi: 79, dur: 1.0, vel: 0.9 },
    ],
    bells: [{ beat: 0, midi: 86 }, { beat: 2, midi: 93 }],
  },
  {
    // Bar 8: C13 -> resolution back to Fmaj9
    pad: [48, 55, 58, 64, 69],
    bass: 36,
    melody: [
      { beat: 0, midi: 77, dur: 1.0, vel: 0.95 },
      { beat: 1, midi: 76, dur: 1.0, vel: 0.92 },
      { beat: 2, midi: 72, dur: 2.0, vel: 0.9 },
    ],
    bells: [{ beat: 0, midi: 88 }, { beat: 2, midi: 84 }],
  },
];

export class BirthdayAudioManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private recordDest: MediaStreamAudioDestinationNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private volume = 0.72;
  private isPlaying = false;
  private mood: MusicMood = 'gentle';
  private schedulerId: number | null = null;
  private applauseTimers: number[] = [];
  private barIndex = 0;
  private nextBarTime = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;
      this.masterGain.connect(this.ctx.destination);

      if (typeof this.ctx.createMediaStreamDestination === 'function') {
        this.recordDest = this.ctx.createMediaStreamDestination();
        this.masterGain.connect(this.recordDest);
      }

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.85;
      this.musicGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.9;
      this.sfxGain.connect(this.masterGain);

      const length = Math.floor(this.ctx.sampleRate * 1.4);
      const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public getRecordingStream(): MediaStream | null {
    this.ensureContext();
    return this.recordDest?.stream ?? null;
  }

  public unlock(): void {
    this.ensureContext();
  }

  public getVolume(): number {
    return this.volume;
  }

  public getIsPlaying(): boolean {
    return this.isPlaying;
  }

  public setVolume(value: number): void {
    this.volume = Math.max(0, Math.min(1, value));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.04);
    }
  }

  public setMood(mood: MusicMood): void {
    this.mood = mood;
  }

  public startMusic(mood?: MusicMood): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.musicGain) return;
    if (mood) this.mood = mood;
    if (this.isPlaying) return;

    this.isPlaying = true;
    this.musicGain.gain.cancelScheduledValues(ctx.currentTime);
    this.musicGain.gain.setValueAtTime(Math.max(0.01, this.musicGain.gain.value), ctx.currentTime);
    this.musicGain.gain.linearRampToValueAtTime(0.85, ctx.currentTime + 0.6);

    this.nextBarTime = ctx.currentTime + 0.08;
    this.scheduleLoop();
  }

  public pauseMusic(): void {
    if (!this.isPlaying) return;
    this.isPlaying = false;
    if (this.schedulerId !== null) {
      window.clearTimeout(this.schedulerId);
      this.schedulerId = null;
    }
    if (this.ctx && this.musicGain) {
      this.musicGain.gain.setTargetAtTime(0.001, this.ctx.currentTime, 0.14);
    }
  }

  public resumeMusic(): void {
    this.startMusic();
  }

  public toggleMusic(): boolean {
    if (this.isPlaying) {
      this.pauseMusic();
      return false;
    }
    this.startMusic();
    return true;
  }

  private scheduleLoop = (): void => {
    if (!this.isPlaying || !this.ctx || !this.musicGain) return;

    const bpm = this.mood === 'finale' ? 102 : this.mood === 'celebration' ? 96 : 88;
    const beatDur = 60 / bpm;
    const barDur = beatDur * 4;

    if (this.nextBarTime < this.ctx.currentTime - 0.15) {
      this.nextBarTime = this.ctx.currentTime + 0.05;
    }

    while (this.nextBarTime < this.ctx.currentTime + 0.9) {
      const bar = SCORE_BARS[this.barIndex % SCORE_BARS.length];
      this.scheduleBar(bar, this.nextBarTime, beatDur);
      this.nextBarTime += barDur;
      this.barIndex++;
    }

    this.schedulerId = window.setTimeout(this.scheduleLoop, 220);
  };

  private scheduleBar(bar: BarChord, startTime: number, beatDur: number): void {
    const ctx = this.ctx;
    const dest = this.musicGain;
    if (!ctx || !dest) return;

    const barDur = beatDur * 4;
    const stringLevel = this.mood === 'finale' ? 0.045 : this.mood === 'celebration' ? 0.036 : 0.028;

    // 1. Warm orchestral string pad (low-pass filtered soft saws/triangles)
    bar.pad.forEach((midi, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.value = midiToFreq(midi);
      osc.detune.value = (idx - 2) * 3.5;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = this.mood === 'finale' ? 1400 : 950;

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0008, startTime);
      g.gain.linearRampToValueAtTime(stringLevel, startTime + barDur * 0.25);
      g.gain.linearRampToValueAtTime(stringLevel * 0.78, startTime + barDur * 0.8);
      g.gain.exponentialRampToValueAtTime(0.0008, startTime + barDur + 0.4);

      osc.connect(filter);
      filter.connect(g);
      g.connect(dest);
      osc.start(startTime);
      osc.stop(startTime + barDur + 0.48);
    });

    // 2. Warm felt-piano bass foundation
    this.playPianoNote(bar.bass, startTime, beatDur * 3.6, 0.14);
    if (this.mood !== 'gentle') {
      this.playPianoNote(bar.bass + 7, startTime + beatDur * 2, beatDur * 1.8, 0.08);
    }

    // 3. Expressive piano-led original melody
    bar.melody.forEach((note) => {
      this.playPianoNote(
        note.midi,
        startTime + note.beat * beatDur,
        note.dur * beatDur * 1.25,
        0.13 * (note.vel ?? 1),
      );
    });

    // 4. Sparkling celesta bells / chimes
    const bellScale = this.mood === 'finale' ? 1.2 : 0.85;
    bar.bells.forEach((b) => {
      this.playBellNote(b.midi, startTime + b.beat * beatDur, 1.5, 0.055 * bellScale);
    });

    // 5. Gentle celebratory pulse (soft shaker + warm muffled kick on celebration/finale)
    if (this.mood === 'celebration' || this.mood === 'finale') {
      this.playSoftKick(startTime, this.mood === 'finale' ? 0.14 : 0.09);
      if (this.mood === 'finale') {
        this.playSoftKick(startTime + beatDur * 2, 0.1);
      }
      for (let i = 0; i < 4; i++) {
        this.playSoftShaker(startTime + i * beatDur + beatDur * 0.5, this.mood === 'finale' ? 0.04 : 0.024);
      }
    }
  }

  private playPianoNote(midi: number, time: number, dur: number, level: number): void {
    const ctx = this.ctx;
    const dest = this.musicGain;
    if (!ctx || !dest) return;

    const freq = midiToFreq(midi);
    const osc1 = ctx.createOscillator();
    osc1.type = 'triangle';
    osc1.frequency.value = freq;

    const osc2 = ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.value = freq * 2;
    const g2 = ctx.createGain();
    g2.gain.value = 0.22;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2200, time);
    filter.frequency.exponentialRampToValueAtTime(620, time + Math.max(0.25, dur));

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0008, time);
    env.gain.linearRampToValueAtTime(level, time + 0.016);
    env.gain.exponentialRampToValueAtTime(0.0008, time + dur + 0.18);

    osc1.connect(filter);
    osc2.connect(g2);
    g2.connect(filter);
    filter.connect(env);
    env.connect(dest);

    osc1.start(time);
    osc2.start(time);
    osc1.stop(time + dur + 0.22);
    osc2.stop(time + dur + 0.22);
  }

  private playBellNote(midi: number, time: number, dur: number, level: number): void {
    const ctx = this.ctx;
    const dest = this.musicGain ?? this.sfxGain;
    if (!ctx || !dest) return;

    const freq = midiToFreq(midi);
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq;

    const harmonic = ctx.createOscillator();
    harmonic.type = 'sine';
    harmonic.frequency.value = freq * 3;
    const hGain = ctx.createGain();
    hGain.gain.value = 0.11;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0006, time);
    env.gain.linearRampToValueAtTime(level, time + 0.008);
    env.gain.exponentialRampToValueAtTime(0.0006, time + dur);

    osc.connect(env);
    harmonic.connect(hGain);
    hGain.connect(env);
    env.connect(dest);

    osc.start(time);
    harmonic.start(time);
    osc.stop(time + dur + 0.05);
    harmonic.stop(time + dur + 0.05);
  }

  private playSoftKick(time: number, level: number): void {
    const ctx = this.ctx;
    const dest = this.musicGain;
    if (!ctx || !dest) return;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(98, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.18);
    const g = ctx.createGain();
    g.gain.setValueAtTime(level, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.22);
    osc.connect(g);
    g.connect(dest);
    osc.start(time);
    osc.stop(time + 0.24);
  }

  private playSoftShaker(time: number, level: number): void {
    const ctx = this.ctx;
    const dest = this.musicGain;
    if (!ctx || !dest || !this.noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 5200;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, time);
    g.gain.linearRampToValueAtTime(level, time + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.08);
    src.connect(hp);
    hp.connect(g);
    g.connect(dest);
    src.start(time);
    src.stop(time + 0.1);
  }

  // --- Interactive Sound Effects ---

  /** Magical gift unwrap: silk whoosh + ascending sparkle harp glissando */
  public playGiftUnwrap(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || !this.noiseBuffer) return;
    const now = ctx.currentTime;

    // Satin ribbon whoosh
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(600, now);
    bp.frequency.exponentialRampToValueAtTime(3400, now + 0.6);
    bp.Q.value = 2.0;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.18, now + 0.22);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.sfxGain);
    src.start(now);
    src.stop(now + 0.75);

    // Ascending magical harp shimmer (Fmaj9 pentatonic)
    const arp = [65, 69, 72, 76, 77, 81, 84, 88, 93];
    arp.forEach((m, i) => {
      this.playBellNote(m, now + 0.18 + i * 0.065, 1.4, 0.075);
    });
  }

  /** Soft candle blow puff + wishing bell cascade */
  public playCandleBlowOut(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || !this.noiseBuffer) return;
    const now = ctx.currentTime;

    // Gentle airy breath puff
    const puff = ctx.createBufferSource();
    puff.buffer = this.noiseBuffer;
    const lp = ctx.createBiquadFilter();
    lp.type = 'bandpass';
    lp.frequency.setValueAtTime(1100, now);
    lp.frequency.exponentialRampToValueAtTime(360, now + 0.55);
    lp.Q.value = 1.2;
    const pg = ctx.createGain();
    pg.gain.setValueAtTime(0.001, now);
    pg.gain.linearRampToValueAtTime(0.22, now + 0.08);
    pg.gain.exponentialRampToValueAtTime(0.001, now + 0.62);
    puff.connect(lp);
    lp.connect(pg);
    pg.connect(this.sfxGain);
    puff.start(now);
    puff.stop(now + 0.65);

    // Golden wish chimes
    const wishNotes = [72, 76, 79, 84, 88];
    wishNotes.forEach((m, i) => {
      this.playBellNote(m, now + 0.25 + i * 0.09, 2.0, 0.08);
    });
  }

  /** Subtle joyful balloon pop */
  public playBalloonPop(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || !this.noiseBuffer) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(85, now + 0.08);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.24, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.11);

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 2100;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.18, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    src.connect(bp);
    bp.connect(ng);
    ng.connect(this.sfxGain);
    src.start(now);
    src.stop(now + 0.07);
  }

  /** Crystalline sparkle twinkle for interactive stars */
  public playStarSparkle(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const pool = [81, 84, 86, 88, 91, 93];
    for (let i = 0; i < 4; i++) {
      const midi = pool[Math.floor(Math.random() * pool.length)];
      this.playBellNote(midi, now + i * 0.045, 1.3, 0.065);
    }
  }

  /** Festive confetti cannon pop + glittering shimmer */
  public playConfettiBurst(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || !this.noiseBuffer) return;
    const now = ctx.currentTime;

    const snap = ctx.createBufferSource();
    snap.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1650;
    bp.Q.value = 0.9;
    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0.32, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    snap.connect(bp);
    bp.connect(sg);
    sg.connect(this.sfxGain);
    snap.start(now);
    snap.stop(now + 0.2);

    const thump = ctx.createOscillator();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(190, now);
    thump.frequency.exponentialRampToValueAtTime(52, now + 0.13);
    const tg = ctx.createGain();
    tg.gain.setValueAtTime(0.32, now);
    tg.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    thump.connect(tg);
    tg.connect(this.sfxGain);
    thump.start(now);
    thump.stop(now + 0.17);

    [77, 81, 84].forEach((m, i) => {
      this.playBellNote(m, now + 0.06 + i * 0.055, 1.1, 0.06);
    });
  }

  /** Warm distant firework burst with delicate crackle */
  public playFireworkBoom(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || !this.noiseBuffer) return;
    const now = ctx.currentTime;

    const boom = ctx.createOscillator();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(115, now);
    boom.frequency.exponentialRampToValueAtTime(34, now + 0.35);
    const bg = ctx.createGain();
    bg.gain.setValueAtTime(0.24, now);
    bg.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    boom.connect(bg);
    bg.connect(this.sfxGain);
    boom.start(now);
    boom.stop(now + 0.4);

    const crackle = ctx.createBufferSource();
    crackle.buffer = this.noiseBuffer;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 3200;
    const cg = ctx.createGain();
    cg.gain.setValueAtTime(0.001, now + 0.04);
    cg.gain.linearRampToValueAtTime(0.11, now + 0.12);
    cg.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
    crackle.connect(hp);
    hp.connect(cg);
    cg.connect(this.sfxGain);
    crackle.start(now);
    crackle.stop(now + 0.76);
  }

  /** Crisp letter rustle + warm chord when opening the hidden surprise envelope */
  public playEnvelopeOpen(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const rustle = ctx.createBufferSource();
    rustle.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1800, now);
    bp.frequency.exponentialRampToValueAtTime(3400, now + 0.25);
    bp.Q.value = 1.6;
    const rg = ctx.createGain();
    rg.gain.setValueAtTime(0.001, now);
    rg.gain.linearRampToValueAtTime(0.12, now + 0.06);
    rg.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    rustle.connect(bp);
    bp.connect(rg);
    rg.connect(this.sfxGain);
    rustle.start(now);
    rustle.stop(now + 0.3);

    [69, 72, 76, 81].forEach((m, i) => {
      this.playBellNote(m, now + 0.12 + i * 0.07, 1.5, 0.055);
    });
  }

  /** Single realistic stereo hand-clap burst for rhythmic celebration clapping */
  public playClapHit(pan = 0, level = 0.14): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || !this.noiseBuffer) return;
    const now = ctx.currentTime;

    const out: AudioNode = ctx.createStereoPanner
      ? (() => {
          const p = ctx.createStereoPanner();
          p.pan.value = Math.max(-1, Math.min(1, pan));
          p.connect(this.sfxGain!);
          return p;
        })()
      : this.sfxGain;

    // Slight double-tap micro-transient mimics real cupped palms clapping
    [0, 0.011].forEach((offset, idx) => {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer!;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1050 + Math.random() * 650;
      bp.Q.value = 1.45;

      const g = ctx.createGain();
      const peak = level * (idx === 0 ? 1 : 0.52);
      g.gain.setValueAtTime(0.001, now + offset);
      g.gain.linearRampToValueAtTime(peak, now + offset + 0.004);
      g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.095);

      src.connect(bp);
      bp.connect(g);
      g.connect(out);
      src.start(now + offset);
      src.stop(now + offset + 0.11);
    });
  }

  /** Warm group applause from 4 friends clapping around the table */
  public playApplauseBurst(durationSec = 2.6): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const clapCount = Math.round(durationSec * 14);
    for (let i = 0; i < clapCount; i++) {
      const delayMs = i * (1000 / 14) + Math.random() * 48;
      const pan = -0.82 + Math.random() * 1.64;
      const fade = i < 4 ? (i + 1) / 4 : i > clapCount - 6 ? (clapCount - i) / 6 : 1;
      const timerId = window.setTimeout(() => {
        const idx = this.applauseTimers.indexOf(timerId);
        if (idx !== -1) this.applauseTimers.splice(idx, 1);
        if (!this.ctx || !this.sfxGain) return;
        this.playClapHit(pan, 0.095 * fade + Math.random() * 0.035);
      }, delayMs);
      this.applauseTimers.push(timerId);
    }
  }

  /** Crisp gentle cake-knife slice swoosh + joyful chime */
  public playCakeSlice(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || !this.noiseBuffer) return;
    const now = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(900, now);
    bp.frequency.exponentialRampToValueAtTime(2200, now + 0.32);
    bp.Q.value = 1.8;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.14, now + 0.1);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.sfxGain);
    src.start(now);
    src.stop(now + 0.4);

    [72, 76, 79, 84, 91].forEach((m, i) => {
      this.playBellNote(m, now + 0.28 + i * 0.065, 1.5, 0.075);
    });
  }

  public dispose(): void {
    this.pauseMusic();
    this.applauseTimers.forEach((id) => window.clearTimeout(id));
    this.applauseTimers = [];
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
      this.masterGain = null;
      this.musicGain = null;
      this.sfxGain = null;
      this.noiseBuffer = null;
    }
  }
}
