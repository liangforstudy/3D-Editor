# The twin slider

The user's idea (2026-12-25): a slider on the cat and Dalmatian pair. Slide towards the dog and a twin of the same cat is revealed in his place; slide towards the cat and a twin of the dog is. **Later: the Medium sized cat as the second cat, in place of the twin** ("We will do 2nd cat later").

A test page outside the app. **On the user's site since 2026-12-25:** liangforstudy.github.io/3D-Editor/twins/, a folder on `main`. To update it, copy `out/twins/index.html` to `twins/index.html` on `main`.
```
node --max-old-space-size=5500 tools/twins/prep.mjs   # both halves -> out/twins/Cat.json, Dog.json (about a minute)
node --max-old-space-size=5000 tools/twins/page.mjs   # the page    -> out/twins/index.html, one file
```
- **Halves:** `prep.mjs` builds each character as a pair with himself (`HALF` in `tools/examples/merge.mjs`), so his half is his own shape up to the middle. The twin is that half mirrored in the page.
- **The line:** each half is shown only on its own side of it (`LO`, `HI`), cut per pixel, so it is straight and sharp.
- **No step at the line:** `page.mjs` works out where each point would be on the other character (`other`). Close to the line (0.11) both skins bend halfway there. Whatever still sticks out shows a flat cut face.
- **Room for two alike heads** (`APART` in `prep.mjs`): both lean out a little, and the dogs' inner ears lie back so they don't go through each other.
- **For the second cat:** add his half to `prep.mjs` and let the slider show it in place of `cat2`. He also needs a `fit` in `merge.mjs`, and `other` worked out against the dog and against the Thin cat, because those two are no longer mirror images at the middle.

Standing only. In the app, sliders move skin but can't swap one character for another, so putting it there is a new feature.
