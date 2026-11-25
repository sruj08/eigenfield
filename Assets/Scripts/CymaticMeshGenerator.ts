/**
 * CymaticMeshGenerator (F-04, M-02, API-03)
 * Plate 32 x 32 over 24 cm. 600 grain quads. Emerald #00FF88 where |W| < 0.10.
 */
import { SCIENCE } from "./core/constants";
import type { Instrument } from "./core/types";
import { PLATE_MODES, chladniW, modeAmplitudes, plateHeight } from "./core/plate";
import { GrainField } from "./core/grains";
import { EigenFieldSession } from "./EigenFieldSession";
import type { EigenFieldGridState } from "./EigenFieldSession";
import {
  STRIDE_COLOR,
  commitInterleaved,
  createColorMeshBuilder,
  fillGridIndices,
  fillGridXZ,
  fillQuadIndices,
  writeColor,
} from "./ProceduralMeshLibrary";
import type { MeshCommitState } from "./ProceduralMeshLibrary";

const N = 32;
const GRAIN_HALF_CM = 0.16;
const PLATE_DISPLAY_CM = 0.75;
const DELTA = SCIENCE.LANGEVIN.delta;
const EMERALD_G = 1;
const EMERALD_B = 0.533333;
const CYAN_G = 0.941176;
const CYAN_B = 1;

@component
export class CymaticMeshGenerator extends BaseScriptComponent {
  private readonly grains = new GrainField(SCIENCE.LANGEVIN.particles, SCIENCE.SEED);
  private readonly plateXZ = new Float32Array(N * N * 2);
  private readonly plateVerts = new Array(N * N * STRIDE_COLOR).fill(0);
  private readonly plateIndices = new Array((N - 1) * (N - 1) * 6).fill(0);
  private readonly grainVerts = new Array(SCIENCE.LANGEVIN.particles * 4 * STRIDE_COLOR).fill(0);
  private readonly grainIndices = new Array(SCIENCE.LANGEVIN.particles * 6).fill(0);
  private plate!: MeshBuilder;
  private grainMesh!: MeshBuilder;
  private plateState: MeshCommitState = { filled: false };
  private grainState: MeshCommitState = { filled: false };
  private plateVisual: RenderMeshVisual | null = null;
  private grainVisual: RenderMeshVisual | null = null;
  private grainObject: SceneObject | null = null;
  private session: EigenFieldSession | null = null;
  private dominantIndex = 0;
  private grainsDirty = false;
  private plateDirty = false;
  private strobePhase = 1.0;
  private lastUploadedStrobe = 99;
  private lastSimTimeS = 0;

  onAwake(): void {
    fillGridXZ(this.plateXZ, N, N, SCIENCE.PLATE_SIDE_CM, SCIENCE.PLATE_SIDE_CM);
    fillGridIndices(this.plateIndices, N, N);
    fillQuadIndices(this.grainIndices, SCIENCE.LANGEVIN.particles);
    this.plate = createColorMeshBuilder();
    this.grainMesh = createColorMeshBuilder();
    this.createEvent("OnStartEvent").bind(() => {
      this.onStart();
    });
  }

  /** API-03 */
  setDrive(frequencyHz: number, instrument: Instrument): EigenFieldGridState | null {
    if (!this.session) return null;
    if (this.session.grid.instrument !== instrument) this.session.setInstrument(instrument);
    this.session.setFrequency(frequencyHz);
    return this.session.grid;
  }

  getLockFraction(): number {
    const value = this.grains.lockFraction(this.dominantIndex);
    if (this.session) this.session.grid.lockFraction = value;
    return value;
  }

  reseedGrains(): void {
    this.grains.reset();
  }

  resetGrains(): void {
    this.reseedGrains();
  }

  private onStart(): void {
    this.plateVisual = this.sceneObject.getComponent("Component.RenderMeshVisual") as RenderMeshVisual;
    const plateMat = requireAsset("../Materials/VertexColorAdditive.mat") as Material;
    if (this.plateVisual && plateMat) this.plateVisual.mainMaterial = plateMat;
    this.grainObject = global.scene.createSceneObject("ChladniGrainQuads");
    this.grainObject.setParent(this.sceneObject);
    this.grainObject.enabled = false;
    this.grainVisual = this.grainObject.createComponent("Component.RenderMeshVisual") as RenderMeshVisual;
    const grainMat = requireAsset("../Materials/AdditiveGrain.mat") as Material;
    if (this.grainVisual) this.grainVisual.mainMaterial = grainMat ? grainMat : plateMat;
    this.session = EigenFieldSession.instance;
    if (!this.session) {
      print("[EigenField][Plate] ERROR EigenFieldSession.instance is null");
      return;
    }
    this.session.bindPlate(this);
    this.session.addStateListener(() => {
      this.refreshPlate();
    });
    this.session.addStepListener((dtS: number, tSimS: number) => {
      this.step(dtS, tSimS);
    });
    this.createEvent("LateUpdateEvent").bind(() => {
      if (this.plateDirty) {
        this.plateDirty = false;
        this.refreshPlate();
      }
      if (this.grainsDirty) {
        this.grainsDirty = false;
        this.writeGrains();
      }
    });
    this.refreshPlate();
    print("[EigenField][Plate] verts=" + (N * N) + " grains=" + SCIENCE.LANGEVIN.particles);
  }

  private step(dtS: number, tSimS: number): void {
    const session = this.session;
    if (!session) return;
    this.lastSimTimeS = tSimS;
    const onPlate = session.grid.instrument === "CHLADNI_PLATE";
    if (this.plateVisual) this.plateVisual.enabled = onPlate;
    if (this.grainObject) this.grainObject.enabled = onPlate;
    if (!onPlate) return;
    this.strobePhase = Math.sin(2 * Math.PI * SCIENCE.STROBE_HZ * this.lastSimTimeS);
    this.grains.step(session.grid.modeAmplitudes, dtS);
    this.dominantIndex = modeAmplitudes(session.grid.frequencyHz, session.grid.modeAmplitudes);
    this.getLockFraction();
    if (Math.abs(this.strobePhase - this.lastUploadedStrobe) >= 0.03) {
      this.plateDirty = true;
    }
    this.grainsDirty = true;
  }

  private refreshPlate(): void {
    const session = this.session;
    if (!session) return;
    const onPlate = session.anchor.isCalibrated && session.grid.instrument === "CHLADNI_PLATE";
    if (this.plateVisual) this.plateVisual.enabled = onPlate;
    if (this.grainObject) this.grainObject.enabled = onPlate;
    const amps = session.grid.modeAmplitudes;
    this.dominantIndex = 0;
    let best = -1;
    for (let i = 0; i < amps.length; i++) {
      if (amps[i] > best) {
        best = amps[i];
        this.dominantIndex = i;
      }
    }
    const md = PLATE_MODES[this.dominantIndex];
    const side = SCIENCE.PLATE_SIDE_CM;
    const strobe = onPlate ? this.strobePhase : 1.0;
    this.lastUploadedStrobe = strobe;
    for (let j = 0; j < N; j++) {
      for (let iCol = 0; iCol < N; iCol++) {
        const i = j * N + iCol;
        const x = this.plateXZ[2 * i];
        const z = this.plateXZ[2 * i + 1];
        const u = x / side + 0.5;
        const v = z / side + 0.5;
        const h = plateHeight(u, v, amps) * strobe;
        const wAbs = Math.abs(chladniW(md.n, md.m, u, v));
        // Anti-aliased Gaussian nodal contour eliminates stair-stepped triangle artifacts.
        const nodalGlow = Math.exp(-(wAbs * wAbs) / (2 * 0.085 * 0.085));
        const isEdge = iCol === 0 || iCol === N - 1 || j === 0 || j === N - 1;
        const antinodeGlow = Math.min(1, 0.16 + 0.84 * Math.abs(h));
        const r = isEdge ? 0.55 : 0;
        const g = isEdge
          ? 0.9
          : CYAN_G * antinodeGlow * (1 - nodalGlow) + EMERALD_G * nodalGlow;
        const b = isEdge
          ? 0.98
          : CYAN_B * antinodeGlow * (1 - nodalGlow) + EMERALD_B * nodalGlow;
        writeColor(this.plateVerts, i, x, PLATE_DISPLAY_CM * h, z, r, g, b, 1);
      }
    }
    commitInterleaved(this.plate, this.plateVerts, this.plateIndices, this.plateState, STRIDE_COLOR);
    if (this.plateVisual) this.plateVisual.mesh = this.plate.getMesh();
    if (onPlate && !this.grainState.filled) this.writeGrains();
  }

  private writeGrains(): void {
    const session = this.session;
    if (!session) return;
    const md = PLATE_MODES[this.dominantIndex];
    const side = SCIENCE.PLATE_SIDE_CM;
    const amps = session.grid.modeAmplitudes;
    const uv = this.grains.uv;
    const count = this.grains.count;
    const strobe = this.strobePhase;
    for (let p = 0; p < count; p++) {
      const u = uv[2 * p];
      const v = uv[2 * p + 1];
      const x = (u - 0.5) * side;
      const z = (v - 0.5) * side;
      const y = PLATE_DISPLAY_CM * plateHeight(u, v, amps) * strobe + 0.06;
      const wAbs = Math.abs(chladniW(md.n, md.m, u, v));
      // Smooth perceptual transition: Crisp White (wandering) -> Luminous Emerald (nodal lock).
      const lockT = wAbs < DELTA ? 1 : Math.exp(-((wAbs - DELTA) * (wAbs - DELTA)) / (2 * 0.08 * 0.08));
      const r = 1 - lockT;
      const g = 1;
      const b = 1 - lockT * (1 - EMERALD_B);
      const o = p * 4;
      writeColor(this.grainVerts, o, x - GRAIN_HALF_CM, y, z - GRAIN_HALF_CM, r, g, b, 1);
      writeColor(this.grainVerts, o + 1, x + GRAIN_HALF_CM, y, z - GRAIN_HALF_CM, r, g, b, 1);
      writeColor(this.grainVerts, o + 2, x - GRAIN_HALF_CM, y, z + GRAIN_HALF_CM, r, g, b, 1);
      writeColor(this.grainVerts, o + 3, x + GRAIN_HALF_CM, y, z + GRAIN_HALF_CM, r, g, b, 1);
    }
    commitInterleaved(this.grainMesh, this.grainVerts, this.grainIndices, this.grainState, STRIDE_COLOR);
    if (this.grainVisual) this.grainVisual.mesh = this.grainMesh.getMesh();
  }
}
