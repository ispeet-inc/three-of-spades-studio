// What one player may see of a game: their own hand, and what everyone at the
// table can see. Screens and bots get this, never the Game itself.
//
// A view is built one field at a time, so a new secret in Game stays hidden until
// someone adds it here. Everything in it is a copy, so changing a view cannot
// change the game
import { SEATS } from "../rules";
import { MoveType } from "../types";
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
import { legalMoves } from "./game";
import { phaseOf, turnOf } from "./phases";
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
} from "./series";
import { completedTricks, trickPoints, trickWinner } from "./tricks";

// What one seat may see of a game
export interface PlayerView {
  // Whose view this is
  seat: Seat;
  phase: Phase;
  // Whose turn it is. Null when it is nobody's
  turn: Seat | null;
  opener: Seat;
  // This seat's own cards
  hand: Card[];
  // How many cards each seat still holds: cardCounts[2] is for seat 2
  cardCounts: number[];
  // Every bid and pass so far, oldest first
  auction: AuctionCall[];
  // Null until the bid winner has chosen
  contract: Contract | null;
  // The cards of the current trick, in the order they were played
  table: PlayedCard[];
  // The finished tricks, oldest first. A full trick still on the table is not in
  // here yet
  tricks: PlayedCard[][];
  // The card points in the tricks each seat has won: points[2] is for seat 2
  points: number[];
  // The moves this seat may make now
  moves: Move[];
  // Null until the teammate card is played, even for the seat that holds it
  teammate: Seat | null;
  // Null until the game is over
  result: GameResult | null;
}

// What one seat may see of a series
export interface SeriesView {
  numberOfGames: number;
  // Which game is being played. The first game is 1
  gameNumber: number;
  // The result of every finished game, oldest first. This includes the current
  // game once it is over
  results: GameResult[];
  // What each player has scored so far: totals[2] is for seat 2
  totals: number[];
  // Everyone with the highest total. Empty until the series is over
  winners: Seat[];
  // The current game
  game: PlayerView;
}

// A copy of a played card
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

// The card points in the tricks each seat has won. This is safe to show, unlike the
// points of each team: everyone saw who won each trick
const pointsBySeat = (game: Game): number[] => {
  const points = SEATS.map(() => 0);
  if (!game.contract) return points;

  const { trump } = game.contract;
  for (const trick of completedTricks(game)) {
    const winner = trickWinner(trick, trump);
    points[winner] += trickPoints(trick);
  }
  return points;
};

// A copy of the auction
const copyAuction = (auction: AuctionCall[]): AuctionCall[] =>
  auction.map(({ seat, amount }) => ({ seat, amount }));

// A copy of the trump and the teammate card
const copyContract = ({ trump, teammateCard }: Contract): Contract => ({
  trump,
  teammateCard: copyCard(teammateCard),
});

// What this seat may see of the game, and nothing else
export const playerView = (game: Game, seat: Seat): PlayerView => {
  const { contract } = game;
  const result = gameResult(game);
  // The only hand in a view is the seat's own. Anyone else gets an empty hand
  const ownHand = isSeat(seat) ? game.hands[seat] : [];
  // Who the teammate is stays secret until their card is played
  const teammate = isTeammateRevealed(game) ? teammateOf(game) : null;

  return {
    seat,
    phase: phaseOf(game),
    turn: turnOf(game),
    opener: game.opener,
    hand: ownHand.map(copyCard),
    cardCounts: game.hands.map(hand => hand.length),
    auction: copyAuction(game.auction),
    contract: contract ? copyContract(contract) : null,
    table: game.table.map(copyPlayedCard),
    tricks: game.tricks.map(trick => trick.map(copyPlayedCard)),
    points: pointsBySeat(game),
    moves: legalMoves(game, seat).map(copyMove),
    teammate,
    result: result ? copyResult(result) : null,
  };
};

// What this seat may see of the series, and nothing else
export const seriesView = (series: Series, seat: Seat): SeriesView => ({
  numberOfGames: series.numberOfGames,
  gameNumber: series.earlierResults.length + 1,
  results: seriesResults(series).map(copyResult),
  totals: seriesTotals(series),
  winners: seriesWinners(series),
  game: playerView(series.game, seat),
});
