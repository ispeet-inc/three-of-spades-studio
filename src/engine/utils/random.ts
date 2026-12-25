// mulberry32: a small seeded generator. The state is one 32-bit number, so it
// can be stored in the game. Each function returns the new state.
// It is not cryptographically secure.
export const nextRandom = (state: number): [value: number, state: number] => {
  const next = (state + 0x6d2b79f5) >>> 0;
  let t = next;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return [((t ^ (t >>> 14)) >>> 0) / 4294967296, next];
};

// A whole number from 0 up to, but not including, limit
export const randomBelow = (
  state: number,
  limit: number
): [value: number, state: number] => {
  const [value, next] = nextRandom(state);
  return [Math.floor(value * limit), next];
};
