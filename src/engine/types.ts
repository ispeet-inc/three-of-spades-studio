// A player's place at the table. Play goes 0, 1, 2, 3, then 0 again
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

// One turn in the bidding: a seat bids an amount, or passes (null)
export interface AuctionCall {
  seat: Seat;
  amount: number | null;
}

// What the bid winner chooses after the bidding. Whoever holds the teammate
// card is on their team
export interface Contract {
  trump: Suit;
  teammateCard: Card;
}

// Everything that happened in a game. Whatever follows from it (phase, turn,
// trick winners, points, teams) is worked out when asked and never stored.
// This holds all hands and the random state: never send it to a player.
export interface Game {
  // Makes the forced first bid, and leads the first trick
  opener: Seat;
  // Short for "random number generator": the number the next random step starts
  // from. The same start always gives the same deal, so a game can be replayed
  // in a test. Dealing this game used some up, and the next deal goes on from here
  rng: number;
  // The cards each seat still holds: hands[2] is the hand of seat 2
  hands: Card[][];
  // Every bid and pass so far, oldest first. Starts with the opener's forced bid
  auction: AuctionCall[];
  // Null until the bid winner has chosen
  contract: Contract | null;
  // The cards of the current trick, in the order they were played
  table: PlayedCard[];
  // The finished tricks, oldest first. The last trick of the game goes straight
  // here, and any other one when it is cleared off the table
  tricks: PlayedCard[][];
}

// What the game is waiting for. Worked out by phaseOf in core/stages.ts
export type Phase =
  | "bidding"
  | "choosingTrump"
  | "playing"
  // All four cards are on the table, until a "nextTrick" move clears them
  | "trickDone"
  | "gameOver";

// Everything that can be done to a game, one step at a time
export type Move =
  | { type: "bid"; seat: Seat; amount: number }
  | { type: "pass"; seat: Seat }
  | { type: "chooseTrump"; seat: Seat; trump: Suit; teammateCard: Card }
  | { type: "playCard"; seat: Seat; card: Card }
  | { type: "nextTrick" };

// What createGame needs to deal a game
export interface NewGameOptions {
  // The random number to start from: the same seed, with the same deck, always
  // deals the same hands
  seed: number;
  opener: Seat;
  // The previous game's cards in the order they were played. They are cut, not
  // shuffled. Without them, a new deck is shuffled
  deck?: Card[];
}

// Why the engine refused a move or a new game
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

// The new game, or the reason nothing changed
export type Result =
  | { ok: true; game: Game }
  | { ok: false; reason: Rejection };
