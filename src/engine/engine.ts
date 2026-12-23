import {
  bidError,
  currentBid,
  hasPassed,
  MAX_BID,
  minimumRaise,
  OPENING_BID,
} from "./bidding";
import { createDeck, sameCard, SUITS, TRICKS_PER_GAME } from "./cards";
import { cut, deal, shuffle } from "./deal";
import { phaseOf, playableCards, turnOf } from "./tricks";
import type {
  Game,
  Move,
  NewGameOptions,
  Phase,
  Rejection,
  Result,
  Seat,
} from "./types";
import {
  copyCard,
  isDeck,
  isMove,
  isObject,
  isSeat,
  isSeed,
} from "./validation";

const reject = (reason: Rejection): Result => ({ ok: false, reason });
const accept = (game: Game): Result => ({ ok: true, game });

export const createGame = (options: NewGameOptions): Result => {
  if (!isObject(options) || !isSeed(options.seed)) return reject("badSeed");
  const { seed, opener, deck } = options;
  if (!isSeat(opener)) return reject("badOpener");
  if (deck !== undefined && !isDeck(deck)) return reject("badDeck");

  // A new deck is shuffled. Last game's cards are only cut, twice
  let [cards, rng] = deck
    ? cut(deck.map(copyCard), seed)
    : shuffle(createDeck(), seed);
  if (deck) [cards, rng] = cut(cards, rng);

  return accept({
    opener,
    rng,
    hands: deal(cards),
    auction: [{ seat: opener, amount: OPENING_BID }],
    contract: null,
    table: [],
    tricks: [],
  });
};

const PHASE_FOR_MOVE: Record<Move["type"], Phase> = {
  bid: "bidding",
  pass: "bidding",
  chooseTrump: "choosingTrump",
  playCard: "playing",
  nextTrick: "trickDone",
};

// Returns a new game and leaves the one it is given untouched. The move is
// checked in full; the game must be one that this engine made.
export const applyMove = (game: Game, move: Move): Result => {
  if (!isMove(move)) return reject("badMove");
  if (phaseOf(game) !== PHASE_FOR_MOVE[move.type]) return reject("wrongPhase");

  if (move.type === "nextTrick") {
    return accept({
      ...game,
      table: [],
      tricks: [...game.tricks, game.table],
    });
  }

  const { seat } = move;
  if (move.type === "bid" || move.type === "pass") {
    if (hasPassed(game.auction, seat)) return reject("alreadyPassed");
  }
  if (turnOf(game) !== seat) return reject("notYourTurn");

  switch (move.type) {
    case "bid": {
      const error = bidError(currentBid(game.auction), move.amount);
      if (error) return reject(error);
      return accept({
        ...game,
        auction: [...game.auction, { seat, amount: move.amount }],
      });
    }
    case "pass":
      return accept({
        ...game,
        auction: [...game.auction, { seat, amount: null }],
      });
    case "chooseTrump": {
      const teammateCard = copyCard(move.teammateCard);
      if (game.hands[seat].some(card => sameCard(card, teammateCard))) {
        return reject("teammateCardInHand");
      }
      return accept({
        ...game,
        contract: { trump: move.trump, teammateCard },
      });
    }
    case "playCard": {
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
      // The last trick has no "next trick" move: the game is simply over
      const isLastCard =
        table.length === 4 && game.tricks.length === TRICKS_PER_GAME - 1;
      return accept({
        ...game,
        hands,
        table: isLastCard ? [] : table,
        tricks: isLastCard ? [...game.tricks, table] : game.tricks,
      });
    }
  }
};

// Every move that might be open to this seat in this phase
const candidateMoves = (game: Game, seat: Seat): Move[] => {
  switch (phaseOf(game)) {
    case "bidding": {
      const moves: Move[] = [{ type: "pass", seat }];
      const lowest = minimumRaise(currentBid(game.auction));
      for (let amount = lowest; amount <= MAX_BID; amount += 5) {
        moves.push({ type: "bid", seat, amount });
      }
      return moves;
    }
    case "choosingTrump":
      return SUITS.flatMap(trump =>
        createDeck().map(teammateCard => ({
          type: "chooseTrump" as const,
          seat,
          trump,
          teammateCard,
        }))
      );
    case "playing":
      return game.hands[seat].map(card => ({ type: "playCard", seat, card }));
    case "trickDone":
      return [{ type: "nextTrick" }];
    case "gameOver":
      return [];
  }
};

// Exactly the moves applyMove would accept from this seat. "nextTrick" has no
// seat of its own, so it is offered to every seat
export const legalMoves = (game: Game, seat: Seat): Move[] =>
  isSeat(seat)
    ? candidateMoves(game, seat).filter(move => applyMove(game, move).ok)
    : [];
