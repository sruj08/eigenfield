import { useEffect, useMemo, useRef, useState } from "react";
import { Button, Separator } from "@heroui/react";
import {
  ArrowUpRight,
  Crosshair,
  Disc,
  Magnet,
  Play,
  RefreshCw,
  RotateCcw,
  Scan,
  Waves,
} from "lucide-react";
import { PLATE_MODES, SCIENCE, type ChallengeId, type Instrument } from "@eigenfield/core";
import { PlateAudio } from "./audio";
import { Stage, type CameraPreset } from "./Stage";
import { Twin } from "./twin";

const BANNER = "Browser twin - physics identical, not the SPECS experience";

const CHALLENGES: ReadonlyArray<{ id: ChallengeId; title: string; target: string }> = [
  { id: 1, title: "Acoustic Levitation", target: "R ≤ 0.10" },
  { id: 2, title: "Double-Slit Steer", target: "S ≥ 0.95" },
  { id: 3, title: "Chladni (2,3) Lock", target: "Lock ≥ 92%" },
];

const QUICK_MODES: ReadonlyArray<{ n: number; m: number; label: string }> = [
  { n: 1, m: 2, label: "(1,2) 190" },
  { n: 2, m: 3, label: "(2,3) 494.5" },
  { n: 1, m: 5, label: "(1,5) 989" },
];

function logPositionPct(fHz: number): number {
  const lo = SCIENCE.PLATE_HZ[0];
  const hi = SCIENCE.PLATE_HZ[1];
  const clamped = Math.min(hi, Math.max(lo, fHz));
  return (Math.log(clamped / lo) / Math.log(hi / lo)) * 100;
}

export function App() {
  const twin = useMemo(() => new Twin(), []);
  const audio = useMemo(() => new PlateAudio(), []);
  const [rev, setRev] = useState(0);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>("specs");

  const explainerRef = useRef<HTMLParagraphElement>(null);
  const freqRef = useRef<HTMLSpanElement>(null);
  const starsRef = useRef<HTMLSpanElement>(null);
  const timerRef = useRef<HTMLSpanElement>(null);
  const baffleRef = useRef<HTMLSpanElement>(null);
  const faultRef = useRef<HTMLSpanElement>(null);
  const m1LabelRef = useRef<HTMLSpanElement>(null);
  const m1ValRef = useRef<HTMLSpanElement>(null);
  const m2LabelRef = useRef<HTMLSpanElement>(null);
  const m2ValRef = useRef<HTMLSpanElement>(null);
  const m3LabelRef = useRef<HTMLSpanElement>(null);
  const m3ValRef = useRef<HTMLSpanElement>(null);
  const fovRef = useRef<HTMLDivElement>(null);
  const statusA = useRef<HTMLElement>(null);
  const statusB = useRef<HTMLElement>(null);
  const sliderRef = useRef<HTMLInputElement>(null);

  const bump = () => setRev((n) => n + 1);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => {
      twin.reducedMotion = media.matches;
    };
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [twin]);

  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const view = twin.view();
      if (explainerRef.current) explainerRef.current.textContent = view.explainer;
      if (freqRef.current) {
        freqRef.current.textContent = `${view.frequencyHz.toFixed(1)} Hz ${view.modeLabel}${view.snapped ? " detent" : ""}`;
      }
      if (starsRef.current) starsRef.current.textContent = `stars ${view.stars}`;
      if (timerRef.current) {
        timerRef.current.textContent = view.challengeId !== 0 ? `${Math.ceil(view.timeLeftS)} s` : "Idle";
      }
      if (baffleRef.current) baffleRef.current.hidden = !view.baffle;
      if (faultRef.current) faultRef.current.hidden = !view.fault;

      if (m1LabelRef.current && m1ValRef.current && m2LabelRef.current && m2ValRef.current && m3LabelRef.current && m3ValRef.current) {
        if (view.instrument === "FIELD_LINES") {
          const c = Math.abs(view.curl) < 1e-5 ? 0 : view.curl;
          const d = Math.abs(view.div) < 1e-5 ? 0 : view.div;
          m1LabelRef.current.textContent = view.fieldMode === "E" ? "Curl (∇×E)" : "Curl (∇×B)";
          m1ValRef.current.textContent = c.toFixed(3);
          m2LabelRef.current.textContent = view.fieldMode === "E" ? "Divergence (∇·E)" : "Divergence (∇·B)";
          m2ValRef.current.textContent = d.toFixed(3);
          m3LabelRef.current.textContent = view.fieldMode === "E" ? "Potential (V)" : "Vector potential (Ay)";
          m3ValRef.current.textContent = view.probe.potential.toFixed(2);
        } else if (view.instrument === "WAVE_TANK") {
          m1LabelRef.current.textContent = "Wavelength (λ)";
          m1ValRef.current.textContent = `${view.wavelengthCm.toFixed(1)} cm`;
          m2LabelRef.current.textContent = "Speed in air";
          m2ValRef.current.textContent = "343 m/s";
          m3LabelRef.current.textContent = view.challengeId === 1 ? "Node ratio (R)" : view.challengeId === 2 ? "Beam score (S)" : "Strobe rate";
          m3ValRef.current.textContent =
            view.challengeId === 1 || view.challengeId === 2 ? view.metricValue.toFixed(2) : "0.75 Hz";
        } else {
          m1LabelRef.current.textContent = "Nodal lock";
          m1ValRef.current.textContent = `${Math.round(view.lockFraction * 100)}%`;
          m2LabelRef.current.textContent = "Chladni index";
          m2ValRef.current.textContent = view.chladniLawN2M2 !== null ? `n²+m² = ${view.chladniLawN2M2}` : "Off resonance";
          m3LabelRef.current.textContent = "Bandwidth (Q=60)";
          m3ValRef.current.textContent = view.bandwidthHz !== null ? `${view.bandwidthHz.toFixed(1)} Hz` : "-";
        }
      }

      if (fovRef.current) {
        fovRef.current.hidden = !view.outOfView.out;
        if (view.outOfView.out) {
          fovRef.current.textContent = `Puck ${view.outOfView.token} outside 32° × 26° envelope (${view.outOfView.h.toFixed(1)}°, ${view.outOfView.v.toFixed(1)}°)`;
        }
      }

      if (sliderRef.current && document.activeElement !== sliderRef.current) {
        sliderRef.current.value = String(view.frequencyHz);
      }

      audio.apply(twin.amps, view.calibrated && view.instrument === "CHLADNI_PLATE");
      audio.chordOnce(view.challengeId === 3 && view.stars === 3);
      const tickKind = twin.consumeTick();
      if (tickKind) audio.tick(tickKind);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [audio, twin]);

  const view = twin.view();
  const showSlider = view.instrument !== "FIELD_LINES";
  const band = view.instrument === "WAVE_TANK" ? SCIENCE.TANK_HZ : SCIENCE.PLATE_HZ;

  const pick = (instrument: Instrument) => {
    audio.unlock();
    twin.calibrate();
    twin.setInstrument(instrument);
    bump();
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand-group">
          <img className="brand-mark" src="./favicon.svg" alt="EigenField emblem" width={24} height={24} />
          <span className="brand-title">EigenField</span>
          <Separator orientation="vertical" className="topbar-sep" />
          <p className="twin-note" data-testid="twin-banner">{BANNER}</p>
        </div>

        <div className="cam-seg" role="group" aria-label="Camera perspective">
          <button
            type="button"
            className="cam-seg-btn"
            aria-pressed={cameraPreset === "specs"}
            onClick={() => setCameraPreset("specs")}
          >
            SPECS −20.2°
          </button>
          <button
            type="button"
            className="cam-seg-btn"
            aria-pressed={cameraPreset === "top"}
            onClick={() => setCameraPreset("top")}
          >
            Top-down
          </button>
          <button
            type="button"
            className="cam-seg-btn"
            aria-pressed={cameraPreset === "grazing"}
            onClick={() => setCameraPreset("grazing")}
          >
            Grazing
          </button>
        </div>

        <nav className="topbar-right" aria-label="Viewport tools">
          <button
            type="button"
            className="hero-quiet-btn"
            data-testid="waveguide-toggle"
            aria-pressed={view.frameOn}
            onClick={() => {
              twin.toggleFrame();
              bump();
            }}
          >
            <Scan size={14} strokeWidth={1.6} aria-hidden="true" />
            <span>32° × 26° frame</span>
          </button>

          <a
            className="topbar-link"
            data-testid="youtube-link"
            href="https://youtu.be/xhyJdj_c_ME"
            target="_blank"
            rel="noreferrer"
            title="Watch 2:47 Launch & Lens Studio Demo on YouTube"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <rect x="2" y="4.5" width="20" height="15" rx="4.2" fill="#FF3355" />
              <path d="M10 9.2L15.6 12L10 14.8V9.2Z" fill="#FFFFFF" />
            </svg>
            <span>Demo</span>
            <ArrowUpRight size={13} strokeWidth={1.6} aria-hidden="true" />
          </a>

          <a className="topbar-link" href="https://github.com/sruj08/eigenfield" target="_blank" rel="noreferrer">
            <span>GitHub</span>
            <ArrowUpRight size={13} strokeWidth={1.6} aria-hidden="true" />
          </a>
        </nav>
      </header>

      <main className="workbench" data-rev={rev}>
        <section className="stage-pane" aria-label="Interactive physics bench">
          <Stage twin={twin} cameraPreset={cameraPreset} statusA={statusA} statusB={statusB} onUnlock={() => audio.unlock()} />

          {view.frameOn ? <div className="fov-frame" data-testid="waveguide-frame" /> : null}
          <div ref={fovRef} className="fov-warning" hidden />

          {!view.calibrated ? (
            <div className="standin-card">
              <div className="standin-copy">
                <h1 className="empty-title">A physics bench for your desk</h1>
                <p className="empty-sub">Preview Mode: tap Calibrate Tabletop (Stand-In) to lock the 80 × 60 cm optical bench at 1.0 m and manipulate live fields, waves, and Chladni grains.</p>
              </div>
              <Button
                size="sm"
                variant="primary"
                className="hero-btn-primary standin-cta"
                onPress={() => {
                  audio.unlock();
                  twin.calibrate();
                  bump();
                }}
              >
                <Crosshair size={15} strokeWidth={1.6} aria-hidden="true" />
                Calibrate Tabletop
              </Button>
            </div>
          ) : null}

          <div className="stage-hud" hidden={!view.calibrated}>
            <p className="stage-explainer" ref={explainerRef} data-testid="explainer">{view.explainer}</p>
            <div className="stage-meta">
              <span className="meta-mono" ref={freqRef} data-testid="frequency-readout">{view.frequencyHz.toFixed(1)} Hz</span>
              <span className="meta-note" ref={baffleRef} hidden={!view.baffle}>Baffle reflections ignored</span>
              <span className="meta-fault" ref={faultRef} hidden={!view.fault}>Contact clamp 4.0 cm</span>
            </div>
          </div>
        </section>

        <aside className="rail" aria-label="Instrument controls">
          <div className="rail-section">
            <Button
              fullWidth
              size="sm"
              variant={view.calibrated ? "secondary" : "primary"}
              className={view.calibrated ? "hero-btn-secondary" : "hero-btn-primary"}
              data-testid="calibrate"
              onPress={() => {
                audio.unlock();
                twin.calibrate();
                bump();
              }}
            >
              <Crosshair size={15} strokeWidth={1.6} aria-hidden="true" />
              Calibrate Tabletop (Stand-In)
            </Button>
          </div>

          <div className="rail-section">
            <div className="section-head">
              <span className="section-label">Instrument</span>
            </div>
            <div className="seg-control seg-full" role="group" aria-label="Physics instrument">
              <Button
                size="sm"
                variant="ghost"
                className="seg-item"
                data-testid="instrument-field"
                aria-pressed={view.instrument === "FIELD_LINES"}
                onPress={() => pick("FIELD_LINES")}
              >
                <Magnet size={14} strokeWidth={1.6} aria-hidden="true" />
                Field
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="seg-item"
                data-testid="instrument-tank"
                aria-pressed={view.instrument === "WAVE_TANK"}
                onPress={() => pick("WAVE_TANK")}
              >
                <Waves size={14} strokeWidth={1.6} aria-hidden="true" />
                Tank
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="seg-item"
                data-testid="instrument-chladni"
                aria-pressed={view.instrument === "CHLADNI_PLATE"}
                onPress={() => pick("CHLADNI_PLATE")}
              >
                <Disc size={14} strokeWidth={1.6} aria-hidden="true" />
                Plate
              </Button>
            </div>

            {view.instrument === "FIELD_LINES" ? (
              <div className="seg-control seg-full" role="group" aria-label="Field mode">
                <Button
                  size="sm"
                  variant="ghost"
                  className="seg-item"
                  data-testid="field-e"
                  aria-pressed={view.fieldMode === "E"}
                  onPress={() => { twin.setFieldMode("E"); bump(); }}
                >
                  Field E (charges)
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="seg-item"
                  data-testid="field-b"
                  aria-pressed={view.fieldMode === "B"}
                  onPress={() => { twin.setFieldMode("B"); bump(); }}
                >
                  Field B (currents)
                </Button>
              </div>
            ) : null}
          </div>

          {showSlider ? (
            <div className="rail-section">
              <div className="section-head">
                <span className="section-label">
                  {view.instrument === "CHLADNI_PLATE" ? "Plate drive" : "Acoustic drive"}
                </span>
                <span className="section-meta">
                  {view.instrument === "CHLADNI_PLATE" ? "100 to 2,000 Hz" : "1,000 to 8,000 Hz"}
                </span>
              </div>
              <input
                ref={sliderRef}
                className="hairline-slider"
                data-testid="frequency"
                type="range"
                min={band[0]}
                max={band[1]}
                step={0.1}
                defaultValue={view.frequencyHz}
                aria-label="Drive frequency in hertz"
                onInput={(ev) => twin.setFrequency(Number(ev.currentTarget.value), false)}
                onChange={(ev) => twin.setFrequency(Number(ev.currentTarget.value), false)}
                onPointerUp={(ev) => twin.setFrequency(Number(ev.currentTarget.value), true)}
              />

              {view.instrument === "CHLADNI_PLATE" ? (
                <>
                  <div className="resonance-ruler" role="group" aria-label="14 plate eigenfrequencies">
                    {PLATE_MODES.map((m, idx) => {
                      const leftPct = logPositionPct(m.fHz);
                      const isHero = m.n === 2 && m.m === 3;
                      const isActive = view.modeIndex === idx && view.snapped;
                      return (
                        <button
                          key={`${m.n}-${m.m}`}
                          type="button"
                          className={`ruler-tick${isHero ? " hero-tick" : ""}${isActive ? " active-tick" : ""}`}
                          style={{ left: `${leftPct.toFixed(2)}%` }}
                          title={`Mode (${m.n},${m.m}): ${m.fHz.toFixed(1)} Hz`}
                          aria-label={`Jump to mode (${m.n},${m.m}) at ${m.fHz.toFixed(1)} Hz`}
                          onClick={() => {
                            audio.unlock();
                            twin.calibrate();
                            twin.setFrequency(m.fHz, true);
                            bump();
                          }}
                        />
                      );
                    })}
                  </div>
                  <div className="quick-modes">
                    {QUICK_MODES.map((q) => {
                      const md = PLATE_MODES.find((p) => p.n === q.n && p.m === q.m);
                      if (!md) return null;
                      const active = view.snapped && Math.abs(view.frequencyHz - md.fHz) < 0.5;
                      return (
                        <Button
                          key={q.label}
                          size="sm"
                          variant="secondary"
                          className="quick-mode-btn"
                          aria-pressed={active}
                          onPress={() => {
                            audio.unlock();
                            twin.calibrate();
                            twin.setFrequency(md.fHz, true);
                            bump();
                          }}
                        >
                          {q.label}
                        </Button>
                      );
                    })}
                  </div>
                </>
              ) : null}
            </div>
          ) : null}

          <div className="rail-section">
            <div className="section-head">
              <span className="section-label">Readout</span>
              <span className="section-meta">60 Hz deterministic</span>
            </div>
            <dl className="metric-list">
              <div className="metric-row">
                <dt><span ref={m1LabelRef}>Curl (∇×E)</span></dt>
                <dd><span ref={m1ValRef}>0.000</span></dd>
              </div>
              <div className="metric-row">
                <dt><span ref={m2LabelRef}>Divergence (∇·E)</span></dt>
                <dd><span ref={m2ValRef}>0.000</span></dd>
              </div>
              <div className="metric-row">
                <dt><span ref={m3LabelRef}>Potential (V)</span></dt>
                <dd><span ref={m3ValRef}>0.00</span></dd>
              </div>
            </dl>
          </div>

          <div className="rail-section">
            <div className="action-row">
              <Button size="sm" variant="secondary" className="hero-btn-compact" data-testid="sweep" aria-pressed={view.sweepOn} onPress={() => { twin.toggleSweep(); bump(); }}>
                <Play size={13} strokeWidth={1.6} aria-hidden="true" />
                Sweep
              </Button>
              <Button size="sm" variant="secondary" className="hero-btn-compact" data-testid="flip" onPress={() => { twin.flipPolarity(); bump(); }}>
                <RefreshCw size={13} strokeWidth={1.6} aria-hidden="true" />
                Flip
              </Button>
              <Button size="sm" variant="secondary" className="hero-btn-compact" data-testid="reset" onPress={() => { audio.resetChord(); twin.resetField(); bump(); }}>
                <RotateCcw size={13} strokeWidth={1.6} aria-hidden="true" />
                Reset
              </Button>
            </div>
          </div>

          <div className="rail-section">
            <div className="section-head">
              <span className="section-label">Guided challenge</span>
              <span className="section-meta">
                <span ref={starsRef} data-testid="stars">stars {view.stars}</span>
                {" / "}
                <span ref={timerRef}>Idle</span>
              </span>
            </div>
            <div className="challenge-list" role="group" aria-label="Select challenge">
              {CHALLENGES.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className="challenge-row-btn"
                  data-testid={`challenge-${c.id}`}
                  aria-pressed={twin.selectedChallenge === c.id}
                  onClick={() => {
                    twin.selectedChallenge = c.id;
                    bump();
                  }}
                >
                  <span>{c.title}</span>
                  <span className="challenge-target">{c.target}</span>
                </button>
              ))}
            </div>
            <Button
              fullWidth
              size="sm"
              variant={view.calibrated ? "primary" : "secondary"}
              className={view.calibrated ? "hero-btn-primary start-gap" : "hero-btn-secondary start-gap"}
              data-testid="start-challenge"
              onPress={() => {
                audio.unlock();
                twin.startChallenge();
                bump();
              }}
            >
              Start Challenge
            </Button>
          </div>

          <div className="rail-foot">
            <span>Strobe view (0.75 Hz)</span>
            <span>Model plate (&gt;10% real drift)</span>
          </div>
        </aside>
      </main>

      <span ref={statusA} data-testid="token-a" hidden />
      <span ref={statusB} data-testid="token-b" hidden />

      <section className="spec-band" aria-label="Engineering specification">
        <div className="spec-inner">
          <div className="spec-col">
            <h2>Shared TypeScript Physics Core</h2>
            <p>
              This browser workbench executes the exact zero-dependency <code>@eigenfield/core</code> library compiled into the Snap SPECS Lens Studio project: 32 RK4 field lines, 343 m/s Helmholtz acoustics, and 600 Langevin grains on a 240 mm aluminium plate (Tuan et al. 2015).
            </p>
          </div>
          <div className="spec-col">
            <h2>Verification Ledger</h2>
            <dl className="metric-list">
              <div className="metric-row">
                <dt>Science ledger assertions</dt>
                <dd>0 failed</dd>
              </div>
              <div className="metric-row">
                <dt>Core physics &amp; identity tests</dt>
                <dd>80 / 80 Vitest</dd>
              </div>
              <div className="metric-row">
                <dt>Snap LEAF 4.0 integration</dt>
                <dd>5 / 5 passed</dd>
              </div>
              <div className="metric-row">
                <dt>Privacy boundary (ADR-0005)</dt>
                <dd>On-device only</dd>
              </div>
            </dl>
          </div>
        </div>
      </section>
    </div>
  );
}
