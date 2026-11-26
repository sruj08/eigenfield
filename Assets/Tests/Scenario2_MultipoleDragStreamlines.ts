// Assets/Tests/Scenario2_MultipoleDragStreamlines.ts
import { Scenario } from "Leaf.lspkg/Scenarios/scenario/Scenario";
import { expect } from "Leaf.lspkg/Utils/common/Expect";
import { sleep } from "Leaf.lspkg/Utils/common/Utils";
import { DefaultLeafInteractor } from "Leaf.lspkg/Interactors/interactor/DefaultLeafInteractor";
import { SCIENCE } from "../Scripts/core/constants";
import { createStreamlineBuffers, probeCurlDiv, traceStreamlines } from "../Scripts/core/fields";
import { EigenFieldSolver } from "../Scripts/EigenFieldSolver";
import {
  componentOn,
  enabledInteractable,
  report,
  requireSceneObject,
  session,
  sourcesOf,
  xzOf,
} from "./EigenFieldLeafHelpers";

@component
export class Scenario2_MultipoleDragStreamlines extends Scenario {
  async run(): Promise<void> {
    const name = "Scenario2_MultipoleDragStreamlines";
    let moved = -1;
    try {
      const s = session();
      s.resetField();
      s.setInstrument("FIELD_LINES");
      await sleep(100);
      const startX = xzOf(s.tokens[0].positionLocalCm as vec3)[0];
      const interactor = new DefaultLeafInteractor();
      const puck = enabledInteractable("MultipoleToken_A");
      for (let attempt = 0; attempt < 3 && moved < 9; attempt++) {
        const step = moved < 0 ? 10 : 10 - moved;
        await interactor.drag(puck, new vec3(step, 0, 0), 500);
        await sleep(100);
        moved = xzOf(s.tokens[0].positionLocalCm as vec3)[0] - startX;
      }
      expect(moved).toBeGreaterThan(8.999);

      await interactor.drag(puck, new vec3(20, 0, 0), 500);
      await sleep(100);
      const a = xzOf(s.tokens[0].positionLocalCm as vec3);
      const b = xzOf(s.tokens[1].positionLocalCm as vec3);
      const separation = Math.hypot(a[0] - b[0], a[1] - b[1]);
      expect(separation).toBeGreaterThan(SCIENCE.HARD_SPHERE_CM - 0.001);

      const sources = sourcesOf(s);
      let lineCount = -1;
      let absCurl = 1;
      const hostNames = ["FieldMeshContainer", "EigenFieldRoot"];
      let solver: EigenFieldSolver | null = null;
      try {
        solver = componentOn<EigenFieldSolver>(EigenFieldSolver.getTypeName(), hostNames);
      } catch (_missing) {
        solver = null;
      }
      const api = solver as unknown as {
        updateMultipoleNodes?: (nodes: unknown, mode: string) => { streamlineCount: number; curlAtProbe: number };
      };
      if (api && typeof api.updateMultipoleNodes === "function") {
        const result = api.updateMultipoleNodes(s.tokens, "E");
        lineCount = result.streamlineCount;
        absCurl = Math.abs(result.curlAtProbe);
      } else {
        const buf = createStreamlineBuffers();
        lineCount = traceStreamlines("E", sources, buf);
        absCurl = Math.abs(probeCurlDiv("E", 1, 1, sources).curl);
      }
      expect(lineCount).toBe(SCIENCE.STREAMLINES.maxLines);
      expect(absCurl).toBeLessThan(1e-6);
      const meshX = requireSceneObject("MultipoleToken_A").getTransform().getLocalPosition().x;
      expect(Math.abs(meshX - a[0])).toBeLessThan(0.05);
      report(name, true, moved);
    } catch (err) {
      report(name, false, moved);
      throw err;
    }
  }
}
