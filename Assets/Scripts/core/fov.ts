// Synced from libs/eigenfield-core - do not edit directly
// F-06 out-of-view guard. The design envelope is 32 deg wide x 26 deg tall, so a point is out of view
// beyond +/-16 deg horizontally or +/-13 deg vertically from the camera forward axis.

import { SCIENCE } from "./constants";

const RAD_TO_DEG = 180 / Math.PI;
const HALF_H_DEG = SCIENCE.FOV_DEG.h / 2;
const HALF_V_DEG = SCIENCE.FOV_DEG.v / 2;
const result = { h: 0, v: 0 };

/**
 * Horizontal and vertical off-axis angles (deg) of point p seen from the camera. Positive h = right, positive v = up.
 * Vectors are [x, y, z] in one consistent frame; the basis need not be normalised. Returns a shared object.
 */
export function offAxisDeg(
  camPos: number[],
  camForward: number[],
  camRight: number[],
  camUp: number[],
  p: number[],
): { h: number; v: number } {
  const dx = p[0] - camPos[0];
  const dy = p[1] - camPos[1];
  const dz = p[2] - camPos[2];
  const fl = Math.sqrt(camForward[0] * camForward[0] + camForward[1] * camForward[1] + camForward[2] * camForward[2]) || 1;
  const rl = Math.sqrt(camRight[0] * camRight[0] + camRight[1] * camRight[1] + camRight[2] * camRight[2]) || 1;
  const ul = Math.sqrt(camUp[0] * camUp[0] + camUp[1] * camUp[1] + camUp[2] * camUp[2]) || 1;
  const df = (dx * camForward[0] + dy * camForward[1] + dz * camForward[2]) / fl;
  const dr = (dx * camRight[0] + dy * camRight[1] + dz * camRight[2]) / rl;
  const du = (dx * camUp[0] + dy * camUp[1] + dz * camUp[2]) / ul;
  result.h = Math.atan2(dr, df) * RAD_TO_DEG;
  result.v = Math.atan2(du, df) * RAD_TO_DEG;
  return result;
}

export function isOutOfView(h: number, v: number): boolean {
  return Math.abs(h) > HALF_H_DEG || Math.abs(v) > HALF_V_DEG;
}
