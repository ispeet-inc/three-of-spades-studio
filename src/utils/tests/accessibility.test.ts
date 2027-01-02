import { describe, expect, it } from "vitest";
import { Suit } from "@/engine";
import { cardDescriptions } from "../accessibility";

describe("cardDescriptions", () => {
  it("names each of the four suits", () => {
    expect(cardDescriptions.getSuit(Suit.Spades)).toBe("Spades");
    expect(cardDescriptions.getSuit(Suit.Hearts)).toBe("Hearts");
    expect(cardDescriptions.getSuit(Suit.Clubs)).toBe("Clubs");
    expect(cardDescriptions.getSuit(Suit.Diamonds)).toBe("Diamonds");
  });

  it("names a card in full", () => {
    expect(cardDescriptions.getFullDescription(14, Suit.Spades)).toBe(
      "Ace of Spades"
    );
    expect(cardDescriptions.getFullDescription(10, Suit.Hearts)).toBe(
      "10 of Hearts"
    );
  });
});
