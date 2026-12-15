# Cat Clicker

Cat Clicker is a browser port of the original Unity game, built with Next.js and TypeScript using Playgama Bridge.

## How to play

Click the cat to earn **Cats**. Spend them across three shop pages on autoclickers and upgrades. Buy **Next Button** to unlock the next cat picture and double both earning rates. Autoclickers pause when the tab is hidden or the host pauses the game.

Playgama Bridge handles saves and achievement unlocks. The leaderboard button appears only when the host supports a leaderboard. Clicking it submits the total Cats earned; it does not submit on every click. Scores are client-reported and are not cheat-proof.

## Run locally

You need Node.js 20 or later and npm. The SDK is installed as `@playgama/bridge` and served from the app. The npm scripts copy its browser bundle before development and production builds.

```sh
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Local mode cannot verify native portal features.

## Build and export

```sh
npm run typecheck
npm run build
```

Serve `out/` from an HTTP origin root to preview the static production export. For portal submission, package the contents of `out/`, with `index.html` and `playgama-bridge-config.json` at the archive root. Verify the build on each target portal before submitting. Add native platform IDs or SaaS configuration to `public/playgama-bridge-config.json` where required; no SaaS leaderboard is configured by default. The game UI is currently English-only and ad placements are not configured.
