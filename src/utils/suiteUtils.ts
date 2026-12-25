import { Suite } from "@/types/game";

// Consolidated suite data for better performance and maintainability
export const SUITE_DATA = {
  [Suite.Club]: {
    symbol: "♣",
    name: "club",
    label: "Clubs",
    icon: "♣️",
    value: Suite.Club,
    color: "black",
  },
  [Suite.Diamond]: {
    symbol: "♦",
    name: "diamond",
    label: "Diamonds",
    icon: "♦️",
    value: Suite.Diamond,
    color: "red",
  },
  [Suite.Heart]: {
    symbol: "♥",
    name: "heart",
    label: "Hearts",
    icon: "♥️",
    value: Suite.Heart,
    color: "red",
  },
  [Suite.Spade]: {
    symbol: "♠",
    name: "spade",
    label: "Spades",
    icon: "♠️",
    value: Suite.Spade,
    color: "black",
  },
};

export const SUITES = Object.values(SUITE_DATA);

export const getSuiteName = (suite: Suite): string => {
  return SUITE_DATA[suite].name;
};

export const getSuiteColor = (suite: Suite): string => {
  return SUITE_DATA[suite].color;
};

export const getSuiteSymbol = (suite: Suite): string => {
  return SUITE_DATA[suite].symbol;
};

export const getSuiteIcon = (suite: Suite): string => {
  return SUITE_DATA[suite].icon;
};
