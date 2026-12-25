import type { Suit } from "@/engine";

// In the order the screen lists them, which is also the order of a sorted hand
export const SUITE_DATA: Record<
  Suit,
  { value: Suit; symbol: string; icon: string; label: string; color: string }
> = {
  spades: {
    value: "spades",
    symbol: "♠",
    icon: "♠️",
    label: "Spades",
    color: "black",
  },
  hearts: {
    value: "hearts",
    symbol: "♥",
    icon: "♥️",
    label: "Hearts",
    color: "red",
  },
  clubs: {
    value: "clubs",
    symbol: "♣",
    icon: "♣️",
    label: "Clubs",
    color: "black",
  },
  diamonds: {
    value: "diamonds",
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
