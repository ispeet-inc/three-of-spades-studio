import { Card } from "@/types/game";
import { generateDeck, shuffle, sortHand } from "./cardUtils";

// Generate a full deck
export const createSampleDeck = (): Card[] => {
  return generateDeck();
};

export const sampleHandAndDiscard = (
  handSize: number = 10,
  discardSize: number = 8
): { hand: Card[]; discard: Card[] } => {
  const deck = createSampleDeck();
  const shuffledDeck = shuffle([...deck]);
  // take the first handSize cards as hand & remove them from deck
  const hand = shuffledDeck.slice(0, handSize);
  const discard = shuffledDeck.slice(handSize, handSize + discardSize);
  return { hand: sortHand(hand), discard: sortHand(discard) };
};
