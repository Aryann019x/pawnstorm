# Third-party notices

Pawnstorm's own source code is MIT licensed. The project also ships or depends
on the following work, which keeps its original license.

## Stockfish

The chess engine under `public/engine/` is an unmodified WebAssembly build from
the `stockfish.js` package, version 10.0.2, by Niklas Fiekas. It is a
single-threaded build of Stockfish with the Emscripten worker wrapper.

- Stockfish: https://github.com/official-stockfish/Stockfish
- stockfish.js build: https://github.com/niklasf/stockfish.js
- npm package: https://www.npmjs.com/package/stockfish.js/v/10.0.2
- License: GNU General Public License, version 3 (GPL-3.0)
- Full license text: `public/engine/COPYING.txt`

The corresponding source for this build is available from the upstream
stockfish.js repository and the official Stockfish repository. Pawnstorm does
not modify the engine binaries.

## chess.js

Rules, move validation, PGN and FEN handling.

- https://github.com/jhlywa/chess.js
- License: BSD-2-Clause

Copyright (c) 2024, Jeff Hlywa

Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions are met:

1. Redistributions of source code must retain the above copyright notice,
   this list of conditions and the following disclaimer.
2. Redistributions in binary form must reproduce the above copyright notice,
   this list of conditions and the following disclaimer in the documentation
   and/or other materials provided with the distribution.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE
ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE
LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR
CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF
SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS
INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN
CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE)
ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE
POSSIBILITY OF SUCH DAMAGE.

## Fantasy chess pieces

Detailed fantasy piece artwork used in the default theme and the Bloodmoon
theme.

- Author: Maurizio Monge
- Source: https://github.com/maurimo/chess-art
- Lichess copy: https://github.com/lichess-org/lila/tree/master/public/piece/fantasy
- License: MIT
- License text: `public/pieces/fantasy/LICENSE.txt`

The `public/pieces/bone` set is a recoloured version of the same artwork for
the Bloodmoon theme. Shapes are unchanged; the palette was changed to bone and
blood red. It remains MIT licensed. See
`public/pieces/bone/LICENSE.txt`.

## Lucide

Interface icons.

- https://lucide.dev
- License: ISC

## Next.js, React, Tailwind CSS

Application framework and styling.

- Next.js: https://nextjs.org — MIT
- React: https://react.dev — MIT
- Tailwind CSS: https://tailwindcss.com — MIT

## Fonts

Loaded through `next/font/google` and self-hosted by Next.js at build time.

- Instrument Serif — SIL Open Font License 1.1
- Manrope — SIL Open Font License 1.1
- IBM Plex Mono — SIL Open Font License 1.1

## Chess history

The position shown on the landing page and used as an example is from the game
often called Légal's mate, played in Paris in 1750. The game is in the public
domain. The annotations and explanations are original to this project.

Pawnstorm is not affiliated with Chess.com, Lichess, or any other chess
platform.
