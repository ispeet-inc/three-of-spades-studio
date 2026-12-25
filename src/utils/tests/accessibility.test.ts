import { describe, expect, it } from "vitest";
import { cardDescriptions } from "../accessibility";

describe("cardDescriptions", () => {
  it("names each of the four suits", () => {
    expect(cardDescriptions.getSuit("spades")).toBe("Spades");
    expect(cardDescriptions.getSuit("hearts")).toBe("Hearts");
    expect(cardDescriptions.getSuit("clubs")).toBe("Clubs");
    expect(cardDescriptions.getSuit("diamonds")).toBe("Diamonds");
  });

  it("names a card in full", () => {
    expect(cardDescriptions.getFullDescription(14, "spades")).toBe(
      "Ace of Spades"
    );
    expect(cardDescriptions.getFullDescription(10, "hearts")).toBe(
      "10 of Hearts"
    );
  });
});
