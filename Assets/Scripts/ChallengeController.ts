// Assets/Scripts/ChallengeController.ts
// F-05.1. Setups for D5 and D6. Stars from ChallengeEngine. Badge text from explain().
// No UIKit import and no Component.Text.

import { EigenFieldSession, ProbeReading } from "./EigenFieldSession";
import { EigenFieldBenchUI } from "./EigenFieldBenchUI";
import { findInScene, mixColor, paletteColor } from "./EigenFieldShared";
import { SCIENCE } from "./core/constants";
import { PLATE_MODES, snapToDetent } from "./core/plate";
import { CHALLENGE_DURATION_S, ChallengeEngine, starsFor } from "./core/challenges";
import type { ChallengeId } from "./core/challenges";
import { doubleSlitScore, levitationRatio } from "./core/tank";
import { explain } from "./core/explainer";
import type { Instrument, Source } from "./core/types";

@component
export class ChallengeController extends BaseScriptComponent {
  private session: EigenFieldSession | null = null;
  private bench: EigenFieldBenchUI | null = null;
  private readonly engine = new ChallengeEngine();
  private active: ChallengeId | 0 = 0;
  private done = false;
  private tSim = 0;
  private heroIndex = 0;
  private useFrameClock = false;
  private shownSecond = -1;
  private shownStars = -1;
  private lockBannerShown = false;
  private lastProbe: ProbeReading = undefined;
  private dropletObj: SceneObject | null = null;
  private collectorObj: SceneObject | null = null;
  private collectorMat: Material | null = null;
  private collectorTinted = false;
  private readonly scratch: { id: ChallengeId | 0; stars: 0 | 1 | 2 | 3; done: boolean; timeLeftS: number } = {
    id: 0,
    stars: 0,
    done: false,
    timeLeftS: 0,
  };

  public isFrequencyLocked(): boolean {
    if (!((this.active === 1 || this.active === 2) && !this.done)) return false;
    if (!this.session) return true;
    return this.session.grid.instrument === "WAVE_TANK";
  }

  public getStars(): number {
    return this.scratch.stars;
  }

  public getTimeLeftS(): number {
    return this.scratch.timeLeftS;
  }

  onAwake(): void {
    for (let i = 0; i < PLATE_MODES.length; i++) {
      if (
        PLATE_MODES[i].n === SCIENCE.CHALLENGES.heroMode[0] &&
        PLATE_MODES[i].m === SCIENCE.CHALLENGES.heroMode[1]
      ) {
        this.heroIndex = i;
      }
    }
    this.createEvent("OnStartEvent").bind(() => {
      this.onStart();
    });
    this.createEvent("UpdateEvent").bind(() => {
      this.onFrame();
    });
  }

  private onFrame(): void {
    if (!this.useFrameClock) return;
    this.tSim += getDeltaTime();
    this.step();
  }

  private onStart(): void {
    const root = findInScene("EigenFieldRoot");
    this.session = EigenFieldSession.instance;
    if (root) this.bench = root.getComponent(EigenFieldBenchUI.getTypeName()) as EigenFieldBenchUI;
    if (this.session) {
      this.session.addStepListener((_dtS: number, tSimS: number) => {
        this.tSim = tSimS;
        this.checkProbeChange();
        this.step();
      });
      this.session.addStateListener(() => {
        if (this.session && this.session.anchor.isCalibrated) {
          this.refreshBadge();
        }
      });
    } else {
      this.useFrameClock = true;
      print("[EigenField][Challenge] ERROR EigenFieldSession.instance is null");
    }
    this.setProp("LevitationTarget", false);
    this.setProp("AcousticBaffleNode", false);
    this.setProp("CollectorRing", false);
    this.dropletObj = findInScene("LevitationTarget");
    this.collectorObj = findInScene("CollectorRing");
    if (this.collectorObj) {
      const rmv = this.collectorObj.getComponent("Component.RenderMeshVisual") as RenderMeshVisual;
      if (rmv && rmv.mainMaterial) {
        this.collectorMat = rmv.mainMaterial.clone();
        rmv.mainMaterial = this.collectorMat;
      }
    }
    print("[EigenField][Challenge] ready heroIndex=" + this.heroIndex);
  }

  public onInstrumentSwitched(next: Instrument): void {
    if (this.active === 0) return;
    const expected: Instrument = this.active === 3 ? "CHLADNI_PLATE" : "WAVE_TANK";
    if (next === expected) return;
    if (this.session) {
      this.session.setTokenMuted("B", false);
      this.session.setBaffle(false);
    }
    this.engine.stop();
    this.active = 0;
    this.done = false;
    this.scratch.id = 0;
    this.scratch.stars = 0;
    this.scratch.done = false;
    this.scratch.timeLeftS = 0;
    this.shownSecond = -1;
    this.shownStars = -1;
    this.lockBannerShown = false;
    this.setProp("LevitationTarget", false);
    this.setProp("AcousticBaffleNode", false);
    this.setProp("CollectorRing", false);
    this.writeChallenge(0, 0, 0);
    if (this.bench) this.bench.showBanner("", 0);
    this.refreshBadge();
  }

  public startFromDeck(instrument: Instrument): void {
    if (instrument === "CHLADNI_PLATE") {
      this.begin(3);
      return;
    }
    if (this.active === 1 && !this.done) this.begin(1);
    else if (this.active === 2 && !this.done) this.begin(2);
    else if (this.active === 1 && this.done) this.begin(2);
    else this.begin(1);
  }

  public resetFromDeck(): void {
    if (this.session) this.session.setTokenMuted("B", false);
    this.engine.stop();
    this.active = 0;
    this.done = false;
    this.scratch.id = 0;
    this.scratch.stars = 0;
    this.scratch.done = false;
    this.scratch.timeLeftS = 0;
    this.shownSecond = -1;
    this.shownStars = -1;
    this.lockBannerShown = false;
    this.homeTokens();
    this.setProp("LevitationTarget", false);
    this.setProp("AcousticBaffleNode", false);
    this.setProp("CollectorRing", false);
    if (this.session) this.session.setBaffle(false);
    this.writeChallenge(0, 0, 0);
    if (this.bench) this.bench.showBanner("", 0);
    this.refreshBadge();
    print("[EigenField][Challenge] reset");
  }

  private begin(id: ChallengeId): void {
    const s = this.session;
    if (!s) {
      print("[EigenField][Challenge] ERROR session missing");
      return;
    }
    this.active = id;
    this.done = false;
    s.startChallenge(id);
    if (id === 1) {
      this.setProp("LevitationTarget", true);
      this.setProp("AcousticBaffleNode", false);
      this.setProp("CollectorRing", false);
    } else if (id === 2) {
      this.setProp("LevitationTarget", false);
      this.setProp("AcousticBaffleNode", true);
      this.setProp("CollectorRing", true);
    } else {
      s.reseedGrains();
      this.setProp("LevitationTarget", false);
      this.setProp("AcousticBaffleNode", false);
      this.setProp("CollectorRing", false);
    }
    this.engine.start(id, this.tSim);
    this.shownSecond = -1;
    this.shownStars = -1;
    this.lockBannerShown = false;
    this.step();
    print("[EigenField][Challenge] started id=" + id);
  }

  private checkProbeChange(): void {
    if (!this.session || !this.session.anchor.isCalibrated) return;
    const p = this.session.getProbeReading();
    if (p !== this.lastProbe) {
      this.lastProbe = p;
      this.refreshBadge();
    }
  }

  private step(): void {
    const s = this.session;
    if (s && this.bench) {
      const onPlate = s.anchor.isCalibrated && s.grid.instrument === "CHLADNI_PLATE";
      const snap = onPlate ? snapToDetent(s.grid.frequencyHz) : { snapped: false, modeIndex: -1, fHz: 0 };
      this.bench.updatePlateLock(onPlate, s.getLockFraction(), s.grid.dominantMode, snap.snapped);
    }
    if (this.active === 0) return;
    const metric = this.metric();
    this.updatePropVisuals(metric);
    const result = this.engine.update(metric, this.tSim);
    this.scratch.id = result.id;
    this.scratch.stars = result.stars;
    this.scratch.done = result.done;
    this.scratch.timeLeftS = result.timeLeftS;
    this.done = result.done;
    const elapsed = CHALLENGE_DURATION_S - result.timeLeftS;
    this.writeChallenge(result.id, result.stars, elapsed);
    const sec = Math.ceil(result.timeLeftS);
    if (sec !== this.shownSecond || result.stars !== this.shownStars) {
      const prevStars = this.shownStars;
      this.shownSecond = sec;
      this.shownStars = result.stars;
      this.refreshBadge();
      this.refreshBanner(result.stars, result.timeLeftS, metric);
      if (result.stars > prevStars && prevStars >= 0 && result.id !== 0) {
        print(
          "[EigenField][Challenge] stars=" +
            result.stars +
            " instant=" +
            starsFor(result.id, metric) +
            " id=" +
            result.id,
        );
      }
    }
    if (result.done && result.id === 3 && result.stars === 3 && this.bench && !this.lockBannerShown) {
      this.lockBannerShown = true;
      this.bench.showBanner("NODAL LOCK ACHIEVED ★★★", 30);
      print("[EigenField][Challenge] nodal_lock stars=3");
    }
  }

  private updatePropVisuals(metric: number): void {
    if (this.active === 1 && this.dropletObj) {
      // As R approaches 0 (pressure node), acoustic jitter calms and droplet expands slightly to signal lock.
      const stability = Math.max(0, Math.min(1, 1 - metric / 0.5));
      const jitter = (1 - stability) * 0.32 * Math.sin(this.tSim * 18.0);
      const scale = 1.0 + 0.35 * stability;
      this.dropletObj.getTransform().setLocalPosition(new vec3(jitter * 0.5, 3.0 + jitter, 0));
      this.dropletObj.getTransform().setLocalScale(new vec3(scale, scale, scale));
    } else if (this.active === 2 && this.collectorMat) {
      const score = Math.max(0, Math.min(1, (metric - 0.5) / 0.45));
      const c = mixColor(paletteColor("SOLAR_AMBER"), paletteColor("LUMINOUS_EMERALD"), score);
      try {
        this.collectorMat.mainPass.baseColor = c;
        this.collectorTinted = true;
      } catch (_err) {
        if (!this.collectorTinted) this.collectorTinted = true;
      }
    }
  }

  private metric(): number {
    const s = this.session;
    if (!s) return 0;
    const a = this.source(0);
    const b = this.source(1);
    if (this.active === 1) return levitationRatio(a, b, SCIENCE.CHALLENGES.levitationHz);
    if (this.active === 2) return doubleSlitScore(a, SCIENCE.CHALLENGES.doubleSlitHz);
    return s.getLockFraction();
  }

  private source(index: number): Source {
    const token = this.session!.tokens[index];
    return {
      x: token.positionLocalCm.x,
      z: token.positionLocalCm.z,
      strength: token.strength,
      phaseRad: token.phaseRad,
    };
  }

  private homeTokens(): void {
    if (!this.session) return;
    this.session.setTokenPosition("A", -8, 0);
    this.session.setTokenPosition("B", 8, 0);
  }

  private refreshBadge(): void {
    if (!this.bench || !this.session || !this.session.anchor.isCalibrated) return;
    const g = this.session.grid;
    const instrument = g.instrument;
    let dominant: [number, number] | undefined;
    if (instrument === "CHLADNI_PLATE") {
      const snap = snapToDetent(g.frequencyHz);
      if (snap.snapped) {
        const mode = PLATE_MODES[snap.modeIndex];
        dominant = [mode.n, mode.m];
      }
    }
    const challenge: ChallengeId | undefined =
      this.active === 1 || this.active === 2 || this.active === 3 ? this.active : undefined;
    const probe = this.session.getProbeReading();
    const text = explain({
      instrument: instrument,
      fieldMode: g.fieldMode,
      dominant: dominant,
      challenge: challenge,
      stars: challenge !== undefined ? this.scratch.stars : undefined,
      probe: probe === "STILL" || probe === "SPINNING" ? probe : undefined,
      baffle: g.baffleEnabled,
    });
    this.bench.setBadge(text);
  }

  private refreshBanner(stars: number, timeLeft: number, metric: number): void {
    if (!this.bench || this.active === 0) return;
    if (this.active === 3 && stars === 3) return;
    const title =
      this.active === 1
        ? "Challenge 1: make the centre silent"
        : this.active === 2
          ? "Challenge 2: steer the beam into the ring"
          : "Challenge 3: find the (2,3) resonance";
    const metricLabel =
      this.active === 1
        ? "R " + metric.toFixed(2)
        : this.active === 2
          ? "S " + metric.toFixed(2)
          : "Lock " + Math.round(metric * 100) + "%";
    this.bench.showBanner(
      title + "  " + this.clock(timeLeft) + "  " + metricLabel + "  " + this.glyphs(stars),
      Math.max(1.2, timeLeft),
    );
  }

  private clock(left: number): string {
    const s = Math.max(0, Math.ceil(left));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return m + ":" + (r < 10 ? "0" : "") + r;
  }

  private glyphs(stars: number): string {
    const k = stars < 0 ? 0 : stars > 3 ? 3 : stars;
    return "★★★".slice(0, k) + "☆☆☆".slice(0, 3 - k);
  }

  private writeChallenge(id: number, stars: number, elapsedS: number): void {
    if (!this.session) return;
    const c = this.session.grid.challenge;
    if (id === 1 || id === 2 || id === 3) c.id = id;
    else c.id = 0;
    if (stars === 0 || stars === 1 || stars === 2 || stars === 3) c.stars = stars;
    else c.stars = 0;
    c.elapsedS = elapsedS;
  }

  private setProp(name: string, enabled: boolean): void {
    const obj = findInScene(name);
    if (obj) obj.enabled = enabled;
  }
}
