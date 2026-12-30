# Goo deer

https://liangforstudy.github.io/3D-Editor/experiments/goo-deer/

The deer (`examples/deer.json`) melts on a hot day. Step 1 of [the plan](../../plans/goo-deer.md).

He is filled with about 3,700 drops. Each has its own warmth: cool ones are carried by his bones, warm ones follow loosely, hot ones let go and are goo for good.

| File | What it does |
|---|---|
| `pack.mjs` | makes `deer.bin` from the recipe: a lighter skin, bones, two faces, the drops. Run it again after changing the deer |
| `deer.js` | reads `deer.bin`, works out where the bones are |
| `act.js` | what he does: squints, gets fed up, sits. His lowest solid bit stands on the floor, so he comes down as his legs go |
| `goo.js` | the melting. Heat, thick goo, the floor. No drawing in it, so the tests run it by itself |
| `drips.js` | beads that run down the steepest way, hang, fall and leave rings |
| `draw.js` | the picture. The deer and the drops are drawn together, the goo is smoothed into one skin on the graphics chip, then lit |
| `main.js` | the page |

- **Colours** (`TONES` in `goo.js`): every drop is one of five and keeps it. Where two meet, the stronger one wins, so edges are crisp and nothing mixes. The user asked for this
- **How it melts** is mostly one line in `goo.js` (`warm`, `floor`): `skin` melts the coat first, so it runs like paint. More `floor` and less `skin` makes him sink like a snowman, which the user didn't want
- **Speed:** a step of the melting took 2 to 5 ms on a desktop processor. If drawing is too slow, the page lowers its sharpness
- **Photos:** open with `?still`, then `app.run(seconds)` and `app.photo(width, height, [camera], [target], angle)`
- **Tests:** `npm run test:some -- goodeer`
