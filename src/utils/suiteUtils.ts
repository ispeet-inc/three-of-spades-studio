import { Suit } from "@/engine";

// In the order the screen lists them, which is also the order of a sorted hand
export const SUITE_DATA: Record<
  Suit,
  { value: Suit; symbol: string; icon: string; label: string; color: string }
> = {
  [Suit.Spades]: {
    value: Suit.Spades,
    symbol: "♠",
    icon: "♠️",
    label: "Spades",
    color: "black",
  },
  [Suit.Hearts]: {
    value: Suit.Hearts,
    symbol: "♥",
    icon: "♥️",
    label: "Hearts",
    color: "red",
  },
  [Suit.Clubs]: {
    value: Suit.Clubs,
    symbol: "♣",
    icon: "♣️",
    label: "Clubs",
    color: "black",
  },
  [Suit.Diamonds]: {
    value: Suit.Diamonds,
    symbol: "♦",
    icon: "♦️",
    label: "Diamonds",
    color: "red",
  },
};

export const SUITES = Object.values(SUITE_DATA);

// "black" or "red"
export const getSuiteColor = (suit: Suit): string => SUITE_DATA[suit].color;

// The plain suit character
export const getSuiteSymbol = (suit: Suit): string => SUITE_DATA[suit].symbol;

// The suit as an emoji
export const getSuiteIcon = (suit: Suit): string => SUITE_DATA[suit].icon;
