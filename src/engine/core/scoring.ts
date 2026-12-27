import { bidWinner, currentBid, MAX_BID } from "./bidding";
import { sameCard, SEATS } from "../utils/cards";
import { phaseOf } from "./stages";
import { completedTricks, trickPoints, trickWinner } from "./tricks";
import type { Card, Game, Seat } from "../types";

const BID_WINNER_BONUS = 20;
const WHITEWASH_BONUS = 50;

export interface TeamPoints {
  bidding: number;
  defending: number;
}

export interface GameResult {
  bid: number;
  bidWinner: Seat;
  teammate: Seat;
  teamPoints: TeamPoints;
  bidMade: boolean;
  whitewash: boolean;
  // Indexed by seat
  scores: number[];
}

// Every card played so far, and who played it
const allPlayedCards = (game: Game) => [...game.tricks.flat(), ...game.table];

// The cards in the order they were played: the deck for the next game
export const cardsInPlayOrder = (game: Game): Card[] =>
  allPlayedCards(game).map(played => played.card);

// Who holds, or has played, the teammate card. Secret until it is revealed
export const teammateOf = (game: Game): Seat | null => {
  if (!game.contract) return null;
  const { teammateCard } = game.contract;
  const holds = (card: Card) => sameCard(card, teammateCard);
  return (
    allPlayedCards(game).find(played => holds(played.card))?.seat ??
    SEATS.find(seat => game.hands[seat].some(holds)) ??
    null
  );
};

// Whether the teammate card has been played
export const isTeammateRevealed = (game: Game): boolean => {
  const card = game.contract?.teammateCard;
  return (
    !!card && cardsInPlayOrder(game).some(played => sameCard(played, card))
  );
};

// Secret until the teammate is revealed, as it depends on who that is
export const teamPoints = (game: Game): TeamPoints => {
  const points: TeamPoints = { bidding: 0, defending: 0 };
  if (!game.contract) return points;

  const biddingTeam = [bidWinner(game.auction), teammateOf(game)];
  for (const trick of completedTricks(game)) {
    const winner = trickWinner(trick, game.contract.trump);
    const team = biddingTeam.includes(winner) ? "bidding" : "defending";
    points[team] += trickPoints(trick);
  }
  return points;
};

// Null until the game is over
export const gameResult = (game: Game): GameResult | null => {
  if (phaseOf(game) !== "gameOver") return null;

  const winner = bidWinner(game.auction) as Seat;
  const teammate = teammateOf(game) as Seat;
  const bid = currentBid(game.auction);
  const points = teamPoints(game);
  const bidMade = points.bidding >= bid;
  const whitewash = points.bidding === MAX_BID;

  const scores = SEATS.map(seat => {
    const onBiddingTeam = seat === winner || seat === teammate;
    if (!bidMade) return onBiddingTeam ? 0 : bid;
    if (!onBiddingTeam) return 0;
    const bonus = seat === winner ? BID_WINNER_BONUS : 0;
    return bid + bonus + (whitewash ? WHITEWASH_BONUS : 0);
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
