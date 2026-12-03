/**
 * Original minimalist lounge-jazz arrangement of public-domain "Jingle Bells"
 * synthesized with warm felt piano voicings, soft upright acoustic bass, and brushed percussion.
 * Designed exclusively to accompany the 2.45s Hero mat unrolling sequence — never loops.
 */

interface JazzPlaybackHandle {
  stop: () => void;
}

const NOTE_FREQ: Record<string, number> = {
  C2: 65.41,
  D2: 73.42,
  E2: 82.41,
  F2: 87.31,
  G2: 98.0,
  A2: 110.0,
  B2: 123.47,
  C3: 130.81,
  D3: 146.83,
  E3: 164.81,
  F3: 174.61,
  G3: 196.0,
  A3: 220.0,
  B3: 246.94,
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  F4: 349.23,
  G4: 392.0,
  A4: 440.0,
  B4: 493.88,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  G5: 783.99,
};

function createJazzAudioEngine(durationSec = 2.55): {
  tryStartNow: () => Promise<boolean>;
  stop: () => void;
} {
  let ctx: AudioContext | null = null;
  let masterGain: GainNode | null = null;
  let started = false;
  let stopped = false;

  const scheduleArrangement = (audioCtx: AudioContext, master: GainNode) => {
    const t0 = audioCtx.currentTime + 0.03;

    // Gentle low-pass warmth for felt jazz piano feel
    const warmFilter = audioCtx.createBiquadFilter();
    warmFilter.type = 'lowpass';
    warmFilter.frequency.setValueAtTime(2400, t0);
    warmFilter.Q.setValueAtTime(0.7, t0);
    warmFilter.connect(master);

    const playFeltPianoNote = (freq: number, startOffset: number, dur: number, vel = 0.28) => {
      const start = t0 + startOffset;
      const osc1 = audioCtx.createOscillator();
      const osc2 = audioCtx.createOscillator();
      const noteGain = audioCtx.createGain();

      osc1.type = 'triangle';
      osc1.frequency.setValueAtTime(freq, start);
      // Slight warm acoustic detune
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(freq * 1.0022, start);

      noteGain.gain.setValueAtTime(0.0001, start);
      noteGain.gain.linearRampToValueAtTime(vel, start + 0.016);
      noteGain.gain.exponentialRampToValueAtTime(vel * 0.45, start + 0.14);
      noteGain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

      osc1.connect(noteGain);
      osc2.connect(noteGain);
      noteGain.connect(warmFilter);

      osc1.start(start);
      osc2.start(start);
      osc1.stop(start + dur + 0.04);
      osc2.stop(start + dur + 0.04);
    };

    const playUprightBass = (freq: number, startOffset: number, dur: number, vel = 0.34) => {
      const start = t0 + startOffset;
      const osc = audioCtx.createOscillator();
      const bassFilter = audioCtx.createBiquadFilter();
      const gain = audioCtx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);

      bassFilter.type = 'lowpass';
      bassFilter.frequency.setValueAtTime(340, start);
      bassFilter.frequency.exponentialRampToValueAtTime(140, start + dur);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(vel, start + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

      osc.connect(bassFilter);
      bassFilter.connect(gain);
      gain.connect(master);

      osc.start(start);
      osc.stop(start + dur + 0.03);
    };

    const playBrushTap = (startOffset: number, vol = 0.045) => {
      const start = t0 + startOffset;
      const bufSize = Math.floor(audioCtx.sampleRate * 0.09);
      const buffer = audioCtx.createBuffer(1, bufSize, audioCtx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufSize * 0.35));
      }
      const src = audioCtx.createBufferSource();
      src.buffer = buffer;

      const hp = audioCtx.createBiquadFilter();
      hp.type = 'bandpass';
      hp.frequency.setValueAtTime(3800, start);
      hp.Q.setValueAtTime(1.1, start);

      const gain = audioCtx.createGain();
      gain.gain.setValueAtTime(vol, start);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.085);

      src.connect(hp);
      hp.connect(gain);
      gain.connect(master);
      src.start(start);
    };

    // Warm Jazz Chords (Cmaj9 -> Am9 -> Dm9 -> G13 -> Cmaj9 resolution)
    const chords: [number, number, string[]][] = [
      [0.0, 0.88, ['E3', 'G3', 'B3', 'D4']],
      [0.9, 0.88, ['E3', 'G3', 'C4', 'D4']],
      [1.76, 0.54, ['F3', 'A3', 'C4', 'E4']],
      [2.16, 0.56, ['E3', 'G3', 'B3', 'D4']],
    ];
    chords.forEach(([at, dur, notes]) => {
      notes.forEach((n, idx) => {
        playFeltPianoNote(NOTE_FREQ[n], at + idx * 0.012, dur, 0.095);
      });
    });

    // Walking Upright Jazz Bass
    playUprightBass(NOTE_FREQ.C2, 0.0, 0.48, 0.32);
    playUprightBass(NOTE_FREQ.G2, 0.46, 0.44, 0.28);
    playUprightBass(NOTE_FREQ.A2, 0.9, 0.46, 0.3);
    playUprightBass(NOTE_FREQ.E2 || 82.41, 1.34, 0.42, 0.25);
    playUprightBass(NOTE_FREQ.D2, 1.76, 0.38, 0.3);
    playUprightBass(NOTE_FREQ.G2, 2.02, 0.28, 0.28);
    playUprightBass(NOTE_FREQ.C2, 2.28, 0.55, 0.34);

    // Subtle Swung Brushed Snare/Ride Pulse
    [0.0, 0.3, 0.46, 0.74, 0.9, 1.18, 1.34, 1.6, 1.76, 2.02, 2.28].forEach((b, i) => {
      playBrushTap(b, i % 2 === 0 ? 0.032 : 0.048);
    });

    // Recognizable Jazz "Jingle Bells" Lead Phrase synced to 2.45s unroll
    const melody: [number, number, keyof typeof NOTE_FREQ, number][] = [
      [0.0, 0.22, 'E5', 0.24],
      [0.24, 0.22, 'E5', 0.23],
      [0.48, 0.38, 'E5', 0.26],

      [0.9, 0.22, 'E5', 0.24],
      [1.14, 0.22, 'E5', 0.23],
      [1.38, 0.36, 'E5', 0.26],

      [1.76, 0.17, 'E5', 0.24],
      [1.92, 0.17, 'G5', 0.25],
      [2.08, 0.16, 'C5', 0.23],
      [2.22, 0.15, 'D5', 0.23],
      [2.34, 0.52, 'E5', 0.28],
    ];
    melody.forEach(([at, dur, note, vel]) => {
      playFeltPianoNote(NOTE_FREQ[note], at, dur, vel);
    });

    // Natural fade-out precisely when mat unroll ends
    master.gain.setValueAtTime(0.16, t0);
    master.gain.setValueAtTime(0.16, t0 + durationSec - 0.38);
    master.gain.exponentialRampToValueAtTime(0.0001, t0 + durationSec + 0.12);
  };

  const tryStartNow = async (): Promise<boolean> => {
    if (started || stopped || typeof window === 'undefined') return false;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return false;

    try {
      ctx = new AudioCtx();
      if (ctx.state === 'suspended') {
        await ctx.resume().catch(() => {});
      }
      if (ctx.state !== 'running') {
        await ctx.close().catch(() => {});
        ctx = null;
        return false;
      }

      started = true;
      masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.16, ctx.currentTime);
      masterGain.connect(ctx.destination);
      scheduleArrangement(ctx, masterGain);

      window.setTimeout(() => {
        if (!stopped && ctx) {
          ctx.close().catch(() => {});
          ctx = null;
        }
      }, Math.round((durationSec + 0.25) * 1000));

      return true;
    } catch {
      return false;
    }
  };

  const stop = () => {
    stopped = true;
    if (ctx && masterGain) {
      try {
        masterGain.gain.cancelScheduledValues(ctx.currentTime);
        masterGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.04);
      } catch {
        // ignore audio context teardown error
      }
      const closing = ctx;
      ctx = null;
      window.setTimeout(() => {
        closing.close().catch(() => {});
      }, 120);
    } else if (ctx) {
      ctx.close().catch(() => {});
      ctx = null;
    }
  };

  return { tryStartNow, stop };
}

export function playSyncedHeroJazzIntro(durationSec = 2.45): JazzPlaybackHandle {
  const engine = createJazzAudioEngine(durationSec);
  let fallbackListenersAttached = false;
  let expiryTimer: number | null = null;
  const startedAtMs = typeof performance !== 'undefined' ? performance.now() : Date.now();

  const removeListeners = () => {
    if (expiryTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(expiryTimer);
      expiryTimer = null;
    }
    if (!fallbackListenersAttached || typeof window === 'undefined') return;
    fallbackListenersAttached = false;
    window.removeEventListener('pointerdown', onFirstInteraction);
    window.removeEventListener('keydown', onFirstInteraction);
  };

  const onFirstInteraction = () => {
    removeListeners();
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    // Only play if the Hero mat is still actively unrolling
    if ((nowMs - startedAtMs) / 1000 < durationSec - 0.15) {
      engine.tryStartNow();
    }
  };

  engine.tryStartNow().then((played) => {
    if (!played && typeof window !== 'undefined') {
      fallbackListenersAttached = true;
      window.addEventListener('pointerdown', onFirstInteraction, { once: true, passive: true });
      window.addEventListener('keydown', onFirstInteraction, { once: true });
      expiryTimer = window.setTimeout(removeListeners, Math.round(durationSec * 1000));
    }
  });

  return {
    stop: () => {
      removeListeners();
      engine.stop();
    },
  };
}
