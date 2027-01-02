// Start here: createGame deals a game, and applyMove takes it one move further
import {
  MAX_BID,
  NUMBER_OF_PLAYERS,
  OPENING_BID,
  SMALL_BID_STEP,
  SUITS,
  TRICKS_PER_GAME,
} from "../rules";
import { MoveType, Phase, Rejection } from "../types";
import { bidError, currentBid, hasPassed, minimumRaise } from "./bidding";
import { createDeck, sameCard } from "../utils/cards";
import { cutTwice, deal, shuffle } from "./deal";
import { phaseOf, turnOf } from "./stages";
import { playableCards } from "./tricks";
import type { Game, Move, NewGameOptions, Result, Seat } from "../types";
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
  if (!isObject(options) || !isSeed(options.seed)) {
    return reject(Rejection.BadSeed);
  }
  const { seed, opener, deck } = options;
  if (!isSeat(opener)) return reject(Rejection.BadOpener);
  if (deck !== undefined && !isDeck(deck)) return reject(Rejection.BadDeck);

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

type MoveOf<T extends Move["type"]> = Extract<Move, { type: T }>;

// Add the bid to the auction
const bid = (game: Game, { seat, amount }: MoveOf<MoveType.Bid>): Result => {
  const error = bidError(currentBid(game.auction), amount);
  if (error) return reject(error);
  return accept({ ...game, auction: [...game.auction, { seat, amount }] });
};

// Take this seat out of the auction
const pass = (game: Game, { seat }: MoveOf<MoveType.Pass>): Result =>
  accept({ ...game, auction: [...game.auction, { seat, amount: null }] });

// Set the trump and the teammate card, which the bid winner may not hold
const chooseTrump = (
  game: Game,
  move: MoveOf<MoveType.ChooseTrump>
): Result => {
  const teammateCard = copyCard(move.teammateCard);
  if (game.hands[move.seat].some(card => sameCard(card, teammateCard))) {
    return reject(Rejection.TeammateCardInHand);
  }
  return accept({ ...game, contract: { trump: move.trump, teammateCard } });
};

// Move the card from the hand to the table, if the player holds it and it follows
// suit
const playCard = (game: Game, move: MoveOf<MoveType.PlayCard>): Result => {
  const { seat } = move;
  const hand = game.hands[seat];
  const card = hand.find(held => sameCard(held, move.card));
  if (!card) return reject(Rejection.CardNotInHand);
  if (!playableCards(hand, game.table).includes(card)) {
    return reject(Rejection.MustFollowSuit);
  }

  const table = [...game.table, { seat, card }];
  const hands = game.hands.map((held, index) =>
    index === seat ? held.filter(other => other !== card) : held
  );
  // A full trick waits on the table until the NextTrick move. The last trick of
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

// The phase in which each move is allowed. applyMove refuses a move made in any
// other phase, such as a card played during the bidding
const PHASE_FOR_MOVE: Record<MoveType, Phase> = {
  [MoveType.Bid]: Phase.Bidding,
  [MoveType.Pass]: Phase.Bidding,
  [MoveType.ChooseTrump]: Phase.ChoosingTrump,
  [MoveType.PlayCard]: Phase.Playing,
  [MoveType.NextTrick]: Phase.TrickDone,
};

// Returns a new game and leaves the one it is given untouched. The move is
// checked in full; the game must be one that this engine made.
export const applyMove = (game: Game, move: Move): Result => {
  // 1. Is it a move, and does this phase allow it?
  if (!isMove(move)) return reject(Rejection.BadMove);
  if (phaseOf(game) !== PHASE_FOR_MOVE[move.type]) {
    return reject(Rejection.WrongPhase);
  }
  if (move.type === MoveType.NextTrick) return nextTrick(game);

  // 2. Is it this seat's turn?
  if (
    (move.type === MoveType.Bid || move.type === MoveType.Pass) &&
    hasPassed(game.auction, move.seat)
  ) {
    return reject(Rejection.AlreadyPassed);
  }
  if (turnOf(game) !== move.seat) return reject(Rejection.NotYourTurn);

  // 3. Do the rules allow it?
  switch (move.type) {
    case MoveType.Bid:
      return bid(game, move);
    case MoveType.Pass:
      return pass(game, move);
    case MoveType.ChooseTrump:
      return chooseTrump(game, move);
    case MoveType.PlayCard:
      return playCard(game, move);
  }
};

// Every move that might be open to this seat in this phase
const candidateMoves = (game: Game, seat: Seat): Move[] => {
  switch (phaseOf(game)) {
    case Phase.Bidding: {
      const moves: Move[] = [{ type: MoveType.Pass, seat }];
      const lowest = minimumRaise(currentBid(game.auction));
      for (let amount = lowest; amount <= MAX_BID; amount += SMALL_BID_STEP) {
        moves.push({ type: MoveType.Bid, seat, amount });
      }
      return moves;
    }
    case Phase.ChoosingTrump:
      return SUITS.flatMap(trump =>
        createDeck().map(teammateCard => ({
          type: MoveType.ChooseTrump,
          seat,
          trump,
          teammateCard,
        }))
      );
    case Phase.Playing:
      return game.hands[seat].map(card => ({
        type: MoveType.PlayCard,
        seat,
        card,
      }));
    case Phase.TrickDone:
      return [{ type: MoveType.NextTrick }];
    case Phase.GameOver:
      return [];
  }
};

// Exactly the moves applyMove would accept from this seat. NextTrick has no
// seat of its own, so it is offered to every seat
export const legalMoves = (game: Game, seat: Seat): Move[] =>
  isSeat(seat)
    ? candidateMoves(game, seat).filter(move => applyMove(game, move).ok)
    : [];
