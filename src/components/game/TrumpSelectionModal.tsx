import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Card, Suite } from "@/types/game";
import { getTeammateOptions } from "@/utils/gameUtils";
import { SUITES } from "@/utils/suiteUtils";
import { useState } from "react";
import { HandPreview } from "./HandPreview";
import { PlayingCard } from "./PlayingCard";

interface TrumpSelectionModalProps {
  isOpen: boolean;
  playerHand: Card[];
  onTrumpSelection: (trumpSuite: Suite, teammateCard: Card) => void;
}

export const TrumpSelectionModal = ({
  isOpen,
  playerHand,
  onTrumpSelection,
}: TrumpSelectionModalProps) => {
  const [trumpSuite, setTrumpSuite] = useState<Suite | null>(null);
  const [teammateCard, setTeammateCard] = useState<Card | null>(null);
  const [teammateSuiteTab, setTeammateSuiteTab] = useState<number>(0);
  const [error, setError] = useState<string>("");

  const validate = () => {
    if (trumpSuite === null) {
      setError("Please select a trump suite.");
      return false;
    }
    if (!teammateCard) {
      setError("Please select a teammate card.");
      return false;
    }
    setError("");
    return true;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validate() && trumpSuite !== null && teammateCard !== null) {
      console.log("TrumpSelectionModal - trump chosen:  ", trumpSuite);
      console.log("TrumpSelectionModal - teammate chosen: ", teammateCard);
      onTrumpSelection(trumpSuite, teammateCard);
    }
  };

  const teammateOptions = getTeammateOptions(playerHand, teammateSuiteTab);

  if (!isOpen) return null;

  return (
    <Dialog open={isOpen}>
      <DialogContent className="max-w-xl w-full max-h-[100vh] supports-[height:100dvh]:max-h-[100dvh] overflow-y-auto bg-felt-green-dark border-0 text-foreground p-0">
        <DialogTitle className="sr-only">
          Choose Trump & Teammate Card
        </DialogTitle>
        <DialogDescription className="sr-only">
          Select a trump suite and teammate card to start the game
        </DialogDescription>
        <div className="p-6">
          {/* Player Hand Display */}
          <HandPreview hand={playerHand} />

          <h2 className="text-xl font-bold mb-6 text-gold text-center">
            Choose Trump & Teammate Card
          </h2>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Trump Suite Selection */}
            <div>
              <label className="block font-semibold mb-2 text-foreground">
                Trump Suite
              </label>
              <div className="flex gap-3">
                {SUITES.map(s => (
                  <button
                    type="button"
                    key={s.value}
                    className={`
                      bg-felt-green text-foreground
                      rounded-lg px-4 py-3 text-lg font-semibold flex items-center gap-2
                      cursor-pointer transition-all duration-200 shadow-sm
                      ${
                        trumpSuite === s.value
                          ? "border-2 border-gold text-gold shadow-glow"
                          : "hover:border-foreground/30"
                      }
                    `}
                    onClick={() => setTrumpSuite(s.value)}
                  >
                    <span className="text-xl">{s.icon}</span>
                    <span className="text-sm">{s.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Teammate Card Selection */}
            <div>
              <label className="block font-semibold mb-2 text-foreground">
                Choose Teammate Card
              </label>

              {/* Suite Tabs */}
              <div className="flex gap-2 mb-3 justify-center">
                {SUITES.map(s => (
                  <button
                    type="button"
                    key={s.value}
                    className={`
                      bg-felt-green text-foreground
                      rounded-lg px-4 py-2 text-sm font-semibold cursor-pointer 
                      transition-all duration-200
                      ${
                        teammateSuiteTab === s.value
                          ? "border-2 border-gold text-gold"
                          : "hover:border-foreground/30"
                      }
                    `}
                    onClick={() => setTeammateSuiteTab(s.value)}
                  >
                    {s.icon} {s.label}
                  </button>
                ))}
              </div>

              {/* Teammate Cards Display - Elegant Layout */}
              <div className="bg-casino-black/20 rounded-xl p-4 border border-gold/20">
                <div className="flex gap-1 justify-center flex-wrap">
                  {teammateOptions.map(card => {
                    const isSelected =
                      teammateCard &&
                      card.suite === teammateCard.suite &&
                      card.number === teammateCard.number;
                    return (
                      <div
                        key={`${card.suite}-${card.number}`}
                        className={`
                          transform transition-all duration-200 cursor-pointer
                          ${isSelected ? "scale-110 z-10" : "hover:scale-105"}
                        `}
                        onClick={() => setTeammateCard(card)}
                      >
                        <PlayingCard
                          card={card}
                          className={`
                            shadow-card -ml-6
                            ${
                              isSelected
                                ? "border-2 border-gold shadow-glow ring-2 ring-gold/50"
                                : "hover:border-gold/50"
                            }
                          `}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {error && (
              <div className="bg-destructive/20 border border-destructive rounded-lg p-3 text-center text-destructive-foreground">
                {error}
              </div>
            )}

            {/* Stays in view while the dialog scrolls on short screens */}
            <div className="sticky bottom-0 z-20 -mx-6 !-mb-6 bg-felt-green-dark px-6 pb-6 pt-3 !mt-3">
              <button
                type="submit"
                disabled={trumpSuite === null || !teammateCard || !!error}
                className="
                  w-full py-3 rounded-lg bg-gold text-primary-foreground font-bold text-lg
                  transition-all duration-200
                  disabled:bg-muted disabled:text-muted-foreground disabled:cursor-not-allowed
                  hover:bg-gold-light
                "
              >
                Submit
              </button>
            </div>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
};
