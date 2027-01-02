// One test per rule in docs/rules.md for a single game, in the same order.
// The 30 second limit is left to whoever runs the timer
import { SEATS } from "../rules";
import { MoveType, Phase, Rejection, Suit } from "../types";
import { describe, expect, it } from "vitest";
import { bidWinner, currentBid } from "../core/bidding";
import { cardPoints, createDeck } from "../utils/cards";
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
  move,
  newGame,
  oneSuitEach,
  playRandomGame,
  reason,
  unwrap,
} from "./testHelpers";
import { phaseOf, turnOf } from "../core/stages";
import { trickWinner } from "../core/tricks";
import type { Game, PlayedCard, Seat } from "../types";

const bid = (seat: Seat, amount: number) => ({
  type: MoveType.Bid as const,
  seat,
  amount,
});
const pass = (seat: Seat) => ({ type: MoveType.Pass as const, seat });
const play = (
  seat: Seat,
  rank: Parameters<typeof card>[0],
  suit: Suit.Spades
) => ({
  type: MoveType.PlayCard as const,
  seat,
  card: card(rank, suit),
});

// Opener 0 wins the bid, names a trump and the ace of hearts (held by seat 1)
const chooseTrump = (game: Game, trump: Suit = Suit.Spades): Game =>
  move(allPass(game), {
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
    order.slice(1).forEach((lower, i) => {
      const trick: PlayedCard[] = [
        { seat: 0, card: card(lower, Suit.Clubs) },
        { seat: 1, card: card(order[i], Suit.Clubs) },
      ];
      expect(trickWinner(trick, Suit.Spades)).toBe(1);
    });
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
      game = move(game, bid(seat, currentBid(game.auction) + 5));
    }
    expect(reason(applyMove(game, bid(3, 200)))).toBe(Rejection.NotYourTurn);
  });

  it("needs a raise of at least 5 below 200", () => {
    const game = newGame();
    expect(reason(applyMove(game, bid(1, 165)))).toBe(Rejection.BidTooLow);
    expect(currentBid(move(game, bid(1, 170)).auction)).toBe(170);
    expect(currentBid(move(game, bid(1, 200)).auction)).toBe(200);
  });

  it("needs a raise of at least 10 from 200", () => {
    const game = move(newGame(), bid(1, 200));
    expect(reason(applyMove(game, bid(2, 205)))).toBe(Rejection.BidTooLow);
    expect(currentBid(move(game, bid(2, 210)).auction)).toBe(210);
  });

  it("allows 250 at most", () => {
    const game = newGame();
    expect(reason(applyMove(game, bid(1, 260)))).toBe(Rejection.BidTooHigh);
    const top = move(game, bid(1, 250));
    expect(legalMoves(top, 2)).toEqual([pass(2)]);
  });

  it("takes multiples of 5 up to 200 and multiples of 10 above", () => {
    const game = newGame();
    expect(reason(applyMove(game, bid(1, 172)))).toBe(Rejection.BidStep);
    expect(reason(applyMove(game, bid(1, 215)))).toBe(Rejection.BidStep);
    const at195 = move(game, bid(1, 195));
    expect(reason(applyMove(at195, bid(2, 205)))).toBe(Rejection.BidStep);
    expect(currentBid(move(at195, bid(2, 200)).auction)).toBe(200);
    expect(currentBid(move(at195, bid(2, 210)).auction)).toBe(210);
    const amounts = legalMoves(game, 1).flatMap(m =>
      m.type === MoveType.Bid ? [m.amount] : []
    );
    expect(amounts).toEqual([
      170, 175, 180, 185, 190, 195, 200, 210, 220, 230, 240, 250,
    ]);
  });

  it("does not let a player who has passed bid again", () => {
    const game = move(newGame(), pass(1), bid(2, 170), bid(3, 175));
    const later = move(game, bid(0, 180));
    expect(turnOf(later)).toBe(2);
    expect(reason(applyMove(later, bid(1, 185)))).toBe(Rejection.AlreadyPassed);
    expect(reason(applyMove(later, pass(1)))).toBe(Rejection.AlreadyPassed);
  });

  it("makes the last player who has not passed the bid winner", () => {
    const game = move(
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
    expect(reason(applyMove(game, { ...choice, seat: 1 }))).toBe(
      Rejection.NotYourTurn
    );
    expect(move(game, { ...choice, seat: 0 }).contract).toEqual({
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
      reason(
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
    game = move(game, play(0, 14, Suit.Spades));
    expect(isTeammateRevealed(game)).toBe(false);
    game = move(game, {
      type: MoveType.PlayCard,
      seat: 1,
      card: card(14, Suit.Hearts),
    });
    expect(isTeammateRevealed(game)).toBe(true);
    expect(teammateOf(game)).toBe(1);
  });

  it("makes the other two players the defenders", () => {
    // One trick in which the trump decides who of seats 1 and 2 wins
    const pointsWith = (trump: Suit) =>
      teamPoints(
        move(
          chooseTrump(oneSuitEach(), trump),
          play(0, 14, Suit.Spades),
          { type: MoveType.PlayCard, seat: 1, card: card(14, Suit.Hearts) },
          { type: MoveType.PlayCard, seat: 2, card: card(3, Suit.Clubs) },
          { type: MoveType.PlayCard, seat: 3, card: card(3, Suit.Diamonds) }
        )
      );
    expect(pointsWith(Suit.Hearts)).toEqual({ bidding: 20, defending: 0 });
    expect(pointsWith(Suit.Clubs)).toEqual({ bidding: 0, defending: 20 });
  });
});

describe("playing", () => {
  it("has 10 tricks, each player playing one card in each", () => {
    const { game } = playRandomGame(newGame(3), 3);
    expect(game.tricks).toHaveLength(10);
    for (const trick of game.tricks) {
      expect(trick.map(p => p.seat).sort()).toEqual([...SEATS]);
    }
    expect(phaseOf(game)).toBe(Phase.GameOver);
  });

  it("has the opener lead the first trick, even if another won the bid", () => {
    let game = move(oneSuitEach(2), bid(3, 170), pass(0), pass(1), pass(2));
    game = move(game, {
      type: MoveType.ChooseTrump,
      seat: 3,
      trump: Suit.Spades,
      teammateCard: card(14, Suit.Hearts),
    });
    expect(turnOf(game)).toBe(2);
  });

  it("makes players follow the led suit if they can", () => {
    const deck = createDeck();
    // Seat 1 holds one spade, the 3, and seat 0 the other nine
    const hands = [0, 10, 20, 30].map(start => deck.slice(start, start + 10));
    [hands[0][0], hands[1][0]] = [hands[1][0], hands[0][0]];
    const game = move(
      chooseTrump(gameWithHands(hands)),
      play(0, 14, Suit.Spades)
    );

    expect(
      reason(
        applyMove(game, {
          type: MoveType.PlayCard,
          seat: 1,
          card: card(14, Suit.Hearts),
        })
      )
    ).toBe(Rejection.MustFollowSuit);
    expect(legalMoves(game, 1)).toEqual([play(1, 3, Suit.Spades)]);
  });

  it("lets a player who cannot follow play any card, including a trump", () => {
    const game = move(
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
    game = move(
      game,
      play(0, 14, Suit.Spades),
      { type: MoveType.PlayCard, seat: 1, card: card(3, Suit.Hearts) },
      { type: MoveType.PlayCard, seat: 2, card: card(13, Suit.Clubs) },
      { type: MoveType.PlayCard, seat: 3, card: card(5, Suit.Diamonds) }
    );
    expect(phaseOf(game)).toBe(Phase.TrickDone);
    expect(teamPoints(game)).toEqual({ bidding: 25, defending: 0 });
    game = move(game, { type: MoveType.NextTrick });
    expect(turnOf(game)).toBe(1);
    expect(game.table).toEqual([]);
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
    const next = unwrap(createGame({ seed: first.nextSeed, opener: 1, deck }));
    // Two cuts only rotate the deck, so one rotation must give these hands
    const rotations = deck.map((_, i) =>
      unwrapHands([...deck.slice(i), ...deck.slice(0, i)])
    );
    expect(rotations).toContainEqual(next.hands.map(sorted));
  });
});

const sorted = (hand: Game["hands"][number]) =>
  hand.map(c => `${c.suit} ${c.rank}`).sort();

const unwrapHands = (deck: ReturnType<typeof createDeck>) =>
  SEATS.map(seat =>
    sorted([
      ...deck.slice(seat * 4, seat * 4 + 4),
      ...deck.slice(16 + seat * 4, 20 + seat * 4),
      ...deck.slice(32 + seat * 2, 34 + seat * 2),
    ])
  );
