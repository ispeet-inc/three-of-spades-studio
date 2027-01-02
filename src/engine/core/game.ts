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
import type { Game, Move, NewGameOptions, Result, Seat } from "../types";
import { currentBid, hasPassed, isValidBid, lowestNextBid } from "./bidding";
import { cutTwice, deal, shuffle } from "./deal";
import { phaseOf, turnOf } from "./phases";
import { playableCards } from "./tricks";
import { createDeck, includesCard, sameCard } from "../utils/cards";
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

  // A new deck is shuffled. After that, as at a real table, each game is dealt
  // from the cards of the one before it, which are only cut, twice
  const isNewDeck = deck === undefined;
  const [cards, nextSeed] = isNewDeck
    ? shuffle(createDeck(), seed)
    : cutTwice(deck.map(copyCard), seed);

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

// One kind of move, picked from the Move list in types.ts. MoveOf<MoveType.Bid> is
// the bid move, with its seat and amount
type MoveOf<T extends Move["type"]> = Extract<Move, { type: T }>;

// Add the bid to the auction
const bid = (game: Game, move: MoveOf<MoveType.Bid>): Result => {
  const { seat, amount } = move;
  const bidToBeat = currentBid(game.auction);
  if (!isValidBid(bidToBeat, amount)) {
    return reject(Rejection.InvalidBid);
  }
  return accept({ ...game, auction: [...game.auction, { seat, amount }] });
};

// Add the pass to the auction, which takes this seat out of the bidding
const pass = (game: Game, move: MoveOf<MoveType.Pass>): Result => {
  const { seat } = move;
  return accept({
    ...game,
    auction: [...game.auction, { seat, amount: null }],
  });
};

// Set the trump and the teammate card
const chooseTrump = (
  game: Game,
  move: MoveOf<MoveType.ChooseTrump>
): Result => {
  const { seat, trump } = move;
  const teammateCard = copyCard(move.teammateCard);

  // Bid winners cannot pick a card they hold: they would be their own teammate
  if (includesCard(game.hands[seat], teammateCard)) {
    return reject(Rejection.TeammateCardInHand);
  }
  return accept({ ...game, contract: { trump, teammateCard } });
};

// Move a card from the player's hand to the table
const playCard = (game: Game, move: MoveOf<MoveType.PlayCard>): Result => {
  const { seat } = move;
  const card = copyCard(move.card);
  const hand = game.hands[seat];
  if (!includesCard(hand, card)) return reject(Rejection.CardNotInHand);
  if (!includesCard(playableCards(hand, game.table), card)) {
    return reject(Rejection.MustFollowSuit);
  }

  const table = [...game.table, { seat, card }];
  // Take the card out of this player's hand. This changes a copy of the hands,
  // because the game passed in must stay as it was
  const hands = [...game.hands];
  hands[seat] = hand.filter(held => !sameCard(held, card));

  // When all four cards are down, the trick stays on the table so that players
  // can see it, until a NextTrick move clears it. Nothing comes after the last
  // trick of the game, so that one is cleared here and the game is over
  const isTableFull = table.length === NUMBER_OF_PLAYERS;
  const isLastTrick = game.tricks.length === TRICKS_PER_GAME - 1;
  if (isTableFull && isLastTrick) {
    const tricks = [...game.tricks, table];
    return accept({ ...game, hands, table: [], tricks });
  }
  return accept({ ...game, hands, table });
};

// Clear a full trick off the table, so that the next one can start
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

// Make a move: returns the game after it, or the reason it is not allowed. The
// game passed in is not changed. The move can come from anyone, so it is checked in
// full, but the game must be one that this engine made
export const applyMove = (game: Game, move: Move): Result => {
  // 1. Is it a move, and does this phase allow it?
  if (!isMove(move)) return reject(Rejection.BadMove);
  if (phaseOf(game) !== PHASE_FOR_MOVE[move.type]) {
    return reject(Rejection.WrongPhase);
  }

  // Any player may clear a full trick, so there is no turn to check
  if (move.type === MoveType.NextTrick) return nextTrick(game);

  // 2. Is it this seat's turn? A player who has passed gets no more turns in the
  // bidding, so they get a clearer reason than "not your turn"
  const isBidding = move.type === MoveType.Bid || move.type === MoveType.Pass;
  if (isBidding && hasPassed(game.auction, move.seat)) {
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

// Every move this seat could try in this phase. Some may break the rules:
// legalMoves takes those out
const candidateMoves = (game: Game, seat: Seat): Move[] => {
  const moves: Move[] = [];
  switch (phaseOf(game)) {
    case Phase.Bidding: {
      moves.push({ type: MoveType.Pass, seat });
      const lowest = lowestNextBid(currentBid(game.auction));
      for (let amount = lowest; amount <= MAX_BID; amount += SMALL_BID_STEP) {
        moves.push({ type: MoveType.Bid, seat, amount });
      }
      break;
    }
    case Phase.ChoosingTrump:
      for (const trump of SUITS) {
        for (const teammateCard of createDeck()) {
          moves.push({ type: MoveType.ChooseTrump, seat, trump, teammateCard });
        }
      }
      break;
    case Phase.Playing:
      for (const card of game.hands[seat]) {
        moves.push({ type: MoveType.PlayCard, seat, card });
      }
      break;
    case Phase.TrickDone:
      moves.push({ type: MoveType.NextTrick });
      break;
    case Phase.GameOver:
      break;
  }
  return moves;
};

// Every move this seat is allowed to make now. It tries each one with applyMove,
// so it never offers a move that would be refused
export const legalMoves = (game: Game, seat: Seat): Move[] => {
  if (!isSeat(seat)) return [];
  return candidateMoves(game, seat).filter(move => applyMove(game, move).ok);
};
