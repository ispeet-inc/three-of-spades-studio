import type { Clock } from "../types";

interface Timer {
  id: number;
  // The time at which it fires
  at: number;
  run: () => void;
}

// A clock that only moves when a test says so
export const fakeClock = () => {
  let time = 1000;
  let lastId = 0;
  // The timers that are waiting, in the order they were set
  let timers: Timer[] = [];

  // The timer that fires first. Between two at the same time, the one set first
  const nextTimer = (): Timer | undefined => {
    let first = timers[0];
    for (const timer of timers) {
      if (timer.at < first.at) first = timer;
    }
    return first;
  };

  const remove = (id: number) => {
    timers = timers.filter(timer => timer.id !== id);
  };

  const fire = (timer: Timer) => {
    remove(timer.id);
    time = timer.at;
    timer.run();
  };

  const clock: Clock = {
    now: () => time,
    setTimeout: (run, ms) => {
      lastId++;
      timers.push({ id: lastId, at: time + ms, run });
      return lastId;
    },
    clearTimeout: id => remove(id as number),
  };

  return {
    clock,
    // How many timers are waiting
    pending: () => timers.length,
    // Moves the time on, and fires each timer as it comes due
    advance: (ms: number) => {
      const end = time + ms;
      let timer = nextTimer();
      while (timer && timer.at <= end) {
        fire(timer);
        timer = nextTimer();
      }
      time = end;
    },
    // Goes to the next timer and fires it. Returns how long that took
    tick: () => {
      const timer = nextTimer();
      if (!timer) throw new Error("No timer is waiting");
      const waited = timer.at - time;
      fire(timer);
      return waited;
    },
    // Moves the time on without firing anything, as a sleeping tab does
    sleep: (ms: number) => {
      time += ms;
    },
  };
};
