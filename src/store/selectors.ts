/**
 * Everything the screen shows, worked out from the player's view. The selectors
 * after selectTable may only be used while there is a table.
 */
import { Step } from "@/loop";
import {
  NUMBER_OF_PLAYERS,
  bidWinner,
  currentBid,
  trickWinner,
  type Card,
  type PlayedCard,
  type Seat,
  Phase,
  MoveType,
  Suit,
} from "@/engine";
import type { RootState } from "@/store";
import { createSelector } from "@reduxjs/toolkit";
import type { Table } from "./viewSlice";

export interface SeatDisplay {
  seat: Seat;
  name: string;
  // Empty unless this is the seat whose view it is
  hand: Card[];
  cardCount: number;
  isCurrentPlayer: boolean;
  isBidWinner: boolean;
  // Null until the teammate card is played
  team: 1 | 2 | null;
  // On the same team as the seat whose view it is
  isFirstPersonTeammate: boolean;
  score: number;
}

export const selectTable = (state: RootState): Table | null =>
  state.table.current;

export const selectView = (state: RootState) =>
  (state.table.current as Table).view;

export const selectNames = (state: RootState) =>
  (state.table.current as Table).names;

const selectGame = createSelector(selectView, view => view.game);

export const selectStep = createSelector(selectView, view => view.step);

export const selectIsSeries = createSelector(
  selectView,
  view => view.length > 1
);

// The bid and the choice of trump, once both are known
export const selectContract = createSelector(selectGame, game => {
  if (!game.contract) return null;
  return {
    bidAmount: currentBid(game.auction),
    bidWinner: bidWinner(game.auction) as Seat,
    trump: game.contract.trump,
    teammateCard: game.contract.teammateCard,
  };
});

// The auction while it is on show, or null
export const selectBidding = createSelector(selectView, ({ game, step }) => {
  const open = game.phase === Phase.Bidding && step === Step.Turn;
  if (!open && step !== Step.AuctionWon) return null;

  const bidHistory: Record<number, number> = {};
  const passedPlayers: number[] = [];
  for (const { seat, amount } of game.auction) {
    if (amount === null) passedPlayers.push(seat);
    else bidHistory[seat] = amount;
  }
  return {
    currentBid: currentBid(game.auction),
    bidWinner: bidWinner(game.auction),
    bidHistory,
    passedPlayers,
  };
});

// Whether the seat of the view may bid or pass now
export const selectCanBid = createSelector(
  selectView,
  ({ game, step }) =>
    step === Step.Turn &&
    game.phase === Phase.Bidding &&
    game.turn === game.seat
);

export const selectBidAmounts = createSelector(selectGame, game =>
  game.moves.flatMap(move => (move.type === MoveType.Bid ? [move.amount] : []))
);

export const selectPlayableCards = createSelector(selectGame, game =>
  game.moves.flatMap(move =>
    move.type === MoveType.PlayCard ? [move.card] : []
  )
);

// Every teammate card that may be chosen
export const selectTeammateOptions = createSelector(selectGame, game =>
  game.moves.flatMap(move =>
    move.type === MoveType.ChooseTrump && move.trump === Suit.Spades
      ? [move.teammateCard]
      : []
  )
);

// The trick on the table. After the last card of a game the engine has already
// moved it to the tricks, so it is drawn from there until it is collected
export const selectTrick = createSelector(selectView, ({ game, step }) => {
  const isPause = step === Step.TrickShown || step === Step.TrickCollected;
  const playedCards: PlayedCard[] =
    game.phase === Phase.GameOver
      ? isPause
        ? game.tricks[game.tricks.length - 1]
        : []
      : game.table;
  return {
    playedCards,
    winner:
      playedCards.length === NUMBER_OF_PLAYERS && game.contract
        ? trickWinner(playedCards, game.contract.trump)
        : null,
    isCollecting: step === Step.TrickCollected,
  };
});

// The seats of the bidding team, once the teammate card is played
const selectBiddingTeam = createSelector(selectGame, game =>
  game.teammate === null
    ? null
    : [bidWinner(game.auction) as Seat, game.teammate]
);

// Points of each team. Null while the teams are secret
export const selectTeamScores = createSelector(
  selectGame,
  selectBiddingTeam,
  (game, team) => {
    if (!team) return null;
    const scores = { team1: 0, team2: 0 };
    game.points.forEach((points, seat) => {
      scores[team.includes(seat as Seat) ? "team1" : "team2"] += points;
    });
    return scores;
  }
);

export const selectSeats = createSelector(
  selectView,
  selectNames,
  selectBiddingTeam,
  ({ game, step }, names, team): SeatDisplay[] => {
    const teamOf = (seat: Seat) =>
      team ? (team.includes(seat) ? 1 : 2) : null;
    const isTurn =
      step === Step.Turn &&
      (game.phase === Phase.Bidding || game.phase === Phase.Playing);

    return game.cardCounts.map((cardCount, index) => {
      const seat = index as Seat;
      return {
        seat,
        name: names[seat],
        hand: seat === game.seat ? game.hand : [],
        cardCount,
        isCurrentPlayer: isTurn && game.turn === seat,
        isBidWinner: !!game.contract && bidWinner(game.auction) === seat,
        team: teamOf(seat),
        isFirstPersonTeammate:
          !!team && seat !== game.seat && teamOf(seat) === teamOf(game.seat),
        score: game.points[seat],
      };
    });
  }
);

// The two teams of a finished game, as the game over screen lists them
export const selectGameOver = createSelector(selectView, view => {
  const result = view.results[view.results.length - 1];
  if (!result) return null;
  const bidding = [result.bidWinner, result.teammate].sort();
  return {
    teams: {
      1: bidding,
      2: [0, 1, 2, 3].filter(seat => !bidding.includes(seat as Seat)),
    },
    scores: {
      team1: result.teamPoints.bidding,
      team2: result.teamPoints.defending,
    },
    bidAmount: result.bid,
    bidMade: result.bidMade,
  };
});
