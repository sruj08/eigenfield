/**
 * EigenFieldSolver (F-03, M-01, API-02, D8)
 * Field ribbons: 32 lines x 24 stored samples x 2 sides = 1536 vertices, stride 7.
 * Wave tank: 64 x 48 over the 40 x 30 cm field, strobe inside core tankHeight (0.75 Hz).
 */
import { SCIENCE } from "./core/constants";
import type { FieldMode, Source } from "./core/types";
import { createStreamlineBuffers, probeCurlDiv, traceStreamlines } from "./core/fields";
import type { StreamlineBuffers } from "./core/fields";
import { DOUBLE_SLIT, tankHeight } from "./core/tank";
import { EigenFieldSession } from "./EigenFieldSession";
import type { MultipoleEmitterNode } from "./EigenFieldSession";
import {
  STRIDE_COLOR,
  commitInterleaved,
  createColorMeshBuilder,
  fillGridIndices,
  fillGridXZ,
  fillRibbonIndices,
  writeColor,
} from "./ProceduralMeshLibrary";
import type { MeshCommitState } from "./ProceduralMeshLibrary";

const RIBBON_LINES = SCIENCE.STREAMLINES.maxLines;
const RIBBON_SAMPLES = SCIENCE.STREAMLINES.steps;
const RIBBON_HALF_CM = 0.17;
const TANK_NX = 64;
const TANK_NZ = 48;
const TANK_DISPLAY_CM = 1.5;
const CURL_SPIN = 0.1;
const SPIN_GAIN = 40;
const FLOW_SPEED_CYCLES_S = 1.15;

@component
export class EigenFieldSolver extends BaseScriptComponent {
  private readonly lines: StreamlineBuffers = createStreamlineBuffers(RIBBON_LINES, RIBBON_SAMPLES);
  private readonly scratch: Source[] = [
    { x: 0, z: 0, strength: 0, phaseRad: 0 },
    { x: 0, z: 0, strength: 0, phaseRad: 0 },
  ];
  private readonly tankXZ = new Float32Array(TANK_NX * TANK_NZ * 2);
  private readonly ribbonVerts = new Array(RIBBON_LINES * RIBBON_SAMPLES * 2 * STRIDE_COLOR).fill(0);
  private readonly ribbonIndices = new Array(RIBBON_LINES * (RIBBON_SAMPLES - 1) * 6).fill(0);
  private readonly tankVerts = new Array(TANK_NX * TANK_NZ * STRIDE_COLOR).fill(0);
  private readonly tankIndices = new Array((TANK_NX - 1) * (TANK_NZ - 1) * 6).fill(0);
  private ribbon!: MeshBuilder;
  private tank!: MeshBuilder;
  private ribbonState: MeshCommitState = { filled: false };
  private tankState: MeshCommitState = { filled: false };
  private visual: RenderMeshVisual | null = null;
  private session: EigenFieldSession | null = null;
  private probeObj: SceneObject | null = null;
  private dirty = true;
  private ribbonsDirty = false;
  private tankDirty = false;
  private lastSimTimeS = 0;
  private lastPulseSimS = -1;
  private lineCount = 0;
  private lastCurl = 0;
  private lastDiv = 0;
  private probeAngle = 0;
  private showing: "FIELD_LINES" | "WAVE_TANK" | "NONE" = "NONE";

  public getProbeCurlDiv(): { curl: number; div: number } {
    return { curl: this.lastCurl, div: this.lastDiv };
  }

  onAwake(): void {
    fillRibbonIndices(this.ribbonIndices, RIBBON_LINES, RIBBON_SAMPLES);
    fillGridXZ(this.tankXZ, TANK_NX, TANK_NZ, SCIENCE.FIELD_REGION_CM[0], SCIENCE.FIELD_REGION_CM[1]);
    fillGridIndices(this.tankIndices, TANK_NX, TANK_NZ);
    this.ribbon = createColorMeshBuilder();
    this.tank = createColorMeshBuilder();
    this.createEvent("OnStartEvent").bind(() => {
      this.onStart();
    });
  }

  /** API-02 */
  updateMultipoleNodes(nodes: readonly MultipoleEmitterNode[], fieldMode: FieldMode): { streamlineCount: number; curlAtProbe: number; divAtProbe: number } {
    for (let i = 0; i < 2; i++) {
      const src = this.scratch[i];
      src.x = nodes[i].positionLocalCm.x;
      src.z = nodes[i].positionLocalCm.z;
      src.strength = nodes[i].strength;
      src.phaseRad = nodes[i].phaseRad;
    }
    this.lineCount = traceStreamlines(fieldMode, this.scratch, this.lines);
    this.writeRibbons(fieldMode, this.lastSimTimeS);
    let curl = 0;
    let div = 0;
    if (this.probeObj) {
      const p = this.probeObj.getTransform().getLocalPosition();
      const cd = probeCurlDiv(fieldMode, p.x, p.z, this.scratch);
      curl = cd.curl;
      div = cd.div;
    }
    this.lastCurl = curl;
    this.lastDiv = div;
    return { streamlineCount: this.lineCount, curlAtProbe: curl, divAtProbe: div };
  }

  private onStart(): void {
    this.visual = this.sceneObject.getComponent("Component.RenderMeshVisual") as RenderMeshVisual;
    const mat = requireAsset("../Materials/VertexColorAdditive.mat") as Material;
    if (this.visual && mat) this.visual.mainMaterial = mat;
    if (this.visual) this.visual.enabled = false;
    this.session = EigenFieldSession.instance;
    this.probeObj = findChild(this.sceneObject.getParent(), "ParticleProbe");
    if (!this.session) {
      print("[EigenField][Solver] ERROR EigenFieldSession.instance is null");
      return;
    }
    this.session.addStateListener(() => {
      this.dirty = true;
    });
    this.session.addStepListener((dtS: number, tSimS: number) => {
      this.step(dtS, tSimS);
    });
    this.createEvent("LateUpdateEvent").bind(() => {
      this.flushMesh();
    });
    print("[EigenField][Solver] ribbons=" + (RIBBON_LINES * RIBBON_SAMPLES * 2) + " tank=" + (TANK_NX * TANK_NZ));
  }

  private step(dtS: number, tSimS: number): void {
    const session = this.session;
    if (!session) return;
    this.lastSimTimeS = tSimS;
    const g = session.grid;
    if (g.instrument === "FIELD_LINES") {
      this.show("FIELD_LINES");
      if (this.dirty) {
        this.updateMultipoleNodes(session.tokens, g.fieldMode);
        this.dirty = false;
      } else if (this.probeObj) {
        // Re-evaluate analytic curl/div at the live paddlewheel position every step (supports probe dragging).
        for (let i = 0; i < 2; i++) {
          this.scratch[i].x = session.tokens[i].positionLocalCm.x;
          this.scratch[i].z = session.tokens[i].positionLocalCm.z;
          this.scratch[i].strength = session.tokens[i].strength;
          this.scratch[i].phaseRad = session.tokens[i].phaseRad;
        }
        const p = this.probeObj.getTransform().getLocalPosition();
        const cd = probeCurlDiv(g.fieldMode, p.x, p.z, this.scratch);
        this.lastCurl = cd.curl;
        this.lastDiv = cd.div;
      }
      const spinning = g.fieldMode === "B" && Math.abs(this.lastCurl) > CURL_SPIN;
      session.setProbeReading(g.fieldMode === "E" ? "STILL" : spinning ? "SPINNING" : undefined);
      if (spinning && this.probeObj) {
        this.probeAngle += SPIN_GAIN * this.lastCurl * dtS;
        this.probeObj.getTransform().setLocalRotation(quat.angleAxis(this.probeAngle, vec3.up()));
      }
      if (this.lastSimTimeS - this.lastPulseSimS >= 0.04) {
        this.lastPulseSimS = this.lastSimTimeS;
        this.ribbonsDirty = true;
      }
    } else if (g.instrument === "WAVE_TANK") {
      this.show("WAVE_TANK");
      this.tankDirty = true;
      session.setProbeReading(undefined);
    } else if (this.visual) {
      this.visual.enabled = false;
      this.showing = "NONE";
      this.tankDirty = false;
      this.ribbonsDirty = false;
    }
  }

  private flushMesh(): void {
    if (!this.session) return;
    const g = this.session.grid;
    if (this.ribbonsDirty && g.instrument === "FIELD_LINES") {
      this.ribbonsDirty = false;
      this.writeRibbons(g.fieldMode, this.lastSimTimeS);
      return;
    }
    if (!this.tankDirty) return;
    this.tankDirty = false;
    if (g.instrument === "WAVE_TANK") {
      this.writeTank(g.frequencyHz, this.lastSimTimeS, g.baffleEnabled);
    }
  }

  private show(which: "FIELD_LINES" | "WAVE_TANK"): void {
    if (!this.visual) return;
    this.visual.enabled = true;
    if (this.showing === which) return;
    const mesh = which === "FIELD_LINES" ? this.ribbon : this.tank;
    if (which === "FIELD_LINES" && !this.ribbonState.filled) this.writeRibbons(this.session ? this.session.grid.fieldMode : "E", 0);
    if (which === "WAVE_TANK" && !this.tankState.filled) this.writeTank(this.session ? this.session.grid.frequencyHz : SCIENCE.TANK_HZ[0], 0, false);
    this.visual.mesh = mesh.getMesh();
    this.showing = which;
  }

  private writeRibbons(fieldMode: FieldMode, tSimS: number): void {
    const steps = this.lines.steps;
    let v = 0;
    const phaseShift = tSimS * FLOW_SPEED_CYCLES_S;
    const invSteps = 1 / (steps - 1);
    for (let line = 0; line < this.lines.maxLines; line++) {
      const n = line < this.lineCount ? this.lines.counts[line] : 0;
      for (let k = 0; k < steps; k++) {
        const kk = n > 0 ? Math.min(k, n - 1) : 0;
        const base = (line * steps + kk) * 2;
        const x = n > 0 ? this.lines.points[base] : 0;
        const z = n > 0 ? this.lines.points[base + 1] : 0;
        // Tangent vector for bench-plane ribbon width so curves read smoothly from overhead and grazing angles.
        let tx = 1;
        let tz = 0;
        if (n > 1) {
          const kPrev = kk > 0 ? kk - 1 : 0;
          const kNext = kk + 1 < n ? kk + 1 : n - 1;
          const b0 = (line * steps + kPrev) * 2;
          const b1 = (line * steps + kNext) * 2;
          const dx = this.lines.points[b1] - this.lines.points[b0];
          const dz = this.lines.points[b1 + 1] - this.lines.points[b0 + 1];
          const len = Math.sqrt(dx * dx + dz * dz);
          if (len > 1e-5) {
            tx = dx / len;
            tz = dz / len;
          }
        }
        const u = k * invSteps;
        const on = n > 0 ? 1 : 0;
        // Smooth calligraphic taper at source/sink ends + cosine-bell energy packets along field direction.
        const taper = n > 0 ? Math.pow(Math.sin(Math.PI * (kk / Math.max(1, n - 1))), 0.35) : 0;
        const hw = RIBBON_HALF_CM * (0.45 + 0.75 * taper);
        const nx = -tz * hw;
        const nz = tx * hw;
        const wave = 0.5 + 0.5 * Math.sin(2 * Math.PI * (u * 2.0 - phaseShift));
        const packet = wave * wave;
        const pulse = (0.44 + 0.56 * packet) * (0.35 + 0.65 * taper);
        const crest = 0.22 * packet * packet * taper;
        const baseR = fieldMode === "E" ? CYAN_R + (AMBER_R - CYAN_R) * u : 0;
        const baseG = fieldMode === "E" ? CYAN_G + (AMBER_G - CYAN_G) * u : EMERALD_G;
        const baseB = fieldMode === "E" ? CYAN_B * (1 - u) : EMERALD_B;
        const rr = on * Math.min(1, baseR * pulse + crest);
        const gg = on * Math.min(1, baseG * pulse + crest);
        const bb = on * Math.min(1, baseB * pulse + crest);
        writeColor(this.ribbonVerts, v++, x + nx, 0.35 + hw * 0.45, z + nz, rr, gg, bb, 1);
        writeColor(this.ribbonVerts, v++, x - nx, 0.35 - hw * 0.45, z - nz, rr, gg, bb, 1);
      }
    }
    commitInterleaved(this.ribbon, this.ribbonVerts, this.ribbonIndices, this.ribbonState, STRIDE_COLOR);
    if (this.visual && this.showing === "FIELD_LINES") this.visual.mesh = this.ribbon.getMesh();
  }

  private writeTank(fHz: number, tSimS: number, baffle: boolean): void {
    const session = this.session;
    if (!session) return;
    const src = session.sources;
    const slit = baffle ? DOUBLE_SLIT : null;
    const count = TANK_NX * TANK_NZ;
    for (let i = 0; i < count; i++) {
      const x = this.tankXZ[2 * i];
      const z = this.tankXZ[2 * i + 1];
      let h = tankHeight(x, z, src, fHz, tSimS, slit);
      if (h > 1) h = 1;
      else if (h < -1) h = -1;
      const mag = h < 0 ? -h : h;
      // Smooth S-curve contrast + subtle Crisp White specular crest highlight on peak antinodes.
      const s = mag * mag * (3 - 2 * mag);
      const boost = 0.15 * mag + 0.85 * Math.pow(s, 0.72);
      const peak = mag > 0.72 ? ((mag - 0.72) / 0.28) * 0.28 : 0;
      const r = Math.min(1, (h < 0 ? boost * AMBER_R : boost * CYAN_R) + peak);
      const g = Math.min(1, (h < 0 ? boost * AMBER_G : boost * CYAN_G) + peak);
      const b = Math.min(1, (h < 0 ? boost * AMBER_B : boost * CYAN_B) + peak);
      writeColor(this.tankVerts, i, x, TANK_DISPLAY_CM * h, z, r, g, b, 1);
    }
    commitInterleaved(this.tank, this.tankVerts, this.tankIndices, this.tankState, STRIDE_COLOR);
    if (this.visual && this.showing === "WAVE_TANK") this.visual.mesh = this.tank.getMesh();
  }
}

const AMBER_R = 1;
const AMBER_G = 0.666667;
const AMBER_B = 0;
const CYAN_R = 0;
const CYAN_G = 0.941176;
const CYAN_B = 1;
const EMERALD_G = 1;
const EMERALD_B = 0.533333;

function findChild(root: SceneObject | null, name: string): SceneObject | null {
  if (!root) return null;
  if (root.name === name) return root;
  const n = root.getChildrenCount();
  for (let i = 0; i < n; i++) {
    const hit = findChild(root.getChild(i), name);
    if (hit) return hit;
  }
  return null;
}
