/**
 * Synthesizes a cute, dreamy Music-Box / Celesta + Warm Harp waltz arrangement
 * of "Happy Birthday to You" using the Web Audio API with zero external audio files.
 */
export function createBirthdayMusic() {
  let ctx = null;
  let masterGain = null;
  let dryBus = null;
  let wetBus = null;
  let schedulerId = null;
  let keepAliveNode = null;
  let keepAliveGain = null;

  let isPlaying = false;
  let muted = false;
  let nextEventTime = 0;
  let eventIndex = 0;

  const TARGET_VOLUME = 0.42;
  const BEAT = 60 / 96; // 96 BPM gentle 3/4 waltz

  // Note frequency table (Hz) in F Major
  const N = {
    Bb2: 116.54,
    C3: 130.81,
    E3: 164.81,
    F3: 174.61,
    G3: 196.0,
    A3: 220.0,
    Bb3: 233.08,
    C4: 261.63,
    D4: 293.66,
    Eb4: 311.13,
    E4: 329.63,
    F4: 349.23,
    G4: 392.0,
    A4: 440.0,
    C5: 523.25,
    D5: 587.33,
    E5: 659.25,
    F5: 698.46,
    G5: 783.99,
    A5: 880.0,
    Bb5: 932.33,
    C6: 1046.5,
  };

  // Full 4-phrase arrangement: [offsetBeats, durationBeats, melodyFreq, harpNotes[]]
  const SCORE = [
    // Pickup -> "Hap-py"
    [0.0, 0.72, N.C5, []],
    [0.75, 0.25, N.C5, []],
    // Bar 1 (Fmaj7) -> "birth-day to"
    [1.0, 0.95, N.D5, [N.F3, N.C4]],
    [2.0, 0.95, N.C5, [N.A3, N.E4]],
    [3.0, 0.95, N.F5, [N.C4, N.A4]],
    // Bar 2 (C7) -> "you, Hap-py"
    [4.0, 1.85, N.E5, [N.C3, N.G3, N.Bb3]],
    [6.0, 0.72, N.C5, [N.E4]],
    [6.75, 0.25, N.C5, []],
    // Bar 3 (C7) -> "birth-day to"
    [7.0, 0.95, N.D5, [N.C3, N.Bb3]],
    [8.0, 0.95, N.C5, [N.G3, N.E4]],
    [9.0, 0.95, N.G5, [N.Bb3, N.E4]],
    // Bar 4 (Fmaj7) -> "you, Hap-py"
    [10.0, 1.85, N.F5, [N.F3, N.C4, N.A4]],
    [12.0, 0.72, N.C5, [N.E4]],
    [12.75, 0.25, N.C5, []],
    // Bar 5 (F7) -> "birth-day dear..."
    [13.0, 0.95, N.C6, [N.F3, N.C4]],
    [14.0, 0.95, N.A5, [N.A3, N.Eb4]],
    [15.0, 0.95, N.F5, [N.C4, N.A4]],
    // Bar 6 (Bbmaj7) -> "friend..."
    [16.0, 0.95, N.E5, [N.Bb2, N.F3, N.D4]],
    [17.0, 1.85, N.D5, [N.A3, N.F4]],
    // Bar 7 (F/C -> C7) -> "Hap-py birth-day to"
    [19.0, 0.72, N.Bb5, [N.C3, N.A3]],
    [19.75, 0.25, N.Bb5, []],
    [20.0, 0.95, N.A5, [N.C4, N.F4]],
    [21.0, 0.95, N.F5, [N.G3, N.Bb3, N.E4]],
    // Bar 8-9 (C7 -> Fmaj7) -> "you."
    [22.0, 0.95, N.G5, [N.C3, N.Bb3, N.E4]],
    [23.0, 2.6, N.F5, [N.F3, N.C4, N.A4, N.F4]],
  ];

  const LOOP_BEATS = 27.0; // Includes a gentle 1.5-beat breath before repeating

  function createReverbImpulse(audioCtx, seconds = 1.6, decay = 2.8) {
    const length = Math.floor(audioCtx.sampleRate * seconds);
    const impulse = audioCtx.createBuffer(2, length, audioCtx.sampleRate);

    for (let ch = 0; ch < 2; ch += 1) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < length; i += 1) {
        const env = Math.pow(1 - i / length, decay);
        data[i] = (Math.random() * 2 - 1) * env;
      }
    }
    return impulse;
  }

  function ensureContext() {
    if (ctx) {
      return ctx;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) {
      return null;
    }
    ctx = new AudioCtx();

    masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    masterGain.connect(ctx.destination);

    dryBus = ctx.createGain();
    dryBus.gain.setValueAtTime(0.76, ctx.currentTime);
    dryBus.connect(masterGain);

    const convolver = ctx.createConvolver();
    convolver.buffer = createReverbImpulse(ctx, 1.6, 2.8);

    wetBus = ctx.createGain();
    wetBus.gain.setValueAtTime(0.32, ctx.currentTime);
    wetBus.connect(convolver);
    convolver.connect(masterGain);

    return ctx;
  }

  function playMusicBoxNote(freq, time, durationSec) {
    const oscMain = ctx.createOscillator();
    const oscOver = ctx.createOscillator();
    const oscBell = ctx.createOscillator();

    const noteGain = ctx.createGain();
    const overGain = ctx.createGain();
    const bellGain = ctx.createGain();

    oscMain.type = 'sine';
    oscMain.frequency.setValueAtTime(freq, time);

    oscOver.type = 'sine';
    oscOver.frequency.setValueAtTime(freq * 2, time);

    oscBell.type = 'triangle';
    oscBell.frequency.setValueAtTime(freq * 3, time);

    const release = Math.max(durationSec * 1.45, 0.55);

    noteGain.gain.setValueAtTime(0.0001, time);
    noteGain.gain.linearRampToValueAtTime(0.28, time + 0.008);
    noteGain.gain.exponentialRampToValueAtTime(0.0001, time + release);

    overGain.gain.setValueAtTime(0.06, time);
    overGain.gain.exponentialRampToValueAtTime(0.0001, time + release * 0.55);

    bellGain.gain.setValueAtTime(0.025, time);
    bellGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.14);

    oscMain.connect(noteGain);
    oscOver.connect(overGain);
    oscBell.connect(bellGain);

    overGain.connect(noteGain);
    bellGain.connect(noteGain);

    noteGain.connect(dryBus);
    noteGain.connect(wetBus);

    const stopAt = time + release + 0.05;
    oscMain.start(time);
    oscOver.start(time);
    oscBell.start(time);
    oscMain.stop(stopAt);
    oscOver.stop(stopAt);
    oscBell.stop(stopAt);
  }

  function playHarpNote(freq, time) {
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1400, time);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(0.11, time + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 1.15);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(dryBus);
    gain.connect(wetBus);

    osc.start(time);
    osc.stop(time + 1.2);
  }

  function scheduleNotes() {
    if (!isPlaying || !ctx) {
      return;
    }

    const lookAhead = 0.28;
    while (nextEventTime < ctx.currentTime + lookAhead) {
      const [beatOffset, durBeats, melodyFreq, harpNotes] = SCORE[eventIndex];
      const noteTime = nextEventTime;

      if (melodyFreq) {
        playMusicBoxNote(melodyFreq, noteTime, durBeats * BEAT);
      }
      for (let h = 0; h < harpNotes.length; h += 1) {
        // Gentle strum spread across the harp chord
        playHarpNote(harpNotes[h], noteTime + h * 0.028);
      }

      const prevBeat = beatOffset;
      eventIndex += 1;
      if (eventIndex >= SCORE.length) {
        eventIndex = 0;
        nextEventTime += (LOOP_BEATS - prevBeat) * BEAT;
      } else {
        const nextBeat = SCORE[eventIndex][0];
        nextEventTime += (nextBeat - prevBeat) * BEAT;
      }
    }
  }

  function stopKeepAlive() {
    if (keepAliveNode) {
      try {
        keepAliveNode.stop();
        keepAliveNode.disconnect();
      } catch (_err) {}
      keepAliveNode = null;
    }
    if (keepAliveGain) {
      try {
        keepAliveGain.disconnect();
      } catch (_err) {}
      keepAliveGain = null;
    }
  }

  function resumeIfNeeded(audioCtx) {
    if (audioCtx && (audioCtx.state === 'suspended' || audioCtx.state === 'interrupted')) {
      audioCtx.resume().catch(() => {});
    }
  }

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && isPlaying && !muted && ctx) {
      resumeIfNeeded(ctx);
    }
  });

  return {
    unlock() {
      if ('audioSession' in navigator) {
        try {
          navigator.audioSession.type = 'playback';
        } catch (_err) {}
      }

      const audioCtx = ensureContext();
      if (!audioCtx) {
        return;
      }
      resumeIfNeeded(audioCtx);

      // Play a silent 1-sample buffer synchronously inside the user gesture for iOS Safari
      try {
        const silentBuf = audioCtx.createBuffer(1, 1, audioCtx.sampleRate);
        const src = audioCtx.createBufferSource();
        src.buffer = silentBuf;
        src.connect(audioCtx.destination);
        src.start(0);
      } catch (_err) {}

      // Keep AudioContext awake across the HBD interlude (ConstantSource or silent Oscillator for iOS 11-14.0)
      if (!keepAliveNode) {
        try {
          keepAliveGain = audioCtx.createGain();
          keepAliveGain.gain.setValueAtTime(0.00001, audioCtx.currentTime);
          keepAliveGain.connect(audioCtx.destination);

          if (typeof audioCtx.createConstantSource === 'function') {
            keepAliveNode = audioCtx.createConstantSource();
          } else {
            keepAliveNode = audioCtx.createOscillator();
            keepAliveNode.frequency.setValueAtTime(1, audioCtx.currentTime);
          }
          keepAliveNode.connect(keepAliveGain);
          keepAliveNode.start(0);
        } catch (_err) {}
      }
    },
    ensureResumed() {
      if (ctx && isPlaying && !muted) {
        resumeIfNeeded(ctx);
      }
    },
    start() {
      const audioCtx = ensureContext();
      if (!audioCtx || isPlaying) {
        return;
      }
      resumeIfNeeded(audioCtx);
      stopKeepAlive();

      isPlaying = true;
      eventIndex = 0;
      nextEventTime = audioCtx.currentTime + 0.12;

      const target = muted ? 0.0001 : TARGET_VOLUME;
      masterGain.gain.cancelScheduledValues(audioCtx.currentTime);
      masterGain.gain.setValueAtTime(Math.max(masterGain.gain.value, 0.0001), audioCtx.currentTime);
      masterGain.gain.exponentialRampToValueAtTime(target, audioCtx.currentTime + 0.8);

      scheduleNotes();
      schedulerId = window.setInterval(scheduleNotes, 90);
    },
    stop() {
      isPlaying = false;
      stopKeepAlive();
      if (schedulerId) {
        clearInterval(schedulerId);
        schedulerId = null;
      }
      if (ctx && masterGain) {
        const now = ctx.currentTime;
        masterGain.gain.cancelScheduledValues(now);
        masterGain.gain.setValueAtTime(Math.max(masterGain.gain.value, 0.0001), now);
        masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
      }
    },
    toggleMute() {
      muted = !muted;
      if (ctx && masterGain && isPlaying) {
        resumeIfNeeded(ctx);
        const now = ctx.currentTime;
        masterGain.gain.cancelScheduledValues(now);
        masterGain.gain.setValueAtTime(Math.max(masterGain.gain.value, 0.0001), now);
        masterGain.gain.exponentialRampToValueAtTime(
          muted ? 0.0001 : TARGET_VOLUME,
          now + 0.25
        );
      }
      return muted;
    },
    isMuted() {
      return muted;
    },
  };
}
