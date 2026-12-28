# PLAN: merge any two

The user's plan, 2026-12-26. Written, not started: the user said not to start yet. It grows out of the [cat and dog page](https://liangforstudy.github.io/3D-Editor/cat-dog/), so merging stays in one place. The code is on the branch `merging-characters` (`tools/catdog/README.md` there says how the page is made).

## Decided by the user (2026-12-26)
- You choose who goes in **slot A** and **slot B**. They stand on their own sides, then you press **Merge**.
- **A and B can be the same character**, like two Dalmatians.
- Merge has two modes: **Bust** (head and shoulders, as today) and **Full body**.
- They move between the three poses (Standing; Sit, legs out; Sit, knees out) instead of switching. **Between the two sitting poses: built 2026-12-28**, in the Slide scene (`tools/catdog/fold/` on the branch), with one hand propped on the floor (left, right or in turns) and a player (Play, Slow, Loop, scrubber) that later animations go into. Down from Standing and up again: not yet.
  - **Sitting down:** his left hand paw reaches down and he gets down.
  - **Getting up:** his legs unfold and he pushes himself up.
  - **The side swaps sometimes**, so the other one gets a turn.
- More merge patterns come later.

## From earlier, still true
- No floating up (said about the leg simulation): weight and effort must show when he gets up.
- They start merging the moment they touch. 1st, 3rd and 10th time act differently.
- The user's own squash, stretch and wave settings stay the defaults.
- The user likes choppy, sprite-like frames better than smooth motion for the cat and dog change.
- Dolphin is out. Chonk cat can't merge side by side with anyone thinner.

## Who can merge
| A + B | Bust today | Full body | What is missing |
|---|---|---|---|
| Thin cat + Dalmatian | yes | no | full body |
| Thin cat + Medium sized cat | yes | no | full body |
| Medium sized cat + Dalmatian | no | no | both; the merged model is in Examples |
| Two Dalmatians, two Thins, two Mediums | no | no | both; the merged bodies are already on the Slide scene |
| Anyone + Tree frog, then Macaw | no | no | everything. The frog has no tail; the macaw has wings and tail feathers |

A pair that isn't ready is greyed out in the slots, with "Not ready yet". Each new pair is fitted by hand.

## The opening, built 2026-12-28
The user's design: a splash, then two turntables, choose who is on each, press **Merge**. After the merge the controls appear, and **Pull apart** leads back to the turntables. The page counts the merges by itself. Thin cat + Medium sized cat have no full body merge yet and go straight to the merged page. No busts in the opening. This takes the place of the list below where they differ.

## The screen
1. **Slots A and B** at the top, each with a picture and a name. Tap one to choose. A is on the viewer's left, B on the right. A **Swap** button changes them over.
2. **Bust / Full body.**
3. **Merge**, which becomes **Pull apart**.
4. Once merged in Full body: **Stand**, **Sit, legs out**, **Sit, knees out**.
5. The Slide scene, 1st / 3rd / 10th time, Divide and the keyframed sliders stay.

## How he sits and gets up
The merged body faces us, so its left arm belongs to B and its right arm to A.

**Down, about 1.6 s**
1. He glances at the floor on that side and leans over it.
2. The hand paw reaches down while the knees bend.
3. The paw lands and takes the weight. It stays exactly there until he is seated.
4. The hips lower behind it. The seat lands with a small squash, and the tails move out of the way.
5. The legs settle into the pose, then the hands go to his thighs or ankles.

**Up, about 2 s**
1. The hands let go, and one paw plants beside the hip.
2. The legs unfold and the feet plant under him.
3. He leans forward over his feet and pushes. The hips rise last and slowest at the start, then the paw leaves the floor.
4. He straightens, with a small wobble.

**Between the two sits:** only the legs move, with the paw planted for balance.

**Whose turn:** the left paw the first time, then now and then the right. Never the right twice in a row.

**How it is built:** a few key poses for each move, with the planted paw and feet locked to the floor. Straight blending between poses would slide the hands through the legs. Keep each joint's turn under about 120 degrees, and look from underneath too.

## Full body merge
- Apart, each is a whole character with both arms, both legs and his own hips and chest.
- They step together, touch, and the join spreads from the shoulders down to the hips, with today's squash, stretch and patterns.
- Each has an inner arm and an inner leg that the merged body doesn't. **Decided by the user (2026-12-26):** they sink into the body as it closes, as the snow leopard's do, and grow back out when they pull apart.
- Two whole characters are heavy for a phone, so a lighter version must be tried on the iPhone early.

## Steps
Each one is shown to the user before the next, on a test page. The live page changes only with the user's yes.
- [ ] 1. Rough test: Thin cat + Dalmatian sit down and get up, in both sits, left paw and right paw. Shown smooth and choppy, to choose
- [x] 2. Full body merge, Thin cat + Dalmatian (live 2026-12-28, at the user's request before step 1)
- [x] 3. Slots A and B with the two pairs that work today (2026-12-28, as turntables; no Bust)
- [ ] 3b. Full body merge for Thin cat + Medium sized cat
- [ ] 4. Two of the same: Dalmatians, Thins, Mediums
- [ ] 5. Medium sized cat + Dalmatian
- [ ] 6. Tree frog, then Macaw
- [ ] 7. More merge patterns

## Still to decide
- Smooth or choppy: decided from the rough test
