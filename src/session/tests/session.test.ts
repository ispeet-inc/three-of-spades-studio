import { Step } from "@/loop";
import { createSeries, type SeriesView } from "@/engine";
import { DEFAULT_STATS } from "@/types/stats";
import { loadStats } from "@/lib/statsEngine";
import { createStore } from "@/store";
import {
  selectBidding,
  selectSeats,
  selectTeamScores,
  selectTrick,
} from "@/store/selectors";
import { GameMode } from "@/types/game";
import { HUMAN_SEAT } from "@/utils/constants";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fakeClock } from "../../loop/tests/fakeClock";
import { OBSERVED_SEATS, observerKey, watchViews } from "../observer";
import { createSession } from "../session";
import { pickBotNames } from "../utils/names";
import { seriesEntry } from "../utils/stats";

// localStorage and the window events, as far as the session uses them
const fakeBrowser = () => {
  const saved = new Map<string, string>();
  const listeners = new Set<(event: unknown) => void>();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: (key: string, value: string) => saved.set(key, value),
    removeItem: (key: string) => saved.delete(key),
  });
  vi.stubGlobal("window", {
    addEventListener: (_: string, listener: (event: unknown) => void) =>
      listeners.add(listener),
    removeEventListener: (_: string, listener: (event: unknown) => void) =>
      listeners.delete(listener),
    dispatchEvent: () => true,
  });
  return { saved, listeners };
};

let browser: ReturnType<typeof fakeBrowser>;

beforeEach(() => {
  browser = fakeBrowser();
  // The statistics start from a shared default object, so give each test its own
  localStorage.setItem("three-of-spades-stats", JSON.stringify(DEFAULT_STATS));
});
afterEach(() => vi.unstubAllGlobals());

const SEED = 7;

// A session on a fake clock and a store of its own
const open = () => {
  const time = fakeClock();
  const store = createStore();
  const session = createSession({
    dispatch: store.dispatch,
    clock: time.clock,
    newSeed: () => SEED,
  });
  // The table on screen, which must be there
  const table = () => {
    const current = store.getState().table.current;
    if (!current) throw new Error("No table");
    return current;
  };
  const left = () => store.getState().table.current;
  return { ...time, store, session, table, left };
};

type Open = ReturnType<typeof open>;

// Plays the first legal move for the person until the loop is finished, and
// shows every table on the way to the caller
const playOut = (app: Open, look: () => void = () => {}) => {
  for (let i = 0; i < 5000; i++) {
    const { view } = app.table();
    look();
    if (view.step === Step.Finished) return;
    const [move] = view.game.moves;
    if (move) app.session.move(move);
    else if (
      view.step === Step.ContractShown ||
      view.step === Step.GameSummary
    ) {
      app.session.next();
    } else app.tick();
  }
  throw new Error("The series did not finish");
};

describe("a session", () => {
  it("shows the person their own cards and nobody else's", () => {
    const app = open();
    app.session.start("Sky", GameMode.Series);

    const { view, names } = app.table();
    expect(view.step).toBe(Step.Dealing);
    expect(names[HUMAN_SEAT]).toBe("Sky");
    expect(new Set(names).size).toBe(4);
    const seats = selectSeats(app.store.getState());
    expect(seats.map(seat => seat.hand.length)).toEqual([0, 0, 0, 10]);
    expect(seats.map(seat => seat.cardCount)).toEqual([10, 10, 10, 10]);
    expect(selectBidding(app.store.getState())).toBeNull();
  });

  it("saves every game and the series to the statistics, once", () => {
    const app = open();
    app.session.start("Sky", GameMode.Series);
    playOut(app);

    const { view } = app.table();
    const stats = loadStats();
    expect(stats.game.totalGames).toBe(4);
    expect(stats.game.gamesWon).toBe(
      view.results.filter(result => result.scores[HUMAN_SEAT] > 0).length
    );
    expect(stats.series.totalSeries).toBe(1);
    expect(stats.series.seriesWon).toBe(
      Number(view.winners.includes(HUMAN_SEAT))
    );
    expect(stats.series.highestSeriesScore).toBe(view.totals[HUMAN_SEAT]);
  });

  it("saves a single game without a series", () => {
    const app = open();
    app.session.start("Sky", GameMode.Single);
    playOut(app);

    expect(loadStats().game.totalGames).toBe(1);
    expect(loadStats().series.totalSeries).toBe(0);
  });

  it("draws every full trick, and hides team points until the reveal", () => {
    const app = open();
    app.session.start("Sky", GameMode.Single);
    let fullTricks = 0;
    playOut(app, () => {
      const state = app.store.getState();
      const { view } = app.table();
      if (view.step === Step.TrickShown) {
        const trick = selectTrick(state);
        expect(trick.playedCards).toHaveLength(4);
        expect(trick.winner).not.toBeNull();
        fullTricks++;
      }
      expect(selectTeamScores(state) === null).toBe(
        view.game.teammate === null
      );
    });

    expect(fullTricks).toBe(10);
    expect(selectTrick(app.store.getState()).playedCards).toEqual([]);
  });

  it("deals the next game from the last one's cards", () => {
    const app = open();
    app.session.start("Sky", GameMode.Single);
    playOut(app);
    const before = app.table();
    const deck = before.view.game.tricks.flat().map(played => played.card);

    app.session.playAgain();

    const expected = createSeries({ seed: SEED, numberOfGames: 1, deck });
    if (expected.ok === false) throw new Error(expected.reason);
    const { view, names } = app.table();
    expect(view.step).toBe(Step.Dealing);
    expect(view.results).toEqual([]);
    expect(view.game.hand).toEqual(expected.series.game.hands[HUMAN_SEAT]);
    expect(names[HUMAN_SEAT]).toBe("Sky");
    expect(names.slice(0, 3)).not.toEqual(before.names.slice(0, 3));
  });

  it("cancels its timers and leaves the table when stopped", () => {
    const app = open();
    app.session.start("Sky", GameMode.Series);
    app.session.stop();

    expect(app.pending()).toBe(0);
    expect(app.left()).toBeNull();
  });

  it("runs one game at a time", () => {
    const app = open();
    app.session.start("Sky", GameMode.Series);
    const timers = app.pending();
    app.session.start("Sky", GameMode.Series);

    expect(app.pending()).toBe(timers);
  });
});

describe("observers", () => {
  it("are given only the hand of their own seat, and no moves", () => {
    const app = open();
    app.session.start("Sky", GameMode.Single);
    app.advance(2000);

    for (const seat of OBSERVED_SEATS) {
      const { view } = JSON.parse(String(browser.saved.get(observerKey(seat))));
      expect(view.game.seat).toBe(seat);
      expect(view.game.hand).toHaveLength(10);
      expect(view.game.moves).toEqual([]);
    }
    expect(browser.saved.has(observerKey(HUMAN_SEAT))).toBe(false);
  });

  it("follow the game without writing anything", () => {
    const app = open();
    app.session.start("Sky", GameMode.Single);
    const timers = app.pending();
    const before = [...browser.saved];
    const seen: SeriesView[] = [];

    // The broken value below is logged
    vi.spyOn(console, "error").mockImplementation(() => {});

    const stop = watchViews(1, table => seen.push(table.view));
    browser.listeners.forEach(listener =>
      listener({
        key: observerKey(1),
        newValue: browser.saved.get(observerKey(1)),
      })
    );
    browser.listeners.forEach(listener =>
      listener({ key: observerKey(1), newValue: "not a game" })
    );
    stop();

    expect(seen.map(view => view.game.seat)).toEqual([1, 1]);
    expect([...browser.saved]).toEqual(before);
    expect(app.pending()).toBe(timers);
    expect(browser.listeners.size).toBe(0);
  });
});

describe("statistics of a series", () => {
  it("count a tie as a win for everyone who tied", () => {
    const view = {
      winners: [1, HUMAN_SEAT],
      totals: [0, 400, 200, 400],
      game: { seat: HUMAN_SEAT },
    } as unknown as SeriesView;

    expect(seriesEntry(view)).toMatchObject({ isWon: true, score: 400 });
  });
});

describe("bot names", () => {
  it("are 3 different ones that nobody at the table has", () => {
    const names = pickBotNames(["Akash", "Natasha"]);

    expect(new Set(names).size).toBe(3);
    expect(names).not.toContain("Akash");
    expect(names).not.toContain("Natasha");
  });
});
