# Pawnstorm

Free chess, real analysis.

[![Flight check](https://github.com/Aryann019x/pawnstorm/actions/workflows/ci.yml/badge.svg)](https://github.com/Aryann019x/pawnstorm/actions/workflows/ci.yml)

Pawnstorm is a complete chess app that doesn't ask for an account, an email, or
a subscription. Play against Stockfish, review the whole game, and keep a real
Elo rating. Everything runs in the browser.

Live site: **https://pawnstorm-five.vercel.app**

![Pawnstorm](docs/screenshot.jpg)

## What's in it

- Six engine levels, from a forgiving beginner to full-strength Stockfish
- Rated games with real clocks and increments
- Separate Elo ratings for bullet, blitz, and rapid
- Analysis board with three engine lines, an eval bar, and best-move arrows
- PGN and FEN import
- Full game review with accuracy, inaccuracies, mistakes, and blunders
- Rating charts and a complete game history
- Theme studio with retro presets, detailed fantasy pieces, dwarven armies,
  custom fonts, board colours, and background images
- Hard-edged pixel interface: block type, chunky borders, no glassy card soup
- Fast capture impacts: a shatter by default, a brutal 18+ option with blood
  and a short board shake
- PGN and JSON export
- No ads, no accounts, no analytics

### Theme studio

![Pawnstorm theme studio](docs/themes.jpg)

Pixel Grove is the house default. Pawnstorm, Arcade, Emberhold, Bloodmoon,
Game Boy, Newsprint, and Blueprint are one click away. You can also build your
own theme with custom colours, typefaces, pieces, and background images.

Emberhold is the fantasy universe: animated embers, runic display type, and a
dwarven army. The board itself stays flat everywhere: one clean grid, no tilt,
no camera tricks, nothing between you and the position. Bloodmoon is the mature
preset: bone-and-blood pieces, 18+ brutal captures, stylised blood, and a quick
impact shake. The default themes keep captures clean. No account or age
verification is needed to use the app, but the mature themes are marked clearly
in the studio.

![Emberhold theme](docs/emberhold.jpg)

![Bloodmoon theme, 18+](docs/bloodmoon.jpg)

## How it works

Pawnstorm is a Next.js app. All chess logic runs client-side:

- **chess.js** handles rules, legal moves, PGN, and FEN.
- **Stockfish** runs as a WebAssembly Web Worker in the browser.
- **localStorage** stores your profile, games, and ratings.
- There is no backend and no database.

Your games never leave your device. Clearing site data removes them, so use the
export button if you want a backup.

## Local development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Production build:

```bash
npm run build
npm start
```

## Ratings

Ratings use standard Elo:

- New rating pools start at 800.
- Expected score is `1 / (1 + 10^((opponent - player) / 400))`.
- The K-factor is 32 for your first 30 rated games, 24 for the next 70, then 16.
- Each time control has its own pool: bullet, blitz, and rapid.
- Games with no clock are casual and do not affect ratings.

The opponent levels are mapped to approximate ratings (600 to 2600) and use
Stockfish with different skill settings, depths, and thinking times. Lower
levels also have a small chance of a human-style loose move. The rating numbers
are a training scale, not a claim that the engine has an official FIDE rating.

## Game review

The review evaluates every position at depth 12. It compares the win
probability before and after each move and labels the drop:

- Inaccuracy: 9 percentage points or more
- Mistake: 18 points or more
- Blunder: 28 points or more

Accuracy is calculated per move from the win-probability drop, then averaged
for each side. This is an original, transparent method, not a copy of any
platform's proprietary game review.

## Engine

The engine is a single-threaded WebAssembly build from
[stockfish.js 10.0.2](https://www.npmjs.com/package/stockfish.js/v/10.0.2),
running in a Web Worker. It is about 650 KB, works without special headers, and
does not require a server. The files live in `public/engine/`.

Stockfish is GPL-3.0. Pawnstorm's own code is MIT. See
[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) and
[LICENSE](LICENSE).

## Deploy

The app is built for Vercel:

```bash
npx vercel --prod
```

Set `NEXT_PUBLIC_SITE_URL` to the production URL if you use a custom domain.

## Project layout

```
src/app/            pages and routes, including /themes
src/components/     board, pieces, theme provider, header, footer
src/lib/            engine client, Elo, storage, PGN, review, themes
public/engine/      Stockfish WASM worker
```

## License

MIT for Pawnstorm's code. The bundled Stockfish build is GPL-3.0.
