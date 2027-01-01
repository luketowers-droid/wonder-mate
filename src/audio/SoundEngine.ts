import type { MusicTrackId } from '../types/game';

interface TrackPattern {
  tempoMs: number;
  lead: number[];
  bass: number[];
  leadWave: OscillatorType;
  bassWave: OscillatorType;
}

// Retro 16-bit chiptune note frequencies (0 = rest)
const N = {
  _: 0,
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
  Eb5: 622.25,
  E5: 659.25,
  F5: 698.46,
  G5: 783.99,
  A5: 880.0,
};

const TRACKS: Record<MusicTrackId, TrackPattern> = {
  title: {
    tempoMs: 175,
    leadWave: 'square',
    bassWave: 'triangle',
    lead: [N.G4, N.C5, N.E5, N.G5, N.E5, N.D5, N.C5, N._, N.A4, N.C5, N.F5, N.E5, N.D5, N.C5, N.D5, N._],
    bass: [N.C3, N._, N.G3, N._, N.C3, N._, N.G3, N._, N.F3, N._, N.C3, N._, N.G3, N._, N.D3, N._],
  },
  coastal: {
    tempoMs: 155,
    leadWave: 'square',
    bassWave: 'triangle',
    lead: [N.E5, N.G5, N.E5, N.D5, N.C5, N.E5, N.G4, N._, N.A4, N.C5, N.D5, N.E5, N.G5, N.E5, N.D5, N._],
    bass: [N.C3, N.G3, N.C3, N.G3, N.A3, N.E3, N.A3, N.E3, N.F3, N.C3, N.F3, N.C3, N.G3, N.D3, N.G3, N._],
  },
  suburbs: {
    tempoMs: 165,
    leadWave: 'triangle',
    bassWave: 'triangle',
    lead: [N.C5, N.D5, N.E5, N.G5, N.A5, N.G5, N.E5, N.D5, N.C5, N.A4, N.G4, N.A4, N.C5, N.E5, N.D5, N._],
    bass: [N.C3, N._, N.G3, N.C3, N.F3, N._, N.C3, N.F3, N.A3, N._, N.E3, N.A3, N.G3, N._, N.D3, N._],
  },
  urban: {
    tempoMs: 150,
    leadWave: 'square',
    bassWave: 'sawtooth',
    lead: [N.A4, N.C5, N.E5, N._, N.D5, N.C5, N.A4, N.G4, N.A4, N.C5, N.D5, N.E5, N.G5, N.E5, N.D5, N._],
    bass: [N.A3, N._, N.E3, N.A3, N.G3, N._, N.D3, N.G3, N.F3, N._, N.C3, N.F3, N.E3, N._, N.B3, N._],
  },
  tropical: {
    tempoMs: 155,
    leadWave: 'square',
    bassWave: 'triangle',
    lead: [N.G4, N.B4, N.D5, N.G5, N.Fs4, N.A4, N.D5, N._, N.E4, N.G4, N.B4, N.E5, N.D5, N.B4, N.A4, N._],
    bass: [N.G3, N.D3, N.G3, N._, N.D3, N.A3, N.D3, N._, N.E3, N.B3, N.E3, N._, N.D3, N.A3, N.G3, N._],
  },
  outback: {
    // Didgeridoo-inspired droning low bass pulse!
    tempoMs: 160,
    leadWave: 'square',
    bassWave: 'sawtooth',
    lead: [N.D4, N.F4, N.A4, N.G4, N.F4, N.D4, N.C4, N._, N.D4, N.F4, N.A4, N.C5, N.Bb4, N.A4, N.G4, N._],
    bass: [N.D3, N.D3, N.D3, N._, N.D3, N.D3, N.C3, N._, N.D3, N.D3, N.D3, N._, N.Bb3, N._, N.A3, N._],
  },
  alpine: {
    tempoMs: 145,
    leadWave: 'square',
    bassWave: 'sawtooth',
    lead: [N.E4, N.G4, N.B4, N.E5, N.D5, N.B4, N.A4, N.G4, N.F4, N.A4, N.C5, N.E5, N.D5, N.C5, N.B4, N._],
    bass: [N.E3, N.E3, N.B3, N._, N.D3, N.D3, N.A3, N._, N.C3, N.C3, N.G3, N._, N.B3, N._, N.E3, N._],
  },
  boss: {
    tempoMs: 125,
    leadWave: 'sawtooth',
    bassWave: 'square',
    lead: [N.E4, N.E4, N.G4, N.A4, N.Bb4, N.A4, N.G4, N.E4, N.D4, N.D4, N.F4, N.G4, N.A4, N.G4, N.F4, N.D4],
    bass: [N.E3, N.E3, N._, N.E3, N.G3, N._, N.A3, N._, N.D3, N.D3, N._, N.D3, N.F3, N._, N.G3, N._],
  },
  victory: {
    tempoMs: 150,
    leadWave: 'square',
    bassWave: 'triangle',
    lead: [N.C5, N.E5, N.G5, N.C5, N.D5, N.F5, N.A5, N._, N.G5, N.E5, N.D5, N.C5, N.E5, N.G5, N.C5, N._],
    bass: [N.C3, N._, N.G3, N._, N.F3, N._, N.C3, N._, N.G3, N._, N.D3, N._, N.C3, N.G3, N.C3, N._],
  },
};

export type SfxName =
  | 'jump'
  | 'double-jump'
  | 'boomerang'
  | 'egg-crack'
  | 'snack'
  | 'coin'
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
  | 'low-vitality'
  | 'spring';

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private musicVolume = 0.45;
  private sfxVolume = 0.72;
  private currentTrack: MusicTrackId | null = null;
  private stepIndex = 0;
  private timerId: number | null = null;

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
        // Autoplay unlock awaits user gesture
      });
    }
    return this.ctx;
  }

  unlock(): void {
    this.ensureContext();
  }

  setSettings(muted: boolean, musicVolume = this.musicVolume, sfxVolume = this.sfxVolume): void {
    this.muted = muted;
    this.musicVolume = Math.max(0, Math.min(1, musicVolume));
    this.sfxVolume = Math.max(0, Math.min(1, sfxVolume));
    if (muted) {
      this.stopMusicLoopOnly();
    } else if (this.currentTrack && this.timerId === null) {
      this.startMusicLoop(this.currentTrack);
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  playMusic(track: MusicTrackId): void {
    if (this.currentTrack === track && this.timerId !== null) return;
    this.currentTrack = track;
    this.stepIndex = 0;
    this.stopMusicLoopOnly();
    if (!this.muted) {
      this.startMusicLoop(track);
    }
  }

  stopMusic(): void {
    this.currentTrack = null;
    this.stopMusicLoopOnly();
  }

  private stopMusicLoopOnly(): void {
    if (this.timerId !== null && typeof window !== 'undefined') {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  private startMusicLoop(track: MusicTrackId): void {
    if (typeof window === 'undefined') return;
    const pattern = TRACKS[track];
    this.timerId = window.setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const idx = this.stepIndex % pattern.lead.length;
      const leadFreq = pattern.lead[idx];
      const bassFreq = pattern.bass[idx];
      const dur = (pattern.tempoMs / 1000) * 0.82;

      if (leadFreq > 0) {
        this.playTone(leadFreq, dur, pattern.leadWave, this.musicVolume * 0.14);
      }
      if (bassFreq > 0) {
        this.playTone(bassFreq, dur * 1.05, pattern.bassWave, this.musicVolume * 0.16);
      }
      this.stepIndex++;
    }, pattern.tempoMs);
  }

  private playTone(
    freq: number,
    durationSec: number,
    wave: OscillatorType,
    gainLevel: number,
    slideToFreq?: number,
    delaySec = 0,
  ): void {
    const ctx = this.ensureContext();
    if (!ctx || this.muted || ctx.state !== 'running') return;

    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, now);
    if (slideToFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideToFreq), now + durationSec);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(Math.max(0.001, gainLevel), now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  playSfx(sfx: SfxName): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const v = this.sfxVolume * 0.24;

    switch (sfx) {
      case 'jump':
        this.playTone(260, 0.13, 'square', v, 560);
        break;
      case 'double-jump':
        this.playTone(360, 0.12, 'square', v, 760);
        this.playTone(540, 0.1, 'triangle', v * 0.9, 880, 0.05);
        break;
      case 'spring':
        this.playTone(220, 0.22, 'triangle', v * 1.1, 880);
        break;
      case 'boomerang':
        this.playTone(520, 0.09, 'triangle', v * 0.85, 290);
        this.playTone(310, 0.09, 'triangle', v * 0.7, 560, 0.08);
        break;
      case 'egg-crack':
        this.playTone(420, 0.07, 'square', v, 210);
        this.playTone(620, 0.1, 'square', v, 840, 0.06);
        break;
      case 'snack':
        this.playTone(523, 0.07, 'square', v);
        this.playTone(659, 0.07, 'square', v, undefined, 0.06);
        this.playTone(784, 0.11, 'square', v, undefined, 0.12);
        break;
      case 'coin':
        this.playTone(988, 0.06, 'square', v * 0.85);
        this.playTone(1318, 0.12, 'square', v * 0.9, undefined, 0.055);
        break;
      case 'surfboard':
        this.playTone(330, 0.08, 'square', v);
        this.playTone(440, 0.08, 'square', v, undefined, 0.07);
        this.playTone(660, 0.18, 'square', v, 880, 0.14);
        break;
      case 'buddy':
        this.playTone(440, 0.08, 'square', v);
        this.playTone(554, 0.08, 'square', v, undefined, 0.08);
        this.playTone(659, 0.08, 'square', v, undefined, 0.16);
        this.playTone(880, 0.22, 'square', v, undefined, 0.24);
        break;
      case 'keepy-uppy':
        this.playTone(420, 0.12, 'sine', v * 1.15, 760);
        break;
      case 'tram-bell':
        this.playTone(1480, 0.16, 'sine', v * 0.95);
        this.playTone(1480, 0.2, 'sine', v * 0.95, undefined, 0.19);
        break;
      case 'kookaburra':
        // Cheeky descending warble!
        [880, 740, 820, 680, 760, 600, 520].forEach((f, i) => {
          this.playTone(f, 0.06, 'triangle', v * 0.9, f * 0.92, i * 0.065);
        });
        break;
      case 'hurt':
        this.playTone(260, 0.16, 'sawtooth', v * 1.1, 88);
        break;
      case 'boss-hit':
        this.playTone(180, 0.12, 'sawtooth', v * 1.2, 95);
        this.playTone(480, 0.06, 'square', v * 0.7, 220, 0.04);
        break;
      case 'boss-defeat':
        [523, 659, 784, 1046, 1318].forEach((f, i) => {
          this.playTone(f, 0.14, 'square', v, undefined, i * 0.09);
        });
        break;
      case 'checkpoint':
        this.playTone(587, 0.08, 'triangle', v);
        this.playTone(880, 0.16, 'triangle', v, undefined, 0.08);
        break;
      case 'shop-buy':
        this.playTone(660, 0.07, 'square', v);
        this.playTone(880, 0.07, 'square', v, undefined, 0.07);
        this.playTone(1175, 0.14, 'square', v, undefined, 0.14);
        break;
      case 'low-vitality':
        this.playTone(620, 0.07, 'square', v * 0.55);
        break;
    }
  }
}

export const soundEngine = new SoundEngine();
