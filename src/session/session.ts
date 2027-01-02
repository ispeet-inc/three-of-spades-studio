// The one place where the app meets the game loop: it starts and stops the loop,
// gives the screen the player's view, shares it with observers and saves the
// statistics
import { greedyBot } from "@/bots";
import { GAMES_PER_SERIES, SEATS, type Card, type Move } from "@/engine";
import {
  createLoop,
  PERSON,
  Step,
  type Clock,
  type Loop,
  type LoopView,
  type Player,
} from "@/loop";
import type { AppDispatch } from "@/store";
import { clearTable, showTable } from "@/store/viewSlice";
import { GameMode } from "@/types/game";
import { HUMAN_SEAT } from "@/utils/constants";
import { publishViews } from "./observer";
import { pickBotNames } from "./utils/names";
import { recordGame, recordSeries } from "./utils/stats";

export interface SessionOptions {
  dispatch: AppDispatch;
  clock: Clock;
  newSeed: () => number;
}

// The person in their own seat, and a bot in every other one
const players = SEATS.map(
  (seat): Player => (seat === HUMAN_SEAT ? PERSON : greedyBot)
);

// The steps in which the last trick of a game has been collected. Only then does the
// game count for the statistics
const STEPS_AFTER_GAME: readonly Step[] = [
  Step.Whitewash,
  Step.GameSummary,
  Step.Finished,
];

export const createSession = ({ dispatch, clock, newSeed }: SessionOptions) => {
  // The running loop. Null on the start screen
  let loop: Loop | null = null;
  let mode = GameMode.Single;
  // The name of the player in each seat: names[2] is in seat 2
  let names: string[] = [];

  // Starts a new loop, in place of the one that is running. With a deck, the first
  // game is dealt from those cards
  const run = (deck?: Card[]) => {
    const created = createLoop({
      seed: newSeed(),
      numberOfGames: mode === GameMode.Series ? GAMES_PER_SERIES : 1,
      seats: players,
      clock,
      deck,
      onError: problem => console.error("Game loop:", problem),
    });
    if (created.ok === false) {
      console.error("Could not start the game:", created.reason);
      return;
    }
    loop?.stop();
    const newLoop = created.loop;
    loop = newLoop;
    let gamesSaved = 0;
    let isSeriesSaved = false;

    // Saves what has just finished to the statistics. This runs many times after each
    // game, so it keeps track of what it has saved
    const saveResults = (view: LoopView) => {
      const isGameOver = STEPS_AFTER_GAME.includes(view.step);
      if (!isGameOver) return;

      const gamesFinished = view.results.length;
      if (gamesFinished > gamesSaved) {
        gamesSaved = gamesFinished;
        recordGame(view);
      }

      const isSeries = view.numberOfGames > 1;
      const isSeriesOver = view.winners.length > 0;
      if (isSeries && isSeriesOver && !isSeriesSaved) {
        isSeriesSaved = true;
        recordSeries(view);
      }
    };

    // Shows the latest view to the person and to observers
    const update = () => {
      const view = newLoop.view(HUMAN_SEAT);
      dispatch(showTable({ view, names }));
      publishViews(names, seat => newLoop.view(seat));
      saveResults(view);
    };

    newLoop.subscribe(update);
    update();
  };

  // Gives the person this name, and every other seat a name that is not at the table
  // now
  const nameTheSeats = (playerName: string) => {
    const botNames = pickBotNames([...names, playerName]);
    names = SEATS.map(seat =>
      seat === HUMAN_SEAT ? playerName : (botNames.pop() as string)
    );
  };

  // Starts a game or a series for this player
  const start = (playerName: string, gameMode: GameMode) => {
    mode = gameMode;
    nameTheSeats(playerName);
    // Earlier versions of the app left every hand under this key
    localStorage.removeItem("threeOfSpadesGameState");
    run();
  };

  // Starts the same kind of game again, with new bots, from the last game's cards
  const playAgain = () => {
    if (!loop) return;
    nameTheSeats(names[HUMAN_SEAT]);
    const { tricks } = loop.view(HUMAN_SEAT).game;
    const lastDeck = tricks.flat().map(played => played.card);
    run(lastDeck);
  };

  // Makes the person's move. The loop refuses one that is late or not allowed
  const move = (chosen: Move) => loop?.move(HUMAN_SEAT, chosen);

  // Moves on from the contract or the game summary
  const next = () => loop?.next(HUMAN_SEAT);

  // Stops the timers and leaves the table
  const stop = () => {
    loop?.stop();
    loop = null;
    dispatch(clearTable());
  };

  return { start, playAgain, move, next, stop };
};

export type Session = ReturnType<typeof createSession>;
