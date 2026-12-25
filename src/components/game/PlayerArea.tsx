import { cn } from "@/lib/utils";
import type { Card } from "@/engine";
import type { SeatDisplay } from "@/store/selectors";
import { PlayerPosition } from "@/utils/positionUtils";
import { PlayerInfo } from "./PlayerInfo";
import { PlayingCard } from "./PlayingCard";

interface PlayerAreaProps {
  player: SeatDisplay;
  // The cards the seat at the bottom may play now
  playableCards: Card[];
  position: PlayerPosition;
  onCardPlay?: (card: Card) => void;
  isDealing?: boolean;
  botCardsHidden?: boolean;
  isObserver?: boolean;
  viewerIndex?: number;
}

export const PlayerArea = ({
  player,
  playableCards,
  position,
  onCardPlay,
  isDealing = false,
  botCardsHidden = false,
  isObserver = false,
  viewerIndex = 3,
}: PlayerAreaProps) => {
  // SIMPLIFIED: Derive values inline where needed
  const isHuman = position === "bottom" && !isObserver;
  const isViewerPosition = player.seat === viewerIndex;

  const isVertical = position === "left" || position === "right";

  const getPositionStyles = () => {
    switch (position) {
      case "bottom":
        return {
          container: "flex-col items-center",
          cardContainer: "flex-row justify-center",
          playerInfoOrder: "order-2",
          cardsOrder: "order-1",
        };
      case "top":
        return {
          container: "flex-col items-center",
          cardContainer: "flex-row justify-center",
          playerInfoOrder: "order-1",
          cardsOrder: "order-2",
        };
      case "left":
        return {
          container: "flex-row items-center",
          cardContainer: "flex-col justify-center",
          playerInfoOrder: "order-1",
          cardsOrder: "order-2",
        };
      case "right":
        return {
          container: "flex-row-reverse items-center",
          cardContainer: "flex-col justify-center",
          playerInfoOrder: "order-2",
          cardsOrder: "order-1",
        };
      default:
        return {
          container: "flex-col items-center",
          cardContainer: "flex-row justify-center",
          playerInfoOrder: "order-2",
          cardsOrder: "order-1",
        };
    }
  };

  // Whether this card may be played now
  const isCardPlayable = (card: Card) =>
    playableCards.some(
      playable => playable.suit === card.suit && playable.rank === card.rank
    );

  const isFaceUp = isHuman || (isObserver && isViewerPosition);

  return (
    <div
      className={cn("flex gap-4", getPositionStyles().container)}
      data-testid={`seat-${position}`}
    >
      {/* Player Info */}
      <PlayerInfo
        player={player}
        className={cn(
          isVertical ? "min-w-[120px]" : "min-h-[120px]",
          getPositionStyles().playerInfoOrder
        )}
      />

      {/* SIMPLIFIED: Cards with unified logic */}
      <div
        className={cn(
          "flex gap-1",
          getPositionStyles().cardContainer,
          getPositionStyles().cardsOrder
        )}
      >
        {Array.from({ length: player.cardCount }, (_, index) => {
          const card = player.hand[index];
          const isInteractive = isHuman && !isObserver;
          const dealDelay = isDealing ? index * 150 : 0;

          if (isFaceUp && card) {
            // Show face-up card (human player or observed player in observer mode)
            return (
              <PlayingCard
                key={`card-${index}`}
                card={card}
                mini={position !== "bottom"}
                isPlayable={isInteractive && player.isCurrentPlayer}
                onClick={
                  isInteractive &&
                  player.isCurrentPlayer &&
                  isCardPlayable(card)
                    ? () => onCardPlay?.(card)
                    : undefined
                }
                dealAnimation={isDealing}
                dealDelay={dealDelay}
                playerPosition={position}
                className={cn(
                  isHuman && index > 0 && "-ml-4", // Fan out human cards
                  !isHuman && index > 0 && (isVertical ? "-mt-3" : "-ml-3"), // Overlap bot cards
                  "transition-all duration-300"
                )}
              />
            );
          } else {
            // Show card back (bot players or hidden cards)
            return (
              <div
                key={`card-back-${index}`}
                data-testid="card-back"
                className={cn(
                  "relative bg-gradient-to-br from-accent to-accent-dark rounded-lg shadow-card",
                  "w-8 h-12", // mini size for bots
                  index > 0 && (isVertical ? "-mt-3" : "-ml-3"),
                  "transition-all duration-300",
                  isDealing &&
                    "animate-[deal-to-" + position + "_0.8s_ease-out_forwards]"
                )}
                style={{
                  animationDelay: isDealing ? `${dealDelay}ms` : undefined,
                }}
              >
                <div className="absolute inset-1 bg-gradient-to-br from-primary-light to-primary rounded border border-primary-light/20">
                  <div className="w-full h-full bg-gradient-to-br from-accent-subtle to-accent rounded-sm opacity-80" />
                </div>
              </div>
            );
          }
        })}
      </div>
    </div>
  );
};
