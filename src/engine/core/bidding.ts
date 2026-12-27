import { NUMBER_OF_PLAYERS, nextSeat } from "../utils/cards";
import type { AuctionCall, Rejection, Seat } from "../types";

export const OPENING_BID = 165;
export const MAX_BID = 250;

// The lowest bid allowed after this one: 5 more below 200, 10 more from 200
export const minimumRaise = (bid: number): number => bid + (bid < 200 ? 5 : 10);

// Whether bids may stop here: multiples of 5 up to 200, then of 10
const isBidStep = (amount: number): boolean =>
  amount % (amount <= 200 ? 5 : 10) === 0;

// Why this bid is not allowed, or null if it is
export const bidError = (current: number, amount: number): Rejection | null => {
  if (amount > MAX_BID) return "bidTooHigh";
  if (amount < minimumRaise(current)) return "bidTooLow";
  if (!isBidStep(amount)) return "bidStep";
  return null;
};

// The last bid made, which is always the highest
const highestCall = (auction: AuctionCall[]) =>
  [...auction].reverse().find(call => call.amount !== null) as AuctionCall;

// The amount to beat
export const currentBid = (auction: AuctionCall[]): number =>
  highestCall(auction).amount as number;

// Whether this seat is out of the auction
export const hasPassed = (auction: AuctionCall[], seat: Seat): boolean =>
  auction.some(call => call.seat === seat && call.amount === null);

// The last seat that has not passed, which is always the highest bidder
export const bidWinner = (auction: AuctionCall[]): Seat | null =>
  auction.filter(call => call.amount === null).length === NUMBER_OF_PLAYERS - 1
    ? highestCall(auction).seat
    : null;

// The next seat, clockwise, that has not passed
export const nextBidder = (auction: AuctionCall[]): Seat => {
  let seat = nextSeat(auction[auction.length - 1].seat);
  while (hasPassed(auction, seat)) seat = nextSeat(seat);
  return seat;
};
