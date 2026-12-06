import { useEffect, useRef } from "react";
import * as THREE from "three";
import { SCIENCE } from "@eigenfield/core";
import { PALETTE } from "./palette";
import { COLLECTOR_CM, PLATE_GRID, TANK_GRID, type Twin } from "./twin";

export type CameraPreset = "specs" | "top" | "grazing";

const CAMERA_PRESETS: Record<CameraPreset, { pos: [number, number, number]; target: [number, number, number] }> = {
  specs: { pos: [0, 31, 82], target: [0, 0, 0] },
  top: { pos: [0, 84, 10], target: [0, 0, 0] },
  grazing: { pos: [24, 16, 62], target: [0, 0, 0] },
};

function gridIndex(nx: number, nz: number): number[] {
  const idx: number[] = [];
  for (let z = 0; z < nz - 1; z++) {
    for (let x = 0; x < nx - 1; x++) {
      const i = z * nx + x;
      idx.push(i, i + 1, i + nx, i + 1, i + nx + 1, i + nx);
    }
  }
  return idx;
}

function vertexColoredGrid(count: number, nx: number, nz: number): THREE.Mesh {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  geo.setAttribute("color", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  geo.setIndex(gridIndex(nx, nz));
  const mesh = new THREE.Mesh(
    geo,
    new THREE.MeshBasicMaterial({
      vertexColors: true,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.92,
    }),
  );
  mesh.frustumCulled = false;
  return mesh;
}

function buildDeskWireframe(): THREE.LineSegments {
  const geo = new THREE.EdgesGeometry(new THREE.BoxGeometry(80, 1.2, 60));
  const mat = new THREE.LineBasicMaterial({ color: PALETTE.cyan, transparent: true, opacity: 0.24 });
  const wire = new THREE.LineSegments(geo, mat);
  wire.position.set(0, -0.6, 0);
  return wire;
}

function buildFieldBrackets(): THREE.LineSegments {
  const hx = SCIENCE.FIELD_REGION_CM[0] * 0.5;
  const hz = SCIENCE.FIELD_REGION_CM[1] * 0.5;
  const arm = 3.2;
  const y = 0.08;
  const pts: number[] = [];
  const corners: Array<[number, number, number, number]> = [
    [-hx, -hz, 1, 1],
    [hx, -hz, -1, 1],
    [hx, hz, -1, -1],
    [-hx, hz, 1, -1],
  ];
  for (const [cx, cz, sx, sz] of corners) {
    pts.push(cx, y, cz, cx + sx * arm, y, cz);
    pts.push(cx, y, cz, cx, y, cz + sz * arm);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
  return new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: PALETTE.emerald, transparent: true, opacity: 0.85 }));
}

function buildPuckGroup(color: number): { group: THREE.Group; setColor: (hex: number) => void } {
  const group = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color });
  const torus = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.38, 12, 28), mat);
  torus.rotation.x = Math.PI / 2;
  group.add(torus);

  // 20-tick Vernier ring
  const tickPts: number[] = [];
  for (let t = 0; t < 20; t++) {
    const ang = (2 * Math.PI * t) / 20;
    const inner = 2.02;
    const outer = t % 5 === 0 ? 2.42 : 2.22;
    tickPts.push(inner * Math.cos(ang), 0, inner * Math.sin(ang));
    tickPts.push(outer * Math.cos(ang), 0, outer * Math.sin(ang));
  }
  const tickGeo = new THREE.BufferGeometry();
  tickGeo.setAttribute("position", new THREE.Float32BufferAttribute(tickPts, 3));
  const tickMat = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.9 });
  group.add(new THREE.LineSegments(tickGeo, tickMat));

  return {
    group,
    setColor: (hex: number) => {
      mat.color.setHex(hex);
      tickMat.color.setHex(hex);
    },
  };
}

function buildPaddlewheel(): { group: THREE.Group; rotor: THREE.Group; setSpinning: (s: boolean) => void } {
  const group = new THREE.Group();
  const rotor = new THREE.Group();
  const hubMat = new THREE.MeshBasicMaterial({ color: PALETTE.white });
  const vaneMat = new THREE.MeshBasicMaterial({ color: PALETTE.cyan });
  const hub = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.14, 10, 16), hubMat);
  hub.rotation.x = Math.PI / 2;
  const b1 = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.24, 0.16), vaneMat);
  const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.24, 3.0), vaneMat);
  rotor.add(hub, b1, b2);
  group.add(rotor);
  return {
    group,
    rotor,
    setSpinning: (spinning: boolean) => {
      vaneMat.color.setHex(spinning ? PALETTE.emerald : PALETTE.cyan);
    },
  };
}

function buildBaffleGroup(): THREE.Group {
  const group = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: PALETTE.cyan, wireframe: true, transparent: true, opacity: 0.75 });
  const segments: Array<[number, number]> = [
    [-13.75, 12.5],
    [0, 9],
    [13.75, 12.5],
  ];
  for (const [cx, width] of segments) {
    const seg = new THREE.Mesh(new THREE.BoxGeometry(width, 2.2, 0.8), mat);
    seg.position.set(cx, 1.1, 0);
    group.add(seg);
  }
  return group;
}

export function Stage(props: {
  twin: Twin;
  cameraPreset?: CameraPreset;
  onUnlock: () => void;
  statusA: { current: HTMLElement | null };
  statusB: { current: HTMLElement | null };
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const presetRef = useRef<CameraPreset>(props.cameraPreset ?? "specs");
  presetRef.current = props.cameraPreset ?? "specs";

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(PALETTE.background, 1);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(26, 16 / 9, 1, 400);
    camera.position.set(0, 35, 95);
    camera.lookAt(0, 0, 0);

    const deskWire = buildDeskWireframe();
    const brackets = buildFieldBrackets();
    const plate = vertexColoredGrid(PLATE_GRID * PLATE_GRID, PLATE_GRID, PLATE_GRID);
    const tank = vertexColoredGrid(TANK_GRID.nx * TANK_GRID.nz, TANK_GRID.nx, TANK_GRID.nz);

    const grainGeo = new THREE.BufferGeometry();
    grainGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(props.twin.grainPos.length), 3));
    grainGeo.setAttribute("color", new THREE.BufferAttribute(new Float32Array(props.twin.grainCol.length), 3));
    const grains = new THREE.Points(grainGeo, new THREE.PointsMaterial({ vertexColors: true, size: 0.36 }));

    const SUBDIV = 3;
    const lineVerts = props.twin.lines.maxLines * ((props.twin.lines.steps - 1) * SUBDIV + 1) * 2;
    const lineGeo = new THREE.BufferGeometry();
    const linePos = new Float32Array(lineVerts * 3);
    const lineCol = new Float32Array(lineVerts * 3);
    lineGeo.setAttribute("position", new THREE.BufferAttribute(linePos, 3));
    lineGeo.setAttribute("color", new THREE.BufferAttribute(lineCol, 3));
    const lines = new THREE.LineSegments(lineGeo, new THREE.LineBasicMaterial({ vertexColors: true }));

    const puckA = buildPuckGroup(PALETTE.cyan);
    const puckB = buildPuckGroup(PALETTE.amber);
    const paddle = buildPaddlewheel();
    const baffleGroup = buildBaffleGroup();

    const dropletMat = new THREE.MeshBasicMaterial({ color: PALETTE.amber });
    const droplet = new THREE.Mesh(new THREE.SphereGeometry(0.65, 16, 12), dropletMat);
    droplet.position.set(0, 3.0, 0);

    const collectorMat = new THREE.MeshBasicMaterial({ color: PALETTE.amber });
    const collector = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.14, 10, 24), collectorMat);
    collector.rotation.x = Math.PI / 2;
    collector.position.set(COLLECTOR_CM[0], 0.25, COLLECTOR_CM[1]);

    scene.add(
      deskWire,
      brackets,
      plate,
      tank,
      grains,
      lines,
      puckA.group,
      puckB.group,
      paddle.group,
      baffleGroup,
      droplet,
      collector,
    );

    const raycaster = new THREE.Raycaster();
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1);
    const hit = new THREE.Vector3();
    const ndc = new THREE.Vector2();

    const resize = () => {
      const parent = canvas.parentElement;
      const w = Math.max(320, Math.round(parent ? parent.clientWidth : canvas.clientWidth || 960));
      const h = Math.max(360, Math.round(parent && parent.clientHeight > 300 ? parent.clientHeight : (w * 9) / 16));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
    if (ro && canvas.parentElement) ro.observe(canvas.parentElement);

    const toBench = (ev: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      ndc.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      ndc.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(ndc, camera);
      const ok = raycaster.ray.intersectPlane(plane, hit);
      return ok ? { x: hit.x, z: hit.z } : null;
    };

    const down = (ev: PointerEvent) => {
      props.onUnlock();
      try {
        canvas.setPointerCapture(ev.pointerId);
      } catch (_err) {
        // Synthetic Playwright events may not carry an active pointerId.
      }
      const p = toBench(ev);
      if (p && props.twin.calibrated) props.twin.pointerDown(p.x, p.z);
    };
    const move = (ev: PointerEvent) => {
      const p = toBench(ev);
      if (p) props.twin.pointerMove(p.x, p.z);
    };
    const up = (ev: PointerEvent) => {
      try {
        if (canvas.hasPointerCapture(ev.pointerId)) canvas.releasePointerCapture(ev.pointerId);
      } catch (_err) {
        // Ignore synthetic pointer release.
      }
      props.twin.pointerUp();
    };
    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("resize", resize);

    let raf = 0;
    let acc = 0;
    let last = performance.now();
    const tmp = new THREE.Vector3();
    const camGoal = new THREE.Vector3(0, 35, 95);
    const lookGoal = new THREE.Vector3(0, 0, 0);

    const loop = (now: number) => {
      const wall = Math.min(0.1, (now - last) / 1000);
      last = now;
      acc += wall;
      let n = 0;
      while (acc >= 1 / 60 && n < 3) {
        props.twin.step();
        acc -= 1 / 60;
        n++;
      }

      const preset = CAMERA_PRESETS[presetRef.current];
      camGoal.set(preset.pos[0], preset.pos[1], preset.pos[2]);
      lookGoal.set(preset.target[0], preset.target[1], preset.target[2]);
      const lerpAlpha = props.twin.reducedMotion ? 1 : 1 - Math.exp(-wall * 8);
      camera.position.lerp(camGoal, lerpAlpha);
      camera.lookAt(lookGoal);

      const twin = props.twin;
      const view = twin.view();
      const previewAlpha = view.calibrated ? 1.0 : 0.36;
      deskWire.visible = true;
      (deskWire.material as THREE.LineBasicMaterial).opacity = view.calibrated ? 0.24 : 0.34;
      brackets.visible = true;
      (brackets.material as THREE.LineBasicMaterial).opacity = view.calibrated ? 0.85 : 0.42;
      plate.visible = view.calibrated && view.instrument === "CHLADNI_PLATE";
      tank.visible = view.calibrated && view.instrument === "WAVE_TANK";
      grains.visible = plate.visible;
      lines.visible = !view.calibrated || view.instrument === "FIELD_LINES";
      (lines.material as THREE.LineBasicMaterial).transparent = true;
      (lines.material as THREE.LineBasicMaterial).opacity = previewAlpha;
      puckA.group.visible = !view.calibrated || view.instrument !== "CHLADNI_PLATE";
      puckB.group.visible = !view.calibrated || view.instrument !== "CHLADNI_PLATE";
      paddle.group.visible = !view.calibrated || view.instrument === "FIELD_LINES";
      baffleGroup.visible = view.calibrated && view.baffle;
      droplet.visible = view.calibrated && view.challengeId === 1;
      collector.visible = view.calibrated && view.challengeId === 2;

      if (plate.visible) {
        (plate.geometry.attributes.position.array as Float32Array).set(twin.platePos);
        (plate.geometry.attributes.color.array as Float32Array).set(twin.plateCol);
        plate.geometry.attributes.position.needsUpdate = true;
        plate.geometry.attributes.color.needsUpdate = true;

        (grains.geometry.attributes.position.array as Float32Array).set(twin.grainPos);
        (grains.geometry.attributes.color.array as Float32Array).set(twin.grainCol);
        grains.geometry.attributes.position.needsUpdate = true;
        grains.geometry.attributes.color.needsUpdate = true;
      }
      if (tank.visible) {
        (tank.geometry.attributes.position.array as Float32Array).set(twin.tankPos);
        (tank.geometry.attributes.color.array as Float32Array).set(twin.tankCol);
        tank.geometry.attributes.position.needsUpdate = true;
        tank.geometry.attributes.color.needsUpdate = true;
      }
      if (lines.visible) {
        const buf = twin.lines;
        const isE = view.fieldMode === "E";
        const phaseShift = twin.tSimS * 1.15;
        let w = 0;
        const catmull = (p0: number, p1: number, p2: number, p3: number, t: number) => {
          const t2 = t * t;
          const t3 = t2 * t;
          return (
            0.5 *
            (2 * p1 +
              (-p0 + p2) * t +
              (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
              (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
          );
        };
        const writeSegColor = (u: number, lineIdx: number, offset: number) => {
          const linePhase = (lineIdx * 0.19) % 1.0;
          const endFade = Math.sin(Math.PI * (0.06 + 0.88 * u));
          const wave = 0.5 + 0.5 * Math.sin(2 * Math.PI * (u * 1.75 - phaseShift + linePhase));
          const packet = twin.reducedMotion ? 0.75 : 0.42 + 0.58 * wave * wave * wave;
          const lum = endFade * packet;
          const s = u * u * (3 - 2 * u);
          if (isE) {
            lineCol[offset] = lum * s;
            lineCol[offset + 1] = lum * (0.941 + (0.667 - 0.941) * s + 0.08 * Math.sin(Math.PI * s));
            lineCol[offset + 2] = lum * (1 - s);
          } else {
            lineCol[offset] = lum * 0.04 * (1 - s);
            lineCol[offset + 1] = lum * (1.0 - 0.06 * s);
            lineCol[offset + 2] = lum * (0.533 + 0.34 * s);
          }
        };

        for (let i = 0; i < buf.maxLines; i++) {
          const count = buf.counts[i];
          if (count < 2) continue;
          const base = i * buf.steps * 2;
          const segTotal = (count - 1) * SUBDIV;
          for (let s = 0; s < count - 1; s++) {
            const i0 = Math.max(0, s - 1);
            const i1 = s;
            const i2 = s + 1;
            const i3 = Math.min(count - 1, s + 2);
            const x0 = buf.points[base + i0 * 2];
            const z0 = buf.points[base + i0 * 2 + 1];
            const x1 = buf.points[base + i1 * 2];
            const z1 = buf.points[base + i1 * 2 + 1];
            const x2 = buf.points[base + i2 * 2];
            const z2 = buf.points[base + i2 * 2 + 1];
            const x3 = buf.points[base + i3 * 2];
            const z3 = buf.points[base + i3 * 2 + 1];
            for (let sub = 0; sub < SUBDIV && w + 6 <= linePos.length; sub++) {
              const tA = sub / SUBDIV;
              const tB = (sub + 1) / SUBDIV;
              const u0 = (s * SUBDIV + sub) / segTotal;
              const u1 = (s * SUBDIV + sub + 1) / segTotal;
              linePos[w] = catmull(x0, x1, x2, x3, tA);
              linePos[w + 1] = 0.4;
              linePos[w + 2] = catmull(z0, z1, z2, z3, tA);
              linePos[w + 3] = catmull(x0, x1, x2, x3, tB);
              linePos[w + 4] = 0.4;
              linePos[w + 5] = catmull(z0, z1, z2, z3, tB);
              writeSegColor(u0, i, w);
              writeSegColor(u1, i, w + 3);
              w += 6;
            }
          }
        }
        for (let i = w; i < linePos.length; i++) {
          linePos[i] = 0;
          lineCol[i] = 0;
        }
        lineGeo.attributes.position.needsUpdate = true;
        lineGeo.attributes.color.needsUpdate = true;
        lineGeo.setDrawRange(0, w / 3);
      }

      puckA.setColor(view.aColor);
      puckB.setColor(view.bColor);
      puckA.group.position.set(view.a.x + twin.visualOffset.A.x, 1, view.a.z + twin.visualOffset.A.z);
      puckB.group.position.set(view.b.x + twin.visualOffset.B.x, 1, view.b.z + twin.visualOffset.B.z);
      const scaleA = twin.grab === "A" ? 1.07 : 1.0;
      const scaleB = twin.grab === "B" ? 1.07 : 1.0;
      puckA.group.scale.set(scaleA, scaleA, scaleA);
      puckB.group.scale.set(scaleB, scaleB, scaleB);

      paddle.group.position.set(view.probe.x, 1.5, view.probe.z);
      paddle.rotor.rotation.y = view.probe.angleRad;
      paddle.setSpinning(view.probe.spinning);

      if (droplet.visible) {
        const stability = Math.max(0, Math.min(1, 1 - view.metricValue / 0.5));
        const jitter = twin.reducedMotion ? 0 : (1 - stability) * 0.25 * Math.sin(twin.tSimS * 18);
        droplet.position.set(jitter * 0.5, 3.0 + jitter, 0);
        const s = 1 + 0.35 * stability;
        droplet.scale.set(s, s, s);
        dropletMat.color.setHex(view.metricValue <= 0.1 ? PALETTE.emerald : PALETTE.amber);
      }
      if (collector.visible) {
        collectorMat.color.setHex(view.metricValue >= 0.95 ? PALETTE.emerald : PALETTE.amber);
      }

      const paint = (el: HTMLElement | null, token: { x: number; z: number }) => {
        if (!el) return;
        tmp.set(token.x, 1, token.z).project(camera);
        const cw = canvas.clientWidth || 960;
        const ch = canvas.clientHeight || Math.round((cw * 9) / 16);
        const sx = (tmp.x * 0.5 + 0.5) * cw;
        const sy = (-tmp.y * 0.5 + 0.5) * ch;
        el.dataset.x = token.x.toFixed(2);
        el.dataset.z = token.z.toFixed(2);
        el.dataset.sx = sx.toFixed(1);
        el.dataset.sy = sy.toFixed(1);
      };
      paint(props.statusA.current, view.a);
      paint(props.statusB.current, view.b);

      renderer.render(scene, camera);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      if (ro) ro.disconnect();
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("resize", resize);
      lineGeo.dispose();
      grainGeo.dispose();
      plate.geometry.dispose();
      tank.geometry.dispose();
      deskWire.geometry.dispose();
      brackets.geometry.dispose();
      baffleGroup.clear();
      droplet.geometry.dispose();
      collector.geometry.dispose();
      renderer.dispose();
    };
  }, [props.twin]);

  return <canvas ref={canvasRef} data-testid="canvas" aria-label="Bench at centimetre scale" />;
}
