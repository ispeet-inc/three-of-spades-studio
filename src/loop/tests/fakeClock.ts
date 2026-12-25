import type { Clock } from "../types";

// A clock that only moves when a test says so
export const fakeClock = () => {
  let time = 1000;
  let ids = 0;
  const pending = new Map<number, { at: number; run: () => void }>();

  // The timer that fires first: the earliest, then the one set first
  const soonest = () =>
    [...pending].sort(([a, x], [b, y]) => x.at - y.at || a - b)[0];

  const clock: Clock = {
    // The time in milliseconds
    now: () => time,
    // Keeps the timer until the clock gets there
    setTimeout: (run, ms) => {
      pending.set(++ids, { at: time + ms, run });
      return ids;
    },
    // Forgets the timer
    clearTimeout: timer => {
      pending.delete(timer as number);
    },
  };

  return {
    clock,
    // How many timers are waiting
    pending: () => pending.size,
    // Moves the time on, firing timers in order as they come due
    advance: (ms: number) => {
      const end = time + ms;
      for (let next = soonest(); next && next[1].at <= end; next = soonest()) {
        pending.delete(next[0]);
        time = next[1].at;
        next[1].run();
      }
      time = end;
    },
    // Fires the next timer, and returns how long it was until then
    tick: () => {
      const next = soonest();
      if (!next) throw new Error("No timer is waiting");
      pending.delete(next[0]);
      const waited = next[1].at - time;
      time = next[1].at;
      next[1].run();
      return waited;
    },
    // Moves the time on without firing anything, as a sleeping tab does
    sleep: (ms: number) => {
      time += ms;
    },
  };
};
