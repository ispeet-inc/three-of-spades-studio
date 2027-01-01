import { describe, expect, it } from "vitest";
import { distributeDeck, generateDeck, shuffle } from "./cardUtils";

describe("generateDeck", () => {
  it("creates 40 unique cards", () => {
    const deck = generateDeck();

    expect(deck).toHaveLength(40);
    expect(new Set(deck.map(card => card.hash)).size).toBe(40);
  });

  it("creates 10 cards in each of the four suits, with no 2, 4 or 6", () => {
    const deck = generateDeck();

    for (const suite of [0, 1, 2, 3]) {
      const numbers = deck
        .filter(card => card.suite === suite)
        .map(card => card.number)
        .sort((a, b) => a - b);
      expect(numbers).toEqual([1, 3, 5, 7, 8, 9, 10, 11, 12, 13]);
    }
  });

  it("holds 250 points, 30 of them on the 3 of Spades", () => {
    const deck = generateDeck();
    const total = deck.reduce((sum, card) => sum + card.points, 0);

    expect(total).toBe(250);
    expect(deck.find(card => card.hash === "3-of-spade")?.points).toBe(30);
  });
});

describe("distributeDeck", () => {
  it("gives each of the 4 players 10 cards without losing any", () => {
    const deck = shuffle(generateDeck());
    const hands = distributeDeck(deck, 4);

    expect(hands.map(hand => hand.length)).toEqual([10, 10, 10, 10]);
    expect(
      hands
        .flat()
        .map(card => card.hash)
        .sort()
    ).toEqual(deck.map(card => card.hash).sort());
  });

  it("deals in rounds of 4, 4 and 2 cards", () => {
    const deck = generateDeck();
    const hands = distributeDeck(deck, 4);
    const expected = [...deck.slice(0, 4), ...deck.slice(16, 20)];
    expected.push(...deck.slice(32, 34));

    expect(hands[0].map(card => card.hash).sort()).toEqual(
      expected.map(card => card.hash).sort()
    );
  });

  it("sorts each hand by suit and then rank", () => {
    const hands = distributeDeck(shuffle(generateDeck()), 4);

    for (const hand of hands) {
      const values = hand.map(card => card.positionValue);
      expect(values).toEqual([...values].sort((a, b) => a - b));
    }
  });
});
