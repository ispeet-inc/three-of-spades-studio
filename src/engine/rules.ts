// The numbers of the rules, in one place. docs/rules.md explains them
import { Suit } from "./types";
import type { Rank, Seat } from "./types";

// The table
export const SEATS: readonly Seat[] = [0, 1, 2, 3];
export const NUMBER_OF_PLAYERS = SEATS.length;

// The deck: every suit has every rank. The order here is the order cards are
// sorted in
export const SUITS: readonly Suit[] = [
  Suit.Spades,
  Suit.Hearts,
  Suit.Clubs,
  Suit.Diamonds,
];
export const RANKS: readonly Rank[] = [3, 5, 7, 8, 9, 10, 11, 12, 13, 14];
export const DECK_SIZE = SUITS.length * RANKS.length;

// Dealing: how many cards each seat gets in each round
export const CARDS_PER_ROUND: readonly number[] = [4, 4, 2];
// Every card is dealt, and each seat plays one card in each trick
export const TRICKS_PER_GAME = DECK_SIZE / NUMBER_OF_PLAYERS;

// Card points. The other cards are worth nothing
export const THREE_OF_SPADES_POINTS = 30;
// Each 10, J, Q, K and A is a high card
export const LOWEST_HIGH_CARD: Rank = 10;
export const HIGH_CARD_POINTS = 10;
export const FIVE_POINTS = 5;
// All the card points in the deck
export const TOTAL_CARD_POINTS = 250;

// Bidding
export const OPENING_BID = 165;
// A bid is a promise to take that many card points, so it cannot be higher
export const MAX_BID = TOTAL_CARD_POINTS;
// Bids go up in small steps until they reach this bid, then in large steps
export const LARGE_STEP_FROM = 200;
export const SMALL_BID_STEP = 5;
export const LARGE_BID_STEP = 10;

// Scoring, on top of the bid
export const BID_WINNER_BONUS = 20;
// For both players on the bidding team, when they take every point
export const WHITEWASH_BONUS = 50;

// How many games a series usually has. createSeries takes any other number too
export const GAMES_PER_SERIES = 4;
