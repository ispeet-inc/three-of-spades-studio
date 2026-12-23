import { describe, expect, it } from "vitest";
import { zoomedOutWidth } from "./phoneZoom";

describe("zoomedOutWidth", () => {
  it.each([
    ["phone upright", 393, 660],
    ["phone sideways", 750, 342],
    ["small phone sideways", 568, 232],
  ])("gives a %s room for the board", (_, width, height) => {
    const zoomed = zoomedOutWidth(width, height) as number;

    expect(zoomed).toBeGreaterThanOrEqual(780);
    expect((zoomed * height) / width).toBeGreaterThanOrEqual(680);
  });

  it("leaves a page alone that is big enough", () => {
    expect(zoomedOutWidth(1180, 750)).toBeNull();
    expect(zoomedOutWidth(820, 1106)).toBeNull();
  });
});
