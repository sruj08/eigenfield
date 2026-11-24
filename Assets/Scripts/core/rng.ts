// Synced from libs/eigenfield-core - do not edit directly
// Seeded pseudo-random numbers. mulberry32 gives uniform [0, 1); gaussian uses Box-Muller and
// caches the second variate per generator, so two calls cost one log, one sqrt and one sin/cos pair.

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function next(): number {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let spareOwner: (() => number) | null = null;
let spareValue = 0;

/** Standard normal variate N(0, 1) drawn from `rng`. Deterministic for a given generator and call order. */
export function gaussian(rng: () => number): number {
  if (spareOwner === rng) {
    spareOwner = null;
    return spareValue;
  }
  const u1 = 1.0 - rng(); // (0, 1], keeps log finite
  const u2 = rng();
  const radius = Math.sqrt(-2.0 * Math.log(u1));
  const angle = 2.0 * Math.PI * u2;
  spareValue = radius * Math.sin(angle);
  spareOwner = rng;
  return radius * Math.cos(angle);
}
