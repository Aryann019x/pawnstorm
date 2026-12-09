# Changelog

Notable changes to Pawnstorm. Releases are tagged in Git.

## 0.5.0 — Hard Pixels

- Retired the 3D board toggle: one flat board, every screen, no exceptions
- Removed the Three.js experiment and the old CSS tilt with it
- New interface skin: hard 2px borders, offset shadows, square chrome, inverted nav
- Pixel themes now use Press Start 2P for display type and Silkscreen for interface text
- Retired Jersey 10 and Pixelify Sans
- Rebuilt the homepage, header, footer, play, analysis, stats, theme studio, and 404 on one grid
- Dropped the 3D runtime, so the app loads lighter than it did in 0.4.0

## 0.4.0 — Emberhold

- New Emberhold universe theme: a forge at the edge of the world
- Animated ember field and a warm forge backdrop
- New Runes typeface for the theme's display type
- All-new dwarven piece set: short, broad soldiers with beards, helms and weapons
- Optional 3D board view for every theme: tilted board, standing pieces, deeper shadows
- 3D stays flat on small screens for reliable taps
- Emberhold uses brutal 18+ captures and the dwarven army by default
- Theme studio now exposes the board dimension and the embers background

## 0.3.0 — Bloodmoon

- New fantasy piece artwork as the default set
- Bone and blood recolour for the new Bloodmoon theme
- Fast capture impact animation with a short crush, shards and a ring
- Brutal capture option: blood, stains, slashes, particles and a 150ms board shake
- Bloodmoon preset, marked 18+ and disabled by default
- Capture effects can be switched between clean and brutal in the theme studio
- Reduced-motion users skip the board shake

## 0.2.0 — Theme Forge

- Theme studio with live board and interface preview
- Six presets: Pixel Grove, Pawnstorm, Arcade, Game Boy, Newsprint, and Blueprint
- Pixel Grove is now the default theme
- Classic and 8-bit pixel piece sets
- Editorial, pixel, terminal, and clean typefaces
- Custom interface, board, and piece colours
- Solid, grid, scanline, dot, gradient, and image backgrounds
- Upload an image or use a URL for a custom background
- Save unlimited custom themes in the browser
- Theme survives navigation and reloads without a flash of the wrong skin

## 0.1.0 — Mark I

First flight.

- Six Stockfish levels, from beginner to full strength
- Rated bullet, blitz, and rapid games with clocks and increments
- Elo ratings with per-game history and a rating chart
- Three-line analysis board with eval bar and best-move arrows
- PGN and FEN import
- Full game review with accuracy and move annotations
- Local profile, game history, PGN export, and JSON export
- No accounts, no ads, no analytics

Known limits: stats are stored in the browser, there is no local two-player
mode yet, and game review uses Pawnstorm's own transparent scoring rather than
another platform's proprietary system.
