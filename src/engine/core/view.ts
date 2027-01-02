// What one seat may know. A view is built field by field, so that nothing is
// shown unless it is named here, and it shares no objects with the game
import { MoveType } from "../types";
import { SEATS } from "../utils/cards";
import { legalMoves } from "./game";
import {
  gameResult,
  isTeammateRevealed,
  teammateOf,
  type GameResult,
} from "./scoring";
import {
  seriesResults,
  seriesTotals,
  seriesWinners,
  type Series,
  type SeriesLength,
} from "./series";
import { phaseOf, turnOf } from "./stages";
import { completedTricks, trickPoints, trickWinner } from "./tricks";
import type {
  AuctionCall,
  Card,
  Contract,
  Game,
  Move,
  Phase,
  PlayedCard,
  Seat,
} from "../types";
import { copyCard, isSeat } from "../utils/validation";

export interface PlayerView {
  // Whose view this is
  seat: Seat;
  phase: Phase;
  turn: Seat | null;
  opener: Seat;
  hand: Card[];
  // Indexed by seat
  cardCounts: number[];
  auction: AuctionCall[];
  contract: Contract | null;
  // The current trick
  table: PlayedCard[];
  // Earlier tricks. A full trick still on the table is not in here
  tricks: PlayedCard[][];
  // Card points in the tricks each seat has won, indexed by seat
  points: number[];
  // The moves this seat may make now
  moves: Move[];
  // Null until the teammate card is played, even for the seat that holds it
  teammate: Seat | null;
  // Null until the game is over
  result: GameResult | null;
}

export interface SeriesView {
  length: SeriesLength;
  // Starts at 1
  gameNumber: number;
  // Every finished game, including the running one once it is over
  results: GameResult[];
  // Indexed by seat
  totals: number[];
  // Empty until the series is over
  winners: Seat[];
  game: PlayerView;
}

// A copy, so that changing the view cannot change the game
const copyPlayedCard = ({ seat, card }: PlayedCard): PlayedCard => ({
  seat,
  card: copyCard(card),
});

// A copy with only the fields of that move
const copyMove = (move: Move): Move => {
  switch (move.type) {
    case MoveType.PlayCard:
      return { type: move.type, seat: move.seat, card: copyCard(move.card) };
    case MoveType.ChooseTrump:
      return {
        type: move.type,
        seat: move.seat,
        trump: move.trump,
        teammateCard: copyCard(move.teammateCard),
      };
    case MoveType.Bid:
      return { type: move.type, seat: move.seat, amount: move.amount };
    case MoveType.Pass:
      return { type: move.type, seat: move.seat };
    case MoveType.NextTrick:
      return { type: move.type };
  }
};

// A copy with only the fields of a result
const copyResult = (result: GameResult): GameResult => ({
  bid: result.bid,
  bidWinner: result.bidWinner,
  teammate: result.teammate,
  teamPoints: {
    bidding: result.teamPoints.bidding,
    defending: result.teamPoints.defending,
  },
  bidMade: result.bidMade,
  whitewash: result.whitewash,
  scores: [...result.scores],
});

// Card points in the tricks each seat has won
const seatPoints = (game: Game): number[] => {
  const points = SEATS.map(() => 0);
  if (!game.contract) return points;
  for (const trick of completedTricks(game)) {
    points[trickWinner(trick, game.contract.trump)] += trickPoints(trick);
  }
  return points;
};

// What this seat may see of the game, and nothing else
export const playerView = (game: Game, seat: Seat): PlayerView => {
  const { contract } = game;
  const result = gameResult(game);
  return {
    seat,
    phase: phaseOf(game),
    turn: turnOf(game),
    opener: game.opener,
    hand: isSeat(seat) ? game.hands[seat].map(copyCard) : [],
    cardCounts: game.hands.map(hand => hand.length),
    auction: game.auction.map(call => ({
      seat: call.seat,
      amount: call.amount,
    })),
    contract: contract && {
      trump: contract.trump,
      teammateCard: copyCard(contract.teammateCard),
    },
    table: game.table.map(copyPlayedCard),
    tricks: game.tricks.map(trick => trick.map(copyPlayedCard)),
    points: seatPoints(game),
    moves: legalMoves(game, seat).map(copyMove),
    // teammateOf looks into the hands, so ask only once the card is out
    teammate: isTeammateRevealed(game) ? teammateOf(game) : null,
    result: result && copyResult(result),
  };
};

// What this seat may see of the series, and nothing else
export const seriesView = (series: Series, seat: Seat): SeriesView => ({
  length: series.length,
  gameNumber: series.earlier.length + 1,
  results: seriesResults(series).map(copyResult),
  totals: seriesTotals(series),
  winners: seriesWinners(series),
  game: playerView(series.game, seat),
});
