import { WeatherMode } from '../types';

/**
 * 100% Procedural Web Audio API City Soundscape & Background Music Engine.
 * Zero external audio files; gracefully handles browser autoplay policies.
 */
export class CityAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private bgmGain: GainNode | null = null;

  // Ambient beds
  private trafficGain: GainNode | null = null;
  private rainGain: GainNode | null = null;
  private rainFilter: BiquadFilterNode | null = null;

  private sfxEnabled = false;
  private bgmEnabled = false;
  private weather: WeatherMode = 'clear';
  private isNight = false;
  private isAmbulanceActive = false;

  private bgmInterval: number | null = null;
  private ambientInterval: number | null = null;
  private sirenInterval: number | null = null;
  private bgmStep = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.72;
      this.masterGain.connect(this.ctx.destination);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxEnabled ? 0.65 : 0.0001;
      this.sfxGain.connect(this.masterGain);

      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.value = this.bgmEnabled ? 0.24 : 0.0001;
      this.bgmGain.connect(this.masterGain);

      this.setupAmbientBeds();
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private createNoiseBuffer(ctx: AudioContext, seconds = 2): AudioBuffer {
    const bufferSize = ctx.sampleRate * seconds;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      // Soft pink-ish filtered noise
      data[i] = (lastOut + 0.04 * white) / 1.04;
      lastOut = data[i];
      data[i] *= 2.4;
    }
    return buffer;
  }

  private setupAmbientBeds(): void {
    if (!this.ctx || !this.sfxGain) return;
    const noiseBuf = this.createNoiseBuffer(this.ctx, 3);

    // 1. Distant City Traffic Bed
    const trafficSrc = this.ctx.createBufferSource();
    trafficSrc.buffer = noiseBuf;
    trafficSrc.loop = true;
    const trafficFilter = this.ctx.createBiquadFilter();
    trafficFilter.type = 'lowpass';
    trafficFilter.frequency.value = 185;
    this.trafficGain = this.ctx.createGain();
    this.trafficGain.gain.value = 0.07;
    trafficSrc.connect(trafficFilter);
    trafficFilter.connect(this.trafficGain);
    this.trafficGain.connect(this.sfxGain);
    trafficSrc.start();

    // 2. Weather Bed (Rain Patter / Autumn Wind)
    const rainSrc = this.ctx.createBufferSource();
    rainSrc.buffer = noiseBuf;
    rainSrc.loop = true;
    this.rainFilter = this.ctx.createBiquadFilter();
    this.rainFilter.type = 'bandpass';
    this.rainFilter.frequency.value = 1400;
    this.rainFilter.Q.value = 0.7;
    this.rainGain = this.ctx.createGain();
    this.rainGain.gain.value = 0.0001;
    rainSrc.connect(this.rainFilter);
    this.rainFilter.connect(this.rainGain);
    this.rainGain.connect(this.sfxGain);
    rainSrc.start();

    this.applyWeatherAudio();
  }

  public setSfxEnabled(enabled: boolean): void {
    this.sfxEnabled = enabled;
    const ctx = enabled ? this.ensureContext() : this.ctx;
    if (ctx && this.sfxGain) {
      this.sfxGain.gain.setTargetAtTime(enabled ? 0.65 : 0.0001, ctx.currentTime, 0.12);
    }
    if (enabled) {
      this.startAmbientLoop();
      if (this.isAmbulanceActive) this.startSirenLoop();
    } else {
      this.stopAmbientLoop();
      this.stopSirenLoop();
    }
  }

  public setBgmEnabled(enabled: boolean): void {
    this.bgmEnabled = enabled;
    const ctx = enabled ? this.ensureContext() : this.ctx;
    if (ctx && this.bgmGain) {
      this.bgmGain.gain.setTargetAtTime(enabled ? 0.24 : 0.0001, ctx.currentTime, 0.2);
    }
    if (enabled) {
      this.startBgmLoop();
    } else {
      this.stopBgmLoop();
    }
  }

  public updateEnvironment(weather: WeatherMode, isNight: boolean): void {
    this.weather = weather;
    this.isNight = isNight;
    this.applyWeatherAudio();
  }

  private applyWeatherAudio(): void {
    if (!this.ctx || !this.rainGain || !this.rainFilter || !this.trafficGain) return;
    const now = this.ctx.currentTime;
    this.trafficGain.gain.setTargetAtTime(this.isNight ? 0.038 : 0.075, now, 0.4);
    if (this.weather === 'rain') {
      this.rainFilter.frequency.setTargetAtTime(1650, now, 0.3);
      this.rainGain.gain.setTargetAtTime(0.18, now, 0.35);
    } else if (this.weather === 'leaves') {
      this.rainFilter.frequency.setTargetAtTime(520, now, 0.3);
      this.rainGain.gain.setTargetAtTime(0.065, now, 0.35);
    } else {
      this.rainGain.gain.setTargetAtTime(0.0001, now, 0.35);
    }
  }

  public setAmbulanceActive(active: boolean): void {
    this.isAmbulanceActive = active;
    if (active && this.sfxEnabled) {
      this.startSirenLoop();
    } else {
      this.stopSirenLoop();
    }
  }

  private startAmbientLoop(): void {
    if (this.ambientInterval !== null) return;
    this.ambientInterval = window.setInterval(() => {
      if (!this.sfxEnabled || !this.ctx || !this.sfxGain) return;
      const roll = Math.random();
      if (roll < 0.32) {
        this.playTrainClack();
      } else if (roll < 0.58) {
        this.playDistantHorn();
      } else if (!this.isNight && this.weather === 'clear' && roll < 0.85) {
        this.playBirdChirp();
      } else if (this.isNight) {
        this.playCricketPulse();
      }
    }, 3600);
  }

  private stopAmbientLoop(): void {
    if (this.ambientInterval !== null) {
      window.clearInterval(this.ambientInterval);
      this.ambientInterval = null;
    }
  }

  private startSirenLoop(): void {
    if (this.sirenInterval !== null) return;
    this.playAmbulanceSiren();
    this.sirenInterval = window.setInterval(() => {
      if (this.sfxEnabled && this.isAmbulanceActive) {
        this.playAmbulanceSiren();
      }
    }, 1500);
  }

  private stopSirenLoop(): void {
    if (this.sirenInterval !== null) {
      window.clearInterval(this.sirenInterval);
      this.sirenInterval = null;
    }
  }

  // Gentle Raga Yaman-inspired pentatonic lo-fi progression (C4 D4 E4 F#4 G4 A4 B4)
  private startBgmLoop(): void {
    if (this.bgmInterval !== null) return;
    const scale = [261.63, 293.66, 329.63, 369.99, 392.0, 440.0, 493.88, 523.25];
    const chords = [
      [261.63, 329.63, 392.0], // C
      [293.66, 369.99, 440.0], // D
      [246.94, 329.63, 392.0], // Em/B
      [220.0, 329.63, 392.0],  // Am7
    ];
    const pattern = [0, 2, 4, 6, 4, 2, 5, 3];

    const tick = () => {
      if (!this.bgmEnabled || !this.ctx || !this.bgmGain) return;
      const now = this.ctx.currentTime;

      // Soft warm pad chord every 4 steps
      if (this.bgmStep % 4 === 0) {
        const chord = chords[Math.floor(this.bgmStep / 4) % chords.length];
        for (const freq of chord) {
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq * 0.5, now);
          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.linearRampToValueAtTime(0.11, now + 0.35);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.3);
          osc.connect(gain);
          gain.connect(this.bgmGain);
          osc.start(now);
          osc.stop(now + 2.35);
        }
      }

      // Plucked kalimba / santoor-like melody note
      const noteFreq = scale[pattern[this.bgmStep % pattern.length]];
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(noteFreq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.16, now + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.52);
      osc.connect(gain);
      gain.connect(this.bgmGain);
      osc.start(now);
      osc.stop(now + 0.55);

      this.bgmStep = (this.bgmStep + 1) % 32;
    };

    tick();
    this.bgmInterval = window.setInterval(tick, 580);
  }

  private stopBgmLoop(): void {
    if (this.bgmInterval !== null) {
      window.clearInterval(this.bgmInterval);
      this.bgmInterval = null;
    }
  }

  private playTrainClack(): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const offsets = [0, 0.16, 0.52, 0.68];
    for (const off of offsets) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(115, now + off);
      osc.frequency.exponentialRampToValueAtTime(48, now + off + 0.07);
      gain.gain.setValueAtTime(0.08, now + off);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + off + 0.08);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now + off);
      osc.stop(now + off + 0.09);
    }
  }

  private playDistantHorn(): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const base = Math.random() > 0.5 ? 410 : 330;
    for (const freq of [base, base * 1.25]) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 900;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.032, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.25);
    }
  }

  private playBirdChirp(): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(2200, now);
    osc.frequency.exponentialRampToValueAtTime(3250, now + 0.07);
    osc.frequency.exponentialRampToValueAtTime(2500, now + 0.14);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.04, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  private playCricketPulse(): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    for (let i = 0; i < 3; i++) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(4200, now + i * 0.06);
      gain.gain.setValueAtTime(0.018, now + i * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.06 + 0.04);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now + i * 0.06);
      osc.stop(now + i * 0.06 + 0.05);
    }
  }

  public playAmbulanceSiren(): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.setValueAtTime(880, now + 0.35);
    osc.frequency.setValueAtTime(660, now + 0.7);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.09, now + 0.06);
    gain.gain.setValueAtTime(0.08, now + 0.92);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.15);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 1.18);
  }

  public playCremationBell(): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const partials = [392, 784, 1188];
    partials.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.11 / (idx + 1), now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.9);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now);
      osc.stop(now + 2.0);
    });
  }

  public playSpawnChime(): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.07);
      gain.gain.setValueAtTime(0.12, now + idx * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.07 + 0.25);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now + idx * 0.07);
      osc.stop(now + idx * 0.07 + 0.28);
    });
  }

  public playCoinClink(): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    [1318.5, 1760].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.06);
      gain.gain.setValueAtTime(0.1, now + idx * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.06 + 0.16);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now + idx * 0.06);
      osc.stop(now + idx * 0.06 + 0.18);
    });
  }

  public playBrainPing(): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(740, now);
    osc.frequency.exponentialRampToValueAtTime(1108, now + 0.14);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  public playAchievementFanfare(): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.09);
      gain.gain.setValueAtTime(0.13, now + idx * 0.09);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.09 + 0.42);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now + idx * 0.09);
      osc.stop(now + idx * 0.09 + 0.45);
    });
  }

  public dispose(): void {
    this.stopBgmLoop();
    this.stopAmbientLoop();
    this.stopSirenLoop();
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
