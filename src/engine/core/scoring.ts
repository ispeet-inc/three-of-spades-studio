import { BID_WINNER_BONUS, MAX_BID, SEATS, WHITEWASH_BONUS } from "../rules";
import { Phase } from "../types";
import { bidWinner, currentBid } from "./bidding";
import { sameCard } from "../utils/cards";
import { phaseOf } from "./stages";
import { completedTricks, trickPoints, trickWinner } from "./tricks";
import type { Card, Game, Seat } from "../types";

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
  const isTeammateCard = (card: Card) => sameCard(card, teammateCard);

  // Look at the cards played so far, then in the hands
  const playedTeammateCard = allPlayedCards(game).find(played =>
    isTeammateCard(played.card)
  );
  if (playedTeammateCard) return playedTeammateCard.seat;

  const holder = SEATS.find(seat => game.hands[seat].some(isTeammateCard));
  return holder ?? null;
};

// Whether the teammate card has been played
export const isTeammateRevealed = (game: Game): boolean => {
  if (!game.contract) return false;
  const { teammateCard } = game.contract;
  return cardsInPlayOrder(game).some(card => sameCard(card, teammateCard));
};

// The card points each team has taken so far. A trick counts for the team of the
// player who won it. Secret until the teammate is revealed, as it depends on who
// that is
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
  const bidMade = points.bidding >= bid;
  const whitewash = points.bidding === MAX_BID;

  // Bid made: the bid winner's team scores. Bid not made: the defenders do
  const whitewashBonus = whitewash ? WHITEWASH_BONUS : 0;
  const scores = SEATS.map(seat => {
    const isBidWinner = seat === winner;
    const isDefender = !isBidWinner && seat !== teammate;

    if (isDefender) return bidMade ? 0 : bid;
    if (!bidMade) return 0;
    if (isBidWinner) return bid + BID_WINNER_BONUS + whitewashBonus;
    return bid + whitewashBonus;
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
