import { nextSeat } from "../utils/cards";
import type { AuctionCall, Rejection, Seat } from "../types";

export const OPENING_BID = 165;
export const MAX_BID = 250;

export const minimumRaise = (bid: number): number => bid + (bid < 200 ? 5 : 10);

const isBidStep = (amount: number): boolean =>
  amount % (amount <= 200 ? 5 : 10) === 0;

export const bidError = (current: number, amount: number): Rejection | null => {
  if (amount > MAX_BID) return "bidTooHigh";
  if (amount < minimumRaise(current)) return "bidTooLow";
  if (!isBidStep(amount)) return "bidStep";
  return null;
};

const highestCall = (auction: AuctionCall[]) =>
  [...auction].reverse().find(call => call.amount !== null) as AuctionCall;

export const currentBid = (auction: AuctionCall[]): number =>
  highestCall(auction).amount as number;

export const hasPassed = (auction: AuctionCall[], seat: Seat): boolean =>
  auction.some(call => call.seat === seat && call.amount === null);

// The last seat that has not passed, which is always the highest bidder
export const bidWinner = (auction: AuctionCall[]): Seat | null =>
  auction.filter(call => call.amount === null).length === 3
    ? highestCall(auction).seat
    : null;

export const nextBidder = (auction: AuctionCall[]): Seat => {
  let seat = nextSeat(auction[auction.length - 1].seat);
  while (hasPassed(auction, seat)) seat = nextSeat(seat);
  return seat;
};
