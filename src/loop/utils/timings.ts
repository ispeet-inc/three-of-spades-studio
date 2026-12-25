// Milliseconds, the same as the app uses today
export const TIMINGS = {
  dealing: 2000,
  // Then the loop passes for whoever's turn it is
  bidTimer: 30_000,
  botBid: 2000,
  botTrump: 2000,
  botPlay: 1000,
  auctionWon: 3000,
  trickShown: 1500,
  trickCollected: 2500,
  whitewash: 5000,
  // Then the next game of a series is dealt
  gameSummary: 30_000,
} as const;
