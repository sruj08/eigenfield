// Assets/Tests/EigenFieldLeafHelpers.ts
import { sleep, findSceneObjectByName } from "Leaf.lspkg/Utils/common/Utils";
import { findInteractablesByName } from "Leaf.lspkg/Interactors/InteractableUtils";
import { EigenFieldSession } from "../Scripts/EigenFieldSession";
import { FrequencySliceController } from "../Scripts/FrequencySliceController";
import { SCIENCE } from "../Scripts/core/constants";
import { Source } from "../Scripts/core/types";

export function session(): EigenFieldSession {
  const s = EigenFieldSession.instance;
  if (!s) {
    throw new Error("EigenFieldSession.instance is null");
  }
  return s;
}

export function requireSceneObject(name: string): SceneObject {
  const so = findSceneObjectByName(name);
  if (!so) {
    throw new Error("Missing SceneObject " + name);
  }
  return so;
}

export function componentOn<T extends BaseScriptComponent>(
  typeName: TypeName<BaseScriptComponent> | string,
  objectNames: string[],
): T {
  for (let i = 0; i < objectNames.length; i++) {
    const so = findSceneObjectByName(objectNames[i]);
    if (!so) {
      continue;
    }
    const c = so.getComponent(typeName as TypeName<BaseScriptComponent>) as unknown as T | null;
    if (c) {
      return c;
    }
  }
  throw new Error("Missing " + String(typeName) + " on " + objectNames.join(","));
}

export function deck(): FrequencySliceController {
  return componentOn<FrequencySliceController>(
    FrequencySliceController.getTypeName(),
    ["ControlDeckFrame", "EigenFieldRoot"],
  );
}

/** vec3 from EigenFieldSession, or a number tuple [x, y, z]. */
export function xzOf(p: vec3): [number, number] {
  const tuple = p as unknown as number[];
  if (typeof p.x !== "number" && typeof tuple[0] === "number") {
    return [tuple[0], tuple[2]];
  }
  return [p.x, p.z];
}

export function sourcesOf(s: EigenFieldSession): Source[] {
  const out: Source[] = [];
  for (let i = 0; i < 2; i++) {
    const t = s.tokens[i];
    const xz = xzOf(t.positionLocalCm as vec3);
    out.push({ x: xz[0], z: xz[1], strength: t.strength, phaseRad: t.phaseRad });
  }
  return out;
}

export function enabledInteractable(name: string) {
  const found = findInteractablesByName(name, undefined, true);
  if (!found || found.length === 0) {
    throw new Error("No enabled Interactable named " + name);
  }
  return found[0];
}

export function interactableOrNull(name: string) {
  const found = findInteractablesByName(name, undefined, true);
  if (!found || found.length === 0) {
    return null;
  }
  return found[0];
}

/** Public sim clock if exposed; falls back to the private compiled field when needed. */
export function simTimeS(s: EigenFieldSession): number {
  const box = s as unknown as { getSimTimeS?: () => number; tSimS?: number };
  if (typeof box.getSimTimeS === "function") {
    return box.getSimTimeS();
  }
  if (typeof box.tSimS === "number") {
    return box.tSimS;
  }
  return getTime();
}

/**
 * Wait until simulated time advances by `seconds`, polling once per 60 Hz step.
 * Caps the poll count so a stalled clock cannot hang the suite.
 * Returns the simulated seconds that actually elapsed.
 */
export async function waitSimSeconds(s: EigenFieldSession, seconds: number): Promise<number> {
  const t0 = simTimeS(s);
  const maxPolls = Math.ceil(seconds * SCIENCE.SIM_HZ) + 8;
  const stepMs = Math.round(1000 / SCIENCE.SIM_HZ);
  let polls = 0;
  while (simTimeS(s) + 1e-6 < t0 + seconds && polls < maxPolls) {
    await sleep(stepMs);
    polls++;
  }
  return simTimeS(s) - t0;
}

export function signature(s: EigenFieldSession, sweeping: boolean): string {
  const g = s.grid;
  const a = xzOf(s.tokens[0].positionLocalCm as vec3);
  const b = xzOf(s.tokens[1].positionLocalCm as vec3);
  return [
    s.anchor.isCalibrated,
    g.instrument,
    g.fieldMode,
    g.baffleEnabled,
    g.challenge.id,
    g.challenge.stars,
    s.tokens[0].strength,
    s.tokens[1].strength,
    a[0].toFixed(2),
    a[1].toFixed(2),
    b[0].toFixed(2),
    b[1].toFixed(2),
    sweeping ? "SWEEP" : g.frequencyHz.toFixed(1),
    sweeping,
  ].join("|");
}

export function setDriveHz(hz: number): void {
  const d = deck() as unknown as { setSliderFrequency?: (f: number) => void; setFrequencyHz?: (f: number) => void };
  if (typeof d.setSliderFrequency === "function") {
    d.setSliderFrequency(hz);
    return;
  }
  if (typeof d.setFrequencyHz === "function") {
    d.setFrequencyHz(hz);
    return;
  }
  session().setFrequency(hz);
}

export function voice(phrase: string): void {
  const d = deck() as unknown as { handleTranscript?: (t: string) => unknown; onVoice?: (t: string) => unknown };
  if (typeof d.handleTranscript === "function") {
    d.handleTranscript(phrase);
    return;
  }
  if (typeof d.onVoice === "function") {
    d.onVoice(phrase);
    return;
  }
  throw new Error("FrequencySliceController has no voice entry for: " + phrase);
}

export function sweepingNow(): boolean {
  const d = deck() as unknown as { isSweeping?: () => boolean };
  if (typeof d.isSweeping !== "function") {
    throw new Error("FrequencySliceController.isSweeping is missing");
  }
  return d.isSweeping();
}

export function report(name: string, ok: boolean, metric: number): void {
  print("[LEAF] " + name + " " + (ok ? "PASSED" : "FAILED") + " metric=" + metric);
}
