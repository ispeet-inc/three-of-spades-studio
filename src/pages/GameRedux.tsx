import { Step } from "@/loop";
import { MoveType, Phase } from "@/engine";
import { BidResultModal } from "@/components/game/BidResultModal";
import { GameBoard } from "@/components/game/GameBoard";
import { GameOverModal } from "@/components/game/GameOverModal";
import { GameSummaryModal } from "@/components/game/GameSummaryModal";
import { SeriesSummaryModal } from "@/components/game/SeriesSummaryModal";
import { TrumpSelectionModal } from "@/components/game/TrumpSelectionModal";
import WhitewashAnimation from "@/components/game/WhitewashAnimation";
import StartScreen from "@/components/StartScreen";
import type { Card, Suit } from "@/engine";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { useAppSelector } from "@/hooks/useAppSelector";
import { browserClock, newSeed } from "@/session/browser";
import { watchViews } from "@/session/observer";
import { createSession } from "@/session/session";
import {
  selectContract,
  selectGameOver,
  selectTable,
  selectTeammateOptions,
} from "@/store/selectors";
import { clearTable, showTable, type Table } from "@/store/viewSlice";
import { GameMode } from "@/types/game";
import { HUMAN_SEAT } from "@/utils/constants";
import { useFeedback } from "@/utils/feedbackSystem";
import { useEffect, useState } from "react";

interface GameReduxProps {
  viewerIndex?: number;
}

const GameRedux = ({ viewerIndex = HUMAN_SEAT }: GameReduxProps) => {
  const dispatch = useAppDispatch();
  const table = useAppSelector(selectTable);
  const { trigger } = useFeedback();
  const isObserver = viewerIndex !== HUMAN_SEAT;

  const [session] = useState(() =>
    createSession({ dispatch, clock: browserClock, newSeed })
  );

  // Leaving the page ends the game and its timers
  useEffect(() => () => session.stop(), [session]);

  // An observer tab only shows what the player's tab writes
  useEffect(() => {
    if (!isObserver) return;
    const stopWatching = watchViews(viewerIndex, seen =>
      dispatch(showTable(seen))
    );
    return () => {
      stopWatching();
      dispatch(clearTable());
    };
  }, [isObserver, viewerIndex, dispatch]);

  const handleCardPlay = (card: Card) => {
    if (isObserver) return; // BLOCKED in observer mode
    session.move({ type: MoveType.PlayCard, seat: HUMAN_SEAT, card });
  };

  const handleBid = (amount: number) => {
    if (isObserver) return; // BLOCKED in observer mode
    trigger("bid", { intensity: "medium" });
    session.move({ type: MoveType.Bid, seat: HUMAN_SEAT, amount });
  };

  const handlePass = () => {
    if (isObserver) return; // BLOCKED in observer mode
    trigger("buttonClick", { intensity: "light" });
    session.move({ type: MoveType.Pass, seat: HUMAN_SEAT });
  };

  const handleTrumpSelection = (trump: Suit, teammateCard: Card) => {
    if (isObserver) return; // BLOCKED in observer mode
    trigger("trump", { intensity: "strong" });
    session.move({
      type: MoveType.ChooseTrump,
      seat: HUMAN_SEAT,
      trump,
      teammateCard,
    });
  };

  // Leaving the bid result or the game summary
  const handleNext = () => {
    if (isObserver) return; // BLOCKED in observer mode
    session.next();
  };

  const handlePlayAgain = () => {
    if (isObserver) return; // BLOCKED in observer mode
    session.playAgain();
  };

  const handleMainMenu = () => {
    if (isObserver) return; // BLOCKED in observer mode
    window.location.reload();
  };

  if (!table) {
    // NEW: Observer mode can't start games, but can view existing ones
    if (isObserver) {
      return (
        <div className="min-h-screen bg-gradient-felt flex items-center justify-center">
          <div className="bg-casino-black/40 backdrop-blur-sm border border-gold/30 rounded-lg shadow-elevated p-8 text-center max-w-md">
            <div className="text-2xl font-bold text-gold mb-4">
              👁️ Observer Mode
            </div>
            <div className="text-casino-white mb-6 space-y-3">
              <p>No active game found.</p>
              <p className="text-sm text-casino-white/80">
                To use observer mode:
              </p>
              <ol className="text-sm text-casino-white/80 list-decimal list-inside space-y-1">
                <li>Start a game in player mode first</li>
                <li>Then open this observer tab to watch</li>
              </ol>
            </div>
            <button
              onClick={() => (window.location.href = "/")}
              className="bg-gold text-casino-black px-6 py-3 rounded-lg font-bold hover:bg-gold/80 transition-colors"
            >
              Go to Player Mode
            </button>
          </div>
        </div>
      );
    }

    return (
      <StartScreen
        onStartGame={(playerName: string, gameMode: GameMode) =>
          session.start(playerName, gameMode)
        }
      />
    );
  }

  return (
    <Game
      table={table}
      viewerIndex={viewerIndex}
      isObserver={isObserver}
      onCardPlay={handleCardPlay}
      onBid={handleBid}
      onPass={handlePass}
      onTrumpSelection={handleTrumpSelection}
      onNext={handleNext}
      onPlayAgain={handlePlayAgain}
      onMainMenu={handleMainMenu}
    />
  );
};

interface GameProps {
  table: Table;
  viewerIndex: number;
  isObserver: boolean;
  onCardPlay: (card: Card) => void;
  onBid: (amount: number) => void;
  onPass: () => void;
  onTrumpSelection: (trump: Suit, teammateCard: Card) => void;
  onNext: () => void;
  onPlayAgain: () => void;
  onMainMenu: () => void;
}

// The table and its dialogs, while there is a game
const Game = ({
  table: { view, names },
  viewerIndex,
  isObserver,
  onCardPlay,
  onBid,
  onPass,
  onTrumpSelection,
  onNext,
  onPlayAgain,
  onMainMenu,
}: GameProps) => {
  const contract = useAppSelector(selectContract);
  const teammateOptions = useAppSelector(selectTeammateOptions);
  const gameOver = useAppSelector(selectGameOver);
  const { game, step } = view;
  const isSeries = view.length > 1;

  return (
    <div className="relative">
      <GameBoard
        onCardPlay={onCardPlay}
        onSettingsClick={() => console.log("Settings")}
        isDealing={step === Step.Dealing}
        isObserver={isObserver}
        viewerIndex={viewerIndex}
        onBid={onBid}
        onPass={onPass}
      />

      {/* Whitewash Animation - shows when whitewash occurs */}
      <WhitewashAnimation isVisible={step === Step.Whitewash} />

      {/* Game Modals - visible to all but interactive only for players */}

      {step === Step.Turn &&
        game.phase === Phase.ChoosingTrump &&
        game.turn === HUMAN_SEAT &&
        !isObserver && (
          <TrumpSelectionModal
            isOpen={true}
            playerHand={game.hand}
            teammateOptions={teammateOptions}
            onTrumpSelection={onTrumpSelection}
          />
        )}

      {step === Step.ContractShown && contract && (
        <BidResultModal
          isOpen={true}
          contract={contract}
          playerNames={names}
          onClose={onNext}
          isObserver={isObserver}
        />
      )}

      {step === Step.GameSummary && (
        <GameSummaryModal
          isOpen={true}
          gameNumber={view.gameNumber}
          gameScores={view.results[view.results.length - 1].scores}
          seriesScores={view.totals}
          nextStarter={(game.opener + 1) % 4}
          until={view.until}
          playerNames={names}
          viewerId={viewerIndex}
          onClose={onNext}
        />
      )}

      {step === Step.Finished && isSeries && (
        <SeriesSummaryModal
          isOpen={true}
          seriesScores={view.totals}
          lastGameScores={view.results[view.results.length - 1].scores}
          playerNames={names}
          viewerId={viewerIndex}
          onNewSeries={onPlayAgain}
          onMainMenu={onMainMenu}
        />
      )}

      {step === Step.Finished && !isSeries && gameOver && (
        <GameOverModal
          isOpen={true}
          {...gameOver}
          playerNames={names}
          onNewGame={onPlayAgain}
          onMainMenu={onMainMenu}
          isObserver={isObserver}
        />
      )}
    </div>
  );
};

export default GameRedux;
