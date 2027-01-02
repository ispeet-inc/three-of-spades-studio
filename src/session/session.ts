// The one place where the app meets the game loop: it starts and stops the loop,
// gives the screen the player's view, shares it with observers and saves the
// statistics
import { greedyBot } from "@/bots";
import { SEATS, type Card, type Move } from "@/engine";
import { createLoop, type Clock, type Loop, type Player, Step } from "@/loop";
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

export const createSession = ({ dispatch, clock, newSeed }: SessionOptions) => {
  let loop: Loop | null = null;
  let mode = GameMode.Single;
  let names: string[] = [];

  // Runs a new loop. The last game's cards are used again, if it was finished
  const run = (deck?: Card[]) => {
    const created = createLoop({
      seed: newSeed(),
      length: mode === GameMode.Series ? 4 : 1,
      seats: SEATS.map(
        (seat): Player => (seat === HUMAN_SEAT ? "person" : greedyBot)
      ),
      clock,
      deck,
      onError: problem => console.error("Game loop:", problem),
    });
    if (created.ok === false) {
      console.error("Could not start the game:", created.reason);
      return;
    }
    loop?.stop();
    loop = created.loop;
    const running = created.loop;
    let gamesRecorded = 0;
    let seriesRecorded = false;

    // Passes the latest view on, and records what has just finished
    const update = () => {
      const view = running.view(HUMAN_SEAT);
      dispatch(showTable({ view, names }));
      publishViews(names, seat => running.view(seat));

      // A game counts once its last trick has been collected
      const { step, results } = view;
      const isOver =
        step === Step.Whitewash ||
        step === Step.GameSummary ||
        step === Step.Finished;
      if (!isOver) return;
      if (results.length > gamesRecorded) {
        gamesRecorded = results.length;
        recordGame(view);
      }
      if (view.length > 1 && view.winners.length && !seriesRecorded) {
        seriesRecorded = true;
        recordSeries(view);
      }
    };

    running.subscribe(update);
    update();
  };

  // A new table with this player, in this mode
  const start = (playerName: string, gameMode: GameMode) => {
    mode = gameMode;
    const bots = pickBotNames([...names, playerName]);
    names = SEATS.map(seat =>
      seat === HUMAN_SEAT ? playerName : (bots.pop() as string)
    );
    // The key an earlier version used held every hand
    localStorage.removeItem("threeOfSpadesGameState");
    run();
  };

  // The same kind of game again, with new bots and the last game's cards
  const playAgain = () => {
    if (!loop) return;
    const { tricks } = loop.view(HUMAN_SEAT).game;
    const bots = pickBotNames(names);
    names = names.map((name, seat) =>
      seat === HUMAN_SEAT ? name : (bots.pop() as string)
    );
    run(tricks.flat().map(played => played.card));
  };

  // The person's move. The loop refuses one that is late or not allowed
  const move = (chosen: Move) => loop?.move(HUMAN_SEAT, chosen);

  // Moving on from the contract or the game summary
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
