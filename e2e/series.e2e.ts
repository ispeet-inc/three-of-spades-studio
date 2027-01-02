/**
 * Plays a full series the way a player does: it only reads what is on the screen
 * and taps it. It must pass unchanged on any version of the app, so it imports
 * no app code and reads no store or localStorage. The rules it checks are those
 * of docs/rules.md.
 *
 * Needs from the app, besides visible text and roles:
 *   data-testid="seat-bottom|left|top|right"  one player's name, points and hand
 *   data-testid="card-back"                   one hidden card
 *   aria-label "Ace of Spades" / "Play Ace of Spades" on face-up cards
 *   aria-label "Current trick: N of 4 cards played" on the table
 *   aria-label "Team 1 score: N points" (and Team 2)
 *
 * The clock is paused and moved by hand, so no time is spent waiting.
 * E2E_SEED=<n> repeats the shuffles and choices of a run.
 */
import { expect, test, type Locator, type Page } from "@playwright/test";

const SEATS = ["bottom", "left", "top", "right"] as const; // in turn order
const ME = 0;
const RANKS = "3 5 7 8 9 10 Jack Queen King Ace".split(" "); // low to high
const SUITS = ["Spades", "Hearts", "Clubs", "Diamonds"];
const SUIT_SIGNS: Record<string, string> = {
  "♠": "Spades",
  "♥": "Hearts",
  "♣": "Clubs",
  "♦": "Diamonds",
};
const LONG_NAMES: Record<string, string> = {
  A: "Ace",
  K: "King",
  Q: "Queen",
  J: "Jack",
};
const GAMES = 4;
const STEP_MS = 500;
// Longer than any pause in the game, apart from the game summary
const STUCK_STEPS = 80;

const rankOf = (card: string) => card.split(" of ")[0];
const suitOf = (card: string) => card.split(" of ")[1];

const pointsOf = (card: string) => {
  if (card === "3 of Spades") return 30;
  if (["10", "Jack", "Queen", "King", "Ace"].includes(rankOf(card))) return 10;
  return rankOf(card) === "5" ? 5 : 0;
};

/** Index of the winning card, given the cards in the order they were played */
const winningCard = (cards: string[], trump: string) => {
  const suit = cards.some(c => suitOf(c) === trump) ? trump : suitOf(cards[0]);
  const strength = (c: string) =>
    suitOf(c) === suit ? RANKS.indexOf(rankOf(c)) : -1;
  return cards.reduce(
    (best, c, i) => (strength(c) > strength(cards[best]) ? i : best),
    0
  );
};

const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Seeded random numbers. Runs in the page too, so it must stand alone. */
function seedRandom(seed: number) {
  let a = seed;
  Math.random = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  // The app may take its shuffles from here instead
  crypto.getRandomValues = array => {
    const numbers = array as unknown as Uint32Array;
    for (let i = 0; i < numbers.length; i++) {
      numbers[i] = Math.floor(Math.random() * 4294967296);
    }
    return array;
  };
}

const labels = (scope: Locator) =>
  scope
    .locator("[aria-label]")
    .evaluateAll(elements =>
      elements.map(e => e.getAttribute("aria-label") as string)
    );

const seat = (page: Page, index: number) =>
  page.getByTestId(`seat-${SEATS[index]}`);

/** My cards. They are labelled "Play ..." when it is my turn. */
const readHand = async (page: Page) => {
  const all = (await labels(seat(page, ME))).filter(l => l.includes(" of "));
  return {
    cards: all.map(l => l.replace(/^Play /, "")),
    myTurn: all.some(l => l.startsWith("Play ")),
  };
};

const handSizes = async (page: Page) => [
  (await readHand(page)).cards.length,
  ...(await Promise.all(
    [1, 2, 3].map(i => seat(page, i).getByTestId("card-back").count())
  )),
];

/** The cards on the table, in play order, or null while there is no table */
const readTable = async (page: Page) => {
  const table = page.getByLabel(/^Current trick:/);
  if ((await table.count()) === 0) return null;
  return (await labels(table)).filter(l => l.includes(" of "));
};

const seatPoints = async (page: Page) => {
  const texts = await Promise.all(
    SEATS.map((_, i) => seat(page, i).innerText())
  );
  return texts.map(t => Number(t.match(/(\d+) pts/)?.[1]));
};

const seatNames = async (page: Page) => {
  const texts = await Promise.all(
    SEATS.map((_, i) => seat(page, i).innerText())
  );
  return texts.map(t => t.trim().split("\n")[0].trim());
};

/** The seat shown as "Starting Player", who opens and leads the first trick */
const readOpener = async (page: Page, names: string[]) => {
  const board = await page.getByRole("main").innerText();
  const opener = names.findIndex(n =>
    new RegExp(`Starting Player:\\s*${escape(n)}`).test(board)
  );
  expect(opener, "the starting player is shown").toBeGreaterThanOrEqual(0);
  return opener;
};

const tick = (page: Page) => page.clock.runFor(STEP_MS);

/** Moves the clock until something shows up */
const waitFor = async (page: Page, target: Locator, what: string) => {
  for (let i = 0; i < STUCK_STEPS; i++) {
    if (await target.isVisible()) return;
    await tick(page);
  }
  throw new Error(`Never appeared: ${what}`);
};

const startOfGame = async (page: Page, game: number) => {
  await waitFor(page, page.getByText("Current Bid"), `bidding, game ${game}`);
  expect(await handSizes(page), "10 cards each").toEqual([10, 10, 10, 10]);
  expect(new Set((await readHand(page)).cards).size).toBe(10);
  expect(await seatPoints(page)).toEqual([0, 0, 0, 0]);
  await expect(page.getByRole("main")).toContainText(
    new RegExp(`Series:\\s*${game} of ${GAMES}`)
  );
  const names = await seatNames(page);
  return { names, opener: await readOpener(page, names) };
};

interface Config {
  bid: number;
  bidder: number;
  trump: string;
  teammateCard: string;
}

/** Picks trump and a teammate card in the dialog shown to the bid winner */
const chooseTrump = async (page: Page) => {
  const dialog = page.getByRole("dialog");
  const { cards } = await readHand(page);
  const held = (suit: string) => cards.filter(c => suitOf(c) === suit).length;
  const trump = [...SUITS].sort((a, b) => held(b) - held(a))[0];
  const teammateCard = [...RANKS]
    .reverse()
    .flatMap(rank => SUITS.map(suit => `${rank} of ${suit}`))
    .find(card => !cards.includes(card)) as string;

  // Each suit has two buttons: first the trump, then the teammate card tab
  const suitButton = (suit: string) =>
    dialog.getByRole("button", { name: new RegExp(`${suit}$`) });
  await suitButton(trump).first().tap();
  await suitButton(suitOf(teammateCard)).last().tap();
  await dialog.getByRole("img", { name: teammateCard, exact: true }).tap();
  await dialog.getByRole("button", { name: "Submit" }).tap();
  return { trump, teammateCard };
};

const readBidResult = async (page: Page, names: string[]): Promise<Config> => {
  const text = await page.getByRole("dialog").innerText();
  const bidder = names.indexOf(
    (
      await page
        .getByRole("dialog")
        .getByRole("heading", { level: 3 })
        .first()
        .innerText()
    ).trim()
  );
  const bid = Number(text.match(/Winning bid: (\d+)/)?.[1]);
  const trump = text.match(/Trump Suite\s*([♠♥♣♦])/)?.[1] ?? "";
  const card = text.match(/Teammate Card\s*(10|[AKQJ35789])\s*([♠♥♣♦])/);
  expect(bidder, "the bid winner is shown").toBeGreaterThanOrEqual(0);
  expect(bid).toBeGreaterThanOrEqual(165);
  expect(bid).toBeLessThanOrEqual(250);
  expect(SUIT_SIGNS[trump], "the trump suit is shown").toBeTruthy();
  expect(card, "the teammate card is shown").not.toBeNull();
  const [, rank, sign] = card as RegExpMatchArray;
  return {
    bid,
    bidder,
    trump: SUIT_SIGNS[trump],
    teammateCard: `${LONG_NAMES[rank] ?? rank} of ${SUIT_SIGNS[sign]}`,
  };
};

/** Each player's row in a summary dialog: score of this game and the total */
const readScores = async (page: Page, names: string[]) => {
  const text = (await page.getByRole("dialog").innerText()).replace(
    /\s+/g,
    " "
  );
  return names.map(name => {
    const row = text.match(
      new RegExp(`${escape(name)} ?(?:\\+(\\d+) \\(\\w+\\))? ?(\\d+) pts`)
    );
    expect(row, `summary row for ${name}`).not.toBeNull();
    return { game: Number(row?.[1] ?? 0), total: Number(row?.[2]) };
  });
};

test("a full series on a phone, then another one starts", async ({
  page,
}, testInfo) => {
  const seed = Number(process.env.E2E_SEED ?? Date.now() % 1_000_000);
  testInfo.annotations.push({ type: "seed", description: String(seed) });
  console.log(`E2E_SEED=${seed}`);
  await page.addInitScript(seedRandom, seed);

  const errors: string[] = [];
  page.on("pageerror", e => errors.push(e.stack ?? e.message));
  page.on("console", m => m.type() === "error" && errors.push(m.text()));
  // Web fonts and the like: the test must not depend on the network
  await page.route(
    url => url.hostname !== "127.0.0.1",
    route => route.fulfill({ contentType: "text/css", body: "" })
  );

  await page.clock.install({ time: new Date("2030-01-01T10:00:00") });
  await page.goto("/");
  await page.clock.pauseAt(new Date("2030-01-01T10:00:01"));
  await page.clock.runFor(3000); // the welcome name types itself in
  await page.getByRole("button", { name: /^Series/ }).tap();
  await page.getByRole("button", { name: "Start Game" }).tap();

  const totals = [0, 0, 0, 0];
  let trumpChosen = 0;
  let offSuitTaps = 0;
  let nextOpener: number | undefined;

  for (let game = 1; game <= GAMES; game++) {
    await test.step(`game ${game}`, async () => {
      const { names, opener } = await startOfGame(page, game);
      if (nextOpener !== undefined) {
        expect(opener, "the next seat opens").toBe(nextOpener);
      }

      // Bid high until I have chosen trump once, raise once in game 3, else pass
      let raises = game === 3 ? 1 : 0;
      let choice: { trump: string; teammateCard: string } | undefined;
      let config: Config | undefined;
      let leader = opener;
      let teammate: number | undefined;
      let tricks = 0;
      let trickChecked = false;
      const points = [0, 0, 0, 0];
      const played = new Set<string>();
      let before = "";
      let unchanged = 0;
      const dialog = page.getByRole("dialog");
      const pass = page.getByRole("button", { name: "Pass", exact: true });

      for (;;) {
        expect(errors, "page errors").toEqual([]);
        const dialogText = (await dialog.count())
          ? await dialog.innerText()
          : "";
        // Headings are shown in capitals, which innerText keeps
        if (/series leaderboard|final standings/i.test(dialogText)) break;

        const table = await readTable(page);
        const hand = await readHand(page);
        const canBid = (await pass.count()) > 0 && (await pass.isEnabled());

        if (table && table.length === 4 && !trickChecked) {
          trickChecked = true;
          tricks++;
          const { trump, teammateCard } = config as Config;
          table.forEach((card, i) => {
            expect(played.has(card), `${card} played twice`).toBe(false);
            played.add(card);
            if (card === teammateCard) teammate = (leader + i) % 4;
          });
          const winner = (leader + winningCard(table, trump)) % 4;
          points[winner] += sum(table.map(pointsOf));
          expect(
            await seatPoints(page),
            `points after trick ${tricks}: ${table.join(", ")}, trump ${trump}, ` +
              `led by ${names[leader]}`
          ).toEqual(points);
          expect(await handSizes(page)).toEqual(Array(4).fill(10 - tricks));
          leader = winner;
        }
        if (table && table.length < 4) trickChecked = false;

        if (/Choose Trump/.test(dialogText)) {
          choice = await chooseTrump(page);
          trumpChosen++;
        } else if (/Bidding Complete/.test(dialogText)) {
          config = await readBidResult(page, names);
          if (choice) {
            expect(config).toMatchObject({ ...choice, bidder: ME });
          } else {
            expect(config.bidder).not.toBe(ME);
          }
          await dialog.getByRole("button", { name: "Let's Begin!" }).tap();
        } else if (canBid) {
          if (trumpChosen === 0) {
            await page.getByRole("button", { name: "?", exact: true }).tap();
            await page.getByRole("spinbutton").fill("250");
            const bid = page.getByRole("button", { name: "Bid", exact: true });
            if (await bid.isEnabled()) await bid.tap();
            else {
              // A bot already bid 250
              await page.getByRole("button", { name: "Cancel" }).tap();
              await pass.tap();
            }
          } else if (raises > 0) {
            raises--;
            await page.getByRole("button", { name: /^\+(5|10)$/ }).tap();
          } else {
            await pass.tap();
          }
        } else if (table && table.length < 4 && hand.myTurn) {
          // The cards before mine tell who led: it must be the last winner
          expect((ME - table.length + 4) % 4, "who leads").toBe(leader);
          const follow = hand.cards.filter(
            c => table.length > 0 && suitOf(c) === suitOf(table[0])
          );
          const offSuit = hand.cards.find(
            c => follow.length > 0 && !follow.includes(c)
          );
          const card = (name: string) =>
            seat(page, ME).getByRole("button", {
              name: `Play ${name}`,
              exact: true,
            });
          if (offSuit) {
            await card(offSuit).tap();
            await page.clock.runFor(100);
            expect(
              (await readHand(page)).cards,
              `${offSuit} breaks suit, so tapping it does nothing`
            ).toEqual(hand.cards);
            expect(await readTable(page)).toEqual(table);
            offSuitTaps++;
          }
          const legal = follow.length > 0 ? follow : hand.cards;
          const pick = legal[(seed + tricks * 7) % legal.length];
          await card(pick).tap();
          await expect
            .poll(async () => (await readHand(page)).cards)
            .toEqual(hand.cards.filter(c => c !== pick));
        }

        const now = JSON.stringify([table, hand, canBid, dialogText]);
        unchanged = now === before ? unchanged + 1 : 0;
        before = now;
        expect(unchanged, `the game is stuck: ${now}`).toBeLessThan(
          STUCK_STEPS
        );
        await tick(page);
      }

      // The game is over: check the scores against the rules
      expect(tricks).toBe(10);
      expect(sum(points), "points in the deck").toBe(250);
      const { bid, bidder } = config as Config;
      expect(teammate, "someone played the teammate card").toBeDefined();
      const bidding = [bidder, teammate as number];
      const taken = sum(bidding.map(i => points[i]));
      for (const [team, score] of [
        [1, taken],
        [2, 250 - taken],
      ]) {
        await expect(
          page.getByLabel(new RegExp(`^Team ${team} score:`))
        ).toHaveText(String(score));
      }
      for (let i = 0; i < 4; i++) {
        await expect(seat(page, i)).toContainText(
          `Team ${bidding.includes(i) ? 1 : 2}`
        );
      }

      const made = taken >= bid;
      const expected = [0, 1, 2, 3].map(i => {
        if (!bidding.includes(i)) return made ? 0 : bid;
        if (!made) return 0;
        return bid + (taken === 250 ? 50 : 0) + (i === bidder ? 20 : 0);
      });
      expected.forEach((score, i) => (totals[i] += score));
      console.log(
        `game ${game}: ${names[bidder]} bid ${bid} and took ${taken}, ` +
          `scores ${names.map((n, i) => `${n} ${expected[i]}`).join(", ")}`
      );
      const scores = await readScores(page, names);
      expect(scores, "summary scores").toEqual(
        expected.map((score, i) => ({ game: score, total: totals[i] }))
      );

      if (game < GAMES) {
        await expect(dialog).toContainText(
          `Game ${game} ${expected[ME] > 0 ? "won" : "lost"}!`
        );
        nextOpener = (opener + 1) % 4;
        await expect(dialog).toContainText(
          `${names[nextOpener]} starts next round.`
        );
        // The next game starts by itself after a countdown
        for (let i = 0; i < 100 && (await dialog.count()) > 0; i++) {
          await tick(page);
        }
        await expect(dialog).toHaveCount(0);
      } else {
        const best = Math.max(...totals);
        const winners = names.filter((_, i) => totals[i] === best);
        const text = (await dialog.innerText()).replace(/\s+/g, " ");
        if (winners.length === 1) {
          expect(text).toContain(`Winner: ${winners[0]} ${best} points`);
        } else {
          const list = text.match(/Tied Winners: (.*?) \d+ points/)?.[1];
          expect(list?.split(", ").sort()).toEqual([...winners].sort());
        }
      }
    });
  }

  expect(trumpChosen, "I chose trump at least once").toBeGreaterThan(0);
  expect(offSuitTaps, "I tried to break suit").toBeGreaterThan(0);

  await test.step("start again", async () => {
    await page.getByRole("button", { name: "Play Again" }).tap();
    await startOfGame(page, 1);
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });

  expect(errors, "page errors").toEqual([]);
});
