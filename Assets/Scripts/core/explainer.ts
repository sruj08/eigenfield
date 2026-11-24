// Synced from libs/eigenfield-core - do not edit directly
// M-04: deterministic physics explainer. A fixed lookup table, built once at load, of badges of at most
// 12 words each. Keyed by challenge and stars first, then by probe and baffle, then by instrument.

import type { ChallengeId } from "./challenges";
import { PLATE_MODES } from "./plate";
import type { FieldMode, Instrument } from "./types";

export const EXPLAINER_MAX_WORDS = 12;

const FIELD_E = "Lines run from plus to minus; this field never curls.";
const FIELD_B = "Currents make circling field; the paddlewheel spins only inside a wire.";
const TANK = "Two sources interfere: crests add, opposite phases cancel into nodes.";
const PLATE_OFF = "Off resonance the grains wander. Sweep toward a mode frequency.";
const PROBE_STILL = "Paddlewheel still: electric fields here have no curl.";
const PROBE_SPIN = "Paddlewheel spins only inside the wire's current core.";
const BAFFLE = "Two slits make two new sources; their waves interfere.";

const CHALLENGE_TEXT: Record<ChallengeId, readonly [string, string, string, string]> = {
  1: [
    "Make the droplet silent: opposite phases, equal distances to it.",
    "Getting quieter. Balance the two distances to the droplet.",
    "Nearly a node. Fine-tune by less than a centimetre.",
    "Pressure node held: the two waves cancel at the droplet.",
  ],
  2: [
    "Slide the source sideways to steer the bright fringe.",
    "The fringe is moving. Keep sliding toward the collector ring.",
    "Close. Small source moves shift the fringe a lot.",
    "Beam steered: path differences put a bright fringe on target.",
  ],
  3: [
    "Sweep toward 494.5 Hz to wake mode (2,3).",
    "Grains are gathering. Hold the drive on resonance.",
    "Most grains are locked. Stay on 494.5 Hz.",
    "NODAL LOCK ACHIEVED ★★★: sand rests on the silent lines.",
  ],
};

function modeKey(n: number, m: number): number {
  return Math.min(n, m) * 16 + Math.max(n, m);
}

function modeText(n: number, m: number, fHz: number): string {
  const f = fHz.toFixed(1);
  if (n === 2 && m === 3) return `Hero mode (2,3) at ${f} Hz: sand finds the silent lines.`;
  if (n === 1 && m === 5) return `Mode (1,5) at ${f} Hz: exactly one octave above (2,3).`;
  return `Mode (${n},${m}) at ${f} Hz: grains settle on its nodal lines.`;
}

const MODE_TEXT = new Map<number, string>();
for (let i = 0; i < PLATE_MODES.length; i++) {
  const md = PLATE_MODES[i];
  MODE_TEXT.set(modeKey(md.n, md.m), modeText(md.n, md.m, md.fHz));
}

export function wordCount(text: string): number {
  const t = text.trim();
  return t.length === 0 ? 0 : t.split(/\s+/).length;
}

/** Every string the explainer can return, for audits and tests. */
export function explainerEntries(): readonly string[] {
  const out: string[] = [FIELD_E, FIELD_B, TANK, PLATE_OFF, PROBE_STILL, PROBE_SPIN, BAFFLE];
  MODE_TEXT.forEach((v) => out.push(v));
  for (const id of [1, 2, 3] as const) for (const s of CHALLENGE_TEXT[id]) out.push(s);
  return out;
}

export function explain(state: {
  instrument: Instrument;
  fieldMode?: FieldMode;
  dominant?: [number, number];
  challenge?: ChallengeId;
  stars?: number;
  probe?: "STILL" | "SPINNING";
  baffle?: boolean;
}): string {
  if (state.challenge === 1 || state.challenge === 2 || state.challenge === 3) {
    const raw = state.stars === undefined ? 0 : Math.floor(state.stars);
    const s = raw < 0 ? 0 : raw > 3 ? 3 : raw;
    return CHALLENGE_TEXT[state.challenge][s];
  }
  if (state.probe === "STILL") return PROBE_STILL;
  if (state.probe === "SPINNING") return PROBE_SPIN;
  if (state.baffle === true && state.instrument === "WAVE_TANK") return BAFFLE;
  if (state.instrument === "FIELD_LINES") return state.fieldMode === "B" ? FIELD_B : FIELD_E;
  if (state.instrument === "WAVE_TANK") return TANK;
  if (state.dominant) {
    const t = MODE_TEXT.get(modeKey(state.dominant[0], state.dominant[1]));
    if (t !== undefined) return t;
  }
  return PLATE_OFF;
}
