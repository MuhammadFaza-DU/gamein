/**
 * Audio Memory — sintesis Web Audio, nol file.
 *
 * Karakter: bahan kering (kertas, daun). Pukulan pendek, sedikit noise,
 * bukan nada panjang. Cocok dengan tema herbarium.
 */

interface ToneOptions {
  type?: OscillatorType;
  from: number;
  to?: number;
  dur?: number;
  gain?: number;
  delay?: number;
}

interface PaperOptions {
  dur?: number;
  gain?: number;
  freq?: number;
  q?: number;
}

export interface MemorySfx {
  /** Membalik kartu: gesekan kertas. */
  flip(): void;
  /** Pasangan cocok: nada naik sesuai panjang rantai. */
  match(streak?: number): void;
  /** Salah: dua nada turun yang lembut, bukan bunyi "gagal" keras. */
  wrong(): void;
  /** Tahap selesai. */
  stageClear(): void;
  /** Tamat semua tahap. */
  won(): void;
  /** Waktu habis di tahap akhir. */
  timeout(): void;
  /** Peringatan waktu: satu ketukan. */
  tick(): void;
  start(): void;
}

export interface MemoryAudio {
  wake(): void;
  sfx: MemorySfx;
  readonly muted: boolean;
  setMuted(value: boolean): void;
}

const MASTER_GAIN = 0.2;

/** Tangga nada pentatonik: pasangan cocok tidak pernah falsa. */
const PENTA = [523.25, 587.33, 698.46, 783.99, 880.0, 1046.5, 1174.66];

export function createAudio(): MemoryAudio {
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

  function tone({ type = 'sine', from, to, dur = 0.1, gain = 0.4, delay = 0 }: ToneOptions): void {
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

  /** Kertas: noise pendek terfilter. */
  function paper({ dur = 0.07, gain = 0.14, freq = 2600, q = 0.9 }: PaperOptions): void {
    if (muted) return;
    const c = ensure();
    if (!c || c.state !== 'running' || !master) return;

    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 1.6;
    }

    const src = c.createBufferSource();
    src.buffer = buf;

    const f = c.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = freq;
    f.Q.value = q;

    const g = c.createGain();
    g.gain.value = gain;

    src.connect(f);
    f.connect(g);
    g.connect(master);
    src.start();
  }

  const sfx: MemorySfx = {
    flip() {
      paper({ dur: 0.06, gain: 0.12, freq: 3000, q: 0.7 });
    },

    match(streak = 1) {
      const i = Math.min(PENTA.length - 1, Math.max(0, streak - 1));
      const f = PENTA[i];
      tone({ type: 'triangle', from: f, to: f, dur: 0.13, gain: 0.3 });
      tone({ type: 'sine', from: f * 1.5, to: f * 1.5, dur: 0.16, gain: 0.14, delay: 0.05 });
      paper({ dur: 0.05, gain: 0.06, freq: 2200, q: 1.4 });
    },

    wrong() {
      tone({ type: 'sine', from: 311.13, to: 233.08, dur: 0.2, gain: 0.18 });
      paper({ dur: 0.1, gain: 0.09, freq: 1500, q: 0.6 });
    },

    stageClear() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        tone({ type: 'triangle', from: f, to: f, dur: 0.16, gain: 0.26, delay: i * 0.085 });
      });
    },

    won() {
      [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((f, i) => {
        tone({ type: 'triangle', from: f, to: f, dur: 0.2, gain: 0.28, delay: i * 0.1 });
      });
    },

    timeout() {
      tone({ type: 'sawtooth', from: 392, to: 155.56, dur: 0.42, gain: 0.26 });
      paper({ dur: 0.22, gain: 0.12, freq: 900, q: 0.5 });
    },

    tick() {
      tone({ type: 'sine', from: 880, to: 880, dur: 0.045, gain: 0.1 });
    },

    start() {
      [392, 523.25].forEach((f, i) => {
        tone({ type: 'triangle', from: f, to: f, dur: 0.1, gain: 0.24, delay: i * 0.07 });
      });
      paper({ dur: 0.12, gain: 0.07, freq: 2400, q: 0.8 });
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
