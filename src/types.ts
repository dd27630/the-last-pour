export interface ChatEntry {
  type: 'bartender' | 'player';
  text: string;
  source?: 'gemini' | 'fallback';
}

export interface Drink {
  id: string;
  name: string;
  isPlayable: boolean;
  gameId?: string;
  storyNote?: string;
  image?: string;
}

// -> WHERE TO ADD MORE DRINKS LATER: Add objects to this array.
// Set `isPlayable: true` and assign a `gameId` and `storyNote` when ready.
export const DRINKS: Drink[] = [
  {
    id: "old_fashioned",
    name: "Old Fashioned",
    isPlayable: true,
    gameId: "high_low",
    storyNote: "When cocktails grew crowded with embellishment, some drinkers wanted something older — simpler, truer to the spirit.",
    image: "/pic/old_fashion.png",
  },
  {
    id: "negroni",
    name: "Negroni",
    isPlayable: true,
    gameId: "equal_parts",
    storyNote: "Equal parts — gin, Campari, vermouth. Born from a dare: Count Negroni asked his bartender to strengthen an Americano. The rest is bitter, elegant history.",
    image: "/pic/negroni.png",
  },
  {
    id: "margarita",
    name: "Margarita",
    isPlayable: true,
    gameId: "rumor_match",
    storyNote: "Three stories, one cocktail. A rancher's daughter, a showgirl, a Dallas socialite. No one agrees on who invented the Margarita — or when, or why. Some legends survive because they keep shifting.",
    image: "/pic/margarita.png",
  },
  {
    id: "espresso_martini",
    name: "Espresso Martini",
    isPlayable: true,
    gameId: "blackjack",
    storyNote: "Coffee and vodka — not obvious, until it was. London, 1983. A bartender asked to wake someone up and mess them up. One glass. Both things at once.",
    image: "/pic/martini.png",
  },
  {
    id: "bloody_mary",
    name: "Bloody Mary",
    isPlayable: true,
    gameId: "bathroom_escape",
    storyNote: "Light three candles. Stand before the mirror. Say the name. Nobody agrees on what happens next — only that you shouldn't look too long.",
    image: "/pic/bloody.png",
  },
  {
    id: "manhattan",
    name: "Manhattan",
    isPlayable: true,
    gameId: "city_pieces",
    storyNote: "Rye, sweet vermouth, bitters. Born at the Manhattan Club in 1874, at a banquet for Jennie Jerome — or so they say. Others disagree. The city rewrites its own legend every night.",
    image: "/pic/manhattan.png",
  },
];
