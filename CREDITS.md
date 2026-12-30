# Credits

## Assets from itch.io (free, tagged no-AI)

| Asset | Creator | Used for | License |
| --- | --- | --- | --- |
| [Librarium Bundle Ultrapack (Static Battlers)](https://aekashics.itch.io/aekashics-librarium-librarium-static-batch-megapack) | Aekashics | All 144 creatures, the card back medallion and the shard icon | Creator's terms: free, commercial use allowed in any engine, credit required, no redistribution as individual assets |
| [Pack Landscape Illustrations](https://ombremonde.itch.io/pack-landscape-illustrations) | Ombremonde | Backdrops, card and wrapper paintings | CC0 |
| [Sovngarde](https://mjorka.itch.io/sovngarde) | mjorka | All lettering | SIL Open Font License 1.1, in `assets/fonts/Sovngarde-License.txt` |
| [Funk & Disco Music Pack](https://janevo.itch.io/funk-disco-music-pack) | Janevo | Music: *Funk Background*, *Dance Nu Disco*, *Disco Boogie* | Creator's free license: personal and commercial games, credit optional, no resale or re-upload as music. Text in `assets/music/LICENSE.txt` |
| [Alchemy & Card Game SFX](https://margaritana964.itch.io/card-game-sfx) | Margaritana | Card handling, interface, glass and magic sounds | Creator's free license: any project, credit optional, no redistribution as a sound pack, no upload to AI training datasets |
| [400+ Sounds Pack](https://ci.itch.io/400-sounds-pack) | Chequered Ink | Chimes, paper tears, jingles, coins, applause | CC0 |
| [Deep and Bassy Hits (Low End Impacts)](https://rohhsa.itch.io/low-end-impacts-volume-one) | ROHHSA | Bass hits on big reveals | Creator's terms: copyright and royalty free, credit appreciated |

The sound effects were normalized and converted to MP3, then packed into `assets/sfx.js`. The pictures were resized, the creatures' solid ground shadows made see-through, and everything packed into `assets/art/` by `tools/build-art.mjs`.

## Made for this project

Card layout, wrapper shape, rarity marks, foil finishes and light effects (`src/art.js`, `src/shaders.js`).

## Libraries

[three.js](https://threejs.org) (MIT).
