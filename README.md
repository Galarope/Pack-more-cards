# Crinkle

A prototype about ripping open foil packs. Open `index.html` in Chrome, Edge or Firefox to play. No server or install needed.

- **Rip:** drag across the top of the pack, click it, or press Space
- **Reveal:** click or press Space. Epic and better cards need several taps, and every tap may raise the rarity
- **Shelf:** left and right arrows change set, up and down change wrapper. `B`, `U`, `G` and `O` open the binder, upgrades, goals and odds

There are 6 sets of 24 cards, 8 rarities and 6 finishes: 144 cards and 864 prints. Progress is saved in the browser.

## Changing things

| File | Holds |
| --- | --- |
| `src/data.js` | Cards, sets, rarities, finishes, wrappers, upgrades, goals |
| `src/game.js` | Odds, economy, saving |
| `src/art.js` | Card, card back and wrapper layout |
| `assets/art/` | Creatures and paintings, one file per set, made by `tools/build-art.mjs` |
| `src/shaders.js` | Card finishes, wrapper foil, backdrop |
| `src/scene.js` | 3D scene and particles |
| `src/main.js` | Ripping, reveals, summary |
| `src/ui.js`, `style.css` | Interface |

The artwork comes from itch.io, see `CREDITS.md`. To repack it after changing a card's creature, download the two art packs listed there and run `node tools/build-art.mjs <Frontview battlers folder> <landscape folder>`.

After editing, run `npm install` once, then `npm run build`. `npm test` prints the drop rates and simulates 3,000 packs of progress. `npm start` serves the game at http://127.0.0.1:5188.
