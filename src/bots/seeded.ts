// The engine does not export its generator, so this is the same one
// (mulberry32). Returns a whole number below the limit, and the new state
export const randomBelow = (
  state: number,
  limit: number
): [value: number, state: number] => {
  const next = (state + 0x6d2b79f5) >>> 0;
  let t = next;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return [Math.floor(value * limit), next];
};
