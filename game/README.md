# Rimline

A first-slice 3D basketball game that runs in a laptop browser. One court, two original clubs (Northline and Redstone), 5-on-5 movement, dribble, pass, shoot, a physical ball, a scoreboard, and a short timed match.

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
- **Shift** — sprint
- **Hold Space**, then release — shoot (release near the top of the meter)
- **E** — pass on offense; steal on defense
- **Space** on defense — contest / steal
- **Q** — switch the player you control
- **Enter** or **Start game** — begin or restart the match

You control Northline. On offense the camera follows the ball handler. On defense you guard the ball. The match is two 60-second halves.

## What this slice includes

- One indoor arena with a wood court, glass backboards, lit ceiling, stands, and a crowd
- Ten uniformed players with numbers, dribble / pass / shot / loose-ball pickup
- Makes, misses, rim contact, out of bounds, shot clock, scoreboard
- Start screen, halftime, final score, and rematch

## Still missing

- Fouls, free throws, substitutions, and playbooks
- Advanced dribble moves, dunks, and jump balls
- Full broadcast camera, replay, and audio mix
- Online multiplayer, seasons, and licensed teams or athletes

## Vercel later

A deploy of this folder is straightforward as a static Vite site, as long as the Vercel project **Root Directory** is `game`. Framework Vite, build `npm run build`, output `dist`. Do not point Vercel at the repo root if you only want the game; the root is the Next.js store-ops app.
