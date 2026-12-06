import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

if (typeof globalThis.ResizeObserver === "undefined") {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}

vi.mock("./Stage", () => ({
  Stage: () => <canvas data-testid="canvas" aria-label="Bench at centimetre scale" />,
}));

import { App } from "./App";

describe("App chrome", () => {
  it("shows the browser-twin banner and the frame toggle", () => {
    render(<App />);
    expect(screen.getByTestId("twin-banner").textContent).toBe(
      "Browser twin - physics identical, not the SPECS experience",
    );
    expect(screen.getByTestId("waveguide-toggle")).toBeTruthy();
    expect(screen.queryByTestId("waveguide-frame")).toBeNull();
  });
});
