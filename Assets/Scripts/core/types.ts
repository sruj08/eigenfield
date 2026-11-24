// Synced from libs/eigenfield-core - do not edit directly
// Shared value types for the EigenField physics core. Pure TypeScript: no Lens or Node globals.
// Coordinates are bench-local centimetres: origin at the bench centre, +x right, +z toward the viewer.

export type FieldMode = "E" | "B";

export type Instrument = "FIELD_LINES" | "WAVE_TANK" | "CHLADNI_PLATE";

/** A point source on the bench plane (y = 0). `strength` is q (E), I (B) or the signed acoustic amplitude (tank). */
export interface Source {
  x: number;
  z: number;
  strength: number;
  phaseRad: number;
}

/** A straight baffle parallel to the x axis with point-like slits (Huygens-Fresnel secondary sources). */
export interface Baffle {
  zCm: number;
  slitsXCm: readonly number[];
  slitWidthCm: number;
}
