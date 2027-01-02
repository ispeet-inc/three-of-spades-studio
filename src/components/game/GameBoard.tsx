import { useAppSelector } from "@/hooks/useAppSelector";
import type { Card } from "@/engine";
import { cn } from "@/lib/utils";
import {
  selectBidding,
  selectBidAmounts,
  selectCanBid,
  selectContract,
  selectIsSeries,
  selectNames,
  selectPlayableCards,
  selectSeats,
  selectTeamScores,
  selectView,
} from "@/store/selectors";
import {
  announceToScreenReader,
  gameStateAnnouncements,
} from "@/utils/accessibility";
import { HUMAN_SEAT } from "@/utils/constants";
import { getPlayerPositions } from "@/utils/positionUtils";
import { BarChart3 } from "lucide-react";
import { useEffect, useState } from "react";
import { CollapsibleScoreboard } from "../ui/collapsible-scoreboard";
import { BiddingControls } from "./BiddingControls";
import { CenterTable } from "./CenterTable";
import { GameInfo } from "./GameInfo";
import { PlayerArea } from "./PlayerArea";
import { TeamScoresDisplay, type TeamScores } from "./TeamScoresDisplay";

interface GameBoardProps {
  onCardPlay: (card: Card) => void;
  onSettingsClick: () => void;
  isDealing?: boolean;
  botCardsHidden?: boolean;
  isObserver?: boolean;
  viewerIndex?: number;
  // NEW: Add bidding handlers
  onBid?: (amount: number) => void;
  onPass?: () => void;
}

export const GameBoard = ({
  onCardPlay,
  onSettingsClick,
  isDealing = false,
  botCardsHidden = false,
  isObserver = false,
  viewerIndex = HUMAN_SEAT,
  onBid,
  onPass,
}: GameBoardProps) => {
  const seats = useAppSelector(selectSeats);
  const names = useAppSelector(selectNames);
  const contract = useAppSelector(selectContract);
  const bidding = useAppSelector(selectBidding);
  const canBid = useAppSelector(selectCanBid);
  const bidAmounts = useAppSelector(selectBidAmounts);
  const playableCards = useAppSelector(selectPlayableCards);
  const teamScores = useAppSelector(selectTeamScores);
  const isSeries = useAppSelector(selectIsSeries);
  const view = useAppSelector(selectView);

  const [lastScores, setLastScores] = useState<TeamScores | null>(teamScores);
  const [animateScore, setAnimateScore] = useState<
    Record<keyof TeamScores, boolean>
  >({
    team1: false,
    team2: false,
  });
  const [showScoreboard, setShowScoreboard] = useState(false);

  // Score animation effect
  useEffect(() => {
    if (lastScores && teamScores) {
      if (lastScores.team1 !== teamScores.team1) {
        setAnimateScore(prev => ({ ...prev, team1: true }));
        announceToScreenReader(
          `Team 1 scores updated: ${teamScores.team1} points`
        );
        setTimeout(
          () => setAnimateScore(prev => ({ ...prev, team1: false })),
          500
        );
      }
      if (lastScores.team2 !== teamScores.team2) {
        setAnimateScore(prev => ({ ...prev, team2: true }));
        announceToScreenReader(
          `Team 2 scores updated: ${teamScores.team2} points`
        );
        setTimeout(
          () => setAnimateScore(prev => ({ ...prev, team2: false })),
          500
        );
      }
    }
    setLastScores(teamScores);
  }, [teamScores, lastScores]);

  // Announce current player turn
  useEffect(() => {
    const currentPlayer = seats.find(p => p.isCurrentPlayer);
    if (currentPlayer) {
      if (currentPlayer.seat === HUMAN_SEAT) {
        announceToScreenReader(gameStateAnnouncements.yourTurn);
      } else {
        announceToScreenReader(
          gameStateAnnouncements.botTurn(currentPlayer.name)
        );
      }
    }
  }, [seats]);

  return (
    <main
      className="min-h-screen supports-[height:100dvh]:min-h-[100dvh] bg-gradient-felt relative overflow-hidden"
      role="main"
      aria-label="Three of Spades game board"
    >
      {/* Premium Felt Background */}
      <div className="absolute inset-0 bg-gradient-to-br from-felt-green-dark via-felt-green to-felt-green-light opacity-90" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,rgba(0,0,0,0.1)_100%)]" />

      {/* Table Border */}
      <div className="absolute inset-8 border-4 border-gold/30 rounded-3xl shadow-glow/10" />

      {/* Game Header */}
      <header className="absolute top-6 left-6 right-6 flex justify-between items-center z-20">
          {/* Game Info */}
          <GameInfo
            contract={contract}
            isSeries={isSeries}
            gameNumber={view.gameNumber}
            totalGames={view.numberOfGames}
            startingPlayerName={names[view.game.opener]}
          />

          {/* Settings */}
          {/* <Button
            variant="secondary"
            size="sm"
            onClick={onSettingsClick}
            className="bg-casino-black/40 hover:bg-casino-black/60 text-gold border border-gold/30 backdrop-blur-sm shadow-elevated"
            aria-label="Open game settings"
          >
            <Settings className="w-4 h-4" aria-hidden="true" />
          </Button> */}
        </header>

      {/* Minimal observer mode indicator */}
      {isObserver && (
        <div className="absolute top-32 right-6 bg-blue-500/40 backdrop-blur-sm border border-blue-400/40 rounded-md px-4 py-2 z-20">
          <div className="text-sm text-blue-300 font-medium">
            👁️{" "}
            {seats[viewerIndex]?.name || `Player ${viewerIndex}`}
          </div>
        </div>
      )}

      {/* Team Scores */}
      {/* todo: move this into a new component */}

      <section
        className="absolute top-6 right-6 flex gap-6 z-20"
        aria-label="Game controls and scores"
      >
        {/* Series Scoreboard Toggle */}
        {isSeries && (
          <button
            onClick={() => setShowScoreboard(!showScoreboard)}
            className={cn(
              "p-2 rounded-xl",
              "bg-secondary/90 backdrop-blur border border-border/50",
              "text-foreground hover:text-gold",
              "hover:bg-secondary/80 hover:border-gold/30",
              "transition-all duration-200",
              "hover:scale-105",
              "shadow-elevated",
              showScoreboard && "bg-gold/10 border-gold/30 text-gold"
            )}
            title={
              showScoreboard ? "Hide scoreboard" : "Show series scoreboard"
            }
          >
            <BarChart3 className="w-5 h-5" />
          </button>
        )}

        {/* Team Scores */}
        <TeamScoresDisplay
          scores={teamScores}
          animateScore={animateScore}
        />
      </section>

      {/* Series Scoreboard - Floating overlay */}
      {showScoreboard && isSeries && (
        <div className="absolute top-24 right-6 z-30">
          <CollapsibleScoreboard
            seriesScores={view.totals}
            gameNumber={view.gameNumber}
            totalGames={view.numberOfGames}
            playerNames={names}
          />
        </div>
      )}

      {/* Main Game Area */}
      <section
        className="relative h-screen supports-[height:100dvh]:h-[100dvh] flex items-center justify-center"
        aria-label="Game playing area"
      >
        {/* Center Table Area */}
        <CenterTable
          playerNames={names}
          viewerIndex={viewerIndex}
          bidUntil={view.until}
        />

        {/* Player Areas */}
        {getPlayerPositions(viewerIndex).map(
          ({ playerIndex, position, playerAreaClassName }) => (
            <div key={position} className={playerAreaClassName}>
              <PlayerArea
                player={seats[playerIndex]}
                playableCards={playableCards}
                position={position}
                onCardPlay={onCardPlay}
                isDealing={isDealing}
                botCardsHidden={botCardsHidden}
                isObserver={isObserver}
                viewerIndex={viewerIndex}
              />
            </div>
          )
        )}
      </section>

      {/* NEW: Bidding Controls - positioned in bottom-right during bidding */}
      {bidding && onBid && onPass && (
        <BiddingControls
          currentBid={bidding.currentBid}
          canBid={canBid}
          bidAmounts={bidAmounts}
          onBid={onBid}
          onPass={onPass}
          isObserver={isObserver}
        />
      )}
    </main>
  );
};
