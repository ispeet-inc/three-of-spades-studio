// A player's place at the table. Play goes 0, 1, 2, 3, then 0 again
export type Seat = 0 | 1 | 2 | 3;

export enum Suit {
  Spades = "spades",
  Hearts = "hearts",
  Clubs = "clubs",
  Diamonds = "diamonds",
}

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
// This holds all hands and the next seed: never send it to a player.
export interface Game {
  // Makes the forced first bid, and leads the first trick
  opener: Seat;
  // The seed for the next deal of the series. A seed is the number that random
  // steps start from. The same seed and the same deck always give the same hands,
  // so a game can be replayed in a test
  nextSeed: number;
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

// What the game is waiting for. Worked out by phaseOf in core/phases.ts
export enum Phase {
  Bidding = "bidding",
  ChoosingTrump = "choosingTrump",
  Playing = "playing",
  // All four cards are on the table, until a NextTrick move clears them
  TrickDone = "trickDone",
  GameOver = "gameOver",
}

// The kinds of move
export enum MoveType {
  Bid = "bid",
  Pass = "pass",
  ChooseTrump = "chooseTrump",
  PlayCard = "playCard",
  // Clear a full trick off the table
  NextTrick = "nextTrick",
}

// Everything that can be done to a game, one step at a time
export type Move =
  | { type: MoveType.Bid; seat: Seat; amount: number }
  | { type: MoveType.Pass; seat: Seat }
  | { type: MoveType.ChooseTrump; seat: Seat; trump: Suit; teammateCard: Card }
  | { type: MoveType.PlayCard; seat: Seat; card: Card }
  | { type: MoveType.NextTrick };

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

// Why the engine refused a move, a new game or a new series
export enum Rejection {
  BadSeed = "badSeed",
  BadOpener = "badOpener",
  BadDeck = "badDeck",
  BadMove = "badMove",
  WrongPhase = "wrongPhase",
  NotYourTurn = "notYourTurn",
  AlreadyPassed = "alreadyPassed",
  InvalidBid = "invalidBid",
  TeammateCardInHand = "teammateCardInHand",
  CardNotInHand = "cardNotInHand",
  MustFollowSuit = "mustFollowSuit",
  // Only for a series
  BadNumberOfGames = "badNumberOfGames",
  GameNotOver = "gameNotOver",
  SeriesOver = "seriesOver",
}

// The new game, or the reason nothing changed
export type Result =
  | { ok: true; game: Game }
  | { ok: false; reason: Rejection };
