export type CategoryId =
  | "arcade"
  | "puzzle"
  | "action"
  | "reflex"
  | "casual";

export type GameId =
  | "trailblaze"
  | "prism-break"
  | "memory-grove"
  | "kite-drift"
  | "tile-merge"
  | "orbit-dodge"
  | "garden-pop"
  | "twin-court"
  | "lantern-sweep"
  | "stack-fall";

export type GameMeta = {
  id: GameId;
  title: string;
  tagline: string;
  description: string;
  category: CategoryId;
  tags: string[];
  featured?: boolean;
  accent: string;
  glow: string;
  art: string;
  popularity: number;
  howTo: string[];
  controls: { keys: string; action: string }[];
  touch: string;
};

export type CategoryMeta = {
  id: CategoryId;
  title: string;
  blurb: string;
};

export const categories: CategoryMeta[] = [
  {
    id: "arcade",
    title: "Arcade",
    blurb: "Classic loops with modern glow — chase, bounce, and rally.",
  },
  {
    id: "puzzle",
    title: "Puzzle",
    blurb: "Quiet focus games for pattern, memory, and planning.",
  },
  {
    id: "action",
    title: "Action",
    blurb: "Dodge, shoot, and keep moving through the night sky.",
  },
  {
    id: "reflex",
    title: "Reflex",
    blurb: "One more flap, one more gap — timing is everything.",
  },
  {
    id: "casual",
    title: "Casual",
    blurb: "Short, bright sessions you can finish between other things.",
  },
];

export const games: GameMeta[] = [
  {
    id: "trailblaze",
    title: "Trailblaze",
    tagline: "Guide a lantern trail through the dark.",
    description:
      "Steer a glowing trail across a night garden. Collect sparks to grow longer, keep turning cleanly, and never cross your own light. The pace rises as the trail lengthens.",
    category: "arcade",
    tags: ["snake", "score", "classic"],
    featured: true,
    accent: "#f0b429",
    glow: "rgba(240, 180, 41, 0.35)",
    art: "/art/trailblaze.jpg",
    popularity: 98,
    howTo: [
      "Steer the lantern trail with arrows, WASD, swipe, or the pad.",
      "Collect crimson sparks to grow and raise the pace.",
      "Avoid the garden walls and your own light.",
    ],
    controls: [
      { keys: "Arrow keys / WASD", action: "Change direction" },
      { keys: "Space", action: "Pause or resume" },
    ],
    touch: "Swipe or use the on-screen pad to turn.",
  },
  {
    id: "prism-break",
    title: "Prism Break",
    tagline: "Shatter a wall of colored glass.",
    description:
      "Bounce a lantern orb off your paddle and clear every prism brick. Angles matter: hit the paddle edge to send the orb wide, and keep it from slipping past.",
    category: "arcade",
    tags: ["breakout", "bricks", "bounce"],
    featured: true,
    accent: "#5eead4",
    glow: "rgba(94, 234, 212, 0.32)",
    art: "/art/prism-break.jpg",
    popularity: 94,
    howTo: [
      "Move the paddle with arrows, A/D, mouse, or drag.",
      "Keep the orb alive and break every prism brick.",
      "Hit the paddle edge to send the orb wide.",
    ],
    controls: [
      { keys: "← → / A D", action: "Move the paddle" },
      { keys: "Mouse", action: "Follow the pointer" },
      { keys: "Space", action: "Pause or resume" },
    ],
    touch: "Drag across the playfield to move the paddle.",
  },
  {
    id: "memory-grove",
    title: "Memory Grove",
    tagline: "Match lanterns hidden in the leaves.",
    description:
      "Flip pairs of grove tiles and remember where each lantern lives. Fewer moves earn a brighter score. Pause hides the board so a glance away stays fair.",
    category: "puzzle",
    tags: ["memory", "match", "cards"],
    accent: "#c4b5fd",
    glow: "rgba(196, 181, 253, 0.32)",
    art: "/art/memory-grove.jpg",
    popularity: 81,
    howTo: [
      "Flip two grove cards at a time.",
      "Remember lantern, moon, and leaf pairs.",
      "Finish with fewer moves for a higher score.",
    ],
    controls: [
      { keys: "Click / tap", action: "Flip a tile" },
      { keys: "Space", action: "Pause or resume" },
    ],
    touch: "Tap tiles to flip them.",
  },
  {
    id: "kite-drift",
    title: "Kite Drift",
    tagline: "Ride the wind between paper gates.",
    description:
      "Keep a paper kite aloft with timed lifts. Thread the gaps in drifting gates and chase a longer flight. One missed beat and the kite settles.",
    category: "reflex",
    tags: ["flap", "timing", "flight"],
    featured: true,
    accent: "#fb7185",
    glow: "rgba(251, 113, 133, 0.32)",
    art: "/art/kite-drift.jpg",
    popularity: 96,
    howTo: [
      "Tap, click, or press Space to lift the kite.",
      "Thread the gap in each drifting gate.",
      "Stay off the sky floor and ceiling.",
    ],
    controls: [
      { keys: "Space / ↑ / W", action: "Lift the kite" },
      { keys: "P", action: "Pause or resume" },
      { keys: "Click", action: "Lift the kite" },
    ],
    touch: "Tap the playfield to lift.",
  },
  {
    id: "tile-merge",
    title: "Tile Merge",
    tagline: "Slide lantern tiles until they fuse.",
    description:
      "Push numbered tiles across a 4×4 board. Matching values merge into a brighter lantern. Plan ahead — the board fills quickly if you chase every merge.",
    category: "puzzle",
    tags: ["2048", "merge", "numbers"],
    accent: "#fbbf24",
    glow: "rgba(251, 191, 36, 0.32)",
    art: "/art/tile-merge.jpg",
    popularity: 92,
    howTo: [
      "Slide the whole board with arrows, WASD, or swipe.",
      "Matching lantern tiles fuse and score.",
      "Keep empty cells open or the board locks.",
    ],
    controls: [
      { keys: "Arrow keys / WASD", action: "Slide the board" },
      { keys: "Space", action: "Pause or resume" },
    ],
    touch: "Swipe the board in the direction you want to slide.",
  },
  {
    id: "orbit-dodge",
    title: "Orbit Dodge",
    tagline: "Pilot a spark through a drifting belt.",
    description:
      "Rotate, thrust, and fire through a field of stone. Split larger rocks, wrap around the edges of the sky, and survive as long as your hull holds.",
    category: "action",
    tags: ["space", "shooter", "dodge"],
    accent: "#38bdf8",
    glow: "rgba(56, 189, 248, 0.32)",
    art: "/art/orbit-dodge.jpg",
    popularity: 88,
    howTo: [
      "Rotate with left and right, thrust with up.",
      "Fire with Space or the on-screen button.",
      "Split rocks and wrap around the sky.",
    ],
    controls: [
      { keys: "← → / A D", action: "Rotate" },
      { keys: "↑ / W", action: "Thrust" },
      { keys: "Space", action: "Fire" },
      { keys: "P", action: "Pause or resume" },
    ],
    touch: "Use the on-screen rotate, thrust, and fire buttons.",
  },
  {
    id: "garden-pop",
    title: "Garden Pop",
    tagline: "Tap lanterns before they duck away.",
    description:
      "Lanterns pop from garden beds for a heartbeat. Tap them before they vanish. A thirty-second round rewards speed and punishes empty swings.",
    category: "casual",
    tags: ["tap", "timer", "whack"],
    accent: "#86efac",
    glow: "rgba(134, 239, 172, 0.32)",
    art: "/art/garden-pop.jpg",
    popularity: 79,
    howTo: [
      "Watch the garden beds for rising lanterns.",
      "Tap or press 1–9 before they duck away.",
      "Chain hits for a combo bonus.",
    ],
    controls: [
      { keys: "Click / tap", action: "Pop a lantern" },
      { keys: "1–9", action: "Pop the matching bed" },
      { keys: "Space", action: "Pause or resume" },
    ],
    touch: "Tap a bed as soon as a lantern appears.",
  },
  {
    id: "twin-court",
    title: "Twin Court",
    tagline: "Rally against a lantern keeper.",
    description:
      "Hold your side of a night court. Slide the paddle, return the orb, and outscore the keeper. First to seven lights wins the set.",
    category: "arcade",
    tags: ["pong", "rally", "versus"],
    accent: "#fda4af",
    glow: "rgba(253, 164, 175, 0.32)",
    art: "/art/twin-court.jpg",
    popularity: 84,
    howTo: [
      "Move your paddle with W/S, arrows, mouse, or drag.",
      "Return the orb past the lantern keeper.",
      "First to seven lights wins the set.",
    ],
    controls: [
      { keys: "↑ ↓ / W S", action: "Move your paddle" },
      { keys: "Mouse", action: "Follow the pointer" },
      { keys: "Space", action: "Pause or resume" },
    ],
    touch: "Drag up and down on the court to move.",
  },
  {
    id: "lantern-sweep",
    title: "Lantern Sweep",
    tagline: "Clear the grove without waking a spark.",
    description:
      "Reveal safe tiles and read the numbers around hidden sparks. Flag what you cannot open. The first tile is always safe, so the round begins with a fair start.",
    category: "puzzle",
    tags: ["mines", "logic", "flags"],
    accent: "#fdba74",
    glow: "rgba(253, 186, 116, 0.32)",
    art: "/art/lantern-sweep.jpg",
    popularity: 77,
    howTo: [
      "Reveal tiles and read the nearby spark counts.",
      "Flag suspected sparks with right click, F, or Flag mode.",
      "Clear every safe tile to finish the grove.",
    ],
    controls: [
      { keys: "Click", action: "Reveal a tile" },
      { keys: "Right click / F", action: "Place or clear a flag" },
      { keys: "Space", action: "Pause or resume" },
    ],
    touch: "Tap to reveal. Use Flag mode to mark sparks.",
  },
  {
    id: "stack-fall",
    title: "Stack Fall",
    tagline: "Settle falling lanterns into clean rows.",
    description:
      "Guide falling clusters into a well. Rotate, shift, and drop pieces to complete rows. Clear lines to score, and keep the stack from reaching the lantern rim.",
    category: "puzzle",
    tags: ["blocks", "stack", "lines"],
    accent: "#67e8f9",
    glow: "rgba(103, 232, 249, 0.32)",
    art: "/art/stack-fall.jpg",
    popularity: 90,
    howTo: [
      "Shift and rotate falling lantern clusters.",
      "Soft drop with down, hard drop with Space.",
      "Clear full rows before the well fills.",
    ],
    controls: [
      { keys: "← →", action: "Shift" },
      { keys: "↑ / X", action: "Rotate" },
      { keys: "↓", action: "Soft drop" },
      { keys: "Space", action: "Hard drop" },
      { keys: "P", action: "Pause or resume" },
    ],
    touch: "Use the on-screen shift, rotate, and drop buttons.",
  },
];

export function getGame(id: string): GameMeta | undefined {
  return games.find((game) => game.id === id);
}

export function getCategory(id: string): CategoryMeta | undefined {
  return categories.find((category) => category.id === id);
}

export function gamesInCategory(id: CategoryId): GameMeta[] {
  return games.filter((game) => game.category === id);
}

export function featuredGames(): GameMeta[] {
  return games.filter((game) => game.featured);
}

export function popularGames(): GameMeta[] {
  return [...games].sort((a, b) => b.popularity - a.popularity);
}

export function allTags(): string[] {
  return [...new Set(games.flatMap((game) => game.tags))].sort();
}

export type SortId = "popular" | "az" | "featured";

export function sortGames(list: GameMeta[], sort: SortId): GameMeta[] {
  const next = [...list];
  if (sort === "az") return next.sort((a, b) => a.title.localeCompare(b.title));
  if (sort === "featured") {
    return next.sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
  }
  return next.sort((a, b) => b.popularity - a.popularity);
}

export function relatedGames(id: GameId, limit = 4): GameMeta[] {
  const current = getGame(id);
  if (!current) return [];
  const same = games.filter(
    (game) => game.id !== id && game.category === current.category,
  );
  const rest = games.filter(
    (game) => game.id !== id && game.category !== current.category,
  );
  return [...same, ...rest].slice(0, limit);
}

export function searchGames(query: string): GameMeta[] {
  const q = query.trim().toLowerCase();
  if (!q) return games;
  return games.filter((game) => {
    const haystack = [
      game.title,
      game.tagline,
      game.description,
      game.category,
      ...game.tags,
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(q);
  });
}
