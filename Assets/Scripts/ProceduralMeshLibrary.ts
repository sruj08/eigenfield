/**
 * ProceduralMeshLibrary (E-04, ADR-0003, R-04, D8)
 * Stride 7: position 3 + colour 4, for ribbons, tank, plate, grains, desk, brackets, paddlewheel, droplet.
 * Stride 10: position 3 + normal 3 + colour 4, for the puck, Vernier, baffle, collector.
 * Allocates vertex and index arrays once. Commits via bulk eraseVertices(0, count) + appendVerticesInterleaved (confirmed in StudioLib.d.ts).
 */
const CYAN_R = 0;
const CYAN_G = 0.941176;
const CYAN_B = 1;
const AMBER_R = 1;
const AMBER_G = 0.666667;
const AMBER_B = 0;
const EMERALD_R = 0;
const EMERALD_G = 1;
const EMERALD_B = 0.533333;

export const STRIDE_COLOR = 7;
export const STRIDE_RIM = 10;

export interface MeshCommitState {
  filled: boolean;
}

export function createColorMeshBuilder(): MeshBuilder {
  const mb = new MeshBuilder([
    { name: "position", components: 3 },
    { name: "color", components: 4 },
  ]);
  mb.topology = MeshTopology.Triangles;
  mb.indexType = MeshIndexType.UInt16;
  return mb;
}

export function createRimMeshBuilder(): MeshBuilder {
  const mb = new MeshBuilder([
    { name: "position", components: 3 },
    { name: "normal", components: 3 },
    { name: "color", components: 4 },
  ]);
  mb.topology = MeshTopology.Triangles;
  mb.indexType = MeshIndexType.UInt16;
  return mb;
}

export function commitInterleaved(
  mb: MeshBuilder,
  verts: number[],
  indices: number[],
  state: MeshCommitState,
  _stride: number,
): void {
  if (!state.filled) {
    mb.appendVerticesInterleaved(verts);
    mb.appendIndices(indices);
    mb.updateMesh();
    state.filled = true;
    return;
  }
  const existingVerts = mb.getVerticesCount();
  if (existingVerts > 0) {
    mb.eraseVertices(0, existingVerts);
  }
  mb.appendVerticesInterleaved(verts);
  if (mb.getIndicesCount() !== indices.length) {
    const existingIdx = mb.getIndicesCount();
    if (existingIdx > 0) mb.eraseIndices(0, existingIdx);
    mb.appendIndices(indices);
  }
  mb.updateMesh();
}

export function writeColor(verts: number[], index: number, x: number, y: number, z: number, r: number, g: number, b: number, a: number): void {
  const o = index * STRIDE_COLOR;
  verts[o] = x;
  verts[o + 1] = y;
  verts[o + 2] = z;
  verts[o + 3] = r;
  verts[o + 4] = g;
  verts[o + 5] = b;
  verts[o + 6] = a;
}

export function fillGridXZ(xz: Float32Array, nx: number, nz: number, widthCm: number, depthCm: number): void {
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const o = 2 * (j * nx + i);
      xz[o] = (i / (nx - 1) - 0.5) * widthCm;
      xz[o + 1] = (j / (nz - 1) - 0.5) * depthCm;
    }
  }
}

export function fillGridIndices(indices: number[], nx: number, nz: number): void {
  let t = 0;
  for (let j = 0; j < nz - 1; j++) {
    for (let i = 0; i < nx - 1; i++) {
      const a = j * nx + i;
      indices[t++] = a;
      indices[t++] = a + nx;
      indices[t++] = a + 1;
      indices[t++] = a + 1;
      indices[t++] = a + nx;
      indices[t++] = a + nx + 1;
    }
  }
}

export function fillRibbonIndices(indices: number[], lines: number, samples: number): void {
  let t = 0;
  const segments = samples - 1;
  for (let line = 0; line < lines; line++) {
    for (let k = 0; k < segments; k++) {
      const v = (line * samples + k) * 2;
      indices[t++] = v;
      indices[t++] = v + 1;
      indices[t++] = v + 2;
      indices[t++] = v + 1;
      indices[t++] = v + 3;
      indices[t++] = v + 2;
    }
  }
}

export function fillQuadIndices(indices: number[], quads: number): void {
  for (let q = 0; q < quads; q++) {
    const v = q * 4;
    const t = q * 6;
    indices[t] = v;
    indices[t + 1] = v + 1;
    indices[t + 2] = v + 2;
    indices[t + 3] = v + 2;
    indices[t + 4] = v + 1;
    indices[t + 5] = v + 3;
  }
}

function pushColor(verts: number[], x: number, y: number, z: number, r: number, g: number, b: number): void {
  verts.push(x, y, z, r, g, b, 1);
}

function pushRim(
  verts: number[],
  x: number, y: number, z: number,
  nx: number, ny: number, nz: number,
  r: number, g: number, b: number,
): void {
  verts.push(x, y, z, nx, ny, nz, r, g, b, 1);
}

function addEdge(verts: number[], indices: number[], ax: number, ay: number, az: number, bx: number, by: number, bz: number, half: number, r: number, g: number, b: number): void {
  const dx = bx - ax;
  const dy = by - ay;
  const dz = bz - az;
  let px: number;
  let py: number;
  let pz: number;
  if (Math.abs(dy) < 0.9) {
    px = -dz;
    py = 0;
    pz = dx;
  } else {
    px = 0;
    py = -dz;
    pz = dy;
  }
  const len = Math.sqrt(px * px + py * py + pz * pz) || 1;
  px = (px / len) * half;
  py = (py / len) * half;
  pz = (pz / len) * half;
  const base = verts.length / STRIDE_COLOR;
  pushColor(verts, ax + px, ay + py, az + pz, r, g, b);
  pushColor(verts, ax - px, ay - py, az - pz, r, g, b);
  pushColor(verts, bx + px, by + py, bz + pz, r, g, b);
  pushColor(verts, bx - px, by - py, bz - pz, r, g, b);
  indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
}

export function buildDeskWire(verts: number[], indices: number[]): void {
  const hx = 40;
  const hy = 0.6;
  const hz = 30;
  const half = 0.06;
  const r = CYAN_R * 0.35;
  const g = CYAN_G * 0.35;
  const b = CYAN_B * 0.35;
  const corners: number[][] = [
    [-hx, -hy, -hz], [hx, -hy, -hz], [hx, -hy, hz], [-hx, -hy, hz],
    [-hx, hy, -hz], [hx, hy, -hz], [hx, hy, hz], [-hx, hy, hz],
  ];
  const edges = [0, 1, 1, 2, 2, 3, 3, 0, 4, 5, 5, 6, 6, 7, 7, 4, 0, 4, 1, 5, 2, 6, 3, 7];
  for (let e = 0; e < edges.length; e += 2) {
    const a = corners[edges[e]];
    const c = corners[edges[e + 1]];
    addEdge(verts, indices, a[0], a[1], a[2], c[0], c[1], c[2], half, r, g, b);
  }
}

export function buildFieldBrackets(verts: number[], indices: number[]): void {
  const hx = 20;
  const hz = 15;
  const arm = 3;
  const y = 0.05;
  const corners: number[][] = [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz]];
  const signs: number[][] = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
  for (let i = 0; i < 4; i++) {
    const x = corners[i][0];
    const z = corners[i][1];
    addEdge(verts, indices, x, y, z, x + signs[i][0] * arm, y, z, 0.08, EMERALD_R, EMERALD_G, EMERALD_B);
    addEdge(verts, indices, x, y, z, x, y, z + signs[i][1] * arm, 0.08, EMERALD_R, EMERALD_G, EMERALD_B);
  }
}

function addBoxRim(
  verts: number[], indices: number[],
  x0: number, y0: number, z0: number, x1: number, y1: number, z1: number,
  r: number, g: number, b: number,
  layout: number = STRIDE_RIM,
): void {
  const faces: number[][] = [
    [x0, y0, z1, x1, y0, z1, x1, y1, z1, x0, y1, z1, 0, 0, 1],
    [x1, y0, z0, x0, y0, z0, x0, y1, z0, x1, y1, z0, 0, 0, -1],
    [x0, y1, z1, x1, y1, z1, x1, y1, z0, x0, y1, z0, 0, 1, 0],
    [x0, y0, z0, x1, y0, z0, x1, y0, z1, x0, y0, z1, 0, -1, 0],
    [x1, y0, z1, x1, y0, z0, x1, y1, z0, x1, y1, z1, 1, 0, 0],
    [x0, y0, z0, x0, y0, z1, x0, y1, z1, x0, y1, z0, -1, 0, 0],
  ];
  for (let f = 0; f < faces.length; f++) {
    const p = faces[f];
    const base = verts.length / layout;
    if (layout === STRIDE_COLOR) {
      pushColor(verts, p[0], p[1], p[2], r, g, b);
      pushColor(verts, p[3], p[4], p[5], r, g, b);
      pushColor(verts, p[6], p[7], p[8], r, g, b);
      pushColor(verts, p[9], p[10], p[11], r, g, b);
    } else {
      pushRim(verts, p[0], p[1], p[2], p[12], p[13], p[14], r, g, b);
      pushRim(verts, p[3], p[4], p[5], p[12], p[13], p[14], r, g, b);
      pushRim(verts, p[6], p[7], p[8], p[12], p[13], p[14], r, g, b);
      pushRim(verts, p[9], p[10], p[11], p[12], p[13], p[14], r, g, b);
    }
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
}

function addTorus(
  verts: number[], indices: number[],
  major: number, minor: number, nMajor: number, nMinor: number,
  r: number, g: number, b: number,
  layout: number = STRIDE_RIM,
): void {
  const base = verts.length / layout;
  for (let i = 0; i < nMajor; i++) {
    const theta = (2 * Math.PI * i) / nMajor;
    const ct = Math.cos(theta);
    const st = Math.sin(theta);
    for (let j = 0; j < nMinor; j++) {
      const phi = (2 * Math.PI * j) / nMinor;
      const cp = Math.cos(phi);
      const sp = Math.sin(phi);
      const ring = major + minor * cp;
      if (layout === STRIDE_COLOR) pushColor(verts, ring * ct, minor * sp, ring * st, r, g, b);
      else pushRim(verts, ring * ct, minor * sp, ring * st, cp * ct, sp, cp * st, r, g, b);
    }
  }
  for (let i = 0; i < nMajor; i++) {
    const i2 = (i + 1) % nMajor;
    for (let j = 0; j < nMinor; j++) {
      const j2 = (j + 1) % nMinor;
      const a = base + i * nMinor + j;
      const b0 = base + i * nMinor + j2;
      const c = base + i2 * nMinor + j;
      const d = base + i2 * nMinor + j2;
      indices.push(a, b0, c, b0, d, c);
    }
  }
}

  /** Ø 4.0 cm torus (major 1.55, minor 0.40) plus a 20-tick Vernier ring. Vertex colour is white so runtime baseColor tints cleanly. */
export function buildPuck(verts: number[], indices: number[]): void {
  addTorus(verts, indices, 1.55, 0.4, 28, 10, 1, 1, 1);
  for (let t = 0; t < 20; t++) {
    const ang = (2 * Math.PI * t) / 20;
    const inner = 2.05;
    const outer = t % 5 === 0 ? 2.45 : 2.25;
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    const tx = -sa;
    const tz = ca;
    const half = 0.035;
    const y0 = -0.03;
    const y1 = 0.03;
    const x0 = inner * ca;
    const z0 = inner * sa;
    const x1 = outer * ca;
    const z1 = outer * sa;
    addBoxRim(
      verts, indices,
      Math.min(x0, x1) - Math.abs(tx) * half, y0, Math.min(z0, z1) - Math.abs(tz) * half,
      Math.max(x0, x1) + Math.abs(tx) * half, y1, Math.max(z0, z1) + Math.abs(tz) * half,
      1, 1, 1,
    );
  }
}

/** 40 × 4 × 1 cm wall with 3 cm slits centred at x = ±6. Local y is centred on AcousticBaffleNode (local y = 2). */
export function buildBaffle(verts: number[], indices: number[]): void {
  const spans: number[][] = [[-20, -7.5], [-4.5, 4.5], [7.5, 20]];
  for (let i = 0; i < spans.length; i++) {
    addBoxRim(verts, indices, spans[i][0], -2, -0.5, spans[i][1], 2, 0.5, CYAN_R, CYAN_G, CYAN_B);
  }
}

/** Ø 3.0 cm collector ring. */
export function buildCollector(verts: number[], indices: number[]): void {
  addTorus(verts, indices, 1.35, 0.12, 24, 8, AMBER_R, AMBER_G, AMBER_B);
}

/** Ø 3.0 cm paddlewheel: hub torus plus two crossed blades (four vanes). Stride 7 (D8). */
export function buildPaddlewheel(verts: number[], indices: number[]): void {
  addTorus(verts, indices, 0.35, 0.18, 12, 8, 1, 1, 1, STRIDE_COLOR);
  addBoxRim(verts, indices, -1.5, -0.12, -0.08, 1.5, 0.12, 0.08, CYAN_R, CYAN_G, CYAN_B, STRIDE_COLOR);
  addBoxRim(verts, indices, -0.08, -0.12, -1.5, 0.08, 0.12, 1.5, CYAN_R, CYAN_G, CYAN_B, STRIDE_COLOR);
}

/** Ø 1.2 cm droplet (UV sphere, radius 0.6 cm). Stride 7 (D8). */
export function buildDroplet(verts: number[], indices: number[]): void {
  const lat = 8;
  const lon = 12;
  const radius = 0.6;
  const base = verts.length / STRIDE_COLOR;
  for (let i = 0; i <= lat; i++) {
    const v = Math.PI * (i / lat);
    const y = Math.cos(v) * radius;
    const sr = Math.sin(v) * radius;
    for (let j = 0; j <= lon; j++) {
      const u = (2 * Math.PI * j) / lon;
      const x = sr * Math.cos(u);
      const z = sr * Math.sin(u);
      pushColor(verts, x, y, z, CYAN_R, CYAN_G, CYAN_B);
    }
  }
  const row = lon + 1;
  for (let i = 0; i < lat; i++) {
    for (let j = 0; j < lon; j++) {
      const a = base + i * row + j;
      indices.push(a, a + row, a + 1, a + 1, a + row, a + row + 1);
    }
  }
}

export function assignMesh(obj: SceneObject | null, mb: MeshBuilder): void {
  if (!obj) return;
  const visual = obj.getComponent("Component.RenderMeshVisual") as RenderMeshVisual;
  if (!visual) {
    print("[EigenField][Mesh] ERROR no RenderMeshVisual on " + obj.name);
    return;
  }
  visual.mesh = mb.getMesh();
}

function findNamed(root: SceneObject, name: string): SceneObject | null {
  if (root.name === name) return root;
  const n = root.getChildrenCount();
  for (let i = 0; i < n; i++) {
    const hit = findNamed(root.getChild(i), name);
    if (hit) return hit;
  }
  return null;
}

function commitStatic(verts: number[], indices: number[], stride: number): MeshBuilder {
  const mb = stride === STRIDE_RIM ? createRimMeshBuilder() : createColorMeshBuilder();
  const state: MeshCommitState = { filled: false };
  commitInterleaved(mb, verts, indices, state, stride);
  return mb;
}

@component
export class ProceduralMeshLibrary extends BaseScriptComponent {
  private desk!: MeshBuilder;
  private brackets!: MeshBuilder;
  private puck!: MeshBuilder;
  private baffle!: MeshBuilder;
  private collector!: MeshBuilder;
  private paddle!: MeshBuilder;
  private droplet!: MeshBuilder;

  onAwake(): void {
    const deskV: number[] = [];
    const deskI: number[] = [];
    buildDeskWire(deskV, deskI);
    this.desk = commitStatic(deskV, deskI, STRIDE_COLOR);

    const brV: number[] = [];
    const brI: number[] = [];
    buildFieldBrackets(brV, brI);
    this.brackets = commitStatic(brV, brI, STRIDE_COLOR);

    const puckV: number[] = [];
    const puckI: number[] = [];
    buildPuck(puckV, puckI);
    this.puck = commitStatic(puckV, puckI, STRIDE_RIM);

    const bV: number[] = [];
    const bI: number[] = [];
    buildBaffle(bV, bI);
    this.baffle = commitStatic(bV, bI, STRIDE_RIM);

    const cV: number[] = [];
    const cI: number[] = [];
    buildCollector(cV, cI);
    this.collector = commitStatic(cV, cI, STRIDE_RIM);

    const pV: number[] = [];
    const pI: number[] = [];
    buildPaddlewheel(pV, pI);
    this.paddle = commitStatic(pV, pI, STRIDE_COLOR);

    const dV: number[] = [];
    const dI: number[] = [];
    buildDroplet(dV, dI);
    this.droplet = commitStatic(dV, dI, STRIDE_COLOR);

    this.createEvent("OnStartEvent").bind(() => {
      this.assignAll();
    });
  }

  private assignAll(): void {
    const root = this.sceneObject;
    assignMesh(findNamed(root, "WorkbenchStandIn"), this.desk);
    assignMesh(findNamed(root, "FieldRegionFrame"), this.brackets);
    assignMesh(findNamed(root, "MultipoleToken_A"), this.puck);
    assignMesh(findNamed(root, "MultipoleToken_B"), this.puck);
    assignMesh(findNamed(root, "AcousticBaffleNode"), this.baffle);
    assignMesh(findNamed(root, "CollectorRing"), this.collector);
    assignMesh(findNamed(root, "ParticleProbe"), this.paddle);
    assignMesh(findNamed(root, "LevitationTarget"), this.droplet);
    print("[EigenField][Mesh] static props assigned");
  }
}
