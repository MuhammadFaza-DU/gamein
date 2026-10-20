/**
 * Audio Snake disintesis penuh lewat Web Audio: nol file, nol lisensi, nol
 * request tambahan. Context baru dibuat setelah gesture pengguna (tombol
 * mulai), karena peramban memblokir audio sebelum itu.
 */

export interface Audio {
  wake(): void;
  sfx: {
    eat(): void;
    gold(): void;
    poison(): void;
    die(): void;
    win(): void;
    turn(): void;
    start(): void;
  };
  setMuted(muted: boolean): void;
  isMuted(): boolean;
}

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
  highpass?: number;
}

const MASTER_GAIN = 0.22;

type AudioContextCtor = typeof AudioContext;

function resolveAudioContext(): AudioContextCtor | null {
  if (typeof window === 'undefined') return null;
  const legacy = (window as unknown as { webkitAudioContext?: AudioContextCtor }).webkitAudioContext;
  return window.AudioContext ?? legacy ?? null;
}

export function createAudio(): Audio {
  let ctx: AudioContext | null = null;
  let master: GainNode | null = null;
  let muted = false;

  function ensure(): AudioContext | null {
    if (ctx) return ctx;
    const Ctor = resolveAudioContext();
    if (!Ctor) return null;
    ctx = new Ctor();
    master = ctx.createGain();
    master.gain.value = MASTER_GAIN;
    master.connect(ctx.destination);
    return ctx;
  }

  function wake(): void {
    const context = ensure();
    if (!context) return;
    if (context.state === 'suspended') void context.resume();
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
    const context = ensure();
    if (!context || !master || context.state !== 'running') return;

    const start = context.currentTime + delay;
    const osc = context.createOscillator();
    const envelope = context.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(from, start);
    if (to !== undefined && to !== from) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), start + dur);
    }

    envelope.gain.setValueAtTime(0.0001, start);
    envelope.gain.exponentialRampToValueAtTime(gain, start + 0.008);
    envelope.gain.exponentialRampToValueAtTime(0.0001, start + dur);

    osc.connect(envelope);
    envelope.connect(master);
    osc.start(start);
    osc.stop(start + dur + 0.02);
  }

  function noise({ dur = 0.08, gain = 0.2, highpass = 1200 }: NoiseOptions): void {
    if (muted) return;
    const context = ensure();
    if (!context || !master || context.state !== 'running') return;

    const length = Math.floor(context.sampleRate * dur);
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    }

    const source = context.createBufferSource();
    source.buffer = buffer;

    const filter = context.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = highpass;

    const envelope = context.createGain();
    envelope.gain.value = gain;

    source.connect(filter);
    filter.connect(envelope);
    envelope.connect(master);
    source.start();
  }

  const sfx = {
    eat() {
      tone({ type: 'sine', from: 660, to: 990, dur: 0.09, gain: 0.4 });
    },
    gold() {
      tone({ type: 'triangle', from: 880, to: 1320, dur: 0.1, gain: 0.4 });
      tone({ type: 'triangle', from: 1320, to: 1760, dur: 0.12, gain: 0.3, delay: 0.07 });
    },
    poison() {
      tone({ type: 'sawtooth', from: 320, to: 110, dur: 0.22, gain: 0.3 });
    },
    die() {
      tone({ type: 'sawtooth', from: 240, to: 55, dur: 0.42, gain: 0.42 });
      noise({ dur: 0.2, gain: 0.15, highpass: 600 });
    },
    win() {
      for (const [index, frequency] of [523.25, 659.25, 783.99, 1046.5].entries()) {
        tone({ type: 'triangle', from: frequency, to: frequency, dur: 0.16, gain: 0.34, delay: index * 0.09 });
      }
    },
    turn() {
      tone({ type: 'square', from: 1400, to: 1400, dur: 0.018, gain: 0.06 });
    },
    start() {
      for (const [index, frequency] of [392, 523.25].entries()) {
        tone({ type: 'triangle', from: frequency, to: frequency, dur: 0.1, gain: 0.28, delay: index * 0.07 });
      }
    },
  };

  return {
    wake,
    sfx,
    setMuted(value: boolean) {
      muted = value;
      if (master) master.gain.value = muted ? 0 : MASTER_GAIN;
    },
    isMuted() {
      return muted;
    },
  };
}
