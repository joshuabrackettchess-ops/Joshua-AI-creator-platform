# Rimline

A browser basketball game with one arena and two original clubs, Northline and Redstone. The match is a 5-on-5 with ratings, a jump ball, dribble moves, several passes, timed shots, contests, fouls, free throws, and a box score.

This folder is separate from the store-ops app at the repo root. Do not deploy it until you choose to.

## Run locally

```bash
cd game
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

Production build:

```bash
cd game
npm run build
npm run preview
```

## Controls

- **WASD** or **arrow keys** — move
- **Shift** — sprint, drains stamina
- **Hold Space**, then release — shoot or take a free throw. Release in the green window
- **E** — chest pass on offense; steal on defense
- **F** — bounce pass
- **R** — lob pass
- **X** — crossover
- **Z** — between the legs
- **B** — behind the back
- **Space** on defense — contest or block
- **1–5** — pass to that Northline player, or switch to that defender
- **Q** — switch the player you control
- **C** — broadcast camera or follow camera
- **Enter** or **Start game** — begin or restart

You control Northline. The match is four 60-second quarters. Press Space as the ball peaks on the tip.

## What this build includes

- Arena with a glossy wood floor, glass boards, shot clocks, benches, jumbotron, stands, and crowd
- Ten rated players with names, positions, height, stamina, and a live player card
- Jump ball, quarters, shot clock, makes, misses, rebounds, steals, blocks, fouls, and free throws
- Broadcast HUD with scorebug, radar, play-by-play, and a final box score

## Still missing

- Full playbooks, substitutions, and a bench rotation
- Motion-captured animation, licensed arenas, and online multiplayer
- A season mode

## Vercel later

A deploy of this folder is straightforward as a static Vite site, as long as the Vercel project **Root Directory** is `game`. Framework Vite, build `npm run build`, output `dist`. Do not point Vercel at the repo root if you only want the game; the root is the Next.js store-ops app.
