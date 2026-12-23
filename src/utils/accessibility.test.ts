import { describe, expect, it } from "vitest";
import { Suite } from "@/types/game";
import { cardDescriptions } from "./accessibility";

describe("cardDescriptions", () => {
  it("names each of the four suits", () => {
    expect(cardDescriptions.getSuit(Suite.Spade)).toBe("Spades");
    expect(cardDescriptions.getSuit(Suite.Heart)).toBe("Hearts");
    expect(cardDescriptions.getSuit(Suite.Club)).toBe("Clubs");
    expect(cardDescriptions.getSuit(Suite.Diamond)).toBe("Diamonds");
  });
});
