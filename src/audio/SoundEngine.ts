import type { MusicTrackId } from '../types/game';

interface FmTrackPattern {
  stepSec: number;
  lead: number[];
  harmony: number[];
  bass: number[];
  drums: string; // 'K'=kick, 'S'=snare, 'H'=hat, '.'=rest
  leadWave: OscillatorType;
  bassWave: OscillatorType;
}

const N = {
  _: 0,
  A2: 110.0,
  B2: 123.47,
  C3: 130.81,
  D3: 146.83,
  E3: 164.81,
  F3: 174.61,
  G3: 196.0,
  A3: 220.0,
  Bb3: 233.08,
  B3: 246.94,
  C4: 261.63,
  D4: 293.66,
  Eb4: 311.13,
  E4: 329.63,
  F4: 349.23,
  Fs4: 369.99,
  G4: 392.0,
  A4: 440.0,
  Bb4: 466.16,
  B4: 493.88,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  F5: 698.46,
  G5: 783.99,
  A5: 880.0,
};

const TRACKS: Record<MusicTrackId, FmTrackPattern> = {
  title: {
    stepSec: 0.165,
    leadWave: 'sawtooth',
    bassWave: 'triangle',
    lead: [N.G4, N.C5, N.E5, N.G5, N.E5, N.D5, N.C5, N.E5, N.A4, N.C5, N.F5, N.E5, N.D5, N.C5, N.D5, N._],
    harmony: [N.E4, N.G4, N.C5, N.E5, N.C5, N.B4, N.G4, N._, N.F4, N.A4, N.C5, N.C5, N.B4, N.A4, N.B4, N._],
    bass: [N.C3, N._, N.G3, N.C3, N.E3, N._, N.G3, N._, N.F3, N._, N.C3, N.F3, N.G3, N._, N.D3, N.G3],
    drums: 'K.H.S.H.K.H.S.HH',
  },
  coastal: {
    // Upbeat Wonder Boy in Monster Land Town/Beach bounce!
    stepSec: 0.145,
    leadWave: 'sawtooth',
    bassWave: 'triangle',
    lead: [N.E5, N.G5, N.E5, N.D5, N.C5, N.E5, N.G4, N.C5, N.A4, N.C5, N.D5, N.E5, N.G5, N.E5, N.D5, N._],
    harmony: [N.C5, N.E5, N.C5, N.B4, N.A4, N.C5, N.E4, N._, N.F4, N.A4, N.B4, N.C5, N.E5, N.C5, N.B4, N._],
    bass: [N.C3, N.G3, N.C3, N.G3, N.A2, N.E3, N.A2, N.E3, N.F3, N.C3, N.F3, N.C3, N.G3, N.D3, N.G3, N.D3],
    drums: 'K.H.S.H.K.K.S.HH',
  },
  suburbs: {
    stepSec: 0.155,
    leadWave: 'square',
    bassWave: 'triangle',
    lead: [N.C5, N.D5, N.E5, N.G5, N.A5, N.G5, N.E5, N.D5, N.C5, N.A4, N.G4, N.A4, N.C5, N.E5, N.D5, N._],
    harmony: [N.G4, N.B4, N.C5, N.E5, N.F5, N.E5, N.C5, N.B4, N.A4, N.F4, N.E4, N.F4, N.G4, N.C5, N.B4, N._],
    bass: [N.C3, N._, N.G3, N.C3, N.F3, N._, N.C3, N.F3, N.A2, N._, N.E3, N.A2, N.G3, N._, N.D3, N.G3],
    drums: 'K.H.S.H.K.H.S.H.',
  },
  urban: {
    stepSec: 0.14,
    leadWave: 'sawtooth',
    bassWave: 'sawtooth',
    lead: [N.A4, N.C5, N.E5, N.G5, N.E5, N.D5, N.C5, N.A4, N.G4, N.A4, N.C5, N.D5, N.E5, N.G5, N.E5, N._],
    harmony: [N.E4, N.A4, N.C5, N.E5, N.C5, N.B4, N.A4, N.E4, N.D4, N.E4, N.G4, N.A4, N.C5, N.E5, N.B4, N._],
    bass: [N.A2, N.A2, N.E3, N.A2, N.G3, N._, N.D3, N.G3, N.F3, N.F3, N.C3, N.F3, N.E3, N._, N.B2, N.E3],
    drums: 'K.HSS.H.K.K.S.HH',
  },
  tropical: {
    stepSec: 0.145,
    leadWave: 'sawtooth',
    bassWave: 'triangle',
    lead: [N.G4, N.B4, N.D5, N.G5, N.Fs4, N.A4, N.D5, N.Fs4, N.E4, N.G4, N.B4, N.E5, N.D5, N.B4, N.A4, N._],
    harmony: [N.D4, N.G4, N.B4, N.D5, N.D4, N.Fs4, N.A4, N._, N.B3, N.E4, N.G4, N.B4, N.B4, N.G4, N.Fs4, N._],
    bass: [N.G3, N.D3, N.G3, N.B3, N.D3, N.A3, N.D3, N.A3, N.E3, N.B2, N.E3, N.B2, N.D3, N.A3, N.G3, N.D3],
    drums: 'K.H.S.HK.KH.S.HH',
  },
  outback: {
    stepSec: 0.15,
    leadWave: 'sawtooth',
    bassWave: 'sawtooth',
    lead: [N.D4, N.F4, N.A4, N.G4, N.F4, N.D4, N.C4, N.F4, N.D4, N.F4, N.A4, N.C5, N.Bb4, N.A4, N.G4, N._],
    harmony: [N.A3, N.D4, N.F4, N.E4, N.D4, N.A3, N.G3, N._, N.A3, N.D4, N.F4, N.A4, N.G4, N.F4, N.E4, N._],
    bass: [N.D3, N.D3, N.D3, N.A2, N.D3, N.D3, N.C3, N.G3, N.D3, N.D3, N.D3, N.A2, N.Bb3, N.F3, N.A2, N.D3],
    drums: 'KKH.S.H.KKH.S.HH',
  },
  alpine: {
    stepSec: 0.138,
    leadWave: 'sawtooth',
    bassWave: 'sawtooth',
    lead: [N.E4, N.G4, N.B4, N.E5, N.D5, N.B4, N.A4, N.G4, N.F4, N.A4, N.C5, N.E5, N.D5, N.C5, N.B4, N._],
    harmony: [N.B3, N.E4, N.G4, N.B4, N.B4, N.G4, N.Fs4, N.E4, N.C4, N.F4, N.A4, N.C5, N.B4, N.A4, N.G4, N._],
    bass: [N.E3, N.E3, N.B2, N.E3, N.D3, N.D3, N.A2, N.D3, N.C3, N.C3, N.G3, N.C3, N.B2, N.B2, N.E3, N.B2],
    drums: 'K.H.S.HK.KH.S.SS',
  },
  boss: {
    stepSec: 0.118,
    leadWave: 'sawtooth',
    bassWave: 'square',
    lead: [N.E4, N.E4, N.G4, N.A4, N.Bb4, N.A4, N.G4, N.E4, N.D4, N.D4, N.F4, N.G4, N.A4, N.G4, N.F4, N.D4],
    harmony: [N.B3, N.B3, N.E4, N.F4, N.G4, N.F4, N.E4, N.B3, N.A3, N.A3, N.D4, N.E4, N.F4, N.E4, N.D4, N.A3],
    bass: [N.E3, N.E3, N.B2, N.E3, N.G3, N.E3, N.A3, N.G3, N.D3, N.D3, N.A2, N.D3, N.F3, N.D3, N.G3, N.F3],
    drums: 'KKS.KKS.KKS.KKSS',
  },
  victory: {
    stepSec: 0.145,
    leadWave: 'sawtooth',
    bassWave: 'triangle',
    lead: [N.C5, N.E5, N.G5, N.C5, N.D5, N.F5, N.A5, N.G5, N.G5, N.E5, N.D5, N.C5, N.E5, N.G5, N.C5, N._],
    harmony: [N.G4, N.C5, N.E5, N.G4, N.A4, N.C5, N.F5, N.E5, N.E5, N.C5, N.B4, N.G4, N.C5, N.E5, N.G4, N._],
    bass: [N.C3, N.G3, N.C3, N.G3, N.F3, N.C3, N.F3, N.C3, N.G3, N.D3, N.G3, N.D3, N.C3, N.G3, N.C3, N._],
    drums: 'K.H.S.H.K.H.S.SS',
  },
};

export type SfxName =
  | 'jump'
  | 'double-jump'
  | 'boomerang'
  | 'egg-crack'
  | 'snack'
  | 'coin'
  | 'coin-bounce'
  | 'surfboard'
  | 'buddy'
  | 'keepy-uppy'
  | 'tram-bell'
  | 'kookaburra'
  | 'hurt'
  | 'boss-hit'
  | 'boss-defeat'
  | 'checkpoint'
  | 'shop-buy'
  | 'door-enter'
  | 'secret-block'
  | 'low-vitality'
  | 'spring';

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;
  private musicVolume = 0.45;
  private sfxVolume = 0.72;
  private currentTrack: MusicTrackId | null = null;
  private stepIndex = 0;
  private nextStepTime = 0;
  private schedulerId: number | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {
        // Unlocked on next user gesture
      });
    }
    if (!this.noiseBuffer && this.ctx) {
      const len = Math.floor(this.ctx.sampleRate * 0.15);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        ch[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buf;
    }
    return this.ctx;
  }

  unlock(): void {
    const ctx = this.ensureContext();
    if (ctx && this.currentTrack && !this.muted && this.schedulerId === null) {
      this.startScheduler();
    }
  }

  setSettings(muted: boolean, musicVolume = this.musicVolume, sfxVolume = this.sfxVolume): void {
    this.muted = muted;
    this.musicVolume = Math.max(0, Math.min(1, musicVolume));
    this.sfxVolume = Math.max(0, Math.min(1, sfxVolume));
    if (muted) {
      this.stopSchedulerOnly();
    } else if (this.currentTrack && this.schedulerId === null) {
      this.startScheduler();
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  playMusic(track: MusicTrackId): void {
    if (this.currentTrack === track && this.schedulerId !== null) return;
    this.currentTrack = track;
    this.stepIndex = 0;
    this.stopSchedulerOnly();
    if (!this.muted) {
      this.startScheduler();
    }
  }

  stopMusic(): void {
    this.currentTrack = null;
    this.stopSchedulerOnly();
  }

  private stopSchedulerOnly(): void {
    if (this.schedulerId !== null && typeof window !== 'undefined') {
      window.clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
  }

  private startScheduler(): void {
    if (typeof window === 'undefined') return;
    const ctx = this.ensureContext();
    if (ctx) {
      this.nextStepTime = ctx.currentTime + 0.04;
    }
    this.schedulerId = window.setInterval(() => {
      if (this.muted || !this.currentTrack || !this.ctx || this.ctx.state !== 'running') return;
      const pattern = TRACKS[this.currentTrack];
      const lookahead = 0.14;
      if (this.nextStepTime < this.ctx.currentTime - 0.25) {
        this.nextStepTime = this.ctx.currentTime + 0.03;
      }
      while (this.nextStepTime < this.ctx.currentTime + lookahead) {
        this.scheduleStep(pattern, this.stepIndex, this.nextStepTime);
        this.nextStepTime += pattern.stepSec;
        this.stepIndex = (this.stepIndex + 1) % pattern.lead.length;
      }
    }, 35);
  }

  private scheduleStep(pattern: FmTrackPattern, idx: number, when: number): void {
    const dur = pattern.stepSec * 0.86;
    const leadFreq = pattern.lead[idx];
    const harmFreq = pattern.harmony[idx];
    const bassFreq = pattern.bass[idx];
    const drumChar = pattern.drums[idx % pattern.drums.length];

    // Sega FM-style detuned brassy lead (2 detuned oscillators + warm lowpass)
    if (leadFreq > 0) {
      this.playFmVoice(leadFreq, dur, pattern.leadWave, this.musicVolume * 0.11, when, 1850);
    }
    if (harmFreq > 0) {
      this.playToneAt(harmFreq, dur * 0.75, 'triangle', this.musicVolume * 0.075, when);
    }
    if (bassFreq > 0) {
      this.playToneAt(bassFreq, dur * 1.04, pattern.bassWave, this.musicVolume * 0.15, when);
    }
    if (drumChar === 'K') {
      this.playKick(when, this.musicVolume * 0.18);
    } else if (drumChar === 'S') {
      this.playNoiseDrum(when, 0.09, 1400, this.musicVolume * 0.11);
    } else if (drumChar === 'H') {
      this.playNoiseDrum(when, 0.035, 5800, this.musicVolume * 0.055);
    }
  }

  private playFmVoice(
    freq: number,
    durationSec: number,
    wave: OscillatorType,
    gainLevel: number,
    when: number,
    cutoffHz: number,
  ): void {
    const ctx = this.ctx;
    if (!ctx || this.muted || ctx.state !== 'running') return;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc1.type = wave;
    osc2.type = 'square';
    osc1.frequency.setValueAtTime(freq, when);
    osc2.frequency.setValueAtTime(freq * 1.004, when); // Warm Sega arcade detune

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoffHz, when);
    filter.frequency.exponentialRampToValueAtTime(Math.max(420, cutoffHz * 0.45), when + durationSec);

    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.linearRampToValueAtTime(Math.max(0.001, gainLevel), when + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + durationSec);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc1.start(when);
    osc2.start(when);
    osc1.stop(when + durationSec + 0.02);
    osc2.stop(when + durationSec + 0.02);
  }

  private playKick(when: number, level: number): void {
    const ctx = this.ctx;
    if (!ctx || this.muted) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, when);
    osc.frequency.exponentialRampToValueAtTime(42, when + 0.085);
    gain.gain.setValueAtTime(Math.max(0.001, level), when);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.09);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(when);
    osc.stop(when + 0.1);
  }

  private playNoiseDrum(when: number, durationSec: number, highpassHz: number, level: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.noiseBuffer || this.muted) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(highpassHz, when);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(Math.max(0.001, level), when);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + durationSec);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(when);
    src.stop(when + durationSec + 0.01);
  }

  private playToneAt(
    freq: number,
    durationSec: number,
    wave: OscillatorType,
    gainLevel: number,
    when: number,
    slideToFreq?: number,
  ): void {
    const ctx = this.ctx;
    if (!ctx || this.muted || ctx.state !== 'running') return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, when);
    if (slideToFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideToFreq), when + durationSec);
    }
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.linearRampToValueAtTime(Math.max(0.001, gainLevel), when + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + durationSec);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(when);
    osc.stop(when + durationSec + 0.02);
  }

  playSfx(sfx: SfxName): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const v = this.sfxVolume * 0.24;

    switch (sfx) {
      case 'jump':
        this.playToneAt(270, 0.13, 'square', v, now, 590);
        break;
      case 'double-jump':
        this.playToneAt(370, 0.11, 'square', v, now, 780);
        this.playToneAt(560, 0.11, 'triangle', v * 0.9, now + 0.05, 920);
        break;
      case 'spring':
        this.playToneAt(210, 0.22, 'triangle', v * 1.15, now, 910);
        break;
      case 'boomerang':
        this.playToneAt(540, 0.08, 'triangle', v * 0.9, now, 280);
        this.playToneAt(300, 0.09, 'triangle', v * 0.75, now + 0.075, 590);
        break;
      case 'egg-crack':
        this.playToneAt(440, 0.06, 'square', v, now, 220);
        this.playToneAt(660, 0.11, 'square', v, now + 0.055, 880);
        break;
      case 'snack':
        this.playToneAt(523, 0.07, 'square', v, now);
        this.playToneAt(659, 0.07, 'square', v, now + 0.055);
        this.playToneAt(784, 0.12, 'square', v, now + 0.11);
        break;
      case 'coin':
        this.playToneAt(988, 0.06, 'square', v * 0.85, now);
        this.playToneAt(1318, 0.13, 'square', v * 0.9, now + 0.05);
        break;
      case 'coin-bounce':
        this.playToneAt(840, 0.05, 'triangle', v * 0.6, now, 1180);
        break;
      case 'secret-block':
        [523, 659, 784, 1046, 1318].forEach((f, i) => {
          this.playToneAt(f, 0.08, 'square', v * 0.9, now + i * 0.045);
        });
        break;
      case 'door-enter':
        this.playToneAt(330, 0.08, 'triangle', v, now, 440);
        this.playToneAt(554, 0.14, 'square', v * 0.85, now + 0.07, 659);
        break;
      case 'surfboard':
        this.playToneAt(330, 0.08, 'square', v, now);
        this.playToneAt(440, 0.08, 'square', v, now + 0.065);
        this.playToneAt(660, 0.18, 'square', v, now + 0.13, 880);
        break;
      case 'buddy':
        [440, 554, 659, 880].forEach((f, i) => {
          this.playToneAt(f, i === 3 ? 0.22 : 0.08, 'square', v, now + i * 0.075);
        });
        break;
      case 'keepy-uppy':
        this.playToneAt(420, 0.13, 'sine', v * 1.15, now, 780);
        break;
      case 'tram-bell':
        this.playToneAt(1480, 0.15, 'sine', v * 0.95, now);
        this.playToneAt(1480, 0.19, 'sine', v * 0.95, now + 0.18);
        break;
      case 'kookaburra':
        [880, 740, 820, 680, 760, 600, 520].forEach((f, i) => {
          this.playToneAt(f, 0.06, 'triangle', v * 0.9, now + i * 0.062, f * 0.92);
        });
        break;
      case 'hurt':
        this.playToneAt(260, 0.16, 'sawtooth', v * 1.1, now, 88);
        break;
      case 'boss-hit':
        this.playToneAt(185, 0.12, 'sawtooth', v * 1.2, now, 95);
        this.playToneAt(490, 0.06, 'square', v * 0.75, now + 0.04, 210);
        break;
      case 'boss-defeat':
        [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => {
          this.playToneAt(f, 0.15, 'square', v, now + i * 0.085);
        });
        break;
      case 'checkpoint':
        this.playToneAt(587, 0.08, 'triangle', v, now);
        this.playToneAt(880, 0.16, 'triangle', v, now + 0.08);
        break;
      case 'shop-buy':
        this.playToneAt(660, 0.07, 'square', v, now);
        this.playToneAt(880, 0.07, 'square', v, now + 0.065);
        this.playToneAt(1175, 0.15, 'square', v, now + 0.13);
        break;
      case 'low-vitality':
        this.playToneAt(640, 0.07, 'square', v * 0.55, now);
        break;
    }
  }
}

export const soundEngine = new SoundEngine();
