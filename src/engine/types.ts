export type Seat = 0 | 1 | 2 | 3;

export type Suit = "spades" | "hearts" | "clubs" | "diamonds";

// 11 is J, 12 is Q, 13 is K, 14 is A. A higher rank beats a lower one
export type Rank = 3 | 5 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14;

export interface Card {
  suit: Suit;
  rank: Rank;
}

// A card and the seat that played it
export interface PlayedCard {
  seat: Seat;
  card: Card;
}

// An amount of null is a pass
export interface AuctionCall {
  seat: Seat;
  amount: number | null;
}

export interface Contract {
  trump: Suit;
  teammateCard: Card;
}

// Everything that happened in a game. Whatever follows from it (phase, turn,
// trick winners, points, teams) is worked out when asked and never stored.
// This holds all hands and the random state: never send it to a player.
export interface Game {
  opener: Seat;
  rng: number;
  // The cards each seat still holds, indexed by seat
  hands: Card[][];
  // Starts with the opener's forced bid
  auction: AuctionCall[];
  contract: Contract | null;
  // The current trick
  table: PlayedCard[];
  // Earlier tricks, each in the order the cards were played
  tricks: PlayedCard[][];
}

export type Phase =
  | "bidding"
  | "choosingTrump"
  | "playing"
  | "trickDone"
  | "gameOver";

export type Move =
  | { type: "bid"; seat: Seat; amount: number }
  | { type: "pass"; seat: Seat }
  | { type: "chooseTrump"; seat: Seat; trump: Suit; teammateCard: Card }
  | { type: "playCard"; seat: Seat; card: Card }
  | { type: "nextTrick" };

export interface NewGameOptions {
  seed: number;
  opener: Seat;
  // The previous game's cards in the order they were played
  deck?: Card[];
}

export type Rejection =
  | "badSeed"
  | "badOpener"
  | "badDeck"
  | "badLength"
  | "badMove"
  | "wrongPhase"
  | "notYourTurn"
  | "alreadyPassed"
  | "bidTooLow"
  | "bidTooHigh"
  | "bidStep"
  | "teammateCardInHand"
  | "cardNotInHand"
  | "mustFollowSuit"
  | "gameNotOver"
  | "seriesOver";

export type Result =
  | { ok: true; game: Game }
  | { ok: false; reason: Rejection };
