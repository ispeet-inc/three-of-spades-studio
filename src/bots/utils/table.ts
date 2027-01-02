// What a seat can work out from its view while the cards are played
import { bidWinner, SEATS, trickWinner, Suit } from "../../engine";
import type { Card, PlayerView, Seat } from "../../engine";
import { holds } from "./cards";

export interface TableFacts {
  trump: Suit;
  teammateCard: Card;
  isBidWinner: boolean;
  // Whether this seat holds, or has played, the teammate card
  isTeammate: boolean;
  isRevealed: boolean;
  // The other seat on this seat's team, or null if this seat cannot know yet
  partner: Seat | null;
  // Cards of the earlier tricks, and of the current one
  discarded: Card[];
  table: Card[];
  // The seats that have failed to follow each suit
  missing: Record<Suit, Set<Seat>>;
}

// Gathers the facts about the tricks so far, as this seat knows them
export const tableFacts = (view: PlayerView): TableFacts => {
  const { seat, teammate, contract, tricks, table } = view;
  if (!contract) throw new Error("No trump has been chosen");
  const { trump, teammateCard } = contract;
  const winner = bidWinner(view.auction) as Seat;
  const isRevealed = teammate !== null;
  const isBidWinner = seat === winner;
  const isTeammate = seat === teammate || holds(view.hand, teammateCard);

  const onBiddingTeam = (other: Seat) => other === winner || other === teammate;
  let partner: Seat | null = null;
  if (isRevealed) {
    partner =
      SEATS.find(
        other => other !== seat && onBiddingTeam(other) === onBiddingTeam(seat)
      ) ?? null;
  } else if (isTeammate) {
    partner = winner;
  }

  const missing: TableFacts["missing"] = {
    [Suit.Spades]: new Set(),
    [Suit.Hearts]: new Set(),
    [Suit.Clubs]: new Set(),
    [Suit.Diamonds]: new Set(),
  };
  for (const trick of [...tricks, table]) {
    for (const played of trick) {
      const led = trick[0].card.suit;
      if (played.card.suit !== led) missing[led].add(played.seat);
    }
  }

  return {
    trump,
    teammateCard,
    isBidWinner,
    isTeammate,
    isRevealed,
    partner,
    discarded: tricks.flat().map(played => played.card),
    table: table.map(played => played.card),
    missing,
  };
};

// The card that is winning the trick on the table, and who played it
export const winningPlay = (view: PlayerView, trump: Suit) => {
  const winner = trickWinner(view.table, trump);
  return view.table.find(
    played => played.seat === winner
  ) as PlayerView["table"][0];
};
