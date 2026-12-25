import { Badge } from "@/components/ui/badge";
import type { Card, Suit } from "@/engine";
import { cn } from "@/lib/utils";
import { rankLabel } from "@/utils/cardUtils";
import { getSuiteColor, getSuiteIcon } from "@/utils/suiteUtils";
import { SeriesProgressBar } from "../ui/series-progress";

interface GameInfoProps {
  // Null until trump is chosen
  contract: { bidAmount: number; trump: Suit; teammateCard: Card } | null;
  isSeries: boolean;
  gameNumber: number;
  totalGames: number;
  startingPlayerName: string;
}

interface InfoItem {
  label: string;
  show: boolean;
  renderContent: () => React.ReactNode;
}

export const GameInfo = ({
  contract,
  isSeries,
  gameNumber,
  totalGames,
  startingPlayerName,
}: GameInfoProps) => {
  // Unified info items configuration
  const getInfoItems = (): InfoItem[] => {
    const items: InfoItem[] = [];

    // Series Progress (special case - handled separately)
    if (isSeries) {
      items.push({
        label: "",
        show: true,
        renderContent: () => (
          <SeriesProgressBar currentGame={gameNumber} totalGames={totalGames} />
        ),
      });
    }

    // Game Config Items
    if (contract) {
      // Trump Suit
      items.push({
        label: "Trump:",
        show: true,
        renderContent: () => (
          <Badge variant="outline" className="bg-white text-casino-black">
            <span
              className={cn(
                "text-base",
                `text-casino-${getSuiteColor(contract.trump)}`
              )}
            >
              {getSuiteIcon(contract.trump)}
            </span>
          </Badge>
        ),
      });

      // Teammate
      items.push({
        label: "Teammate:",
        show: true,
        renderContent: () => (
          <Badge className="bg-white text-casino-black">
            {rankLabel(contract.teammateCard.rank)}{" "}
            {getSuiteIcon(contract.teammateCard.suit)}
          </Badge>
        ),
      });

      // Bid Amount
      items.push({
        label: "Bid:",
        show: true,
        renderContent: () => (
          <Badge className="bg-gold text-casino-black font-bold">
            {contract.bidAmount}
          </Badge>
        ),
      });
    }

    // Starting Player (when no game config)
    if (!contract && isSeries) {
      items.push({
        label: "Starting Player:",
        show: true,
        renderContent: () => (
          <Badge className="bg-gold text-casino-black font-bold">
            {startingPlayerName}
          </Badge>
        ),
      });
    }

    return items;
  };

  // Unified render function for info items
  const renderInfoItem = (item: InfoItem, index: number) => {
    if (!item.show) return null;

    // Special case for series progress (no label)
    if (!item.label) {
      return (
        <div key={index} className="pb-2 border-b border-border/30">
          {item.renderContent()}
        </div>
      );
    }

    // Standard info item with label
    return (
      <div key={index} className="flex items-center justify-between py-1">
        <span className="text-sm text-muted-foreground font-medium">
          {item.label}
        </span>
        <div className="flex items-center ml-4">{item.renderContent()}</div>
      </div>
    );
  };

  const infoItems = getInfoItems();

  return (
    <div className="bg-secondary border-2 border-border/80 rounded-lg p-3 shadow-lg w-56">
      <h2 className="text-base font-semibold text-foreground mb-2">
        Three of Spades
      </h2>

      <div className="space-y-2">{infoItems.map(renderInfoItem)}</div>
    </div>
  );
};
