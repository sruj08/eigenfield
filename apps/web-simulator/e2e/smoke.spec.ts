import { expect, test } from "@playwright/test";

test("load, drag, sweep to 494.5 Hz, three stars", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByTestId("twin-banner")).toHaveText(
    "Browser twin - physics identical, not the SPECS experience",
  );
  await page.getByTestId("calibrate").click();
  const canvas = page.getByTestId("canvas");
  await expect(canvas).toBeVisible();
  const token = page.getByTestId("token-a");
  await expect.poll(async () => token.getAttribute("data-sx")).not.toBeNull();
  const box = await canvas.boundingBox();
  if (!box) throw new Error("canvas has no box");
  const startX = Number(await token.getAttribute("data-x"));
  const sx = Number(await token.getAttribute("data-sx"));
  const sy = Number(await token.getAttribute("data-sy"));
  await page.mouse.move(box.x + sx, box.y + sy);
  await page.mouse.down();
  await page.mouse.move(box.x + sx + 70, box.y + sy, { steps: 8 });
  await page.mouse.up();
  await expect.poll(async () => Number(await token.getAttribute("data-x"))).toBeGreaterThan(startX + 0.4);
  await page.getByTestId("instrument-chladni").click();
  const slider = page.getByTestId("frequency");
  await slider.fill("494.5");
  await slider.dispatchEvent("pointerup");
  await expect(page.getByTestId("frequency-readout")).toContainText("494.5");
  await page.getByTestId("challenge-3").click();
  await page.getByTestId("start-challenge").click();
  await expect(page.getByTestId("explainer")).toContainText("★★★", { timeout: 15_000 });
});
