import {
  BID_WINNER_BONUS,
  SEATS,
  TOTAL_CARD_POINTS,
  WHITEWASH_BONUS,
} from "../rules";
import { Phase } from "../types";
import { bidWinner, currentBid } from "./bidding";
import { includesCard, sameCard } from "../utils/cards";
import { phaseOf } from "./phases";
import { completedTricks, trickPoints, trickWinner } from "./tricks";
import type { Card, Game, Seat } from "../types";

// The card points each team has taken
export interface TeamPoints {
  bidding: number;
  defending: number;
}

// How a finished game ended
export interface GameResult {
  bid: number;
  bidWinner: Seat;
  teammate: Seat;
  teamPoints: TeamPoints;
  bidMade: boolean;
  whitewash: boolean;
  // What each player scores, which is not the same as card points. scores[2] is
  // the score of seat 2
  scores: number[];
}

// Every card played so far and who played it, oldest first
const allPlayedCards = (game: Game) => [...game.tricks.flat(), ...game.table];

// The cards in the order they were played: the deck for the next game
export const cardsInPlayOrder = (game: Game): Card[] =>
  allPlayedCards(game).map(played => played.card);

// Who holds, or has played, the teammate card. Secret until it is revealed
export const teammateOf = (game: Game): Seat | null => {
  if (!game.contract) return null;
  const { teammateCard } = game.contract;

  // If the card has been played, the teammate is whoever played it
  for (const played of allPlayedCards(game)) {
    if (sameCard(played.card, teammateCard)) return played.seat;
  }

  // If not, it is still in someone's hand
  for (const seat of SEATS) {
    if (includesCard(game.hands[seat], teammateCard)) return seat;
  }
  return null;
};

// Whether the teammate card has been played
export const isTeammateRevealed = (game: Game): boolean => {
  if (!game.contract) return false;
  const { teammateCard } = game.contract;
  return includesCard(cardsInPlayOrder(game), teammateCard);
};

// The card points each team has taken so far. All the points in a trick go to the
// team of the player who won it. Keep this secret until the teammate is revealed,
// as it would give away who that is
export const teamPoints = (game: Game): TeamPoints => {
  const points: TeamPoints = { bidding: 0, defending: 0 };
  if (!game.contract) return points;

  const { trump } = game.contract;
  const biddingTeam = [bidWinner(game.auction), teammateOf(game)];
  for (const trick of completedTricks(game)) {
    const winner = trickWinner(trick, trump);
    if (biddingTeam.includes(winner)) {
      points.bidding += trickPoints(trick);
    } else {
      points.defending += trickPoints(trick);
    }
  }
  return points;
};

// How the game ended, and what each player scores. Null until the game is over
export const gameResult = (game: Game): GameResult | null => {
  if (phaseOf(game) !== Phase.GameOver) return null;

  const winner = bidWinner(game.auction) as Seat;
  const teammate = teammateOf(game) as Seat;
  const bid = currentBid(game.auction);
  const points = teamPoints(game);
  // The bid is the number of card points the bidding team promised to take
  const bidMade = points.bidding >= bid;
  // A whitewash is when the bidding team takes every point in the deck
  const whitewash = points.bidding === TOTAL_CARD_POINTS;

  const scores = SEATS.map(seat => {
    const isBidWinner = seat === winner;
    const isOnBiddingTeam = isBidWinner || seat === teammate;

    // Defenders score the bid, but only if it failed
    if (!isOnBiddingTeam) return bidMade ? 0 : bid;

    // The bidding team scores nothing for a failed bid. For a made bid, each of
    // them scores the bid, plus any bonus
    if (!bidMade) return 0;
    let score = bid;
    if (isBidWinner) score += BID_WINNER_BONUS;
    if (whitewash) score += WHITEWASH_BONUS;
    return score;
  });

  return {
    bid,
    bidWinner: winner,
    teammate,
    teamPoints: points,
    bidMade,
    whitewash,
    scores,
  };
};
