// How long each step lasts, in milliseconds
export const TIMINGS = {
  dealing: 2000,
  // How long a player has to bid. After that, the loop passes for them
  bidTimer: 30_000,
  // How long a bot seems to think
  botBid: 2000,
  botTrump: 2000,
  botPlay: 1000,
  // The pauses in which players can see what happened
  auctionWon: 3000,
  trickShown: 1500,
  trickCollected: 2500,
  whitewash: 5000,
  // After this, the next game is dealt even if nobody moves on
  gameSummary: 30_000,
} as const;
