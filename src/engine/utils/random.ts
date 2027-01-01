// mulberry32: a small seeded generator. It is not cryptographically secure.
// A seed is one 32-bit number, so it can be stored in the game. Each function
// takes a seed and also returns the next one, to use for the next random number.
export const nextRandom = (seed: number): [value: number, nextSeed: number] => {
  const nextSeed = (seed + 0x6d2b79f5) >>> 0;
  let t = nextSeed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return [((t ^ (t >>> 14)) >>> 0) / 4294967296, nextSeed];
};

// A whole number from 0 up to, but not including, limit
export const randomBelow = (
  seed: number,
  limit: number
): [value: number, nextSeed: number] => {
  const [value, nextSeed] = nextRandom(seed);
  return [Math.floor(value * limit), nextSeed];
};
