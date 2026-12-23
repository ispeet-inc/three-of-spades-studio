import {
  BookOpen,
  Lightbulb,
  Play,
  Target,
  Trophy,
  X,
  Zap,
} from "lucide-react";
import React, { useState } from "react";
import { Button } from "./ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";

interface HowToPlayModalProps {
  isOpen: boolean;
  onClose: () => void;
}

// Data constants
const TAB_CONFIG = [
  { value: "quick-start", label: "Quick Start", icon: Zap },
  { value: "rules", label: "Game Rules", icon: BookOpen },
  { value: "strategy", label: "Strategy", icon: Lightbulb },
  { value: "reference", label: "Reference", icon: Trophy },
];

const GAME_SETUP_ITEMS = [
  { icon: "👥", label: "Players", value: "4 players" },
  { icon: "🃏", label: "Deck", value: "40 cards" },
  { icon: "🤝", label: "Teams", value: "2 teams" },
  { icon: "🎯", label: "Dealing", value: "10 cards each" },
];

const KEY_RULES = [
  {
    icon: "🔄",
    title: "Follow Suit",
    desc: "Play the suit that was led if you have it",
  },
  {
    icon: "👑",
    title: "Trump Power",
    desc: "Trump cards beat every other suit",
  },
  {
    icon: "♠️",
    title: "3 of Spades",
    desc: "Worth 30 points, so protect it!",
  },
  {
    icon: "🤝",
    title: "Team Play",
    desc: "Your teammate stays secret until their card is played",
  },
];

const GAME_PHASES = [
  {
    phase: "1. Bidding",
    icon: "💰",
    items: [
      "A bid is how many of the 250 points you think your team can win.",
      "One player has to open at 165. After that, everyone takes turns to raise or pass.",
      "Once you pass, you're out of the bidding. The last player left wins the bid.",
    ],
  },
  {
    phase: "2. Trump and Teammate",
    icon: "👑",
    items: [
      "The bid winner chooses the trump suit, which beats every other suit.",
      "They also name a card they don't have. Whoever holds it is their secret teammate.",
      "Nobody else knows who the teammate is until that card is played.",
    ],
  },
  {
    phase: "3. Playing",
    icon: "🎮",
    items: [
      "The player who opened the bidding leads the first trick.",
      "Follow the suit that was led if you can. If you can't, play any card.",
      "The highest trump wins the trick. If there are no trumps, the highest card of the suit that was led wins.",
      "The winner takes the points and leads the next trick.",
    ],
  },
];

const SCORING_COLUMNS = ["Result", "Bid winner", "Teammate", "Each defender"];

const SCORING_ROWS = [
  { result: "Bid made", scores: ["bid + 20", "bid", "0"] },
  { result: "All 250 points", scores: ["bid + 70", "bid + 50", "0"] },
  { result: "Bid missed", scores: ["0", "0", "bid"] },
];

const STRATEGY_SECTIONS = [
  {
    title: "During Bidding",
    icon: "💰",
    tips: [
      "It's fine to pass with a weak hand. A missed bid gives points to the defenders.",
    ],
  },
  {
    title: "During Trump Selection",
    icon: "👑",
    tips: [
      "Choose the suit you hold the most of.",
      "Name a strong card you're missing, such as the Ace of trumps.",
    ],
  },
  {
    title: "During Play",
    icon: "🎮",
    tips: [
      "Save your Aces for tricks with points in them.",
      "If your teammate is winning the trick, add a card worth points.",
    ],
  },
];

const CARD_POINTS = [
  { name: "3 of Spades", value: "30 points", icon: "♠️", highlight: true },
  { name: "A, K, Q, J, 10", value: "10 points each", icon: "👑" },
  { name: "5", value: "5 points each", icon: "5️⃣" },
  { name: "All other cards", value: "0 points", icon: "🃏" },
];

const CARD_ORDER = [
  "From high to low: A, K, Q, J, 10, 9, 8, 7, 5, 3",
  "There are no 2s, 4s or 6s.",
];

// Reusable components
const InfoCard: React.FC<{
  icon: string;
  label: string;
  value: string;
}> = ({ icon, label, value }) => (
  <div className="text-center p-4 bg-gray-50 rounded-xl border border-gray-200">
    <div className="text-2xl mb-2">{icon}</div>
    <div className="font-semibold text-casino-black text-sm">{label}</div>
    <div className="text-gray-600 text-xs">{value}</div>
  </div>
);

const RuleCard: React.FC<{
  icon: string;
  title: string;
  desc: string;
}> = ({ icon, title, desc }) => (
  <div className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg border border-gray-200">
    <div className="text-xl text-gold">{icon}</div>
    <div>
      <div className="font-semibold text-casino-black text-sm">{title}</div>
      <div className="text-gray-600 text-xs">{desc}</div>
    </div>
  </div>
);

const BulletList: React.FC<{ items: string[] }> = ({ items }) => (
  <ul className="space-y-2">
    {items.map((item, index) => (
      <li key={index} className="flex items-start gap-3 text-gray-700 text-sm">
        <div className="w-1.5 h-1.5 bg-gold rounded-full mt-2 flex-shrink-0" />
        <span>{item}</span>
      </li>
    ))}
  </ul>
);

const PhaseCard: React.FC<{
  phase: string;
  icon: string;
  children: React.ReactNode;
}> = ({ phase, icon, children }) => (
  <div className="p-6 bg-gray-50 rounded-xl border border-gray-200">
    <div className="flex items-center gap-3 mb-4">
      <div className="text-2xl">{icon}</div>
      <h4 className="font-bold text-lg text-casino-black">{phase}</h4>
    </div>
    {children}
  </div>
);

const ScoringTable: React.FC = () => (
  <table className="w-full text-xs sm:text-sm text-gray-700">
    <thead>
      <tr className="border-b border-gray-300">
        {SCORING_COLUMNS.map(column => (
          <th
            key={column}
            scope="col"
            className="py-2 px-1 sm:px-3 text-left font-semibold text-casino-black"
          >
            {column}
          </th>
        ))}
      </tr>
    </thead>
    <tbody>
      {SCORING_ROWS.map(({ result, scores }) => (
        <tr key={result} className="border-b border-gray-200 last:border-0">
          <th
            scope="row"
            className="py-2 px-1 sm:px-3 text-left font-semibold text-casino-black"
          >
            {result}
          </th>
          {scores.map((score, index) => (
            <td key={index} className="py-2 px-1 sm:px-3">
              {score}
            </td>
          ))}
        </tr>
      ))}
    </tbody>
  </table>
);

const StrategyCard: React.FC<{
  title: string;
  icon: string;
  tips: string[];
}> = ({ title, icon, tips }) => (
  <div className="p-6 bg-gray-50 rounded-xl border border-gray-200">
    <div className="text-center mb-4">
      <div className="text-3xl mb-3">{icon}</div>
      <h4 className="font-bold text-casino-black text-lg mb-3">{title}</h4>
    </div>
    <BulletList items={tips} />
  </div>
);

const CardValueCard: React.FC<{
  name: string;
  value: string;
  icon: string;
  highlight?: boolean;
}> = ({ name, value, icon, highlight = false }) => (
  <div
    className={`p-3 rounded-lg border ${
      highlight ? "border-casino-red bg-red-50" : "border-gray-200 bg-white"
    } hover:border-gray-300 transition-colors duration-200`}
  >
    <div className="flex items-center gap-3">
      <div className="text-xl">{icon}</div>
      <div className="flex-1">
        <div
          className={`font-semibold text-sm ${
            highlight ? "text-casino-red" : "text-casino-black"
          }`}
        >
          {name}
        </div>
        <div className="text-xs text-gray-600 leading-tight">{value}</div>
      </div>
    </div>
  </div>
);

const CategoryCard: React.FC<{
  category: string;
  children: React.ReactNode;
}> = ({ category, children }) => (
  <div className="p-6 bg-gray-50 rounded-xl border border-gray-200">
    <h4 className="font-bold text-casino-black text-lg mb-4 text-center">
      {category}
    </h4>
    <div className="space-y-3">{children}</div>
  </div>
);

const SectionHeading: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => (
  <h3 className="text-2xl font-bold text-casino-black text-center">
    {children}
  </h3>
);

const SectionDescription: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => (
  <p className="text-gray-700 text-lg leading-relaxed max-w-2xl mx-auto">
    {children}
  </p>
);

// Main component
const HowToPlayModal: React.FC<HowToPlayModalProps> = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState("quick-start");

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto bg-white/95 backdrop-blur-md border border-gray-200/50 shadow-2xl rounded-3xl p-0">
        <DialogHeader className="text-center p-8 border-b border-gray-100">
          <Button
            onClick={onClose}
            className="absolute top-6 right-6 h-10 w-10 p-0 bg-gray-100 hover:bg-gray-200 text-gray-600 rounded-full transition-colors duration-200"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </Button>

          <div className="flex items-center justify-center gap-3 mb-4">
            <Play className="h-8 w-8 text-gold" />
            <DialogTitle className="text-3xl font-bold text-casino-black">
              How to Play
            </DialogTitle>
            <Target className="h-8 w-8 text-gold" />
          </div>
          <DialogDescription className="sr-only">
            Learn the rules, strategy, and tips for playing Three of Spades
          </DialogDescription>
        </DialogHeader>

        <div className="p-8">
          <Tabs
            value={activeTab}
            onValueChange={setActiveTab}
            className="w-full"
          >
            <TabsList className="grid w-full grid-cols-4 bg-gray-50 border border-gray-200 rounded-xl p-1 mb-8">
              {TAB_CONFIG.map(({ value, label, icon: Icon }) => (
                <TabsTrigger
                  key={value}
                  value={value}
                  className="data-[state=active]:bg-white data-[state=active]:text-gold data-[state=active]:shadow-sm text-gray-600 font-medium rounded-lg transition-all duration-200 flex items-center gap-2 px-4 py-2"
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </TabsTrigger>
              ))}
            </TabsList>

            <TabsContent value="quick-start" className="space-y-8">
              <div className="text-center space-y-6">
                <div className="space-y-4">
                  <SectionHeading>Game Overview</SectionHeading>
                  <SectionDescription>
                    Win the bid, pick a secret teammate, and take enough points
                    together to keep your promise.
                  </SectionDescription>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-2xl mx-auto">
                  {GAME_SETUP_ITEMS.map((item, index) => (
                    <InfoCard key={index} {...item} />
                  ))}
                </div>

                <div className="space-y-4">
                  <h3 className="text-xl font-semibold text-casino-black">
                    Key Rules
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-2xl mx-auto">
                    {KEY_RULES.map((rule, index) => (
                      <RuleCard key={index} {...rule} />
                    ))}
                  </div>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="rules" className="space-y-8">
              <div className="space-y-6">
                <SectionHeading>Game Phases</SectionHeading>
                <div className="space-y-4 max-w-3xl mx-auto">
                  {GAME_PHASES.map(({ items, ...phase }) => (
                    <PhaseCard key={phase.phase} {...phase}>
                      <BulletList items={items} />
                    </PhaseCard>
                  ))}
                  <PhaseCard phase="4. Scoring" icon="🏆">
                    <ScoringTable />
                  </PhaseCard>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="strategy" className="space-y-8">
              <div className="space-y-6">
                <SectionHeading>Strategy Tips</SectionHeading>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto">
                  {STRATEGY_SECTIONS.map((section, index) => (
                    <StrategyCard key={index} {...section} />
                  ))}
                </div>
              </div>
            </TabsContent>

            <TabsContent value="reference" className="space-y-8">
              <div className="space-y-6">
                <SectionHeading>Card Values & Ranking</SectionHeading>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-3xl mx-auto">
                  <CategoryCard category="Card Points">
                    {CARD_POINTS.map(card => (
                      <CardValueCard key={card.name} {...card} />
                    ))}
                  </CategoryCard>
                  <CategoryCard category="Card Order">
                    {CARD_ORDER.map(line => (
                      <p
                        key={line}
                        className="text-sm text-gray-700 text-center"
                      >
                        {line}
                      </p>
                    ))}
                  </CategoryCard>
                </div>
              </div>
            </TabsContent>
          </Tabs>

          <div className="text-center pt-8">
            <Button
              onClick={onClose}
              className="w-full h-14 text-lg font-semibold bg-gold text-casino-black hover:bg-gold-light transition-colors duration-200 rounded-xl"
            >
              Got it! Let's Play!
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default HowToPlayModal;
