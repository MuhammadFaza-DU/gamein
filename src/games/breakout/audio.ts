/**
 * Audio Breakout — sintesis Web Audio, nol file.
 *
 * Karakter suara dibuat "berbahan batu": pukulan pendek dengan komponen noise,
 * bukan nada bersih. Bola dan paddle memakai nada; brick memakai noise.
 */

interface ToneOptions {
  type?: OscillatorType;
  from: number;
  to?: number;
  dur?: number;
  gain?: number;
  delay?: number;
}

interface NoiseOptions {
  dur?: number;
  gain?: number;
  /** Frekuensi highpass bila `lp` tidak diisi. */
  hp?: number;
  /** Bila diisi, dipakai sebagai bandpass (bukan highpass). */
  lp?: number;
}

export interface BreakoutSfx {
  /** Bola kena paddle: nada pendek, naik sesuai posisi tumbukan. */
  paddle(hit?: number): void;
  /** Pantul dinding: lebih tipis dari paddle. */
  wall(): void;
  /** Brick kena tapi belum hancur. */
  brickHit(): void;
  /** Brick hancur. */
  brickBreak(): void;
  /** Charge penuh. */
  chargeFull(): void;
  /** Break aktif. */
  breakStart(): void;
  /** Break berakhir (kena paddle). */
  breakEnd(): void;
  /** Boost diambil. */
  boost(harmful?: boolean): void;
  /** Bola hilang. */
  ballLost(): void;
  /** Level selesai. */
  levelClear(): void;
  /** Tamat semua level. */
  won(): void;
  /** Kalah. */
  gameOver(): void;
  /** Luncurkan bola. */
  launch(): void;
  start(): void;
}

export interface BreakoutAudio {
  wake(): void;
  sfx: BreakoutSfx;
  readonly muted: boolean;
  setMuted(value: boolean): void;
}

const MASTER_GAIN = 0.2;

export function createAudio(): BreakoutAudio {
  let ctx: AudioContext | null = null;
  let master: GainNode | null = null;
  let muted = false;

  function ensure(): AudioContext | null {
    if (ctx) return ctx;
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
    master = ctx.createGain();
    master.gain.value = MASTER_GAIN;
    master.connect(ctx.destination);
    return ctx;
  }

  function wake(): void {
    const c = ensure();
    if (!c) return;
    if (c.state === 'suspended') void c.resume();
  }

  function tone({
    type = 'sine',
    from,
    to,
    dur = 0.1,
    gain = 0.5,
    delay = 0,
  }: ToneOptions): void {
    if (muted) return;
    const c = ensure();
    if (!c || c.state !== 'running' || !master) return;

    const t0 = c.currentTime + delay;
    const osc = c.createOscillator();
    const g = c.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(from, t0);
    if (to !== undefined && to !== from) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t0 + dur);
    }

    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    osc.connect(g);
    g.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noise({ dur = 0.08, gain = 0.2, hp = 1200, lp = 0 }: NoiseOptions): void {
    if (muted) return;
    const c = ensure();
    if (!c || c.state !== 'running' || !master) return;

    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }

    const src = c.createBufferSource();
    src.buffer = buf;

    const f = c.createBiquadFilter();
    f.type = lp ? 'bandpass' : 'highpass';
    f.frequency.value = lp || hp;
    if (lp) f.Q.value = 1.2;

    const g = c.createGain();
    g.gain.value = gain;

    src.connect(f);
    f.connect(g);
    g.connect(master);
    src.start();
  }

  const sfx: BreakoutSfx = {
    paddle(hit = 0) {
      const base = 300 + Math.abs(hit) * 140;
      tone({ type: 'triangle', from: base, to: base * 1.5, dur: 0.07, gain: 0.34 });
      noise({ dur: 0.03, gain: 0.06, lp: 900 });
    },

    wall() {
      tone({ type: 'sine', from: 520, to: 380, dur: 0.05, gain: 0.16 });
    },

    brickHit() {
      noise({ dur: 0.05, gain: 0.16, lp: 1400 });
      tone({ type: 'square', from: 240, to: 200, dur: 0.035, gain: 0.1 });
    },

    brickBreak() {
      noise({ dur: 0.11, gain: 0.24, lp: 2000 });
      tone({ type: 'triangle', from: 420, to: 260, dur: 0.09, gain: 0.2 });
    },

    chargeFull() {
      tone({ type: 'triangle', from: 620, to: 940, dur: 0.14, gain: 0.3 });
      tone({ type: 'sine', from: 940, to: 1240, dur: 0.16, gain: 0.2, delay: 0.09 });
    },

    breakStart() {
      tone({ type: 'sawtooth', from: 180, to: 900, dur: 0.22, gain: 0.28 });
      noise({ dur: 0.2, gain: 0.2, lp: 2600 });
    },

    breakEnd() {
      tone({ type: 'sine', from: 900, to: 320, dur: 0.16, gain: 0.18 });
    },

    boost(harmful = false) {
      if (harmful) {
        tone({ type: 'sawtooth', from: 400, to: 190, dur: 0.18, gain: 0.24 });
      } else {
        tone({ type: 'triangle', from: 700, to: 1050, dur: 0.1, gain: 0.26 });
        tone({ type: 'sine', from: 1050, to: 1400, dur: 0.1, gain: 0.16, delay: 0.07 });
      }
    },

    ballLost() {
      tone({ type: 'sawtooth', from: 300, to: 90, dur: 0.32, gain: 0.3 });
      noise({ dur: 0.18, gain: 0.12, lp: 700 });
    },

    levelClear() {
      [523.25, 659.25, 783.99].forEach((f, i) => {
        tone({ type: 'triangle', from: f, to: f, dur: 0.14, gain: 0.28, delay: i * 0.08 });
      });
    },

    won() {
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
        tone({ type: 'triangle', from: f, to: f, dur: 0.18, gain: 0.3, delay: i * 0.1 });
      });
    },

    gameOver() {
      [392, 311.13, 233.08, 155.56].forEach((f, i) => {
        tone({ type: 'triangle', from: f, to: f * 0.98, dur: 0.22, gain: 0.28, delay: i * 0.14 });
      });
    },

    launch() {
      tone({ type: 'sine', from: 380, to: 720, dur: 0.11, gain: 0.24 });
    },

    start() {
      [392, 523.25].forEach((f, i) => {
        tone({ type: 'triangle', from: f, to: f, dur: 0.1, gain: 0.26, delay: i * 0.07 });
      });
    },
  };

  return {
    wake,
    sfx,
    get muted() {
      return muted;
    },
    setMuted(value: boolean) {
      muted = Boolean(value);
      if (master) master.gain.value = muted ? 0 : MASTER_GAIN;
    },
  };
}
