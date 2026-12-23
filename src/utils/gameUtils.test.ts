import { Card, Playerv2, Suite, TableCard } from "@/types/game";
import { describe, expect, it } from "vitest";
import { createCard } from "./cardUtils";
import { initPlayerObject } from "./gameSetupUtils";
import {
  assignTeamsByTeammateCard,
  calculateGameScores,
  determineTrickWinner,
  getTeammateOptions,
} from "./gameUtils";

const played = (suite: Suite, number: number, player: number): TableCard => ({
  ...createCard(suite, number),
  player,
});

describe("determineTrickWinner", () => {
  it("picks the highest card of the led suit when no trump is played", () => {
    const trick = [
      played(Suite.Heart, 10, 0),
      played(Suite.Heart, 13, 1),
      played(Suite.Club, 1, 2),
      played(Suite.Heart, 5, 3),
    ];

    expect(determineTrickWinner(trick, Suite.Heart, Suite.Spade).player).toBe(
      1
    );
  });

  it("ranks the ace above the king", () => {
    const trick = [
      played(Suite.Heart, 13, 0),
      played(Suite.Heart, 1, 1),
      played(Suite.Heart, 12, 2),
      played(Suite.Heart, 11, 3),
    ];

    expect(determineTrickWinner(trick, Suite.Heart, Suite.Spade).player).toBe(
      1
    );
  });

  it("lets the lowest trump beat the ace of the led suit", () => {
    const trick = [
      played(Suite.Heart, 1, 0),
      played(Suite.Spade, 3, 1),
      played(Suite.Heart, 13, 2),
      played(Suite.Heart, 12, 3),
    ];

    expect(determineTrickWinner(trick, Suite.Heart, Suite.Spade).player).toBe(
      1
    );
  });

  it("picks the highest trump when several are played", () => {
    const trick = [
      played(Suite.Heart, 1, 0),
      played(Suite.Spade, 7, 1),
      played(Suite.Spade, 11, 2),
      played(Suite.Spade, 9, 3),
    ];

    expect(determineTrickWinner(trick, Suite.Heart, Suite.Spade).player).toBe(
      2
    );
  });

  it("picks the highest card when trump is led", () => {
    const trick = [
      played(Suite.Spade, 9, 0),
      played(Suite.Heart, 1, 1),
      played(Suite.Spade, 12, 2),
      played(Suite.Spade, 3, 3),
    ];

    expect(determineTrickWinner(trick, Suite.Spade, Suite.Spade).player).toBe(
      2
    );
  });
});

// Players 0 (bid winner) and 2 (teammate) against players 1 and 3
const teams = (): Record<number, Playerv2> => ({
  0: { ...initPlayerObject([]), team: 1, isBidWinner: true },
  1: { ...initPlayerObject([]), team: 2 },
  2: { ...initPlayerObject([]), team: 1, isTeammate: true },
  3: { ...initPlayerObject([]), team: 2 },
});

describe("calculateGameScores", () => {
  it("scores a made bid, with 20 extra for the bid winner", () => {
    const scores = calculateGameScores(
      { team1: 195, team2: 55 },
      teams(),
      180,
      0
    );

    expect(scores).toEqual({ 0: 200, 1: 0, 2: 180, 3: 0 });
  });

  it("counts a bid as made when the points equal the bid", () => {
    const scores = calculateGameScores(
      { team1: 180, team2: 70 },
      teams(),
      180,
      0
    );

    expect(scores).toEqual({ 0: 200, 1: 0, 2: 180, 3: 0 });
  });

  it("gives each defender the bid when the bid fails", () => {
    const scores = calculateGameScores(
      { team1: 175, team2: 75 },
      teams(),
      180,
      0
    );

    expect(scores).toEqual({ 0: 0, 1: 180, 2: 0, 3: 180 });
  });

  it("adds 50 to both bidding players for a whitewash", () => {
    const scores = calculateGameScores(
      { team1: 250, team2: 0 },
      teams(),
      180,
      0
    );

    expect(scores).toEqual({ 0: 250, 1: 0, 2: 230, 3: 0 });
  });

  it("throws when a player has no team", () => {
    const players = teams();
    players[3].team = null;

    expect(() =>
      calculateGameScores({ team1: 195, team2: 55 }, players, 180, 0)
    ).toThrow("Player has no team");
  });
});

describe("assignTeamsByTeammateCard", () => {
  const hands = (): Record<number, Playerv2> => ({
    0: initPlayerObject([createCard(Suite.Heart, 5)]),
    1: initPlayerObject([createCard(Suite.Club, 9)]),
    2: initPlayerObject([createCard(Suite.Spade, 1)]),
    3: initPlayerObject([createCard(Suite.Diamond, 7)]),
  });

  it("puts the bid winner and the holder of the card on team 1", () => {
    const players = assignTeamsByTeammateCard(
      hands(),
      1,
      createCard(Suite.Spade, 1),
      4
    );

    expect([0, 1, 2, 3].map(i => players[i].team)).toEqual([2, 1, 1, 2]);
    expect([0, 1, 2, 3].map(i => players[i].isBidWinner)).toEqual([
      false,
      true,
      false,
      false,
    ]);
    expect([0, 1, 2, 3].map(i => players[i].isTeammate)).toEqual([
      false,
      false,
      true,
      false,
    ]);
  });

  it("updates the players object it is given and returns it", () => {
    const input = hands();
    const result = assignTeamsByTeammateCard(
      input,
      1,
      createCard(Suite.Spade, 1),
      4
    );

    expect(result).toBe(input);
  });
});

describe("getTeammateOptions", () => {
  const numbersOf = (cards: Card[]) => cards.map(card => card.number);

  it("offers the cards of the suit that are not in the hand", () => {
    const hand = [
      createCard(Suite.Heart, 1),
      createCard(Suite.Heart, 5),
      createCard(Suite.Club, 13),
    ];

    const options = getTeammateOptions(hand, Suite.Heart);

    expect(numbersOf(options)).toEqual([3, 7, 8, 9, 10, 11, 12, 13]);
    expect(options.every(card => card.suite === Suite.Heart)).toBe(true);
  });

  it("offers all 10 cards of a suit the hand does not hold", () => {
    const options = getTeammateOptions([], Suite.Diamond);

    expect(numbersOf(options)).toEqual([3, 5, 7, 8, 9, 10, 11, 12, 13, 1]);
  });
});
