# Chess

Two-player (hot-seat) chess in plain HTML, CSS and JavaScript. No build step, no dependencies.

- **Play:** open `chess/index.html` in a browser (works from `file://`). Click a piece, then a highlighted square.
- **Test:** `node chess/engine.test.js` (plain Node, no dependencies).

Files: `engine.js` (rules, no DOM; usable from browser and Node), `ui.js` (rendering and clicks), `style.css`, `index.html`.
Supports castling, en passant, promotion (you pick the piece), check, checkmate and stalemate.
Not implemented: draw by repetition, 50-move rule, insufficient material.
