// One test per rule in docs/rules.md for a single game, in the same order.
// The 30 second limit is left to whoever runs the timer
import { SEATS } from "../rules";
import { MoveType, Phase, Rejection, Suit } from "../types";
import { describe, expect, it } from "vitest";
import { bidWinner, currentBid } from "../core/bidding";
import { cut } from "../core/deal";
import { cardPoints, createDeck, sameCard } from "../utils/cards";
import { nextRandom } from "../utils/random";
import { applyMove, createGame, legalMoves } from "../core/game";
import {
  gameResult,
  isTeammateRevealed,
  cardsInPlayOrder,
  teammateOf,
  teamPoints,
  type GameResult,
} from "../core/scoring";
import {
  allPass,
  card,
  finishedGame,
  gameWithHands,
  playMoves,
  newGame,
  oneSuitEach,
  playRandomGame,
  suitHands,
  swapCards,
  outcomeOf,
  unwrap,
} from "./testHelpers";
import { phaseOf, turnOf } from "../core/phases";
import { trickWinner } from "../core/tricks";
import type { Card, Game, PlayedCard, Rank, Seat } from "../types";

const bid = (seat: Seat, amount: number) => ({
  type: MoveType.Bid as const,
  seat,
  amount,
});
const pass = (seat: Seat) => ({ type: MoveType.Pass as const, seat });
const play = (seat: Seat, rank: Rank, suit: Suit) => ({
  type: MoveType.PlayCard as const,
  seat,
  card: card(rank, suit),
});

// Opener 0 wins the bid, names a trump and the ace of hearts (held by seat 1)
const chooseTrump = (game: Game, trump: Suit = Suit.Spades): Game =>
  playMoves(allPass(game), {
    type: MoveType.ChooseTrump,
    seat: 0,
    trump,
    teammateCard: card(14, Suit.Hearts),
  });

describe("cards and points", () => {
  it("has 40 cards: 3, 5 and 7 to A in each of four suits, no 2, 4 or 6", () => {
    const deck = createDeck();
    expect(new Set(deck.map(c => `${c.rank} ${c.suit}`)).size).toBe(40);
    expect([...new Set(deck.map(c => c.rank))]).toEqual([
      3, 5, 7, 8, 9, 10, 11, 12, 13, 14,
    ]);
    expect(new Set(deck.map(c => c.suit)).size).toBe(4);
  });

  it("deals 10 cards to each player, losing none", () => {
    const game = newGame();
    expect(game.hands.map(hand => hand.length)).toEqual([10, 10, 10, 10]);
    expect(
      new Set(game.hands.flat().map(c => `${c.rank} ${c.suit}`)).size
    ).toBe(40);
  });

  it("ranks A highest, then K, Q, J, 10, 9, 8, 7, 5 and 3", () => {
    const order = [14, 13, 12, 11, 10, 9, 8, 7, 5, 3] as const;
    for (let i = 0; i < order.length - 1; i++) {
      const higher = order[i];
      const lower = order[i + 1];
      const trick: PlayedCard[] = [
        { seat: 0, card: card(lower, Suit.Clubs) },
        { seat: 1, card: card(higher, Suit.Clubs) },
      ];
      expect(trickWinner(trick, Suit.Spades)).toBe(1);
    }
  });

  it("counts 30 for the 3 of Spades, 10 for A to 10, 5 for a 5, 250 in all", () => {
    expect(cardPoints(card(3, Suit.Spades))).toBe(30);
    expect(cardPoints(card(3, Suit.Hearts))).toBe(0);
    for (const rank of [10, 11, 12, 13, 14] as const) {
      expect(cardPoints(card(rank, Suit.Diamonds))).toBe(10);
    }
    expect(cardPoints(card(5, Suit.Clubs))).toBe(5);
    expect(cardPoints(card(9, Suit.Clubs))).toBe(0);
    expect(createDeck().reduce((sum, c) => sum + cardPoints(c), 0)).toBe(250);
  });
});

describe("bidding", () => {
  it("starts with the opener bidding 165 and the next seat to act", () => {
    const game = newGame(1, 2);
    expect(game.auction).toEqual([{ seat: 2, amount: 165 }]);
    expect(turnOf(game)).toBe(3);
  });

  it("goes round the table, each player raising or passing", () => {
    let game = newGame();
    for (const seat of [1, 2, 3, 0, 1] as const) {
      expect(turnOf(game)).toBe(seat);
      game = playMoves(game, bid(seat, currentBid(game.auction) + 5));
    }
    expect(outcomeOf(applyMove(game, bid(3, 200)))).toBe(Rejection.NotYourTurn);
  });

  it("needs a raise of at least 5 below 200", () => {
    const game = newGame();
    expect(outcomeOf(applyMove(game, bid(1, 165)))).toBe(Rejection.InvalidBid);
    expect(currentBid(playMoves(game, bid(1, 170)).auction)).toBe(170);
    expect(currentBid(playMoves(game, bid(1, 200)).auction)).toBe(200);
  });

  it("needs a raise of at least 10 from 200", () => {
    const game = playMoves(newGame(), bid(1, 200));
    expect(outcomeOf(applyMove(game, bid(2, 205)))).toBe(Rejection.InvalidBid);
    expect(currentBid(playMoves(game, bid(2, 210)).auction)).toBe(210);
  });

  it("allows 250 at most", () => {
    const game = newGame();
    expect(outcomeOf(applyMove(game, bid(1, 260)))).toBe(Rejection.InvalidBid);
    const top = playMoves(game, bid(1, 250));
    expect(legalMoves(top, 2)).toEqual([pass(2)]);
  });

  it("takes multiples of 5 up to 200 and multiples of 10 above", () => {
    const game = newGame();
    expect(outcomeOf(applyMove(game, bid(1, 172)))).toBe(Rejection.InvalidBid);
    expect(outcomeOf(applyMove(game, bid(1, 215)))).toBe(Rejection.InvalidBid);
    const at195 = playMoves(game, bid(1, 195));
    expect(outcomeOf(applyMove(at195, bid(2, 205)))).toBe(Rejection.InvalidBid);
    expect(currentBid(playMoves(at195, bid(2, 200)).auction)).toBe(200);
    expect(currentBid(playMoves(at195, bid(2, 210)).auction)).toBe(210);
    const amounts = legalMoves(game, 1).flatMap(m =>
      m.type === MoveType.Bid ? [m.amount] : []
    );
    expect(amounts).toEqual([
      170, 175, 180, 185, 190, 195, 200, 210, 220, 230, 240, 250,
    ]);
  });

  it("does not let a player who has passed bid again", () => {
    const game = playMoves(newGame(), pass(1), bid(2, 170), bid(3, 175));
    const later = playMoves(game, bid(0, 180));
    expect(turnOf(later)).toBe(2);
    expect(outcomeOf(applyMove(later, bid(1, 185)))).toBe(
      Rejection.AlreadyPassed
    );
    expect(outcomeOf(applyMove(later, pass(1)))).toBe(Rejection.AlreadyPassed);
  });

  it("makes the last player who has not passed the bid winner", () => {
    const game = playMoves(
      newGame(),
      bid(1, 170),
      pass(2),
      bid(3, 175),
      pass(0),
      pass(1)
    );
    expect(bidWinner(game.auction)).toBe(3);
    expect(phaseOf(game)).toBe(Phase.ChoosingTrump);
  });
});

describe("trump and teammate", () => {
  it("lets the bid winner alone choose a trump and a teammate card", () => {
    const game = allPass(oneSuitEach());
    const choice = {
      type: MoveType.ChooseTrump as const,
      trump: Suit.Clubs,
      teammateCard: card(3, Suit.Diamonds),
    };
    expect(outcomeOf(applyMove(game, { ...choice, seat: 1 }))).toBe(
      Rejection.NotYourTurn
    );
    expect(playMoves(game, { ...choice, seat: 0 }).contract).toEqual({
      trump: Suit.Clubs,
      teammateCard: card(3, Suit.Diamonds),
    });
  });

  it("allows any teammate card that is not in the bid winner's own hand", () => {
    const game = allPass(oneSuitEach());
    const choices = legalMoves(game, 0);
    // 30 cards are outside the hand, for each of 4 trumps
    expect(choices).toHaveLength(120);
    expect(
      outcomeOf(
        applyMove(game, {
          type: MoveType.ChooseTrump,
          seat: 0,
          trump: Suit.Hearts,
          teammateCard: card(14, Suit.Spades),
        })
      )
    ).toBe(Rejection.TeammateCardInHand);
  });

  it("puts the holder of the teammate card on the bid winner's team", () => {
    expect(teammateOf(chooseTrump(oneSuitEach()))).toBe(1);
  });

  it("makes the teams public once the teammate card is played", () => {
    let game = chooseTrump(oneSuitEach());
    expect(isTeammateRevealed(game)).toBe(false);
    game = playMoves(game, play(0, 14, Suit.Spades));
    expect(isTeammateRevealed(game)).toBe(false);
    game = playMoves(game, play(1, 14, Suit.Hearts));
    expect(isTeammateRevealed(game)).toBe(true);
    expect(teammateOf(game)).toBe(1);
  });

  it("keeps the teams public after the trick is cleared", () => {
    const game = playMoves(
      chooseTrump(oneSuitEach()),
      play(0, 14, Suit.Spades),
      play(1, 14, Suit.Hearts),
      play(2, 3, Suit.Clubs),
      play(3, 3, Suit.Diamonds),
      { type: MoveType.NextTrick }
    );
    expect(isTeammateRevealed(game)).toBe(true);
    expect(teammateOf(game)).toBe(1);
  });

  it("gives points to the bid winner's team, even if another seat opened", () => {
    // Seat 2 opens, seat 3 wins the bid and seat 1 holds the teammate card
    const game = playMoves(
      oneSuitEach(2),
      bid(3, 170),
      pass(0),
      pass(1),
      pass(2),
      {
        type: MoveType.ChooseTrump,
        seat: 3,
        trump: Suit.Diamonds,
        teammateCard: card(14, Suit.Hearts),
      },
      play(2, 14, Suit.Clubs),
      play(3, 3, Suit.Diamonds),
      play(0, 3, Suit.Spades),
      play(1, 3, Suit.Hearts)
    );
    expect(teamPoints(game)).toEqual({ bidding: 40, defending: 0 });
  });

  it("makes the other two players the defenders", () => {
    // One trick in which the trump decides who of seats 1 and 2 wins
    const pointsWith = (trump: Suit) =>
      teamPoints(
        playMoves(
          chooseTrump(oneSuitEach(), trump),
          play(0, 14, Suit.Spades),
          play(1, 14, Suit.Hearts),
          play(2, 3, Suit.Clubs),
          play(3, 3, Suit.Diamonds)
        )
      );
    expect(pointsWith(Suit.Hearts)).toEqual({ bidding: 20, defending: 0 });
    expect(pointsWith(Suit.Clubs)).toEqual({ bidding: 0, defending: 20 });
  });
});

describe("playing", () => {
  it("has 10 tricks, each player playing one card in each", () => {
    const { game, moves } = playRandomGame(newGame(3), 3);
    expect(game.tricks).toHaveLength(10);
    // The last card ends the game: there is no next trick to start
    const nextTricks = moves.filter(each => each.type === MoveType.NextTrick);
    expect(nextTricks).toHaveLength(9);
    for (const trick of game.tricks) {
      expect(trick.map(p => p.seat).sort()).toEqual([...SEATS]);
    }
    expect(phaseOf(game)).toBe(Phase.GameOver);
  });

  it("has the opener lead the first trick, even if another won the bid", () => {
    let game = playMoves(
      oneSuitEach(2),
      bid(3, 170),
      pass(0),
      pass(1),
      pass(2)
    );
    game = playMoves(game, {
      type: MoveType.ChooseTrump,
      seat: 3,
      trump: Suit.Spades,
      teammateCard: card(14, Suit.Hearts),
    });
    expect(turnOf(game)).toBe(2);
  });

  it("makes players follow the led suit if they can", () => {
    // Seat 1 holds one spade, the 3, and seat 0 the other nine
    const hands = swapCards(
      suitHands(),
      card(3, Suit.Spades),
      card(3, Suit.Hearts)
    );
    const game = playMoves(
      chooseTrump(gameWithHands(hands)),
      play(0, 14, Suit.Spades)
    );

    expect(outcomeOf(applyMove(game, play(1, 14, Suit.Hearts)))).toBe(
      Rejection.MustFollowSuit
    );
    expect(legalMoves(game, 1)).toEqual([play(1, 3, Suit.Spades)]);
  });

  it("makes players follow the first card, not the last one played", () => {
    // Seat 1 holds no spade. Seat 2 holds one, the 3, and nine clubs
    const hands = swapCards(
      suitHands(),
      card(3, Suit.Spades),
      card(3, Suit.Clubs)
    );
    const game = playMoves(
      chooseTrump(gameWithHands(hands)),
      play(0, 14, Suit.Spades),
      play(1, 3, Suit.Hearts)
    );
    expect(legalMoves(game, 2)).toEqual([play(2, 3, Suit.Spades)]);
  });

  it("lets a player who cannot follow play any card, including a trump", () => {
    const game = playMoves(
      chooseTrump(oneSuitEach(), Suit.Hearts),
      play(0, 14, Suit.Spades)
    );
    expect(legalMoves(game, 1)).toHaveLength(10);
  });

  it("gives the trick to the highest trump", () => {
    const trick: PlayedCard[] = [
      { seat: 0, card: card(14, Suit.Clubs) },
      { seat: 1, card: card(3, Suit.Hearts) },
      { seat: 2, card: card(7, Suit.Hearts) },
      { seat: 3, card: card(13, Suit.Clubs) },
    ];
    expect(trickWinner(trick, Suit.Hearts)).toBe(2);
  });

  it("gives a trick with no trump to the highest card of the led suit", () => {
    const trick: PlayedCard[] = [
      { seat: 0, card: card(7, Suit.Clubs) },
      { seat: 1, card: card(14, Suit.Diamonds) },
      { seat: 2, card: card(9, Suit.Clubs) },
      { seat: 3, card: card(14, Suit.Spades) },
    ];
    expect(trickWinner(trick, Suit.Hearts)).toBe(2);
  });

  it("gives the winner the points and the lead of the next trick", () => {
    let game = chooseTrump(oneSuitEach(), Suit.Hearts);
    game = playMoves(
      game,
      play(0, 14, Suit.Spades),
      play(1, 3, Suit.Hearts),
      play(2, 13, Suit.Clubs),
      play(3, 5, Suit.Diamonds)
    );
    expect(phaseOf(game)).toBe(Phase.TrickDone);
    expect(teamPoints(game)).toEqual({ bidding: 25, defending: 0 });
    game = playMoves(game, { type: MoveType.NextTrick });
    expect(turnOf(game)).toBe(1);
    expect(game.table).toEqual([]);
  });

  it("gives the lead to the winner of the last trick, not an earlier one", () => {
    // Seat 1 holds every heart but the ace, which seat 2 holds
    const hands = swapCards(
      suitHands(),
      card(14, Suit.Hearts),
      card(14, Suit.Clubs)
    );
    let game = chooseTrump(gameWithHands(hands), Suit.Hearts);
    game = playMoves(
      game,
      play(0, 14, Suit.Spades),
      play(1, 3, Suit.Hearts),
      play(2, 3, Suit.Clubs),
      play(3, 3, Suit.Diamonds),
      { type: MoveType.NextTrick }
    );
    expect(turnOf(game)).toBe(1);
    game = playMoves(
      game,
      play(1, 5, Suit.Hearts),
      play(2, 14, Suit.Hearts),
      play(3, 5, Suit.Diamonds),
      play(0, 5, Suit.Spades),
      { type: MoveType.NextTrick }
    );
    expect(turnOf(game)).toBe(2);
  });

  it("lists the cards in the order they were played, even during a trick", () => {
    const game = playMoves(
      chooseTrump(oneSuitEach()),
      play(0, 14, Suit.Spades),
      play(1, 3, Suit.Hearts),
      play(2, 3, Suit.Clubs),
      play(3, 3, Suit.Diamonds),
      { type: MoveType.NextTrick },
      play(0, 5, Suit.Spades),
      play(1, 5, Suit.Hearts)
    );
    expect(cardsInPlayOrder(game)).toEqual([
      card(14, Suit.Spades),
      card(3, Suit.Hearts),
      card(3, Suit.Clubs),
      card(3, Suit.Diamonds),
      card(5, Suit.Spades),
      card(5, Suit.Hearts),
    ]);
  });
});

describe("scoring", () => {
  const result = (amount: number, taken: number) =>
    gameResult(finishedGame(amount, taken)) as GameResult;

  it("counts the bid as made when the team takes exactly the bid", () => {
    expect(result(180, 180).bidMade).toBe(true);
    expect(result(180, 175).bidMade).toBe(false);
  });

  it("scores a made bid as bid + 20, bid and 0", () => {
    expect(result(180, 195).scores).toEqual([200, 0, 180, 0]);
  });

  it("scores all 250 points as bid + 70 and bid + 50", () => {
    expect(result(180, 250).whitewash).toBe(true);
    expect(result(180, 250).scores).toEqual([250, 0, 230, 0]);
  });

  it("scores a failed bid as 0 for the team and the bid for each defender", () => {
    expect(result(180, 175).scores).toEqual([0, 180, 0, 180]);
  });

  it("adds no bonus for a high total short of 250", () => {
    expect(result(180, 245).whitewash).toBe(false);
  });

  it("gives no result before the game is over", () => {
    expect(gameResult(newGame())).toBeNull();
  });
});

describe("dealing", () => {
  it("shuffles when there is no last game", () => {
    expect(newGame(1).hands).not.toEqual(newGame(2).hands);
  });

  it("only cuts the last game's cards, twice, without shuffling", () => {
    const first = playRandomGame(newGame(5), 5).game;
    const deck = cardsInPlayOrder(first);
    const seed = first.nextSeed;
    const next = unwrap(createGame({ seed, opener: 1, deck }));

    const [cutOnce, seedForSecondCut] = cut(deck, seed);
    const [cutAgain] = cut(cutOnce, seedForSecondCut);
    expect(next.hands.map(sorted)).toEqual(dealtHands(cutAgain));
  });

  it("cuts by moving at least one card from the top to the bottom", () => {
    const deck = createDeck();
    for (let seed = 0; seed < 200; seed++) {
      const [after] = cut(deck, seed);
      const cardsMoved = deck.findIndex(each => sameCard(each, after[0]));
      expect(cardsMoved).toBeGreaterThan(0);
      expect(after).toEqual([
        ...deck.slice(cardsMoved),
        ...deck.slice(0, cardsMoved),
      ]);
    }
  });

  it("gives the next game a fresh seed, past every random number used", () => {
    // A shuffle uses 39 random numbers, one for each card but the first
    expect(newGame(1).nextSeed).toBe(seedAfter(1, 39));

    // The two cuts use one each
    const deck = createDeck();
    const cutGame = unwrap(createGame({ seed: 1, opener: 0, deck }));
    expect(cutGame.nextSeed).toBe(seedAfter(1, 2));
  });
});

// The seed that is left after using this many random numbers
const seedAfter = (seed: number, numbersUsed: number): number => {
  let current = seed;
  for (let i = 0; i < numbersUsed; i++) {
    [, current] = nextRandom(current);
  }
  return current;
};

// The cards of a hand as text, in a fixed order, so that hands can be compared
const sorted = (hand: Card[]) => hand.map(c => `${c.suit} ${c.rank}`).sort();

// Deals this deck by hand, without the engine: cards 1 to 16 go out 4 to a seat,
// cards 17 to 32 the same, and cards 33 to 40 go out 2 to a seat
const dealtHands = (deck: Card[]) =>
  SEATS.map(seat =>
    sorted([
      ...deck.slice(seat * 4, seat * 4 + 4),
      ...deck.slice(16 + seat * 4, 20 + seat * 4),
      ...deck.slice(32 + seat * 2, 34 + seat * 2),
    ])
  );
