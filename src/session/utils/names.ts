import { PLAYER_NAME_POOL } from "@/utils/constants";

// Names for the 3 bots, at random, leaving out those already at the table
export const pickBotNames = (taken: string[]): string[] => {
  const free = PLAYER_NAME_POOL.filter(name => !taken.includes(name));
  for (let i = free.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [free[i], free[j]] = [free[j], free[i]];
  }
  return free.slice(0, 3);
};
