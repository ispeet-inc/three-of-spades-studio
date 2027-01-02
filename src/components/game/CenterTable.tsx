import { cardPoints, NUMBER_OF_PLAYERS, SEATS } from "@/engine";
import { useAppSelector } from "@/hooks/useAppSelector";
import { useSecondsLeft } from "@/hooks/useSecondsLeft";
import { TIMINGS } from "@/loop";
import { selectBidding, selectTrick } from "@/store/selectors";
import { ANIMATION } from "@/utils/constants";
import { getPlayerPosition } from "@/utils/positionUtils";
import { useEffect, useMemo, useState } from "react";
import { PlayingCard } from "./PlayingCard";

const BID_SECONDS = TIMINGS.bidTimer / 1000;

interface CenterTableProps {
  playerNames: string[];
  viewerIndex?: number; // NEW: For dynamic positioning
  // When the bid timer runs out
  bidUntil: number | null;
}

// Internal BiddingDisplay component - Matching BiddingIntegrationMockup.tsx design
const BiddingDisplay = ({
  currentBid,
  bidTimer,
  bidHistory,
  passedPlayers,
  playerNames,
  viewerIndex,
  bidWinner,
}: {
  currentBid: number;
  bidTimer: number;
  bidHistory: Record<number, number>;
  passedPlayers: number[];
  playerNames: string[];
  viewerIndex: number;
  bidWinner: number | null;
}) => {
  // Get player names for display
  const getPlayerName = (playerIndex: number, names: string[]) =>
    names[playerIndex] || `Player ${playerIndex}`;

  // Check if a player has passed (not in bid history)
  const hasPlayerPassed = (playerIndex: number, passed: number[]) =>
    passed.includes(playerIndex);

  // Get player's bid amount
  const getPlayerBid = (playerIndex: number, history: Record<number, number>) =>
    history[playerIndex];

  const getPlayerIndexWithHighestBid = (history: Record<number, number>) => {
    const playerIndices = Object.keys(history).map(Number);
    if (playerIndices.length === 0) {
      return null;
    }

    return playerIndices.reduce((max, playerIndex) => {
      return history[playerIndex] > history[max] ? playerIndex : max;
    }, playerIndices[0]);
  };

  // Create player data map for rendering - memoized to prevent unnecessary re-renders
  const players = useMemo(
    () =>
      SEATS.map(playerIndex => ({
        playerIndex,
        hasPassed: hasPlayerPassed(playerIndex, passedPlayers),
        bid: getPlayerBid(playerIndex, bidHistory),
        positionInfo: getPlayerPosition(playerIndex, viewerIndex),
      })),
    [viewerIndex, bidHistory, passedPlayers]
  );

  const highestBidPlayerIndex = getPlayerIndexWithHighestBid(bidHistory);

  // Check if bidding is complete
  const isBiddingComplete = bidWinner !== null;

  return (
    <div className="relative">
      {/* Center Table Circle with Integrated Bidding Info */}
      <div className="w-96 h-96 rounded-full bg-gradient-to-br from-felt-green-light/30 to-felt-green-dark/60 border-4 border-gold/40 flex items-center justify-center shadow-elevated backdrop-blur-sm relative">
        {/* Current Bid Display - Integrated into the circle */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          {isBiddingComplete ? (
            // Show bidding complete message
            <div className="text-center mb-4">
              <div className="text-sm font-medium text-gold/70 uppercase tracking-wider mb-2">
                Bidding Complete!
              </div>
              <div className="text-3xl font-bold text-gold mb-2">
                {getPlayerName(bidWinner, playerNames)} sets trump!
              </div>
              <div className="text-xl text-gold/80 mb-2">
                Final Bid: {currentBid}
              </div>
              <div className="text-sm text-gold/60">
                Get ready to play!
              </div>
            </div>
          ) : (
            // Original bidding display
            <div className="text-center mb-4">
              <div className="text-sm font-medium text-gold/70 uppercase tracking-wider mb-2">
                Current Bid
              </div>
              <div className="text-5xl font-bold text-gold mb-2">
                {currentBid}
              </div>
              {highestBidPlayerIndex !== null && (
                <div className="text-lg text-gold/80">
                  with {getPlayerName(highestBidPlayerIndex, playerNames)}
                </div>
              )}
              {highestBidPlayerIndex === null && (
                <div className="text-lg text-gold/80">No bids yet</div>
              )}
            </div>
          )}

          {/* Timer Display - Only show when bidding is active */}
          {!isBiddingComplete && (
            <div className="relative">
              <div className="w-16 h-16 rounded-full border-4 border-gold/30 flex items-center justify-center bg-casino-black/60 backdrop-blur-sm">
                <div className="text-gold font-bold text-lg">{bidTimer}s</div>
                {/* Animated progress ring */}
                <div
                  className="absolute inset-0 rounded-full border-4 border-transparent border-t-gold animate-spin-slow"
                  style={{
                    transform: `rotate(${((BID_SECONDS - bidTimer) / BID_SECONDS) * 360}deg)`,
                  }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Bidding Progress Ring - Hidden when bidding is complete */}
        {!isBiddingComplete && (
          <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-gold/40 border-r-gold/20 border-b-gold/10 border-l-gold/30 animate-spin-slow" />
        )}
      </div>

      {/* Bid History Timeline - Around the circle using proper positioning logic - Hidden when bidding is complete */}
      {!isBiddingComplete && (
        <div className="absolute inset-0 rounded-full">
          {players.map(({ playerIndex, hasPassed, bid, positionInfo }) => (
            <div
              key={playerIndex}
              className={positionInfo.biddingDisplayClassName}
            >
              <div
                className={`backdrop-blur-sm border-2 rounded-lg px-3 py-2 text-center transition-all duration-300 ${
                  hasPassed
                    ? "border-red-400/60 bg-red-500/20"
                    : "border-gold/40 bg-felt-green-light/15"
                }`}
              >
                <div
                  className={`text-sm font-bold ${
                    hasPassed ? "text-red-400" : "text-gold"
                  }`}
                >
                  {hasPassed ? "Pass" : bid ? "Bid: " + bid : "-"}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const CenterTable = ({
  playerNames,
  viewerIndex = 3, // NEW: Default to the person's seat
  bidUntil,
}: CenterTableProps) => {
  const [showPoints, setShowPoints] = useState(false);

  const trick = useAppSelector(selectTrick);
  const bidding = useAppSelector(selectBidding);
  // Only counts while bids are open, not on the result
  const bidTimer = useSecondsLeft(
    bidding && bidding.bidWinner === null ? bidUntil : null
  );
  const { playedCards, winner: trickWinner, isCollecting } = trick;

  // Memoize the card list rendering to prevent jitter
  const renderedCards = useMemo(() => {
    if (playedCards.length === 0) return null;

    return playedCards.map(({ seat: playerIndex, card }) => {
      const positionInfo = getPlayerPosition(playerIndex, viewerIndex);
      const animationDelay = `${playerIndex * ANIMATION.dealingStaggerMs}ms`;
      const collectionDelay = `${playerIndex * 50}ms`;

      // Determine card styling based on game state
      let cardClassName = `shadow-elevated ${positionInfo.centerTableCardClass}`;

      if (isCollecting && trickWinner !== null) {
        // Collection animation
        const targetTransform = getPlayerPosition(
          trickWinner,
          viewerIndex
        ).collectionTarget;
        cardClassName += ` transform ${targetTransform} scale-75 opacity-0 transition-all duration-1200`;
      } else {
        cardClassName += ` hover:scale-105 transition-transform duration-200`;
      }

      return (
        <div
          key={`${card.suit}-${card.rank}`}
          className={positionInfo.centerTableContainer}
          style={{
            animationDelay: isCollecting
              ? collectionDelay
              : animationDelay,
          }}
        >
          <PlayingCard card={card} className={cardClassName} />
        </div>
      );
    });
  }, [playedCards, trickWinner, viewerIndex, isCollecting]);

  useEffect(() => {
    if (isCollecting && trickWinner !== null) {
      // Show points indicator after animation starts
      const timer = setTimeout(
        () => setShowPoints(true),
        ANIMATION.collectionAnimationMs
      );
      return () => clearTimeout(timer);
    } else {
      setShowPoints(false);
    }
  }, [isCollecting, trickWinner]);

  // If in bidding stage, show bidding display
  if (bidding) {
    return (
      <BiddingDisplay
        currentBid={bidding.currentBid}
        bidTimer={bidTimer}
        bidHistory={bidding.bidHistory}
        passedPlayers={bidding.passedPlayers}
        playerNames={playerNames}
        viewerIndex={viewerIndex}
        bidWinner={bidding.bidWinner}
      />
    );
  }

  // Calculate points from current trick
  const trickPoints = playedCards.reduce(
    (sum, { card }) => sum + cardPoints(card),
    0
  );

  return (
    <div className="relative">
      {/* Winner Announcement */}
      {trickWinner !== null && (
        <div className="absolute -top-16 left-1/2 transform -translate-x-1/2 text-center w-72">
          <div className="text-s text-gold/70 font-medium">
            {playerNames[trickWinner]}
          </div>
        </div>
      )}

      {/* Points Indicator during collection */}
      {showPoints && trickWinner !== null && trickPoints > 0 && (
        <div className="absolute -top-8 left-1/2 transform -translate-x-1/2 text-center">
          <div className="text-xl font-bold text-gold animate-fade-in">
            +{trickPoints} points
          </div>
        </div>
      )}

      {/* Playing Area Circle */}
      <div
        className="w-80 h-80 rounded-full bg-gradient-to-br from-felt-green-light/30 to-felt-green-dark/60 border-4 border-gold/40 flex items-center justify-center shadow-elevated backdrop-blur-sm"
        role="region"
        aria-label={`Current trick: ${playedCards.length} of ${NUMBER_OF_PLAYERS} cards played`}
        aria-live="polite"
      >
        {/* Current Trick Cards - Positioned by Player */}
        <div className="relative w-full h-full">
          {/* Diamond Pattern Card Display */}
          {renderedCards}
        </div>
      </div>
    </div>
  );
};
