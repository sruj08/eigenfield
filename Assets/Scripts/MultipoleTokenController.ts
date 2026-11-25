// Assets/Scripts/MultipoleTokenController.ts
// F-02 puck manipulation: IK 4.0 Interactable + InteractableManipulation, bench-plane projection,
// One-Euro filter (M-03), 40 x 30 cm region clamp and 4.0 cm hard sphere (F-02.1), biomechanics chip (F-02.2).
import { Interactable } from "InteractionKit.lspkg/Components/Interaction/Interactable/Interactable";
import { InteractableManipulation } from "InteractionKit.lspkg/Components/Interaction/InteractableManipulation/InteractableManipulation";
import WorldCameraFinderProvider from "InteractionKit.lspkg/Providers/CameraProvider/WorldCameraFinderProvider";
import Event from "InteractionKit.lspkg/Utils/Event";
import { SCIENCE } from "./core/constants";
import { OneEuroFilterVec3 } from "./core/oneEuro";
import { percentMvc, rohmertEnduranceS, shoulderTorqueNm } from "./core/biomech";
import { EigenFieldSession } from "./EigenFieldSession";
import { EigenFieldBenchUI } from "./EigenFieldBenchUI";
import { EigenFieldSolver } from "./EigenFieldSolver";
import { PaletteName, clamp, findDescendant, mixColor, paletteColor } from "./EigenFieldShared";

export type TokenId = "A" | "B";

const TOKEN_IDS: TokenId[] = ["A", "B"];
const TOKEN_OBJECT_NAMES: string[] = ["MultipoleToken_A", "MultipoleToken_B"];
const TOKEN_COLORS: PaletteName[] = ["ELECTRIC_CYAN", "SOLAR_AMBER"];
const TOKEN_HEIGHT_CM = 1.0;
const PUCK_RADIUS_CM = 2.0;
const COLLIDER_CM: number[] = [4.0, 2.4, 4.0];
const CONTACT_FLASH_S = 0.3;
const HOVER_WHITE_MIX = 0.35;
const MAX_RAY_SCALE = 4.0;
const CHIP_SECONDS = 4.0;
const TINT_PREPARE_FRAME = 3;
// Ledger biomechanics.results.male: tabletop_low_pinch.pct_mvc and midair_eye_level_panel.pct_mvc.
const LEDGER_LOW_PCT = 10.1;
const LEDGER_HIGH_PCT = 36.9;

interface TokenSlot {
  id: TokenId;
  index: number;
  obj: SceneObject;
  transform: Transform;
  interactable: Interactable;
  manipulation: InteractableManipulation;
  filter: OneEuroFilterVec3;
  filtered: Float32Array;
  visual: RenderMeshVisual | null;
  material: Material | null;
  baseColor: vec4;
  grabbed: boolean;
  hovered: boolean;
  inContact: boolean;
  flashUntilS: number;
  grabStartX: number;
  grabStartZ: number;
  lastX: number;
  lastY: number;
  lastZ: number;
  synced: boolean;
}

@component
export class MultipoleTokenController extends BaseScriptComponent {
  @input showBiomechChip: boolean = true;
  @input @allowUndefined benchUI!: EigenFieldBenchUI;
  @input @allowUndefined pinchClickAudio!: AudioComponent;

  public readonly onTokenPinch: Event<TokenId> = new Event<TokenId>();
  public readonly onTokenGrab: Event<TokenId> = new Event<TokenId>();
  public readonly onTokenRelease: Event<TokenId> = new Event<TokenId>();
  public readonly onTokenContact: Event<TokenId> = new Event<TokenId>();

  private slots: TokenSlot[] = [];
  private probeObj: SceneObject | null = null;
  private probeTransform: Transform | null = null;
  private probeInteractable: Interactable | null = null;
  private probeManip: InteractableManipulation | null = null;
  private probeFilter: OneEuroFilterVec3 = new OneEuroFilterVec3(
    SCIENCE.ONE_EURO.minCutoffHz,
    SCIENCE.ONE_EURO.betaPerCm,
    SCIENCE.ONE_EURO.dCutoffHz,
  );
  private probeFiltered: Float32Array = new Float32Array(3);
  private probeGrabbed = false;
  private solver: EigenFieldSolver | null = null;
  private rootT!: Transform;
  private camT: Transform | null = null;
  private session: EigenFieldSession | null = null;
  private scratch: Float32Array = new Float32Array(2);
  private biomechText = "";
  private chipShown = false;
  private frameCount = 0;
  private tintWarned = false;
  private contactCount = 0;

  onAwake(): void {
    this.rootT = this.sceneObject.getTransform();
    for (let i = 0; i < TOKEN_IDS.length; i++) {
      const slot = this.buildSlot(i);
      if (slot) {
        this.slots.push(slot);
      }
    }
    this.buildProbeSlot();
    this.biomechText = this.composeBiomechText();
    this.createEvent("OnStartEvent").bind(() => {
      this.onStart();
    });
    this.createEvent("LateUpdateEvent").bind(() => {
      this.onLateUpdate();
    });
  }

  // ---------- public controller API ----------

  public getTokenLocalXZ(id: TokenId): number[] {
    const slot = this.slotFor(id);
    return slot ? [slot.lastX, slot.lastZ] : [0, 0];
  }

  public isTokenGrabbed(id: TokenId): boolean {
    const slot = this.slotFor(id);
    return slot ? slot.grabbed : false;
  }

  public getContactCount(): number {
    return this.contactCount;
  }

  public getBiomechText(): string {
    return this.biomechText;
  }

  // ---------- setup ----------

  private buildSlot(index: number): TokenSlot | null {
    const obj = findDescendant(this.sceneObject, TOKEN_OBJECT_NAMES[index]);
    if (!obj) {
      print("[EigenField][Token] ERROR missing " + TOKEN_OBJECT_NAMES[index] + " under EigenFieldRoot");
      return null;
    }
    let collider = obj.getComponent("Physics.ColliderComponent") as ColliderComponent;
    if (!collider) {
      collider = obj.createComponent("Physics.ColliderComponent") as ColliderComponent;
      const box = Shape.createBoxShape();
      box.size = new vec3(COLLIDER_CM[0], COLLIDER_CM[1], COLLIDER_CM[2]);
      collider.shape = box;
      collider.fitVisual = false;
    }
    let interactable = obj.getComponent(Interactable.getTypeName()) as Interactable;
    if (!interactable) {
      interactable = obj.createComponent(Interactable.getTypeName()) as Interactable;
    }
    interactable.targetingMode = 3;
    interactable.enableInstantDrag = true;
    let manipulation = obj.getComponent(InteractableManipulation.getTypeName()) as InteractableManipulation;
    if (!manipulation) {
      manipulation = obj.createComponent(InteractableManipulation.getTypeName()) as InteractableManipulation;
    }
    manipulation.setCanScale(false);
    manipulation.setCanRotate(false);
    const p = obj.getTransform().getLocalPosition();
    return {
      id: TOKEN_IDS[index],
      index: index,
      obj: obj,
      transform: obj.getTransform(),
      interactable: interactable,
      manipulation: manipulation,
      filter: new OneEuroFilterVec3(SCIENCE.ONE_EURO.minCutoffHz, SCIENCE.ONE_EURO.betaPerCm, SCIENCE.ONE_EURO.dCutoffHz),
      filtered: new Float32Array(3),
      visual: this.findVisual(obj),
      material: null,
      baseColor: paletteColor(TOKEN_COLORS[index]),
      grabbed: false,
      hovered: false,
      inContact: false,
      flashUntilS: 0,
      grabStartX: p.x,
      grabStartZ: p.z,
      lastX: p.x,
      lastY: p.y,
      lastZ: p.z,
      synced: false,
    };
  }

  private onStart(): void {
    this.camT = WorldCameraFinderProvider.getInstance().getComponent().getTransform();
    if (!this.benchUI) {
      this.benchUI = this.sceneObject.getComponent(EigenFieldBenchUI.getTypeName()) as EigenFieldBenchUI;
    }
    const fieldObj = findDescendant(this.sceneObject, "FieldMeshContainer");
    if (fieldObj) {
      this.solver = fieldObj.getComponent(EigenFieldSolver.getTypeName()) as EigenFieldSolver;
    }
    for (let i = 0; i < this.slots.length; i++) {
      this.bindSlot(this.slots[i]);
    }
    this.bindProbeSlot();
    print(
      "[EigenField][Token] bound tokens=" + this.slots.length +
      " oneEuro minCutoff=" + SCIENCE.ONE_EURO.minCutoffHz + "Hz beta=" + SCIENCE.ONE_EURO.betaPerCm
    );
  }

  private buildProbeSlot(): void {
    const obj = findDescendant(this.sceneObject, "ParticleProbe");
    if (!obj) return;
    this.probeObj = obj;
    this.probeTransform = obj.getTransform();
    let collider = obj.getComponent("Physics.ColliderComponent") as ColliderComponent;
    if (!collider) {
      collider = obj.createComponent("Physics.ColliderComponent") as ColliderComponent;
      const box = Shape.createBoxShape();
      box.size = new vec3(3.4, 2.0, 3.4);
      collider.shape = box;
      collider.fitVisual = false;
    }
    let interactable = obj.getComponent(Interactable.getTypeName()) as Interactable;
    if (!interactable) {
      interactable = obj.createComponent(Interactable.getTypeName()) as Interactable;
    }
    interactable.targetingMode = 3;
    interactable.enableInstantDrag = true;
    let manip = obj.getComponent(InteractableManipulation.getTypeName()) as InteractableManipulation;
    if (!manip) {
      manip = obj.createComponent(InteractableManipulation.getTypeName()) as InteractableManipulation;
    }
    manip.setCanScale(false);
    manip.setCanRotate(false);
    this.probeInteractable = interactable;
    this.probeManip = manip;
  }

  private bindProbeSlot(): void {
    if (!this.probeManip || !this.probeTransform) return;
    this.probeManip.onManipulationStart.add(() => {
      this.probeGrabbed = true;
      const p = this.probeTransform!.getLocalPosition();
      this.probeFilter.reset();
      this.probeFilter.filter(p.x, 1.5, p.z, getTime(), this.probeFiltered);
    });
    this.probeManip.onManipulationEnd.add(() => {
      this.probeGrabbed = false;
    });
  }

  private bindSlot(slot: TokenSlot): void {
    slot.interactable.onHoverEnter.add(() => {
      slot.hovered = true;
      this.refreshTint(slot);
    });
    slot.interactable.onHoverExit.add(() => {
      slot.hovered = false;
      this.refreshTint(slot);
    });
    slot.interactable.onTriggerStart.add(() => {
      this.onPinch(slot);
    });
    slot.manipulation.onManipulationStart.add(() => {
      this.beginGrab(slot);
    });
    slot.manipulation.onManipulationEnd.add(() => {
      this.endGrab(slot);
    });
  }

  // ---------- per frame ----------

  private onLateUpdate(): void {
    this.frameCount += 1;
    if (this.frameCount === TINT_PREPARE_FRAME) {
      this.prepareTints();
    }
    if (!this.session) {
      this.session = EigenFieldSession.instance;
      if (!this.session) {
        return;
      }
    }
    const s = this.session;
    const now = getTime();
    for (let i = 0; i < this.slots.length; i++) {
      const slot = this.slots[i];
      if (slot.grabbed) {
        this.trackGrab(s, slot, now);
      } else {
        this.syncFromSession(s, slot);
      }
      if (slot.flashUntilS > 0 && now >= slot.flashUntilS) {
        slot.flashUntilS = 0;
        this.refreshTint(slot);
      }
    }
    if (this.probeGrabbed && this.probeTransform && this.camT) {
      const inv = this.rootT.getInvertedWorldTransform();
      const p = inv.multiplyPoint(this.probeTransform.getWorldPosition());
      const c = inv.multiplyPoint(this.camT.getWorldPosition());
      let x = p.x;
      let z = p.z;
      const dy = p.y - c.y;
      if (Math.abs(dy) > 1e-4) {
        const k = (1.5 - c.y) / dy;
        if (k > 0 && k < MAX_RAY_SCALE) {
          x = c.x + (p.x - c.x) * k;
          z = c.z + (p.z - c.z) * k;
        }
      }
      this.probeFilter.filter(x, 1.5, z, now, this.probeFiltered);
      const hx = SCIENCE.FIELD_REGION_CM[0] * 0.5 - 1.5;
      const hz = SCIENCE.FIELD_REGION_CM[1] * 0.5 - 1.5;
      s.setProbePosition(clamp(this.probeFiltered[0], -hx, hx), clamp(this.probeFiltered[2], -hz, hz));
    }
    this.syncDiegeticReadouts(s);
  }

  private syncDiegeticReadouts(s: EigenFieldSession): void {
    if (!this.benchUI || !s.anchor.isCalibrated) return;
    const showPucks = s.grid.instrument !== "CHLADNI_PLATE";
    const tA = s.tokens[0];
    const tB = s.tokens[1];
    const isTank = s.grid.instrument === "WAVE_TANK";
    const labelA = isTank ? "S1  A" : s.grid.fieldMode === "B" ? "+I  A" : "+q  A";
    const bMuted = tB.strength === 0;
    const phaseDeg = Math.round(((Math.abs(tB.phaseRad) % (2 * Math.PI)) * 180) / Math.PI);
    const labelB = bMuted
      ? "MUTED  B"
      : isTank
        ? (phaseDeg > 1 ? "Δφ " + phaseDeg + "°" : "S2  B")
        : s.grid.fieldMode === "B"
          ? (tB.strength >= 0 ? "+I  B" : "−I  B")
          : (tB.strength >= 0 ? "+q  B" : "−q  B");
    this.benchUI.updatePuckLabels(showPucks, tA.positionLocalCm, labelA, tB.positionLocalCm, labelB, bMuted);

    const showProbe = s.grid.instrument === "FIELD_LINES" && this.probeTransform !== null;
    if (showProbe && this.solver) {
      const cd = this.solver.getProbeCurlDiv();
      const curlClean = Math.abs(cd.curl) < 1e-5 ? 0 : cd.curl;
      const divClean = Math.abs(cd.div) < 1e-5 ? 0 : cd.div;
      const text =
        s.grid.fieldMode === "E"
          ? "∇×E " + curlClean.toFixed(3) + " · ∇·E " + divClean.toFixed(3)
          : "∇×B " + curlClean.toFixed(3) + " · ∇·B " + divClean.toFixed(3);
      this.benchUI.updateProbeReadout(true, this.probeTransform!.getLocalPosition(), text, s.getProbeReading() === "SPINNING");
    } else {
      this.benchUI.updateProbeReadout(false, vec3.zero(), "", false);
    }
  }

  private trackGrab(s: EigenFieldSession, slot: TokenSlot, now: number): void {
    if (!this.camT) {
      return;
    }
    const inv = this.rootT.getInvertedWorldTransform();
    const p = inv.multiplyPoint(slot.transform.getWorldPosition());
    const c = inv.multiplyPoint(this.camT.getWorldPosition());
    let x = p.x;
    let z = p.z;
    const dy = p.y - c.y;
    if (Math.abs(dy) > 1e-4) {
      const k = (TOKEN_HEIGHT_CM - c.y) / dy;
      if (k > 0 && k < MAX_RAY_SCALE) {
        x = c.x + (p.x - c.x) * k;
        z = c.z + (p.z - c.z) * k;
      }
    }
    slot.filter.filter(x, TOKEN_HEIGHT_CM, z, now, slot.filtered);
    this.resolveAndCommit(s, slot, slot.filtered[0], slot.filtered[2]);
  }

  private resolveAndCommit(s: EigenFieldSession, slot: TokenSlot, xIn: number, zIn: number): void {
    const hx = SCIENCE.FIELD_REGION_CM[0] * 0.5 - PUCK_RADIUS_CM;
    const hz = SCIENCE.FIELD_REGION_CM[1] * 0.5 - PUCK_RADIUS_CM;
    const minD = SCIENCE.HARD_SPHERE_CM;
    let x = clamp(xIn, -hx, hx);
    let z = clamp(zIn, -hz, hz);
    let contact = false;
    const other = this.slots.length > 1 ? this.slots[1 - slot.index] : null;
    if (other) {
      this.readTokenXZ(s, other.index, this.scratch);
      const ox = this.scratch[0];
      const oz = this.scratch[1];
      let dx = x - ox;
      let dz = z - oz;
      let d = Math.sqrt(dx * dx + dz * dz);
      if (d < minD) {
        contact = true;
        if (d < 1e-4) {
          dx = slot.lastX - ox;
          dz = slot.lastZ - oz;
          d = Math.sqrt(dx * dx + dz * dz);
          if (d < 1e-4) {
            dx = slot.index === 0 ? -1 : 1;
            dz = 0;
            d = 1;
          }
        }
        x = clamp(ox + (dx / d) * minD, -hx, hx);
        z = clamp(oz + (dz / d) * minD, -hz, hz);
        const ex = x - ox;
        const ez = z - oz;
        if (ex * ex + ez * ez < (minD - 0.001) * (minD - 0.001)) {
          x = slot.lastX;
          z = slot.lastZ;
        }
      }
    }
    s.setTokenPosition(slot.id, x, z);
    this.readTokenXZ(s, slot.index, this.scratch);
    slot.lastX = this.scratch[0];
    slot.lastZ = this.scratch[1];
    slot.transform.setLocalPosition(new vec3(slot.lastX, TOKEN_HEIGHT_CM, slot.lastZ));
    if (contact && !slot.inContact && other) {
      this.onContact(slot, other);
    }
    slot.inContact = contact;
  }

  private syncFromSession(s: EigenFieldSession, slot: TokenSlot): void {
    const pos = s.tokens[slot.index].positionLocalCm;
    const x = pos.x;
    const y = pos.y;
    const z = pos.z;
    if (
      slot.synced &&
      Math.abs(x - slot.lastX) < 1e-4 &&
      Math.abs(y - slot.lastY) < 1e-4 &&
      Math.abs(z - slot.lastZ) < 1e-4
    ) {
      return;
    }
    slot.lastX = x;
    slot.lastY = y;
    slot.lastZ = z;
    slot.synced = true;
    slot.transform.setLocalPosition(new vec3(x, y, z));
  }

  // ---------- events ----------

  private onPinch(slot: TokenSlot): void {
    this.onTokenPinch.invoke(slot.id);
    if (this.pinchClickAudio && this.pinchClickAudio.audioTrack) {
      this.pinchClickAudio.play(1);
    }
  }

  private beginGrab(slot: TokenSlot): void {
    slot.grabbed = true;
    slot.inContact = false;
    if (this.session) {
      this.session.tokens[slot.index].isGrabbed = true;
      this.readTokenXZ(this.session, slot.index, this.scratch);
      slot.lastX = this.scratch[0];
      slot.lastZ = this.scratch[1];
    }
    slot.grabStartX = slot.lastX;
    slot.grabStartZ = slot.lastZ;
    slot.filter.reset();
    slot.filter.filter(slot.lastX, TOKEN_HEIGHT_CM, slot.lastZ, getTime(), slot.filtered);
    this.refreshTint(slot);
    this.onTokenGrab.invoke(slot.id);
    if (this.showBiomechChip && !this.chipShown && this.benchUI) {
      this.benchUI.showChip(this.biomechText, new vec3(slot.lastX, 5.0, slot.lastZ - 3.0), CHIP_SECONDS);
      this.chipShown = true;
    }
    print("[EigenField][Token] " + slot.id + " grab x=" + slot.lastX.toFixed(2) + " z=" + slot.lastZ.toFixed(2));
  }

  private endGrab(slot: TokenSlot): void {
    if (!slot.grabbed) {
      return;
    }
    slot.grabbed = false;
    slot.inContact = false;
    let releaseY = slot.lastY;
    if (this.session) {
      this.session.tokens[slot.index].isGrabbed = false;
      releaseY = this.session.tokens[slot.index].positionLocalCm.y;
    }
    slot.lastY = releaseY;
    slot.transform.setLocalPosition(new vec3(slot.lastX, releaseY, slot.lastZ));
    const dx = slot.lastX - slot.grabStartX;
    const dz = slot.lastZ - slot.grabStartZ;
    this.refreshTint(slot);
    this.onTokenRelease.invoke(slot.id);
    print(
      "[EigenField][Token] " + slot.id + " release x=" + slot.lastX.toFixed(2) + " z=" + slot.lastZ.toFixed(2) +
      " moved=" + Math.sqrt(dx * dx + dz * dz).toFixed(2) + "cm"
    );
  }

  private onContact(slot: TokenSlot, other: TokenSlot): void {
    const until = getTime() + CONTACT_FLASH_S;
    slot.flashUntilS = until;
    other.flashUntilS = until;
    this.refreshTint(slot);
    this.refreshTint(other);
    this.contactCount += 1;
    this.onTokenContact.invoke(slot.id);
    const dx = slot.lastX - other.lastX;
    const dz = slot.lastZ - other.lastZ;
    print("[EigenField][Token] contact " + slot.id + "-" + other.id + " sep=" + Math.sqrt(dx * dx + dz * dz).toFixed(2) + "cm");
  }

  // ---------- visuals ----------

  private prepareTints(): void {
    for (let i = 0; i < this.slots.length; i++) {
      const slot = this.slots[i];
      if (!slot.visual) {
        slot.visual = this.findVisual(slot.obj);
      }
      if (!slot.visual || !slot.visual.mainMaterial) {
        continue;
      }
      slot.material = slot.visual.mainMaterial.clone();
      slot.visual.mainMaterial = slot.material;
      this.refreshTint(slot);
    }
  }

  private refreshTint(slot: TokenSlot): void {
    if (!slot.material) {
      return;
    }
    let c = slot.baseColor;
    if (slot.flashUntilS > 0) {
      c = paletteColor("CORAL_FAULT");
    } else if (slot.hovered || slot.grabbed) {
      c = mixColor(slot.baseColor, paletteColor("CRISP_WHITE"), HOVER_WHITE_MIX);
    }
    const targetScale = slot.grabbed ? 1.07 : slot.hovered ? 1.03 : 1.0;
    slot.transform.setLocalScale(new vec3(targetScale, targetScale, targetScale));
    try {
      slot.material.mainPass.baseColor = c;
    } catch (e) {
      if (!this.tintWarned) {
        this.tintWarned = true;
        print("[EigenField][Token] WARN puck material has no baseColor; contact flash disabled");
      }
    }
  }

  private findVisual(obj: SceneObject): RenderMeshVisual | null {
    const own = obj.getComponent("Component.RenderMeshVisual") as RenderMeshVisual;
    if (own) {
      return own;
    }
    const n = obj.getChildrenCount();
    for (let i = 0; i < n; i++) {
      const hit = this.findVisual(obj.getChild(i));
      if (hit) {
        return hit;
      }
    }
    return null;
  }

  // ---------- helpers ----------

  private composeBiomechText(): string {
    const lowPct = percentMvc("male", shoulderTorqueNm("male", 0, 90));
    const highPct = percentMvc("male", shoulderTorqueNm("male", 90, 0));
    const highEnduranceS = rohmertEnduranceS(highPct);
    if (Math.abs(lowPct - LEDGER_LOW_PCT) > 0.15 || Math.abs(highPct - LEDGER_HIGH_PCT) > 0.15) {
      print("[EigenField][Biomech] WARN core differs from ledger: low=" + lowPct.toFixed(2) + " high=" + highPct.toFixed(2));
    }
    const endurance = highEnduranceS !== null ? " (~" + Math.round(highEnduranceS) + " s)" : "";
    return (
      "Hands low: " + lowPct.toFixed(1) + "% MVC\n" +
      "Arm raised: " + highPct.toFixed(1) + "% MVC" + endurance + "\n" +
      "model estimate · male reference"
    );
  }

  private readTokenXZ(s: EigenFieldSession, index: number, out: Float32Array): void {
    const p = s.tokens[index].positionLocalCm;
    out[0] = p.x;
    out[1] = p.z;
  }

  private slotFor(id: TokenId): TokenSlot | null {
    for (let i = 0; i < this.slots.length; i++) {
      if (this.slots[i].id === id) {
        return this.slots[i];
      }
    }
    return null;
  }
}
