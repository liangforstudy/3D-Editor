# The twin slider

The user's idea (2026-12-25): a slider on the cat and Dalmatian pair. Slide towards the dog and a twin of the same cat is revealed in his place; slide towards the cat and a twin of the dog is. **Later: the Medium sized cat as the second cat, in place of the twin** ("We will do 2nd cat later").

A test page outside the app. **On the user's site since 2026-12-25:** liangforstudy.github.io/3D-Editor/twins/, a folder on `main`. To update it, copy `out/twins/index.html` to `twins/index.html` on `main`.
```
node --max-old-space-size=5500 tools/twins/prep.mjs   # both halves -> out/twins/Cat.json, Dog.json (about a minute)
node --max-old-space-size=5000 tools/twins/page.mjs   # the page    -> out/twins/index.html, one file
```
- **Halves:** `prep.mjs` builds each character as a pair with himself (`HALF` in `tools/examples/merge.mjs`), so his half is his own shape up to the middle. The twin is that half mirrored in the page.
- **Width (the user, 2026-12-25):** hips and legs as wide as one character, flowing smoothly out to the full two-headed width at the shoulders. `TAPER` in `tools/examples/merge.mjs`, shared with the posed pair.
- **The head and arms morph, they are not wiped (the user, 2026-12-25):** eyes turn into eyes, nose into nose, ears into ears, both ways. `match.mjs` lays the bones, eyes, nose, ears, claws and the outline of the head on each other, bends everything between along, and lets the skin settle onto the other's skin. So every point has a partner, about 3 mm off on average.
- **The line:** `way.x` is where along the sweep a point is, the same for a point and its partner. Around the line each point moves over to its partner, so at the line both are one shape, and each is drawn only on its own side. The line stays straight and sharp on the body and head. Down an arm, a tail or an ear it travels as a ring, from the root to the tip.
- **Eyes and nose** also mix their colours. **Whiskers, fur, claws and glasses**, which the other hasn't got, sink into the skin and grow out of it.
- **Ears (the user, 2026-12-25):** matched ear to ear (`lug` in `match.mjs`: base, tip and both edges), and the line runs along them from the base to the tip.
- **Room for two heads** (`APART` in `prep.mjs`): as soon as the line moves, both lean out a little and the dog's inner ear hangs down between the heads. `rest-ear.mjs` found those turns by measuring, so it goes through neither head nor its twin's ear.
- **The label says "80% of being a dog"** on the way to two dogs, and "of being a cat" the other way (the user's words).
- **For the second cat:** add his half to `prep.mjs`, and check `marks` in `match.mjs` finds his eyes, nose, ears and claws. He needs a `fit` in `merge.mjs`, and partners on the dog and on the Thin cat, because those two are no longer mirror images at the middle.
- Known rough spot: a few crumbs at the fork of the necks in the first few percent, seen only close up.

Standing only. In the app, sliders move skin but can't swap one character for another, so putting it there is a new feature.
