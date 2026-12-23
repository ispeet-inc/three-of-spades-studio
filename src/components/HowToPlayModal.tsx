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
    desc: "Play the led suit if you can",
  },
  {
    icon: "👑",
    title: "Trump Power",
    desc: "Trump beats every other suit",
  },
  {
    icon: "♠️",
    title: "3 of Spades",
    desc: "Worth 30 points",
  },
  {
    icon: "🤝",
    title: "Team Play",
    desc: "Your partner is secret at first",
  },
];

const GAME_PHASES = [
  {
    phase: "1. Bidding Phase",
    icon: "💰",
    items: [
      "One player, the opener, must start at 165",
      "Take turns to raise or pass",
      "Raise in steps of 5, or 10 from 200. Max 250",
      "Once you pass, you are out. After 30 seconds you auto-pass",
      "The last player left is the bid winner",
    ],
  },
  {
    phase: "2. Trump Selection",
    icon: "👑",
    items: [
      "The bid winner picks the trump suit for the whole game",
      "They also name a teammate card they don't hold",
      "Its holder is their secret partner. The other two are defenders",
      "Teams are public once that card is played",
    ],
  },
  {
    phase: "3. Playing Phase",
    icon: "🎮",
    items: [
      "There are 10 tricks. Each player plays one card per trick",
      "The opener leads first, even if someone else won the bid",
      "Follow the led suit if you can. If not, play any card",
      "Highest trump wins. No trump? Highest card of the led suit wins",
      "The trick winner takes its points and leads next",
    ],
  },
  {
    phase: "4. Scoring",
    icon: "🏆",
    items: [
      "Made: the bid winner's team takes at least the bid",
      "Bid winner scores bid + 20, teammate scores bid",
      "All 250 points (whitewash): 50 extra for both",
      "Failed: each defender scores the bid",
      "Everyone else scores 0",
      "A series is 4 games. Highest total wins; ties share the win",
    ],
  },
];

const STRATEGY_SECTIONS = [
  {
    title: "During Bidding",
    icon: "💰",
    tips: ["Count your points and trumps first", "Weak hand? Pass"],
  },
  {
    title: "During Trump Selection",
    icon: "👑",
    tips: [
      "Pick a suit you hold many of",
      "Name a high card you lack, like the trump Ace",
    ],
  },
  {
    title: "During Play",
    icon: "🎮",
    tips: [
      "Lead trumps to draw out other trumps",
      "Save Aces for tricks worth winning",
      "Remember which cards are gone",
    ],
  },
];

const BEGINNER_TIPS = [
  "Guard the 3 of Spades: it is the lowest Spade",
  "Add points to tricks your partner is winning",
  "Watch who plays the teammate card",
];

const CARD_CATEGORIES = [
  {
    category: "High Value Cards",
    cards: [
      {
        name: "Aces (A)",
        value: "10 points. Top of its suit",
        icon: "🃏",
      },
      {
        name: "Face Cards (J, Q, K)",
        value: "10 points each",
        icon: "👑",
      },
      { name: "10s", value: "10 points", icon: "🔟" },
    ],
  },
  {
    category: "Special Cards",
    cards: [
      { name: "5s", value: "5 points", icon: "5️⃣" },
      {
        name: "3 of Spades",
        value: "30 points",
        icon: "♠️",
        highlight: true,
      },
      {
        name: "Other cards",
        value: "9, 8, 7 and other 3s: 0 points",
        icon: "🃏",
      },
    ],
  },
  {
    category: "Game Mechanics",
    cards: [
      {
        name: "Trump Suit",
        value: "Picked by the bid winner",
        icon: "⭐",
      },
      {
        name: "Teammate Card",
        value: "Names the secret partner",
        icon: "🤝",
      },
      {
        name: "Card Order",
        value: "A K Q J 10 9 8 7 5 3 (high to low). No 2s, 4s or 6s",
        icon: "🎯",
      },
    ],
  },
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
  items: string[];
}> = ({ phase, icon, items }) => (
  <div className="p-6 bg-gray-50 rounded-xl border border-gray-200">
    <div className="flex items-center gap-3 mb-4">
      <div className="text-2xl">{icon}</div>
      <h4 className="font-bold text-lg text-casino-black">{phase}</h4>
    </div>
    <BulletList items={items} />
  </div>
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

const TipCard: React.FC<{ tip: string }> = ({ tip }) => (
  <div className="p-4 bg-gray-50 rounded-lg border border-gray-200 text-center">
    <div className="text-xl mb-2">💡</div>
    <p className="text-gray-700 text-sm">{tip}</p>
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
  cards: Array<{
    name: string;
    value: string;
    icon: string;
    highlight?: boolean;
  }>;
}> = ({ category, cards }) => (
  <div className="p-6 bg-gray-50 rounded-xl border border-gray-200">
    <h4 className="font-bold text-casino-black text-lg mb-4 text-center">
      {category}
    </h4>
    <div className="space-y-3">
      {cards.map((card, index) => (
        <CardValueCard key={index} {...card} />
      ))}
    </div>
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
                    Two teams of two. Bid the points your team will take, then
                    win tricks to get them.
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
                  {GAME_PHASES.map((phase, index) => (
                    <PhaseCard key={index} {...phase} />
                  ))}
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

                <div className="space-y-4">
                  <h3 className="text-xl font-semibold text-casino-black text-center">
                    Tips for Beginners
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-w-3xl mx-auto">
                    {BEGINNER_TIPS.map((tip, index) => (
                      <TipCard key={index} tip={tip} />
                    ))}
                  </div>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="reference" className="space-y-8">
              <div className="space-y-6">
                <SectionHeading>Card Values & Ranking</SectionHeading>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto">
                  {CARD_CATEGORIES.map((category, index) => (
                    <CategoryCard key={index} {...category} />
                  ))}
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
