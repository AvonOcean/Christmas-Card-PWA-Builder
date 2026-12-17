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
      this.isPlaying = false;
      this.stepIndex = 0;
      this.timerId = null;
      this.beatMs = 460;
      this.listeners = new Set();
    }

    ensureContext() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return false;
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.28;
        this.masterGain.connect(this.ctx.destination);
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
