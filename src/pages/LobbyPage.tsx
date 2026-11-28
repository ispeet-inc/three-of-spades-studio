import { Bot, ChevronLeft, User } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import {
  playerSetup,
  setGameMode,
  setGameSettings,
  setPlayerName,
  startGame,
} from "@/store/gameSlice";
import { GameMode } from "@/types/game";
import { FIRST_PLAYER_ID, NUM_PLAYERS } from "@/utils/constants";
import type { RoomConfig } from "@/types/multiplayer";

const PLAYER_NAME_KEY = "threeOfSpades_playerName";

const DEFAULT_CONFIG: RoomConfig = {
  seriesLength: 4,
  minStartingBid: 165,
  timePerTurn: 30,
  botCount: 3,
  maxPlayers: 4,
};

const BOT_SLOTS = [
  { label: "Bot 1" },
  { label: "Bot 2" },
  { label: "Bot 3" },
];

export default function LobbyPage() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();

  const [playerName, setPlayerNameState] = useState<string>(
    () => localStorage.getItem(PLAYER_NAME_KEY)?.trim() || ""
  );
  const [config, setConfig] = useState<RoomConfig>(DEFAULT_CONFIG);

  const handleNameChange = (value: string) => {
    setPlayerNameState(value);
    if (value.trim()) {
      localStorage.setItem(PLAYER_NAME_KEY, value.trim());
    }
  };

  const handleStartGame = () => {
    const resolvedName = playerName.trim() || "You";
    dispatch(
      setGameSettings({
        seriesLength: config.seriesLength,
        minStartingBid: config.minStartingBid,
        turnTimer: config.timePerTurn,
      })
    );
    dispatch(setGameMode(GameMode.Series));
    dispatch(setPlayerName({ playerIndex: FIRST_PLAYER_ID, name: resolvedName }));
    dispatch(playerSetup());
    dispatch(startGame({ startingPlayer: Math.floor(Math.random() * NUM_PLAYERS) }));
    navigate("/");
  };

  const handleSeriesLengthChange = (value: string) => {
    const parsed = parseInt(value, 10);
    if (!isNaN(parsed) && parsed >= 4) {
      setConfig(prev => ({ ...prev, seriesLength: parsed }));
    } else if (value === "") {
      setConfig(prev => ({ ...prev, seriesLength: 4 }));
    }
  };

  const handleMinBidChange = (value: string) => {
    const parsed = parseInt(value, 10);
    if (!isNaN(parsed) && parsed >= 165) {
      setConfig(prev => ({ ...prev, minStartingBid: parsed }));
    } else if (value === "") {
      setConfig(prev => ({ ...prev, minStartingBid: 165 }));
    }
  };

  const displayName = playerName.trim() || "You";

  return (
    <div className="min-h-screen bg-gradient-to-br from-felt-green-dark via-felt-green to-felt-green-light relative overflow-hidden">
      {/* Background pattern */}
      <div className="absolute inset-0 opacity-10 pointer-events-none">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,rgba(255,255,255,0.15)_1px,transparent_0)] bg-[length:20px_20px]" />
      </div>

      <div className="relative z-10 flex flex-col items-center justify-start min-h-screen px-4 py-10">
        {/* Header */}
        <div className="w-full max-w-2xl mb-8">
          <Button
            variant="ghost"
            onClick={() => navigate("/")}
            className="text-white/70 hover:text-white hover:bg-white/10 gap-2 mb-4"
          >
            <ChevronLeft className="w-4 h-4" />
            Back
          </Button>

          <h1 className="text-4xl font-black text-gold tracking-tight text-center">
            Configure Game
          </h1>
          <div className="w-16 h-0.5 bg-gradient-to-r from-transparent via-gold to-transparent mx-auto mt-3 rounded-full" />
          <p className="text-white/50 text-sm text-center mt-2">
            You vs 3 Bots — Series Mode
          </p>
        </div>

        <div className="w-full max-w-2xl space-y-5">
          {/* Player Name */}
          <Card className="bg-black/30 border-white/10 backdrop-blur-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-gold text-lg font-semibold">
                Your Name
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Input
                value={playerName}
                onChange={e => handleNameChange(e.target.value)}
                placeholder="Enter your name"
                maxLength={20}
                className="bg-white/5 border-white/20 text-white placeholder:text-white/30 focus-visible:ring-gold/60 focus-visible:border-gold/50"
              />
            </CardContent>
          </Card>

          {/* Players */}
          <Card className="bg-black/30 border-white/10 backdrop-blur-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-gold text-lg font-semibold">
                Players
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {/* Human slot */}
                <div className="flex items-center gap-3 px-4 py-3 rounded-lg bg-gold/10 border border-gold/30">
                  <User className="w-4 h-4 text-gold shrink-0" />
                  <span className="text-gold font-medium text-sm">
                    {displayName}
                  </span>
                  <span className="ml-auto text-white/40 text-xs">You</span>
                </div>

                {/* Bot slots */}
                {BOT_SLOTS.map(slot => (
                  <div
                    key={slot.label}
                    className="flex items-center gap-3 px-4 py-3 rounded-lg bg-white/5 border border-white/10"
                  >
                    <Bot className="w-4 h-4 text-white/50 shrink-0" />
                    <span className="text-white/70 text-sm">{slot.label}</span>
                    <span className="ml-auto text-white/30 text-xs">CPU</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Series Settings */}
          <Card className="bg-black/30 border-white/10 backdrop-blur-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-gold text-lg font-semibold">
                Series Settings
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Series Length */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-white/80 text-sm">
                    Number of Games
                  </Label>
                  <span className="text-gold font-semibold text-sm w-8 text-right">
                    {config.seriesLength}
                  </span>
                </div>
                <Input
                  type="number"
                  min={4}
                  value={config.seriesLength}
                  onChange={e => handleSeriesLengthChange(e.target.value)}
                  className="bg-white/5 border-white/20 text-white placeholder:text-white/30 focus-visible:ring-gold/60 focus-visible:border-gold/50"
                />
                <p className="text-white/30 text-xs">Minimum 4 games</p>
              </div>

              {/* Min Starting Bid */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-white/80 text-sm">
                    Minimum Opening Bid
                  </Label>
                  <span className="text-gold font-semibold text-sm w-10 text-right">
                    {config.minStartingBid}
                  </span>
                </div>
                <Input
                  type="number"
                  min={165}
                  max={250}
                  step={5}
                  value={config.minStartingBid}
                  onChange={e => handleMinBidChange(e.target.value)}
                  className="bg-white/5 border-white/20 text-white placeholder:text-white/30 focus-visible:ring-gold/60 focus-visible:border-gold/50"
                />
                <p className="text-white/30 text-xs">
                  Minimum 165 (standard opening bid)
                </p>
              </div>

              {/* Turn Timer */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="text-white/80 text-sm">
                    Turn Timer
                  </Label>
                  <span className="text-gold font-semibold text-sm">
                    {config.timePerTurn}s
                  </span>
                </div>
                <Slider
                  min={15}
                  max={90}
                  step={5}
                  value={[config.timePerTurn]}
                  onValueChange={([val]) =>
                    setConfig(prev => ({ ...prev, timePerTurn: val }))
                  }
                  className="[&_[data-radix-slider-track]]:bg-white/10 [&_[data-radix-slider-range]]:bg-gold [&_[data-radix-slider-thumb]]:border-gold [&_[data-radix-slider-thumb]]:bg-felt-green-dark"
                />
                <div className="flex justify-between text-white/25 text-xs">
                  <span>15s</span>
                  <span>90s</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Start button */}
          <div className="pt-2 pb-8">
            <div className="relative">
              <Button
                onClick={handleStartGame}
                className="w-full relative overflow-hidden bg-gradient-to-r from-gold via-gold-light to-gold text-casino-black font-bold text-lg py-6 rounded-2xl shadow-2xl hover:shadow-glow transition-all duration-300 hover:scale-[1.02] group"
              >
                <span className="relative z-10">Start Series</span>
                <div className="absolute inset-0 bg-gradient-to-r from-gold-light via-gold to-gold-light opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
              </Button>
              <div className="absolute inset-0 bg-gradient-to-r from-gold via-gold-light to-gold rounded-2xl blur-xl opacity-20 -z-10" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
