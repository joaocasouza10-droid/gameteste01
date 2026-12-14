import type { WeaponCategory } from './weapons';

export class RangeAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private muted = false;
  private masterVolume = 0.85;

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    this.syncMasterGain();
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    this.syncMasterGain();
    return this.muted;
  }

  public setVolume(volumePercent: number): void {
    const clamped = Number.isFinite(volumePercent) ? Math.max(0, Math.min(100, volumePercent)) : 85;
    this.masterVolume = clamped / 100;
    this.syncMasterGain();
  }

  public getVolume(): number {
    return Math.round(this.masterVolume * 100);
  }

  private syncMasterGain(): void {
    if (!this.ctx || !this.masterGain) return;
    const target = this.muted ? 0 : this.masterVolume;
    this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.015);
  }

  private ensureContext(): { ctx: AudioContext; out: GainNode } | null {
    if (this.muted || this.masterVolume <= 0.001) return null;
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      try {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.setValueAtTime(this.muted ? 0 : this.masterVolume, this.ctx.currentTime);
        this.masterGain.connect(this.ctx.destination);
      } catch {
        return null;
      }
    }
    if (!this.masterGain) {
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.muted ? 0 : this.masterVolume, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => undefined);
    }
    return { ctx: this.ctx, out: this.masterGain };
  }

  public playShot(category: WeaponCategory, isSuppressed: boolean, weaponId: string): void {
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, out } = audio;

    const now = ctx.currentTime;
    const pitchJitter = 0.94 + Math.random() * 0.12;
    const isHeavy = weaponId === 'deagle' || weaponId === 'scarh' || category === 'shotgun';

    // Low-mid mechanical/chamber punch
    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = isSuppressed ? 'sine' : category === 'shotgun' ? 'triangle' : 'sawtooth';

    let baseFreq = 175;
    let duration = 0.095;
    let gainLevel = 0.18;

    if (category === 'shotgun') {
      baseFreq = 120;
      duration = 0.17;
      gainLevel = 0.25;
    } else if (category === 'pistol') {
      baseFreq = isHeavy ? 145 : 235;
      duration = isHeavy ? 0.12 : 0.07;
      gainLevel = isHeavy ? 0.24 : 0.2;
    } else if (category === 'mg') {
      baseFreq = weaponId === 'vector45' ? 210 : 155;
      duration = weaponId === 'vector45' ? 0.06 : 0.09;
      gainLevel = 0.16;
    }

    if (isSuppressed) {
      baseFreq *= 1.35;
      duration *= 0.55;
      gainLevel *= 0.48;
    }

    osc.frequency.setValueAtTime(baseFreq * pitchJitter, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + duration);

    oscGain.gain.setValueAtTime(gainLevel, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + duration + 0.015);

    osc.connect(oscGain);
    oscGain.connect(out);
    osc.start(now);
    osc.stop(now + duration + 0.02);

    // Noise blast / suppressed gas hiss
    const noiseDur = isSuppressed ? 0.05 : category === 'shotgun' ? 0.18 : 0.1;
    const bufferSize = Math.floor(ctx.sampleRate * noiseDur);
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.34));
    }

    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = isSuppressed ? 'lowpass' : 'bandpass';
    const cutoff = isSuppressed
      ? 950
      : category === 'shotgun'
        ? 950
        : category === 'pistol'
          ? 1850
          : 1450;
    filter.frequency.setValueAtTime(cutoff * pitchJitter, now);
    filter.Q.setValueAtTime(isSuppressed ? 1.4 : 0.85, now);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(isSuppressed ? 0.09 : category === 'shotgun' ? 0.28 : 0.19, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + noiseDur);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(out);
    noise.start(now);
  }

  public playHit(isHeadshot: boolean): void {
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, out } = audio;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = isHeadshot ? 'sine' : 'triangle';
    const baseFreq = isHeadshot ? 1280 : 660;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(isHeadshot ? 1760 : 420, now + 0.06);

    gain.gain.setValueAtTime(isHeadshot ? 0.16 : 0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);

    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.075);
  }

  public playTargetDestroy(): void {
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, out } = audio;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.18);

    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);

    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  public playReload(): void {
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, out } = audio;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.setValueAtTime(760, now + 0.08);

    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  public dispose(): void {
    if (this.ctx) {
      void this.ctx.close().catch(() => undefined);
      this.ctx = null;
      this.masterGain = null;
    }
  }
}
