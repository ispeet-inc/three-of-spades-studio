// Start here: createGame deals a game, and applyMove takes it one move further
import { Phase } from "../types";
import {
  bidError,
  currentBid,
  hasPassed,
  MAX_BID,
  minimumRaise,
  OPENING_BID,
} from "./bidding";
import {
  NUMBER_OF_PLAYERS,
  createDeck,
  sameCard,
  SUITS,
  TRICKS_PER_GAME,
} from "../utils/cards";
import { cutTwice, deal, shuffle } from "./deal";
import { phaseOf, turnOf } from "./stages";
import { playableCards } from "./tricks";
import type {
  Game,
  Move,
  NewGameOptions,
  Rejection,
  Result,
  Seat,
} from "../types";
import {
  copyCard,
  isDeck,
  isMove,
  isObject,
  isSeat,
  isSeed,
} from "../utils/validation";

// The move is not allowed, and why
const reject = (reason: Rejection): Result => ({ ok: false, reason });
// The move is allowed, and this is the game after it
const accept = (game: Game): Result => ({ ok: true, game });

// Deal a new game. The opener starts with the forced opening bid
export const createGame = (options: NewGameOptions): Result => {
  if (!isObject(options) || !isSeed(options.seed)) return reject("badSeed");
  const { seed, opener, deck } = options;
  if (!isSeat(opener)) return reject("badOpener");
  if (deck !== undefined && !isDeck(deck)) return reject("badDeck");

  // A new deck is shuffled. Last game's cards are only cut, twice
  const [cards, nextSeed] = deck
    ? cutTwice(deck.map(copyCard), seed)
    : shuffle(createDeck(), seed);

  return accept({
    opener,
    nextSeed,
    hands: deal(cards),
    auction: [{ seat: opener, amount: OPENING_BID }],
    contract: null,
    table: [],
    tricks: [],
  });
};

const PHASE_FOR_MOVE: Record<Move["type"], Phase> = {
  bid: Phase.Bidding,
  pass: Phase.Bidding,
  chooseTrump: Phase.ChoosingTrump,
  playCard: Phase.Playing,
  nextTrick: Phase.TrickDone,
};

type MoveOf<T extends Move["type"]> = Extract<Move, { type: T }>;

// Add the bid to the auction
const bid = (game: Game, { seat, amount }: MoveOf<"bid">): Result => {
  const error = bidError(currentBid(game.auction), amount);
  if (error) return reject(error);
  return accept({ ...game, auction: [...game.auction, { seat, amount }] });
};

// Take this seat out of the auction
const pass = (game: Game, { seat }: MoveOf<"pass">): Result =>
  accept({ ...game, auction: [...game.auction, { seat, amount: null }] });

// Set the trump and the teammate card, which the bid winner may not hold
const chooseTrump = (game: Game, move: MoveOf<"chooseTrump">): Result => {
  const teammateCard = copyCard(move.teammateCard);
  if (game.hands[move.seat].some(card => sameCard(card, teammateCard))) {
    return reject("teammateCardInHand");
  }
  return accept({ ...game, contract: { trump: move.trump, teammateCard } });
};

// Move the card from the hand to the table, if the player holds it and it follows
// suit
const playCard = (game: Game, move: MoveOf<"playCard">): Result => {
  const { seat } = move;
  const hand = game.hands[seat];
  const card = hand.find(held => sameCard(held, move.card));
  if (!card) return reject("cardNotInHand");
  if (!playableCards(hand, game.table).includes(card)) {
    return reject("mustFollowSuit");
  }

  const table = [...game.table, { seat, card }];
  const hands = game.hands.map((held, index) =>
    index === seat ? held.filter(other => other !== card) : held
  );
  // A full trick waits on the table until the "nextTrick" move. The last trick of
  // the game does not wait: it goes straight to the tricks, and the game is over
  const isTableFull = table.length === NUMBER_OF_PLAYERS;
  const isLastTrick = game.tricks.length === TRICKS_PER_GAME - 1;
  if (isTableFull && isLastTrick) {
    return accept({
      ...game,
      hands,
      table: [],
      tricks: [...game.tricks, table],
    });
  }
  return accept({ ...game, hands, table });
};

// Clear a full trick off the table
const nextTrick = (game: Game): Result =>
  accept({ ...game, table: [], tricks: [...game.tricks, game.table] });

// Returns a new game and leaves the one it is given untouched. The move is
// checked in full; the game must be one that this engine made.
export const applyMove = (game: Game, move: Move): Result => {
  // 1. Is it a move, and does this phase allow it?
  if (!isMove(move)) return reject("badMove");
  if (phaseOf(game) !== PHASE_FOR_MOVE[move.type]) return reject("wrongPhase");
  if (move.type === "nextTrick") return nextTrick(game);

  // 2. Is it this seat's turn?
  if (
    (move.type === "bid" || move.type === "pass") &&
    hasPassed(game.auction, move.seat)
  ) {
    return reject("alreadyPassed");
  }
  if (turnOf(game) !== move.seat) return reject("notYourTurn");

  // 3. Do the rules allow it?
  switch (move.type) {
    case "bid":
      return bid(game, move);
    case "pass":
      return pass(game, move);
    case "chooseTrump":
      return chooseTrump(game, move);
    case "playCard":
      return playCard(game, move);
  }
};

// Every move that might be open to this seat in this phase
const candidateMoves = (game: Game, seat: Seat): Move[] => {
  switch (phaseOf(game)) {
    case Phase.Bidding: {
      const moves: Move[] = [{ type: "pass", seat }];
      const lowest = minimumRaise(currentBid(game.auction));
      for (let amount = lowest; amount <= MAX_BID; amount += 5) {
        moves.push({ type: "bid", seat, amount });
      }
      return moves;
    }
    case Phase.ChoosingTrump:
      return SUITS.flatMap(trump =>
        createDeck().map(teammateCard => ({
          type: "chooseTrump" as const,
          seat,
          trump,
          teammateCard,
        }))
      );
    case Phase.Playing:
      return game.hands[seat].map(card => ({ type: "playCard", seat, card }));
    case Phase.TrickDone:
      return [{ type: "nextTrick" }];
    case Phase.GameOver:
      return [];
  }
};

// Exactly the moves applyMove would accept from this seat. "nextTrick" has no
// seat of its own, so it is offered to every seat
export const legalMoves = (game: Game, seat: Seat): Move[] =>
  isSeat(seat)
    ? candidateMoves(game, seat).filter(move => applyMove(game, move).ok)
    : [];
