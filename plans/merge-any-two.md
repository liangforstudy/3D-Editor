# PLAN: Character Merger (merge any two)

**Character Merger** is the page's name since 2026-12-29 (the user). The address stays `/cat-dog/`.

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
| Two Thins | no | yes | acting of their own |
| Two Dalmatians, two Mediums | no | no | both; the merged bodies are already on the Slide scene |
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
- [ ] 4. Two of the same: Dalmatians, Thins, Mediums. The two cats' acting is below, in this order:
  - [x] 4a. The base merge for two Thins: whole bodies, stepping together, merging and pulling apart (2026-12-29, with the cat and dog's acting for now). Two Mediums get theirs with 4d
  - [x] 4b. Two Thins: Mirror (2026-12-29). Their 3rd and 10th time and pulling apart still have the cat and dog's acting
  - [ ] 4c. Two Thins: Impostor, and the First time setting
  - [ ] 4d. Two Mediums: the sumo shove
  - [ ] 4e. Two Mediums: another version, later (the user). Idea open
- [ ] 5. Medium sized cat + Dalmatian
- [ ] 6. Tree frog, then Macaw
- [ ] 7. More merge patterns

## Two of the same cat (talked through with the user, 2026-12-29)
The user liked the Mirror and asked for a second 1st time, picked at random or in the settings. The details of the acting are Claude's suggestions.

**The setting: First time** - Random (standard), Mirror, Impostor. After Start over, Random gives the one that wasn't just seen. Hidden for two Mediums until they have a second version.

**Two Thins, Mirror.** Each thinks he is looking in a mirror.
1. Both glance sideways and jump into the same surprised pose, tails puffed.
2. One raises a paw and the other copies. Then a head tilt, then a lean.
3. One waves, the other is a beat late. Both freeze and squint.
4. The palms meet flat, like on glass, and sink in. The merge starts there.
5. Merged: the heads turn to each other and bump noses.

**Two Thins, Impostor.** Each is sure he is the real one.
1. Backs arched, tails puffed, ears flat.
2. They sidestep round each other, low.
3. Each points at the other, then at himself.
4. A silly slap fight with their heads turned away.
5. Two paws stick. They pull back, snap together like elastic, and merge.
6. Merged: heads turned away, noses up, the free arms still swat.

**Two Mediums, sumo shove.** The Medium sized cat always opposes his twin (the user). He merges by pushing in, Thin's Impostor by pulling away.
1. No jump: both square up, chest out.
2. They walk in until the foreheads press together.
3. A sumo push, feet sliding, neither gains ground.
4. They push so hard that they sink into each other, foreheads first, and don't notice.
5. Merged: each has one arm to cross, so they cross them together, annoyed.

**Merged poses the user loves (2026-12-29)**, for two of the same, played after the merge:
- [ ] The two tails curl into a heart, by accident, and both look away
- [ ] Rock, paper, scissors that always ties

**Ideas for later:** 3rd time, finger guns and a paw bump that sticks; 10th time, a bored lean into each other; pulling apart, both walk off the same way first.

**Mind:** the Medium sized cat's mouth can't open. No character's eyes shut fully yet, so no yawning or sleeping. Today's merge hides the inner arms between the bodies: palms that join in plain view are new work.

## 1 head or 2 heads: absorbing (the user's idea, 2026-12-29)
**The absorbing itself is live for Thin cat + Dalmatian (2026-12-29).** Next, in this order:
- [ ] **Redo the takeover (the user, 2026-12-29, after seeing the videos):** after the tug of war they absorb with the Mix slider's own clean morph, instead of the skin creeping over the other's side and down his arm and leg. As Claude understands it, to be confirmed: the line slides from the middle to the winner's end, so there are two of the winner's heads, and those two slide together into one. The glasses must stay on through the morph, where they sink in today
- [ ] Glasses switches for the cat and the dog
- [ ] Separating only the heads
- [ ] The Mix slider with 1 head: a half-and-half face
- [ ] The other pairs

**Decided by the user**
- Before the big **Merge** button you choose **1 head** or **2 heads**. 2 heads is today's merge.
- With 1 head, one absorbs the other. A random tug of war decides who; there is no choice of winner, as the player can pick the other one again on the turntables afterwards.
- The winner looks the same as before. He looks down at his body and feels it, then looks at us in confusion. Then the words: "CONGRATULATIONS! You absorbed cat!" Just "cat", not "Thin cat". No burp.
- The joke: **if the cat wins, he took the Dalmatian's glasses**. They don't fly or fall: while the heads go through each other, the rims pass through too and end up cleanly on the cat, straight and fitting.
- **The Mix slider works with 1 head too.**
- With the slider in the middle he has a **half-and-half face with a line down the middle**, not one new mixed face.
- **An option on the merged page separates only the heads**: the body stays one.
- **Glasses can be turned on and off, for the cat and for the dog.**

**Suggested by Claude, not decided**
- The loser notices while he sinks in. Arm, leg and tail first, the head last.
- Glasses start on for the Dalmatian and off for the cat. If the cat wins, the merge itself switches his on and the Dalmatian's off. On a half-and-half face each half follows its own switch, so there can be half a pair.
- The option is a switch in Moves, 1 head | 2 heads, that also brings the heads back together.
- Pull apart: the loser pops back out, annoyed. If the cat won, the Dalmatian takes his glasses back.
- Two Thins: "You absorbed... yourself?"

**New work:** the inner arm and leg sink in today; the loser's head, outer arm, outer leg and tail don't yet. The slider needs a one-headed body to morph: today's models have two heads.

## Still to decide
- Smooth or choppy: decided from the rough test
