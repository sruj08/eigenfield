// Assets/Scripts/EigenFieldShared.ts
// Palette (PROJECT_BRIEF section 10), critically damped springs (zeta = 1) and scene lookup helpers.
// Plain module: no @component, no event subscriptions.

export const PALETTE_HEX = {
  ELECTRIC_CYAN: "#00F0FF",
  SOLAR_AMBER: "#FFAA00",
  LUMINOUS_EMERALD: "#00FF88",
  CRISP_WHITE: "#FFFFFF",
  CORAL_FAULT: "#FF3355",
};

export type PaletteName = "ELECTRIC_CYAN" | "SOLAR_AMBER" | "LUMINOUS_EMERALD" | "CRISP_WHITE" | "CORAL_FAULT";

export const PALETTE_NAMES: PaletteName[] = ["ELECTRIC_CYAN", "SOLAR_AMBER", "LUMINOUS_EMERALD", "CRISP_WHITE", "CORAL_FAULT"];

export const MIN_CHANNEL_255 = 128;

export const DEG_TO_RAD = Math.PI / 180;

export const MOTION = { ZETA: 1.0, RESPONSE_S: 0.35 };

export function hexToVec4(hex: string, alpha: number = 1.0): vec4 {
  const v = parseInt(hex.substring(1), 16);
  return new vec4(((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255, alpha);
}

export function paletteColor(name: PaletteName, alpha: number = 1.0): vec4 {
  return hexToVec4(PALETTE_HEX[name], alpha);
}

export function maxChannel255(c: vec4): number {
  return Math.round(Math.max(c.x, c.y, c.z) * 255);
}

export function mixColor(a: vec4, b: vec4, t: number): vec4 {
  return new vec4(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, a.z + (b.z - a.z) * t, a.w + (b.w - a.w) * t);
}

export function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

export function clamp01(v: number): number {
  return clamp(v, 0, 1);
}

export function findDescendant(root: SceneObject, name: string): SceneObject | null {
  if (root.name === name) {
    return root;
  }
  const n = root.getChildrenCount();
  for (let i = 0; i < n; i++) {
    const hit = findDescendant(root.getChild(i), name);
    if (hit) {
      return hit;
    }
  }
  return null;
}

export function findInScene(name: string): SceneObject | null {
  const n = global.scene.getRootObjectsCount();
  for (let i = 0; i < n; i++) {
    const hit = findDescendant(global.scene.getRootObject(i), name);
    if (hit) {
      return hit;
    }
  }
  return null;
}

// Rotation that points the object's local +Z (the readable face of Text and UIKit elements) at `to`.
// Applied once when content appears; content is never re-oriented per frame (no head-locking).
export function faceRotation(from: vec3, to: vec3): quat {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dz = to.z - from.z;
  const yaw = Math.atan2(dx, dz);
  const pitch = -Math.atan2(dy, Math.sqrt(dx * dx + dz * dz));
  return quat.angleAxis(yaw, vec3.up()).multiply(quat.angleAxis(pitch, vec3.right()));
}

export class CriticalSpring1D {
  public value: number;
  public velocity: number = 0;
  public target: number;
  private readonly omega: number;

  constructor(initial: number, responseS: number = MOTION.RESPONSE_S) {
    this.value = initial;
    this.target = initial;
    this.omega = (2 * Math.PI) / responseS;
  }

  public jumpTo(v: number): void {
    this.value = v;
    this.target = v;
    this.velocity = 0;
  }

  public retarget(target: number): void {
    this.target = target;
  }

  public step(dtS: number): number {
    const dt = clamp(dtS, 0, 0.1);
    const w = this.omega;
    const e = this.value - this.target;
    const v = this.velocity;
    const decay = Math.exp(-w * dt);
    const b = (v + w * e) * dt;
    this.value = this.target + (e + b) * decay;
    this.velocity = (v - w * b) * decay;
    return this.value;
  }

  public isSettled(valueEps: number, velocityEps: number): boolean {
    return Math.abs(this.value - this.target) <= valueEps && Math.abs(this.velocity) <= velocityEps;
  }
}

export class CriticalSpringVec3 {
  private readonly sx: CriticalSpring1D;
  private readonly sy: CriticalSpring1D;
  private readonly sz: CriticalSpring1D;

  constructor(initial: vec3, responseS: number = MOTION.RESPONSE_S) {
    this.sx = new CriticalSpring1D(initial.x, responseS);
    this.sy = new CriticalSpring1D(initial.y, responseS);
    this.sz = new CriticalSpring1D(initial.z, responseS);
  }

  public retarget(target: vec3): void {
    this.sx.retarget(target.x);
    this.sy.retarget(target.y);
    this.sz.retarget(target.z);
  }

  public step(dtS: number): vec3 {
    return new vec3(this.sx.step(dtS), this.sy.step(dtS), this.sz.step(dtS));
  }

  public isSettled(valueEps: number, velocityEps: number): boolean {
    return this.sx.isSettled(valueEps, velocityEps) && this.sy.isSettled(valueEps, velocityEps) && this.sz.isSettled(valueEps, velocityEps);
  }
}
