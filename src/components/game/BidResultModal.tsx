import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Card, Suit } from "@/engine";
import { cn } from "@/lib/utils";
import { rankLabel } from "@/utils/cardUtils";
import { Crown, Gamepad2, Trophy } from "lucide-react";
import React, { useEffect, useState } from "react";
import { getSuiteColor, getSuiteIcon } from "../../utils/suiteUtils";
import { Badge } from "../ui/badge";
import { ModalHeader } from "../ui/ModalHeader";

interface BidResultModalProps {
  isOpen: boolean;
  contract: {
    bidAmount: number;
    bidWinner: number;
    trump: Suit;
    teammateCard: Card;
  };
  playerNames: string[];
  onClose: () => void;
  isObserver?: boolean;
}

export const BidResultModal: React.FC<BidResultModalProps> = ({
  isOpen,
  contract,
  playerNames,
  onClose,
  isObserver = false,
}) => {
  const [isAnimated, setIsAnimated] = useState(false);

  // Trigger animations when modal opens
  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => setIsAnimated(true), 300);
      return () => clearTimeout(timer);
    } else {
      setIsAnimated(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const { bidAmount, bidWinner, trump, teammateCard } = contract;

  // Helper function for animation classes
  const getAnimationClasses = (delay = 0) =>
    cn(
      "transition-all duration-700 ease-out",
      isAnimated ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
    );

  // Helper component for configuration cards
  const ConfigCard = ({
    title,
    children,
  }: {
    title: string;
    children: React.ReactNode;
  }) => (
    <div className="text-center p-4 bg-gradient-to-r from-casino-black/10 via-casino-black/5 to-transparent rounded-lg border border-casino-black/20 shadow-md">
      <div className="font-medium text-foreground text-sm mb-4">{title}</div>
      {children}
    </div>
  );

  return (
    <Dialog open={isOpen} onOpenChange={() => {}}>
      <DialogContent className="max-w-md bg-gradient-to-br from-felt-green-light/95 via-felt-green/95 to-felt-green-dark/95 border border-gold/30 shadow-2xl backdrop-blur-xl max-h-[100vh] supports-[height:100dvh]:max-h-[100dvh] overflow-y-auto">
        <DialogTitle className="sr-only">Bidding Complete!</DialogTitle>
        <DialogDescription className="sr-only">
          The bidding phase has ended. Here are the results of the auction.
        </DialogDescription>

        {/* Header */}
        <ModalHeader title="Bidding Complete!" className="mb-4" />

        <div className="space-y-4 px-2">
          {/* Winner Announcement */}
          <div
            className={cn(
              "p-4 bg-gradient-to-r from-gold/15 via-gold/10 to-gold/5 rounded-lg border border-gold/40 shadow-md",
              getAnimationClasses()
            )}
          >
            <div className="text-center space-y-3">
              <div className="flex items-center justify-center gap-2 mb-3">
                <Crown className="w-4 h-4 text-gold" />
                <h3 className="text-lg font-bold text-gold">
                  {playerNames[bidWinner] || `Player ${bidWinner + 1}`}
                </h3>
                <Crown className="w-4 h-4 text-gold" />
              </div>
              <div className="text-sm font-medium text-gold/90">
                Winning bid: {bidAmount}
              </div>
            </div>
          </div>

          {/* Game Configuration */}
          <div className={cn("grid grid-cols-2 gap-3", getAnimationClasses())}>
            <ConfigCard title="Trump Suite">
              <Badge
                variant="outline"
                className={`bg-white text-${getSuiteColor(trump)} text-sm font-bold border px-3 py-1`}
              >
                {getSuiteIcon(trump)}
              </Badge>
            </ConfigCard>

            <ConfigCard title="Teammate Card">
              <Badge className="bg-white text-casino-black font-bold text-sm px-3 py-1">
                {rankLabel(teammateCard.rank)} {getSuiteIcon(teammateCard.suit)}
              </Badge>
            </ConfigCard>
          </div>

          {/* Action Section */}
          <div className={cn("text-center", getAnimationClasses())}>
            {!isObserver ? (
              <Button
                onClick={onClose}
                className="w-full h-12 text-base font-semibold bg-gold text-casino-black hover:bg-gold-light transition-colors duration-200 rounded-lg shadow-md hover:shadow-lg hover:shadow-gold/20"
              >
                <div className="flex items-center justify-center gap-2">
                  <Gamepad2 className="w-4 h-4" />
                  Let's Begin!
                </div>
              </Button>
            ) : (
              <div className="py-3">
                <div className="flex items-center justify-center gap-2 text-gold/70">
                  <div className="p-1.5 bg-gold/15 rounded-full border border-gold/25">
                    <Trophy className="w-4 h-4 text-gold/80" />
                  </div>
                  <span className="font-medium text-xs text-gold/80">
                    Observer mode - waiting for player action...
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
