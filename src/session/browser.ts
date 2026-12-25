// What the game loop takes from the browser
import type { Clock } from "@/loop";

export const browserClock: Clock = {
  now: () => Date.now(),
  setTimeout: (run, ms) => window.setTimeout(run, ms),
  clearTimeout: timer => window.clearTimeout(timer as number),
};

// A seed that cannot be guessed from the time
export const newSeed = (): number =>
  crypto.getRandomValues(new Uint32Array(1))[0];
