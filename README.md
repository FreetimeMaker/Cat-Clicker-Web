# Cat Clicker

Cat Clicker is a browser port of the original Unity game, built with Next.js and TypeScript. It brings the original cat pictures and sound effects to the web without requiring an account or an external service.

## How to play

Click the cat to earn **Cats**, the in-game currency. Spend them across three shop pages to buy autoclickers and upgrade how many Cats you earn per click or per second. Buy **Next Button** to unlock the next cat picture and double both earning rates.

Progress is saved automatically in your browser. Autoclickers keep earning while the game tab is visible, including while the shop is open. Unity saves are not imported, and browser saves do not sync across devices.

## Run locally

You need Node.js 20 or later and npm.

```sh
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to play.

## Build and check

```sh
npm run typecheck
npm run build
npm start
```

`npm start` serves the production build. The game code lives in `app/`, and the images and sounds are in `public/assets/`.
