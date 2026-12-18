/**
 * Gentle Holiday Music-Box Synthesizer (Web Audio API)
 * Works 100% offline with zero audio file dependencies.
 * Plays a soft, sparkling music-box rendition of "Silent Night"
 * followed by a peaceful pause and gentle repeat.
 */
(function () {
  const NOTE_FREQ = {
    C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88,
    C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.0, B5: 987.77,
    C6: 1046.5
  };

  // Gentle music-box arrangement of "Silent Night" (6/8 time, beats in eighth notes)
  // Format: [melodyNote, harmonyNoteOrNull, durationInBeats]
  const MELODY = [
    ['G4', 'C4', 1.5], ['A4', null, 0.5], ['G4', null, 1], ['E4', 'C4', 3],
    ['G4', 'C4', 1.5], ['A4', null, 0.5], ['G4', null, 1], ['E4', 'C4', 3],
    ['D5', 'G4', 2],   ['D5', null, 1],   ['B4', 'G4', 3],
    ['C5', 'E4', 2],   ['C5', null, 1],   ['G4', 'C4', 3],
    ['A4', 'F4', 2],   ['A4', null, 1],   ['C5', 'F4', 1.5], ['B4', null, 0.5], ['A4', null, 1],
    ['G4', 'C4', 1.5], ['A4', null, 0.5], ['G4', null, 1],   ['E4', 'C4', 3],
    ['A4', 'F4', 2],   ['A4', null, 1],   ['C5', 'F4', 1.5], ['B4', null, 0.5], ['A4', null, 1],
    ['G4', 'C4', 1.5], ['A4', null, 0.5], ['G4', null, 1],   ['E4', 'C4', 3],
    ['D5', 'G4', 2],   ['D5', null, 1],   ['F5', 'B4', 1.5], ['D5', null, 0.5], ['B4', null, 1],
    ['C5', 'E4', 3],   ['E5', 'G4', 3],
    ['C5', 'E4', 1.5], ['G4', null, 0.5], ['E4', null, 1],
    ['G4', 'D4', 1.5], ['F4', null, 0.5], ['D4', null, 1],
    ['C4', 'E4', 4.5], [null, null, 2.5]
  ];

  class HolidayMusicBox {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.cardinalGain = null;
      this.cardinalNodes = [];
      this.silentAudioEl = null;
      this.audioSessionUnlocked = false;
      this.isPlaying = false;
      this.stepIndex = 0;
      this.timerId = null;
      this.beatMs = 460;
      this.listeners = new Set();
    }

    /**
     * Switches iPadOS / iOS Safari from the "ambient" audio session (which obeys
     * the Silent/Bell switch) to the "playback" audio session (which plays audibly
     * like a video/music app even when Silent Mode is enabled).
     */
    unlockPlaybackSession() {
      // 1. Native iPadOS 17+ Audio Session API
      if (navigator.audioSession) {
        try {
          if (navigator.audioSession.type !== 'playback') {
            navigator.audioSession.type = 'playback';
          }
        } catch (_err) {
          // Ignore if restricted
        }
      }

      // 2. Universal iOS/iPadOS Safari & WKWebView fallback via a tiny valid silent WAV <audio>
      if (this.audioSessionUnlocked) return;
      try {
        if (!this.silentAudioEl) {
          // Build a valid 0.1s 8kHz 8-bit mono silent PCM WAV (0x80 = silence)
          const sampleRate = 8000;
          const numSamples = 800;
          const buf = new ArrayBuffer(44 + numSamples);
          const view = new DataView(buf);
          const writeStr = (off, str) => {
            for (let i = 0; i < str.length; i++) view.setUint8(off + i, str.charCodeAt(i));
          };
          writeStr(0, 'RIFF');
          view.setUint32(4, 36 + numSamples, true);
          writeStr(8, 'WAVE');
          writeStr(12, 'fmt ');
          view.setUint32(16, 16, true); // PCM chunk size
          view.setUint16(20, 1, true);  // PCM format
          view.setUint16(22, 1, true);  // 1 channel (mono)
          view.setUint32(24, sampleRate, true);
          view.setUint32(28, sampleRate, true);
          view.setUint16(32, 1, true);
          view.setUint16(34, 8, true);  // 8 bits per sample
          writeStr(36, 'data');
          view.setUint32(40, numSamples, true);
          new Uint8Array(buf, 44).fill(128);

          const blob = new Blob([buf], { type: 'audio/wav' });
          const audio = document.createElement('audio');
          audio.setAttribute('playsinline', '');
          audio.playsInline = true;
          audio.preload = 'auto';
          // Loop silently only on older iPadOS/WebViews lacking navigator.audioSession
          audio.loop = !navigator.audioSession;
          audio.src = URL.createObjectURL(blob);
          this.silentAudioEl = audio;

          document.addEventListener('visibilitychange', () => {
            if (document.hidden && this.silentAudioEl && !this.silentAudioEl.paused) {
              this.silentAudioEl.pause();
              this.audioSessionUnlocked = false;
            }
          });
        }

        const playPromise = this.silentAudioEl.play();
        if (playPromise && typeof playPromise.then === 'function') {
          playPromise
            .then(() => {
              this.audioSessionUnlocked = true;
            })
            .catch(() => {
              // Will retry automatically on the next user tap
            });
        } else {
          this.audioSessionUnlocked = true;
        }
      } catch (_err) {
        // Ignore fallback errors
      }
    }

    ensureContext() {
      this.unlockPlaybackSession();
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return false;
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.28;
        this.masterGain.connect(this.ctx.destination);

        // Dedicated louder bus for the male Northern Cardinal call (~2x background music volume)
        this.cardinalGain = this.ctx.createGain();
        this.cardinalGain.gain.value = 0.56;
        this.cardinalGain.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return true;
    }

    playChime(freq, startTime, durationSec, volume = 0.35) {
      if (!this.ctx || !freq) return;

      // Fundamental sine (warm bell)
      const osc1 = this.ctx.createOscillator();
      // Delicate octave shimmer (music box tine)
      const osc2 = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const shimmerGain = this.ctx.createGain();

      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(freq, startTime);

      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(freq * 2, startTime);

      shimmerGain.gain.setValueAtTime(0.14, startTime);
      shimmerGain.gain.exponentialRampToValueAtTime(0.001, startTime + Math.min(durationSec, 0.55));

      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(volume, startTime + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0008, startTime + Math.max(durationSec * 1.45, 0.9));

      osc1.connect(gain);
      osc2.connect(shimmerGain);
      shimmerGain.connect(gain);
      gain.connect(this.masterGain);

      const stopTime = startTime + Math.max(durationSec * 1.5, 1.0);
      osc1.start(startTime);
      osc2.start(startTime);
      osc1.stop(stopTime);
      osc2.stop(stopTime);
    }

    playEnvelopeSparkle() {
      if (!this.ensureContext()) return;
      const now = this.ctx.currentTime + 0.02;
      const arpeggio = [NOTE_FREQ.C5, NOTE_FREQ.E5, NOTE_FREQ.G5, NOTE_FREQ.C6];
      arpeggio.forEach((f, idx) => {
        this.playChime(f, now + idx * 0.09, 0.9, 0.22);
      });
    }

    /**
     * Authentic Male Northern Cardinal (Cardinalis cardinalis) Call
     * Pure frequency-modulated syrinx whistles (1.5 kHz - 4.4 kHz):
     *   - 3 clear slurred "cheer! cheer! cheer!" whistles (sweeping down & up)
     *   - 5 brisk downward "purty-purty-purty-purty-purty!" laser-whistle sweeps
     *   - 2 crisp high metallic "chip-chip!" contact notes to summon the babies
     * Duration: ~2.8 seconds, played at ~2x the volume of the background music.
     */
    playCardinalCall() {
      if (!this.ensureContext() || !this.cardinalGain) return;
      this.stopCardinalCall();

      const now = this.ctx.currentTime + 0.04;

      const scheduleWhistle = (offset, dur, points, peakGain = 0.56) => {
        const start = now + offset;
        const end = start + dur;

        // Primary pure syrinx whistle (sine) + faint 2nd harmonic warmth
        const osc = this.ctx.createOscillator();
        const overtone = this.ctx.createOscillator();
        const overtoneGain = this.ctx.createGain();
        const env = this.ctx.createGain();

        osc.type = 'sine';
        overtone.type = 'sine';
        overtoneGain.gain.value = 0.09;

        // Apply frequency glide curve points: [[timeFraction, freqHz], ...]
        osc.frequency.setValueAtTime(points[0][1], start);
        overtone.frequency.setValueAtTime(points[0][1] * 2, start);
        for (let i = 1; i < points.length; i++) {
          const tPoint = start + dur * points[i][0];
          const freq = points[i][1];
          osc.frequency.exponentialRampToValueAtTime(freq, tPoint);
          overtone.frequency.exponentialRampToValueAtTime(freq * 2, tPoint);
        }

        // Clean crisp bird-whistle envelope (fast attack, full body, clean release)
        env.gain.setValueAtTime(0.0001, start);
        env.gain.linearRampToValueAtTime(peakGain, start + Math.min(0.022, dur * 0.18));
        env.gain.setValueAtTime(peakGain * 0.92, end - Math.min(0.032, dur * 0.25));
        env.gain.exponentialRampToValueAtTime(0.0001, end);

        osc.connect(env);
        overtone.connect(overtoneGain);
        overtoneGain.connect(env);
        env.connect(this.cardinalGain);

        osc.start(start);
        overtone.start(start);
        osc.stop(end + 0.02);
        overtone.stop(end + 0.02);

        this.cardinalNodes.push(osc, overtone);
      };

      // Part 1: Three classic "cheer! cheer! cheer!" slurred whistles (0.0s -> 1.05s)
      const cheerStarts = [0.0, 0.36, 0.72];
      cheerStarts.forEach((t) => {
        scheduleWhistle(t, 0.27, [
          [0.0, 3950],
          [0.32, 1620],
          [0.72, 2350],
          [1.0, 3450]
        ], 0.58);
      });

      // Part 2: Five brisk downward "purty-purty-purty-purty-purty!" sweeps (1.20s -> 2.18s)
      const purtyStarts = [1.20, 1.40, 1.60, 1.80, 2.00];
      purtyStarts.forEach((t, idx) => {
        const topHz = 4300 - idx * 70;
        scheduleWhistle(t, 0.15, [
          [0.0, topHz],
          [0.55, 2200],
          [1.0, 1520]
        ], 0.54);
      });

      // Part 3: Two crisp metallic "chip! chip!" family contact calls (2.34s -> 2.66s)
      scheduleWhistle(2.34, 0.065, [
        [0.0, 4700],
        [0.45, 3100],
        [1.0, 2100]
      ], 0.56);

      scheduleWhistle(2.50, 0.075, [
        [0.0, 4850],
        [0.45, 3250],
        [1.0, 2150]
      ], 0.58);
    }

    stopCardinalCall() {
      if (!this.cardinalNodes.length) return;
      for (const node of this.cardinalNodes) {
        try {
          node.stop();
        } catch (_err) {
          // Already stopped
        }
      }
      this.cardinalNodes = [];
    }

    scheduleNext() {
      if (!this.isPlaying || !this.ctx) return;

      const [melodyNote, harmonyNote, beats] = MELODY[this.stepIndex];
      const now = this.ctx.currentTime + 0.03;
      const durSec = (beats * this.beatMs) / 1000;

      if (melodyNote && NOTE_FREQ[melodyNote]) {
        this.playChime(NOTE_FREQ[melodyNote], now, durSec, 0.34);
      }
      if (harmonyNote && NOTE_FREQ[harmonyNote]) {
        this.playChime(NOTE_FREQ[harmonyNote], now + 0.015, durSec * 1.1, 0.16);
      }

      this.stepIndex = (this.stepIndex + 1) % MELODY.length;
      this.timerId = window.setTimeout(() => this.scheduleNext(), beats * this.beatMs);
    }

    start() {
      if (this.isPlaying) return;
      if (!this.ensureContext()) return;
      this.isPlaying = true;
      this.stepIndex = 0;
      this.notify();
      this.scheduleNext();
    }

    stop() {
      if (!this.isPlaying) return;
      this.isPlaying = false;
      if (this.timerId) {
        window.clearTimeout(this.timerId);
        this.timerId = null;
      }
      this.notify();
    }

    toggle() {
      if (this.isPlaying) {
        this.stop();
      } else {
        this.start();
      }
      return this.isPlaying;
    }

    onChange(fn) {
      this.listeners.add(fn);
      return () => this.listeners.delete(fn);
    }

    notify() {
      this.listeners.forEach((fn) => fn(this.isPlaying));
    }
  }

  window.HolidayMusicBox = new HolidayMusicBox();
})();
