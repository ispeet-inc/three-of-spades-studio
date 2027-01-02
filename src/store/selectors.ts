/**
 * Everything the screen shows, worked out from the player's view. The selectors
 * after selectTable may only be used while there is a table.
 */
import {
  bidWinner,
  currentBid,
  MoveType,
  NUMBER_OF_PLAYERS,
  Phase,
  SEATS,
  Suit,
  trickWinner,
  type Card,
  type PlayedCard,
  type PlayerView,
  type Seat,
} from "@/engine";
import { Step } from "@/loop";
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
  view => view.numberOfGames > 1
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
  const isBidding = game.phase === Phase.Bidding && step === Step.Turn;
  const isResultOnShow = step === Step.AuctionWon;
  if (!isBidding && !isResultOnShow) return null;

  // The last bid of each seat, by seat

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

// The amounts that the seat of the view may bid now
export const selectBidAmounts = createSelector(selectGame, game =>
  game.moves.filter(move => move.type === MoveType.Bid).map(move => move.amount)
);

// The cards that the seat of the view may play now
export const selectPlayableCards = createSelector(selectGame, game =>
  game.moves
    .filter(move => move.type === MoveType.PlayCard)
    .map(move => move.card)
);

// Every teammate card that may be chosen. They are the same whatever the trump is, so
// it is enough to look at the moves for one trump
export const selectTeammateOptions = createSelector(selectGame, game =>
  game.moves
    .filter(move => move.type === MoveType.ChooseTrump)
    .filter(move => move.trump === Suit.Spades)
    .map(move => move.teammateCard)
);

// The cards to draw on the table
const cardsOnTable = (game: PlayerView, step: Step): PlayedCard[] => {
  if (game.phase !== Phase.GameOver) return game.table;

  // The engine puts the last trick of a game with the finished tricks at once. It
  // still has to be on the table until it is collected
  const isOnShow = step === Step.TrickShown || step === Step.TrickCollected;
  const lastTrick = game.tricks[game.tricks.length - 1];
  return isOnShow ? lastTrick : [];
};

// The trick on the table, and who won it if it is full
export const selectTrick = createSelector(selectView, ({ game, step }) => {
  const playedCards = cardsOnTable(game, step);
  const isFull = playedCards.length === NUMBER_OF_PLAYERS;
  const winner =
    isFull && game.contract
      ? trickWinner(playedCards, game.contract.trump)
      : null;
  return {
    playedCards,
    winner,
    isCollecting: step === Step.TrickCollected,
  };
});

// The seats of the bidding team, once the teammate card is played
const selectBiddingTeam = createSelector(selectGame, game => {
  if (game.teammate === null) return null;
  return [bidWinner(game.auction) as Seat, game.teammate];
});

// Card points of each team. Team 1 is the bidding team. Null while the teams are
// secret
export const selectTeamScores = createSelector(
  selectGame,
  selectBiddingTeam,
  (game, biddingTeam) => {
    if (!biddingTeam) return null;
    const scores = { team1: 0, team2: 0 };
    for (const seat of SEATS) {
      if (biddingTeam.includes(seat)) {
        scores.team1 += game.points[seat];
      } else {
        scores.team2 += game.points[seat];
      }
    }
    return scores;
  }
);

// Everything the screen shows about each seat, by seat
export const selectSeats = createSelector(
  selectView,
  selectNames,
  selectBiddingTeam,
  ({ game, step }, names, biddingTeam): SeatDisplay[] => {
    const teamOf = (seat: Seat): SeatDisplay["team"] => {
      if (!biddingTeam) return null;
      return biddingTeam.includes(seat) ? 1 : 2;
    };
    // The seat on turn is not marked while the trump is being chosen
    const isMarkedPhase =
      game.phase === Phase.Bidding || game.phase === Phase.Playing;
    const isTurnShown = step === Step.Turn && isMarkedPhase;
    // The bid winner is marked from the moment the trump is known
    const markedWinner = game.contract ? bidWinner(game.auction) : null;

    return SEATS.map(seat => {
      const isOwnSeat = seat === game.seat;
      const isOnOwnTeam =
        biddingTeam !== null && teamOf(seat) === teamOf(game.seat);
      return {
        seat,
        name: names[seat],
        hand: isOwnSeat ? game.hand : [],
        cardCount: game.cardCounts[seat],
        isCurrentPlayer: isTurnShown && game.turn === seat,
        isBidWinner: seat === markedWinner,
        team: teamOf(seat),
        isFirstPersonTeammate: isOnOwnTeam && !isOwnSeat,
        score: game.points[seat],
      };
    });
  }
);

// The two teams of a finished game, as the game over screen lists them
export const selectGameOver = createSelector(selectView, view => {
  const result = view.results[view.results.length - 1];
  if (!result) return null;
  const biddingTeam = [result.bidWinner, result.teammate];
  return {
    teams: {
      1: SEATS.filter(seat => biddingTeam.includes(seat)),
      2: SEATS.filter(seat => !biddingTeam.includes(seat)),
    },
    scores: {
      team1: result.teamPoints.bidding,
      team2: result.teamPoints.defending,
    },
    bidAmount: result.bid,
    bidMade: result.bidMade,
  };
});
