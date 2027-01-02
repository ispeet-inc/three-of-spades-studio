// The auction is the list of every bid and pass, in order. The current bid, who
// is next and who has won are all read from that list
import {
  LARGE_BID_STEP,
  LARGE_STEP_FROM,
  MAX_BID,
  NUMBER_OF_PLAYERS,
  SMALL_BID_STEP,
} from "../rules";
import { nextSeat } from "../utils/cards";
import type { AuctionCall, Seat } from "../types";

// The lowest bid the next player can make
export const lowestNextBid = (currentBid: number): number => {
  const step = currentBid < LARGE_STEP_FROM ? SMALL_BID_STEP : LARGE_BID_STEP;
  return currentBid + step;
};

// Bids are multiples of 5 up to 200, and multiples of 10 above 200
const isMultipleOfStep = (amount: number): boolean => {
  const step = amount <= LARGE_STEP_FROM ? SMALL_BID_STEP : LARGE_BID_STEP;
  return amount % step === 0;
};

// Whether a player may bid this amount when the current bid is currentBid
export const isValidBid = (currentBid: number, amount: number): boolean => {
  const isHighEnough = amount >= lowestNextBid(currentBid);
  const isWithinMaximum = amount <= MAX_BID;
  return isHighEnough && isWithinMaximum && isMultipleOfStep(amount);
};

// The last bid made. It is also the highest, as every bid must beat the one
// before it. There always is one: the opener's forced bid
const highestBid = (auction: AuctionCall[]): AuctionCall => {
  const bids = auction.filter(call => call.amount !== null);
  return bids[bids.length - 1];
};

// The amount to beat
export const currentBid = (auction: AuctionCall[]): number =>
  highestBid(auction).amount as number;

// Whether this seat is out of the auction
export const hasPassed = (auction: AuctionCall[], seat: Seat): boolean =>
  auction.some(call => call.seat === seat && call.amount === null);

// Who won the bidding. Null while it is still going on
export const bidWinner = (auction: AuctionCall[]): Seat | null => {
  // The bidding is over when everyone but one player has passed. A player can
  // pass only once, so counting the passes is enough
  const passes = auction.filter(call => call.amount === null);
  const isBiddingOver = passes.length === NUMBER_OF_PLAYERS - 1;
  if (!isBiddingOver) return null;

  return highestBid(auction).seat;
};

// Whose turn it is to bid: the next seat round the table that has not passed
export const nextBidder = (auction: AuctionCall[]): Seat => {
  const lastCall = auction[auction.length - 1];
  let seat = nextSeat(lastCall.seat);
  while (hasPassed(auction, seat)) {
    seat = nextSeat(seat);
  }
  return seat;
};
