# Three of Spades: rules

4 players, two teams of two. The teams are new in every game.

## Cards and points

The deck has 40 cards: 3, 5, 7, 8, 9, 10, J, Q, K and A in each of the four
suits. There are no 2s, 4s or 6s. Each player gets 10 cards.

In each suit, A is the highest, then K, Q, J, 10, 9, 8, 7, 5 and 3.

| Card                        | Points each | How many | Total   |
| --------------------------- | ----------- | -------- | ------- |
| 3 of Spades                 | 30          | 1        | 30      |
| A, K, Q, J, 10 (every suit) | 10          | 20       | 200     |
| 5 (every suit)              | 5           | 4        | 20      |
| All other cards             | 0           | 15       | 0       |
| **Whole deck**              |             | **40**   | **250** |

## Bidding

A bid is the number of points your team promises to win.

- One player is the **opener** and must start with a bid of 165. The opener is
  picked at random for a single game and for the first game of a series. After
  that, the next seat opens each game of the series.
- Players then take turns. On your turn, raise or pass.
- A raise is at least 5 more while the bid is below 200, and at least 10 more
  from 200. The highest bid allowed is 250.
- If you type your own bid, it must be a multiple of 5 up to 200, and a multiple
  of 10 above 200.
- Once you pass, you cannot bid again in that game.
- You have 30 seconds for each turn. After that you pass automatically.
- The last player who has not passed is the **bid winner**.

## Trump and teammate

The bid winner chooses:

1. a **trump** suit, and
2. a **teammate card**: any card that is not in their own hand.

Everyone is told both. Whoever holds the teammate card is on the bid winner's
team, but the others do not know who that is until the card is played. From then
on, the teams are public. The other two players are the **defenders**.

## Playing

- There are 10 tricks. In each trick, every player plays one card.
- The **opener** leads the first trick, even if someone else won the bid.
- You must follow the suit that was led, if you can. If you cannot, play any
  card, including a trump.
- The highest trump wins the trick. If no trump was played, the highest card of
  the suit that was led wins.
- The winner takes the points in the trick and leads the next one.

## Scoring

The bid is **made** if the bid winner's team takes at least that many points.

| Result                   | Bid winner | Teammate | Each defender |
| ------------------------ | ---------- | -------- | ------------- |
| Bid made                 | bid + 20   | bid      | 0             |
| Bid made, all 250 points | bid + 70   | bid + 50 | 0             |
| Bid not made             | 0          | 0        | bid           |

Taking all 250 points is called a **whitewash**. It adds 50 for both players on
the bid winner's team.

Example: you bid 180 and your team takes 195 points. You score 200, your teammate
scores 180 and the defenders score 0.

## Series

A series is 4 games. Each player's scores add up across the games, and the highest
total wins. A tie for first place is a shared win.

## Dealing

The first deal after you open the app is shuffled. Later deals, including in a new
game or series, are **not** shuffled: the cards from the last game are stacked
trick by trick and cut twice. This is on purpose, so that hands are more uneven
and the game is more interesting.

## Known gap in the app

On a tie, the series summary screen correctly shows all the tied players. The
saved result records only one of them as the winner, so the statistics are wrong
for the others.
