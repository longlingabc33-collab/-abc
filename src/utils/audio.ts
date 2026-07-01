/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { MusicStyle } from '../types';

// MIDI note to frequency converter
function noteToFreq(note: number): number {
  return 440 * Math.pow(2, (note - 69) / 12);
}

// Birthday melody in G major
// note: MIDI note, dur: duration in beats (quarter note = 1.0)
const MELODY = [
  // Phrase 1: Happy birthday to you
  { note: 50, dur: 0.75 }, { note: 50, dur: 0.25 }, { note: 52, dur: 1.0 }, { note: 50, dur: 1.0 }, { note: 55, dur: 1.0 }, { note: 54, dur: 2.0 },
  // Phrase 2: Happy birthday to you
  { note: 50, dur: 0.75 }, { note: 50, dur: 0.25 }, { note: 52, dur: 1.0 }, { note: 50, dur: 1.0 }, { note: 57, dur: 1.0 }, { note: 55, dur: 2.0 },
  // Phrase 3: Happy birthday dear [Name]
  { note: 50, dur: 0.75 }, { note: 50, dur: 0.25 }, { note: 62, dur: 1.0 }, { note: 59, dur: 1.0 }, { note: 55, dur: 1.0 }, { note: 54, dur: 1.0 }, { note: 52, dur: 2.0 },
  // Phrase 4: Happy birthday to you
  { note: 60, dur: 0.75 }, { note: 60, dur: 0.25 }, { note: 59, dur: 1.0 }, { note: 55, dur: 1.0 }, { note: 57, dur: 1.0 }, { note: 55, dur: 2.0 },
];

export class BirthdayPlayer {
  private ctx: AudioContext | null = null;
  private isPlaying: boolean = false;
  private currentStyle: MusicStyle = MusicStyle.MUSIC_BOX;
  private nextNoteIndex: number = 0;
  private nextNoteTime: number = 0;
  private timerId: number | null = null;
  private mainGain: GainNode | null = null;
  private delayNode: DelayNode | null = null;
  private delayGain: GainNode | null = null;
  
  // BPM settings
  private bpm: number = 130;
  private beatDuration: number = 60 / 130; // seconds per beat

  constructor() {
    // AudioContext is initialized lazily on user interaction
  }

  private initContext() {
    if (!this.ctx) {
      // Create audio context (compatible with older browsers)
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  public start(style: MusicStyle) {
    if (this.isPlaying) {
      this.stop();
    }

    if (style === MusicStyle.SILENT) {
      return;
    }

    this.initContext();
    if (!this.ctx) return;

    this.currentStyle = style;
    this.isPlaying = true;
    this.nextNoteIndex = 0;
    this.nextNoteTime = this.ctx.currentTime + 0.1;

    // Create main master gain
    this.mainGain = this.ctx.createGain();
    this.mainGain.gain.setValueAtTime(0.6, this.ctx.currentTime);

    // Create delay/echo effect node for spatial feel
    this.delayNode = this.ctx.createDelay(1.0);
    this.delayGain = this.ctx.createGain();

    // Set delay parameters based on style
    if (style === MusicStyle.MUSIC_BOX) {
      this.delayNode.delayTime.setValueAtTime(0.35, this.ctx.currentTime);
      this.delayGain.gain.setValueAtTime(0.4, this.ctx.currentTime); // high feedback
    } else if (style === MusicStyle.COZY_PIANO) {
      this.delayNode.delayTime.setValueAtTime(0.45, this.ctx.currentTime);
      this.delayGain.gain.setValueAtTime(0.3, this.ctx.currentTime); // warm piano reverb
    } else { // CHIPTUNE
      this.delayNode.delayTime.setValueAtTime(0.2, this.ctx.currentTime);
      this.delayGain.gain.setValueAtTime(0.2, this.ctx.currentTime); // tight retro echo
    }

    // Connect feedback loop
    this.delayNode.connect(this.delayGain);
    this.delayGain.connect(this.delayNode);

    // Connect to outputs
    this.mainGain.connect(this.ctx.destination);
    this.mainGain.connect(this.delayNode);
    this.delayGain.connect(this.ctx.destination);

    // Start sequencer loop
    this.schedulerLoop();
  }

  public stop() {
    this.isPlaying = false;
    if (this.timerId !== null) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }

    // Disconnect active nodes
    try {
      if (this.mainGain) {
        this.mainGain.disconnect();
        this.mainGain = null;
      }
      if (this.delayNode) {
        this.delayNode.disconnect();
        this.delayNode = null;
      }
      if (this.delayGain) {
        this.delayGain.disconnect();
        this.delayGain = null;
      }
    } catch (e) {
      console.warn("Error cleaning up audio nodes:", e);
    }
  }

  private schedulerLoop = () => {
    if (!this.isPlaying || !this.ctx || !this.mainGain) return;

    const lookAhead = 0.2; // How far ahead to schedule (seconds)
    const scheduleInterval = 50; // How often to check (ms)

    while (this.nextNoteTime < this.ctx.currentTime + lookAhead) {
      this.scheduleNote(this.nextNoteIndex, this.nextNoteTime);
      
      const duration = MELODY[this.nextNoteIndex].dur * this.beatDuration;
      this.nextNoteTime += duration;
      
      this.nextNoteIndex = (this.nextNoteIndex + 1) % MELODY.length;
    }

    this.timerId = window.setTimeout(this.schedulerLoop, scheduleInterval);
  };

  private scheduleNote(index: number, time: number) {
    if (!this.ctx || !this.mainGain) return;

    const noteInfo = MELODY[index];
    const freq = noteToFreq(noteInfo.note);
    const duration = noteInfo.dur * this.beatDuration;

    if (this.currentStyle === MusicStyle.MUSIC_BOX) {
      this.playMusicBoxNote(freq, time, duration);
    } else if (this.currentStyle === MusicStyle.COZY_PIANO) {
      this.playPianoNote(freq, time, duration);
    } else if (this.currentStyle === MusicStyle.CHIPTUNE) {
      this.playChiptuneNote(freq, time, duration);
    }
  }

  private playMusicBoxNote(freq: number, time: number, duration: number) {
    if (!this.ctx || !this.mainGain) return;

    // Fundamental osc (triangle wave for bell-like tone)
    const osc1 = this.ctx.createOscillator();
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, time);

    // Overtone osc (sine wave at double frequency for metallic ring)
    const osc2 = this.ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2.0, time);

    // Envelope gain node
    const gainNode = this.ctx.createGain();
    gainNode.gain.setValueAtTime(0, time);
    // Instant pluck attack
    gainNode.gain.linearRampToValueAtTime(0.25, time + 0.003);
    // Long sweet decay (bell-like)
    gainNode.gain.exponentialRampToValueAtTime(0.0001, time + duration * 1.8);

    // Gain for overtone (quieter)
    const overtoneGain = this.ctx.createGain();
    overtoneGain.gain.setValueAtTime(0.08, time);
    overtoneGain.gain.exponentialRampToValueAtTime(0.0001, time + duration * 0.8);

    // Connect nodes
    osc1.connect(gainNode);
    osc2.connect(overtoneGain);
    overtoneGain.connect(gainNode);
    
    gainNode.connect(this.mainGain);

    // Start & Stop
    osc1.start(time);
    osc2.start(time);
    osc1.stop(time + duration * 2);
    osc2.stop(time + duration * 2);
  }

  private playPianoNote(freq: number, time: number, duration: number) {
    if (!this.ctx || !this.mainGain) return;

    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);

    // Subtle second oscillator for warmth
    const subOsc = this.ctx.createOscillator();
    subOsc.type = 'triangle';
    subOsc.frequency.setValueAtTime(freq / 2, time); // sub octave

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    // Warm low-pass envelope sweep
    filter.frequency.setValueAtTime(1000, time);
    filter.frequency.exponentialRampToValueAtTime(200, time + duration * 0.5);

    const gainNode = this.ctx.createGain();
    gainNode.gain.setValueAtTime(0, time);
    // Warm, slightly softer attack
    gainNode.gain.linearRampToValueAtTime(0.3, time + 0.02);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, time + duration * 1.5);

    const subGain = this.ctx.createGain();
    subGain.gain.setValueAtTime(0.05, time);
    subGain.gain.exponentialRampToValueAtTime(0.0001, time + duration * 0.6);

    osc.connect(filter);
    subOsc.connect(subGain);
    subGain.connect(filter);
    
    filter.connect(gainNode);
    gainNode.connect(this.mainGain);

    osc.start(time);
    subOsc.start(time);
    osc.stop(time + duration * 2);
    subOsc.stop(time + duration * 2);
  }

  private playChiptuneNote(freq: number, time: number, duration: number) {
    if (!this.ctx || !this.mainGain) return;

    const osc = this.ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(freq, time);

    // Retro vibrato effect (frequency modulation)
    const lfo = this.ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(12, time); // 12Hz vibrato

    const lfoGain = this.ctx.createGain();
    lfoGain.gain.setValueAtTime(freq * 0.015, time); // vibrato depth

    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    const gainNode = this.ctx.createGain();
    gainNode.gain.setValueAtTime(0, time);
    // Retro instant attack
    gainNode.gain.linearRampToValueAtTime(0.12, time + 0.002);
    // Short staccato decay
    gainNode.gain.exponentialRampToValueAtTime(0.0001, time + duration * 0.95);

    osc.connect(gainNode);
    gainNode.connect(this.mainGain);

    lfo.start(time);
    osc.start(time);
    
    lfo.stop(time + duration);
    osc.stop(time + duration);
  }

  // --- SOUND EFFECTS ---

  /**
   * Play a nice puffy wind whoosh + pling sound when a candle goes out!
   */
  public playCandleExtinguish() {
    this.initContext();
    if (!this.ctx) return;

    const time = this.ctx.currentTime;

    // 1. "Puff" wind noise
    const bufferSize = this.ctx.sampleRate * 0.25; // 250ms
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1; // white noise
    }

    const noiseNode = this.ctx.createBufferSource();
    noiseNode.buffer = buffer;

    const noiseFilter = this.ctx.createBiquadFilter();
    noiseFilter.type = 'lowpass';
    noiseFilter.frequency.setValueAtTime(800, time);
    noiseFilter.frequency.exponentialRampToValueAtTime(40, time + 0.25);

    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(0.15, time);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, time + 0.25);

    noiseNode.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(this.ctx.destination);

    // 2. High sparkle chime (pling!)
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1400, time);
    osc.frequency.exponentialRampToValueAtTime(1800, time + 0.12); // frequency sweep up

    const oscGain = this.ctx.createGain();
    oscGain.gain.setValueAtTime(0.08, time);
    oscGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.18);

    osc.connect(oscGain);
    oscGain.connect(this.ctx.destination);

    noiseNode.start(time);
    osc.start(time);
    noiseNode.stop(time + 0.3);
    osc.stop(time + 0.3);
  }

  /**
   * Plays a triumphant, happy arpeggio when all candles are blown out!
   */
  public playCheer() {
    this.initContext();
    if (!this.ctx) return;

    const time = this.ctx.currentTime;
    
    // Play G-major arpeggio: G4 -> B4 -> D5 -> G5 -> B5 -> D6 -> G6
    const notes = [55, 59, 62, 67, 71, 74, 79];
    const delay = 0.08; // 80ms interval

    notes.forEach((note, i) => {
      const freq = noteToFreq(note);
      const noteTime = time + i * delay;

      const osc = this.ctx!.createOscillator();
      // Triangle for chime-like chime
      osc.type = i % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, noteTime);

      const gainNode = this.ctx!.createGain();
      gainNode.gain.setValueAtTime(0, noteTime);
      gainNode.gain.linearRampToValueAtTime(0.15, noteTime + 0.01);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, noteTime + 0.6);

      // Simple delay node on individual note for echo
      const nodeDelay = this.ctx!.createDelay();
      nodeDelay.delayTime.setValueAtTime(0.2, noteTime);
      const nodeDelayGain = this.ctx!.createGain();
      nodeDelayGain.gain.setValueAtTime(0.3, noteTime);

      osc.connect(gainNode);
      gainNode.connect(this.ctx!.destination);
      
      // Send some to delay
      gainNode.connect(nodeDelay);
      nodeDelay.connect(nodeDelayGain);
      nodeDelayGain.connect(this.ctx!.destination);

      osc.start(noteTime);
      osc.stop(noteTime + 0.8);
    });

    // Add a final warm chords strummed in G-major 1s later
    const chordNotes = [55, 59, 62, 67, 71]; // G major chord
    const chordTime = time + notes.length * delay + 0.1;

    chordNotes.forEach((note, i) => {
      const freq = noteToFreq(note);
      const strumDelay = i * 0.03; // slight arpeggiation/strum

      const osc = this.ctx!.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, chordTime + strumDelay);

      const gainNode = this.ctx!.createGain();
      gainNode.gain.setValueAtTime(0, chordTime + strumDelay);
      gainNode.gain.linearRampToValueAtTime(0.1, chordTime + strumDelay + 0.02);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, chordTime + strumDelay + 1.2);

      osc.connect(gainNode);
      gainNode.connect(this.ctx!.destination);

      osc.start(chordTime + strumDelay);
      osc.stop(chordTime + strumDelay + 1.5);
    });
  }
}

// Export a singleton player instance for global ease of use
export const birthdayPlayer = new BirthdayPlayer();
