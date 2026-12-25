import type { Rank } from "@/engine";

const LETTERS: Partial<Record<Rank, string>> = {
  11: "J",
  12: "Q",
  13: "K",
  14: "A",
};

// What is printed on the card
export const rankLabel = (rank: Rank): string => LETTERS[rank] ?? String(rank);
