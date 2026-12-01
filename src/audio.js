/**
 * Chiptune Web Audio SFX & Background Music Engine
 * Generates retro 8-bit / 16-bit SFX and looping BGM with zero external files.
 */
(function (global) {
  const MathRPG = (global.MathRPG = global.MathRPG || {});
  let ctx = null;
  let muted = false;
  let musicMuted = false;
  let musicTimer = null;
  let currentTrack = null;
  let stepIdx = 0;

  function ensureContext(forMusic = false) {
    if (forMusic ? musicMuted : muted) return null;
    if (!ctx) {
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playTone(freq, duration, type = 'square', volume = 0.08, delay = 0, slideTo = null, forMusic = false) {
    const audio = ensureContext(forMusic);
    if (!audio || !freq) return;

    const start = audio.currentTime + delay;
    const osc = audio.createOscillator();
    const gain = audio.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, start + duration);
    }

    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);

    osc.connect(gain);
    gain.connect(audio.destination);

    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  const TRACKS = {
    map: {
      tempoMs: 260,
      type: 'triangle',
      notes: [261.63, 329.63, 392.0, 523.25, 392.0, 329.63, 293.66, 349.23, 440.0, 392.0, 329.63, 261.63],
    },
    battle: {
      tempoMs: 185,
      type: 'square',
      notes: [329.63, 329.63, 392.0, 440.0, 392.0, 349.23, 329.63, 293.66, 329.63, 392.0, 493.88, 440.0],
    },
    boss: {
      tempoMs: 165,
      type: 'sawtooth',
      notes: [220.0, 261.63, 246.94, 220.0, 293.66, 329.63, 293.66, 261.63, 220.0, 196.0, 220.0, 329.63],
    },
  };

  function startMusicLoop() {
    if (musicTimer) clearInterval(musicTimer);
    if (musicMuted || !currentTrack || !TRACKS[currentTrack]) return;

    const track = TRACKS[currentTrack];
    musicTimer = setInterval(() => {
      if (musicMuted || !currentTrack) return;
      const note = track.notes[stepIdx % track.notes.length];
      stepIdx += 1;
      playTone(note, (track.tempoMs / 1000) * 0.82, track.type, 0.024, 0, null, true);
    }, track.tempoMs);
  }

  const AudioSFX = {
    isMuted() { return muted; },
    setMuted(val) { muted = !!val; },
    isMusicMuted() { return musicMuted; },
    setMusicMuted(val) {
      musicMuted = !!val;
      if (musicMuted) {
        if (musicTimer) clearInterval(musicTimer);
        musicTimer = null;
      } else if (currentTrack) {
        startMusicLoop();
      }
    },
    playMusic(trackName) {
      if (currentTrack === trackName && musicTimer) return;
      currentTrack = trackName;
      stepIdx = 0;
      startMusicLoop();
    },
    stopMusic() {
      currentTrack = null;
      if (musicTimer) clearInterval(musicTimer);
      musicTimer = null;
    },
    click() { playTone(520, 0.05, 'square', 0.05); },
    correct() {
      playTone(523.25, 0.08, 'square', 0.07, 0);
      playTone(659.25, 0.1, 'square', 0.07, 0.07);
      playTone(783.99, 0.14, 'square', 0.07, 0.14);
    },
    crit() {
      playTone(587.33, 0.06, 'square', 0.08, 0);
      playTone(880, 0.08, 'square', 0.08, 0.06);
      playTone(1174.66, 0.18, 'sawtooth', 0.08, 0.12);
    },
    wrong() {
      playTone(220, 0.12, 'sawtooth', 0.06, 0, 150);
      playTone(170, 0.18, 'sawtooth', 0.06, 0.12, 120);
    },
    hit() { playTone(180, 0.1, 'triangle', 0.11, 0, 70); },
    heal() {
      playTone(440, 0.09, 'sine', 0.08, 0);
      playTone(554.37, 0.09, 'sine', 0.08, 0.08);
      playTone(659.25, 0.16, 'sine', 0.08, 0.16);
    },
    summon() {
      [392, 493.88, 587.33, 783.99, 987.77].forEach((n, i) => playTone(n, 0.12, 'square', 0.06, i * 0.08));
    },
    victory() {
      [[523.25, 0.1, 0], [659.25, 0.1, 0.1], [783.99, 0.1, 0.2], [1046.5, 0.3, 0.3]]
        .forEach(([f, d, t]) => playTone(f, d, 'square', 0.07, t));
    },
    defeat() {
      playTone(330, 0.18, 'triangle', 0.08, 0);
      playTone(293.66, 0.18, 'triangle', 0.08, 0.18);
      playTone(246.94, 0.32, 'triangle', 0.08, 0.36);
    },
  };

  MathRPG.Audio = AudioSFX;
})(window);
