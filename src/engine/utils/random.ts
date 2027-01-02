// Random numbers that can be repeated: the same seed always gives the same number.
// Each function takes a seed, and also returns the next seed, to use for the next
// random number.

// Seeds are 32-bit numbers, so there are this many of them
const NUMBER_OF_SEEDS = 2 ** 32;

// A number from 0 up to, but not including, 1, like Math.random. The steps are a
// known recipe called mulberry32, which scrambles the bits of the seed. They are
// copied as they are: any change to them changes every deal. It is not secure
// enough to stop someone who wants to predict the cards
export const nextRandom = (seed: number): [value: number, nextSeed: number] => {
  const nextSeed = (seed + 0x6d2b79f5) >>> 0;
  let t = nextSeed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  const scrambled = (t ^ (t >>> 14)) >>> 0;
  return [scrambled / NUMBER_OF_SEEDS, nextSeed];
};

// A whole number from 0 up to, but not including, limit
export const randomBelow = (
  seed: number,
  limit: number
): [value: number, nextSeed: number] => {
  const [value, nextSeed] = nextRandom(seed);
  return [Math.floor(value * limit), nextSeed];
};
