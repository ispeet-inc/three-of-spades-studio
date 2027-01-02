// What a seat can work out from its view while the cards are played
import {
  bidWinner,
  includesCard,
  SEATS,
  Suit,
  trickWinner,
} from "../../engine";
import type { Card, PlayedCard, PlayerView, Seat } from "../../engine";

export interface TableFacts {
  trump: Suit;
  teammateCard: Card;
  // Whether this seat won the bidding
  isBidWinner: boolean;
  // Whether this seat holds, or has played, the teammate card
  isTeammate: boolean;
  // Whether everyone knows who the teammate is
  isTeammateRevealed: boolean;
  // The other seat on this seat's team. Null if this seat cannot know it yet
  partner: Seat | null;
  // The cards of the earlier tricks
  discarded: Card[];
  // The cards of the current trick, in the order they were played
  tableCards: Card[];
  // The seats that have run out of each suit: they failed to follow it
  seatsWithout: Record<Suit, Set<Seat>>;
}

// The other seat on this seat's team, as far as this seat can know
const findPartner = (view: PlayerView, isTeammate: boolean): Seat | null => {
  const { seat, teammate } = view;
  const winner = bidWinner(view.auction) as Seat;

  // Before the reveal, only the teammate knows both seats of the bidding team
  if (teammate === null) return isTeammate ? winner : null;

  const biddingTeam = [winner, teammate];
  const defenders = SEATS.filter(each => !biddingTeam.includes(each));
  const ownTeam = biddingTeam.includes(seat) ? biddingTeam : defenders;
  return ownTeam.find(each => each !== seat) ?? null;
};

// For each suit, the seats that played another suit when it was led
const findSeatsWithout = (tricks: PlayedCard[][]): Record<Suit, Set<Seat>> => {
  const seatsWithout: Record<Suit, Set<Seat>> = {
    [Suit.Spades]: new Set(),
    [Suit.Hearts]: new Set(),
    [Suit.Clubs]: new Set(),
    [Suit.Diamonds]: new Set(),
  };
  for (const trick of tricks) {
    for (const played of trick) {
      const runningSuit = trick[0].card.suit;
      if (played.card.suit !== runningSuit) {
        seatsWithout[runningSuit].add(played.seat);
      }
    }
  }
  return seatsWithout;
};

// Gathers the facts about the game so far, as this seat knows them
export const tableFacts = (view: PlayerView): TableFacts => {
  const { seat, teammate, contract, tricks, table } = view;
  if (!contract) throw new Error("No trump has been chosen");
  const { trump, teammateCard } = contract;
  const isTeammate = seat === teammate || includesCard(view.hand, teammateCard);

  return {
    trump,
    teammateCard,
    isBidWinner: seat === bidWinner(view.auction),
    isTeammate,
    isTeammateRevealed: teammate !== null,
    partner: findPartner(view, isTeammate),
    discarded: tricks.flat().map(played => played.card),
    tableCards: table.map(played => played.card),
    seatsWithout: findSeatsWithout([...tricks, table]),
  };
};

// The card that is winning the current trick, and who played it
export const winningPlay = (view: PlayerView, trump: Suit): PlayedCard => {
  const winner = trickWinner(view.table, trump);
  return view.table.find(played => played.seat === winner) as PlayedCard;
};
