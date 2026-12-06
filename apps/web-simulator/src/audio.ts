import { PLATE_MODES, SCIENCE } from "@eigenfield/core";

const VOICES = 4;

/** Oscillators at plate-mode frequencies. The context starts only after a user gesture [S338]. */
export class PlateAudio {
  private ctx: AudioContext | null = null;
  private osc: OscillatorNode[] = [];
  private gain: GainNode[] = [];
  private chordPlayed = false;
  private readonly picked = new Uint8Array(PLATE_MODES.length);

  unlock(): void {
    if (this.ctx) {
      if (this.ctx.state === "suspended") void this.ctx.resume();
      return;
    }
    const Ctor =
      typeof window !== "undefined"
        ? window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
        : undefined;
    if (!Ctor) return;
    const ctx = new Ctor();
    this.ctx = ctx;
    for (let i = 0; i < VOICES; i++) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = PLATE_MODES[0].fHz;
      gain.gain.value = 0;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      this.osc.push(osc);
      this.gain.push(gain);
    }
  }

  get unlocked(): boolean {
    return this.ctx !== null;
  }

  /** gains is the 14-length buffer from modeAmplitudes. Silent when disabled. */
  apply(gains: Float32Array, enabled: boolean): void {
    if (!this.ctx) return;
    if (!enabled) {
      for (let slot = 0; slot < VOICES; slot++) this.gain[slot].gain.value = 0;
      return;
    }
    this.picked.fill(0);
    for (let k = 0; k < VOICES && k < PLATE_MODES.length; k++) {
      let bestI = -1;
      let bestG = -Infinity;
      for (let i = 0; i < PLATE_MODES.length; i++) {
        if (this.picked[i] !== 0) continue;
        const g = gains[i] ?? 0;
        if (g > bestG) {
          bestG = g;
          bestI = i;
        }
      }
      if (bestI >= 0) this.picked[bestI] = 1;
    }
    let slot = 0;
    for (let i = 0; i < PLATE_MODES.length && slot < VOICES; i++) {
      if (this.picked[i] === 0) continue;
      this.osc[slot].frequency.value = PLATE_MODES[i].fHz;
      this.gain[slot].gain.value = Math.min(0.08, gains[i] * 0.08);
      slot++;
    }
    for (; slot < VOICES; slot++) this.gain[slot].gain.value = 0;
  }

  chordOnce(armed: boolean): void {
    if (!armed || this.chordPlayed || !this.ctx) return;
    this.chordPlayed = true;
    const ctx = this.ctx;
    const ratios = [1, 5 / 4, 3 / 2, 2];
    const t0 = ctx.currentTime;
    for (const ratio of ratios) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = SCIENCE.CHALLENGES.heroHz * ratio;
      gain.gain.setValueAtTime(0.04, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.9);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.95);
    }
  }

  resetChord(): void {
    this.chordPlayed = false;
  }

  /** Frame-synced multimodal tactile click (detent snap or hard-sphere contact). */
  tick(kind: "detent" | "contact"): void {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = kind === "detent" ? "triangle" : "sine";
    osc.frequency.setValueAtTime(kind === "detent" ? 1320 : 240, t0);
    osc.frequency.exponentialRampToValueAtTime(kind === "detent" ? 660 : 110, t0 + 0.045);
    gain.gain.setValueAtTime(0.05, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.05);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + 0.055);
  }
}
