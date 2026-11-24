import { describe, expect, it } from "vitest";
import ledger from "./fixtures/science_constants.json";
import { EXPLAINER_MAX_WORDS, explain, explainerEntries, wordCount } from "../src/explainer";
import { PLATE_MODES } from "../src/plate";

describe("deterministic explainer (M-04)", () => {
  it("every badge has at most 12 words", () => {
    const entries = explainerEntries();
    expect(entries.length).toBe(4 + 3 + 14 + 12);
    for (const t of entries) {
      expect(wordCount(t)).toBeGreaterThan(0);
      expect(wordCount(t)).toBeLessThanOrEqual(EXPLAINER_MAX_WORDS);
    }
  });

  it("covers the three instruments and both field modes", () => {
    const e = explain({ instrument: "FIELD_LINES", fieldMode: "E" });
    const b = explain({ instrument: "FIELD_LINES", fieldMode: "B" });
    expect(e).not.toBe(b);
    expect(e.toLowerCase()).toContain("curl");
    expect(b.toLowerCase()).toContain("paddlewheel");
    expect(explain({ instrument: "FIELD_LINES" })).toBe(e);
    expect(explain({ instrument: "WAVE_TANK" }).toLowerCase()).toContain("interfere");
    expect(explain({ instrument: "CHLADNI_PLATE" }).toLowerCase()).toContain("off resonance");
  });

  it("names each of the 14 modes with its ledger frequency", () => {
    const ledgerModes = ledger.chladni.modes_in_order.filter((m) => m.f_hz <= 2000);
    const seen = new Set<string>();
    for (const md of PLATE_MODES) {
      const t = explain({ instrument: "CHLADNI_PLATE", dominant: [md.n, md.m] });
      const ref = ledgerModes.find((m) => m.n === md.n && m.m === md.m)!;
      expect(t).toContain(`(${md.n},${md.m})`);
      expect(t).toContain(`${ref.f_hz.toFixed(1)} Hz`);
      expect(explain({ instrument: "CHLADNI_PLATE", dominant: [md.m, md.n] })).toBe(t);
      seen.add(t);
    }
    expect(seen.size).toBe(14);
    expect(explain({ instrument: "CHLADNI_PLATE", dominant: [5, 6] }).toLowerCase()).toContain("off resonance");
  });

  it("covers the challenges by star count, clamped to 0..3", () => {
    const all = new Set<string>();
    for (const id of [1, 2, 3] as const) {
      for (let s = 0; s <= 3; s++) all.add(explain({ instrument: "WAVE_TANK", challenge: id, stars: s }));
      expect(explain({ instrument: "WAVE_TANK", challenge: id, stars: 9 })).toBe(explain({ instrument: "WAVE_TANK", challenge: id, stars: 3 }));
      expect(explain({ instrument: "WAVE_TANK", challenge: id })).toBe(explain({ instrument: "WAVE_TANK", challenge: id, stars: 0 }));
    }
    expect(all.size).toBe(12);
    expect(explain({ instrument: "CHLADNI_PLATE", challenge: 3, stars: 3 })).toContain("NODAL LOCK ACHIEVED ★★★");
  });

  it("selects the paddlewheel and baffle rows (D12)", () => {
    const still = "Paddlewheel still: electric fields here have no curl.";
    const spin = "Paddlewheel spins only inside the wire's current core.";
    const slits = "Two slits make two new sources; their waves interfere.";
    expect(explain({ instrument: "FIELD_LINES", fieldMode: "E", probe: "STILL" })).toBe(still);
    expect(explain({ instrument: "FIELD_LINES", fieldMode: "B", probe: "SPINNING" })).toBe(spin);
    expect(explain({ instrument: "WAVE_TANK", baffle: true })).toBe(slits);
    expect(explain({ instrument: "WAVE_TANK", baffle: false }).toLowerCase()).toContain("interfere");
    expect(explain({ instrument: "WAVE_TANK", baffle: false })).not.toBe(slits);
    expect(explain({ instrument: "FIELD_LINES", baffle: true }).toLowerCase()).toContain("curl");
    expect(explain({ instrument: "WAVE_TANK", baffle: true, challenge: 2, stars: 0 })).toBe(
      explain({ instrument: "WAVE_TANK", challenge: 2, stars: 0 }),
    );
    expect(explain({ instrument: "FIELD_LINES", probe: "SPINNING", challenge: 1, stars: 1 })).toBe(
      explain({ instrument: "FIELD_LINES", challenge: 1, stars: 1 }),
    );
    for (const t of [still, spin, slits]) expect(wordCount(t)).toBeLessThanOrEqual(EXPLAINER_MAX_WORDS);
  });

  it("never quotes 432, 528, 648 or 864 Hz", () => {
    for (const t of explainerEntries()) expect(/\b(432|528|648|864)\b/.test(t)).toBe(false);
  });
});
