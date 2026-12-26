# PLAN: merging two characters into one

These are the full working notes. A shorter plan, `plans/merging-characters.md`, is on the branch `merging-characters` beside the code. What comes next is in [merge any two](merge-any-two.md).

**Names changed by the user, 2026-12-25** (app, files and branches): Firefighter cat is now **Chonk cat** (`chonk-cat`), Hunched cat is **Thin cat** (`thin-cat`), Firefighter bobcat is **Medium sized cat** (`medium-sized-cat`). In File > Examples each character has a folder, latest version on top: new versions go above that character's older lines in `examples/index.json`.

Status, 2026-12-25: **the user prefers the realistic horse's pushmi-pullyu squash and stretch to the clay motion.** Filmed with the clean line ("Merging with squash and stretch - rough test", 39.3 s), waiting for the user's verdict; sitting pose A is next. The work is on the GitHub branch `merging-characters` (not on the live site; ask before merging it into `main`). In the repo: `plans/merging-characters.md` and `tools/squish/README.md`.

**Left to do, in the user's order:**
1. ~~The A variant~~ (clean straight line). Filmed 2026-12-25, "Merging with a clean line - rough test" (39.3 s, same acting and timing as F), waiting for the user's verdict. Made with `PATTERN=A` in `tools/squish/film.mjs`. The line is there from the first touch, nothing crosses it but heads, ears and whiskers, and the necks stop at it.
2. ~~Sitting pose A~~: "Sit, legs out", like the Dalmatian dog's own. Built 2026-12-25, waiting for the user's verdict.
3. ~~Sitting pose B~~: "Sit, knees out", from the user's drawing (sent again 2026-12-25). Built the same day, waiting for the verdict. Correction to the description below: the hands hold the ankles, the tops of the heads tilt **apart** while the cheeks touch, and the cat's tail curls up beside him.
   **The hands hold the legs in both poses (asked for by the user, 2026-12-25, after claws and paws went through them)**: thighs in A, ankles in B. Fixed the same day; the turns are in `tools/examples/merge-hands.json`, made by `tools/examples/rest-hands.mjs`. The dog got knuckles and a thumb for it.
   **In B the dog's inner ear lies over the cat's head (asked for by the user, 2026-12-25)**: built the same day. The dog's ears now bend in the middle (no extra bones), and the cat's ear there is laid back underneath. The turns are `EARS` in `sitKneesOut`, `tools/examples/merge.mjs`.
   **Collapsing skin under B, fixed (the user saw it on their iPhone, 2026-12-25)**: the dog's thigh was turned 179° at the hip, where blended skin shrinks to a point. Each leg now has a thigh bone that shares the turn, and the knees are lower and further out, as in the drawing. Still 64 bones: the cat's ring and pinky tip bones, which moved no skin, were dropped. For every new pose: look from underneath too, and keep each joint's turn under about 120°.
   **Twin slider (the user's idea, 2026-12-25)**: slide the line towards one side and a twin of the other is revealed. Since the same day it is the Slide scene of the one cat and dog page (item 5), standing or in either sitting pose. **The head and arms morph, not wipe (asked for by the user, 2026-12-25)**: eyes into eyes, nose into nose, ears into ears, both ways; the line runs down arms and tails as a ring. **Body width (the user, 2026-12-25): original size at the bottom, flowing smoothly out to the two-headed width at the shoulders.** The posed pair has it too since the same day (`TAPER` in `tools/examples/merge.mjs`); both sitting poses and the hands were settled again. **Later, asked for by the user: the Medium sized cat as the second cat.** In the app it would be a new feature, because sliders there can't swap characters.
4. ~~The taur~~, "Cat centaur" (the user asked for it next, 2026-12-25, ahead of the all-fours pose). Built the same day, waiting for the verdict: see "Cat centaur as built" below.
5. **One cat and dog, not three (the user, 2026-12-25): "there are supposed to be 2 ways they can be merged together, A and E" (hard divide and soft divide), "but it looks like this cat dog is now in 3 different places".** **Done the same day: one page, https://liangforstudy.github.io/3D-Editor/cat-dog/** (folder `cat-dog/` on `main`, made by `tools/catdog/` on the branch; its README has the steps). The user's answers: one page on the site, the two old ones go away (`/merging/` and `/twins/` now lead to it); the soft divide is F (clay, fade, spots and fur); one slider from hard to soft; "Keep the bust scene btw, just update the model". So it has two scenes, **Slide** (whole body, three poses, twins) and **Merge** (the busts, with the user's settings and keyframes), and the **Divide** slider works in both. Waiting for the verdict; not tried on an iPhone by Claude.
   Next: the all-fours pose, and the rest of "Order" below.
6. **The dog gets the cat's body when they are conjoined (asked for by the user, 2026-12-25). Done the same day** in the twins, the posed pair and the merging busts: `catTrunk` in `tools/examples/merge.mjs`. The user's answers:
   - Only the **chest, belly and hips** take the cat's shape. The dog keeps his own head, arm, leg, hand, foot and tail.
   - Skin: the dog's own, **white with spots, smooth**, no fur tufts.
   - Twin slider: **always the cat's body**, "Two dogs" included. This replaces the dog's own trunk there.
   - The white patch on the outside of the cat's thigh at 33% towards the dog (the user's screenshot, 2026-12-25) didn't show in Claude's pictures of the new page from the front.

   - **The arm warped on the Slide scene, 59 to 91% of being a cat (reported by the user, 2026-12-25). FIXED AND LIVE since 2026-12-26, both pairs (main 69564ad, code in 3ba2501 on the branch). To any agent working on the arm: it is done, please don't build it again.** The fix below is what was built (`swing` in `page.html`), timed with the leg so the hand holds the leg that is there. Left over: at about 25% in "Sit, knees out" hand and ankle cross for a moment. In the same commit: no more fold under the dog's thigh in "Sit, legs out". "Cat and Dalmatian" in Examples has the smoother thigh too.
     - **ARM 4 IS THE LIVE ARM since 2026-12-26 (the user said yes to putting it live with the real other halves). Arms 1 to 3 stay saved in their branches: don't delete them unless the user asks.** Earlier: the user was judging all the arm versions side by side, cat and dog only, in the artifact "Which arm". Arm 1 = branch `arm-swing-lift` (the arm swings while the line runs down it; sitting, the hand lifts over the leg). Arm 2 = the live one at the time (3ba2501). Arm 3 = branch `arm-swing-draft` (unfinished, by its own notes).
     - **Arm 4 (asked for by the user, 2026-12-26: "add it as a 4th")** = branch `arm-swing-4`, on the same page: arm 2 plus arm 1's lift, plus fixes for the user's notes. Live and in `merging-characters` since 2026-12-26. Arms 1 to 3 were left as they were.
       - **Legs: the line runs from the hip down to the toe paws, in every pose (the user, 2026-12-26: "You reverse the direction of the legs, and it should behave regardless of the pose now").** It replaces the first try, toes to hip and only in "Sit, legs out". Same rule everywhere now: body from the middle out, arm from the shoulder to the fingers, leg from the hip to the toe paws. The legs swing on their joints like the arms (`step` in `page.html`, `HIP` and `TOES` in `slide.mjs`), and `when` in `WHO` times arm and leg together for each pose. **The leg and the arm end together, the starts stay where they were (the user, 2026-12-26: "both should end together, don't touch start")**: hip at about 25% of the slider, shoulder at about 40%, toe paws and fingertips both at about 85%. The inside of the thigh crumpled in "Sit, knees out" because of the new leg swing; fixed on `arm-swing-4`. That is another flaw than the two older thigh fixes (3a1ab36, the collapsing seat; 3ba2501, the fold in "Sit, legs out").
       - **The cat's arm at 34% and 72% of being a dog (reported by the user, 2026-12-26)**: forearm and hand came apart at the wrist like a loose cuff, because they landed on slightly different wrist joints. `fitted` in `page.html` puts both on the same one, and each arm now turns by its own numbers (`limb`). In arms 1 and 3 the fingers also sink into the thigh at 34%.
       - Checked in pictures: all three poses, both directions, soft divide, the two cats as well; the middle and both ends look the same as the live page. Not checked: an iPhone.
       - **Sprite strip (asked for by the user, 2026-12-26)**: all 3 poses from two dogs to two cats, made from arm 4, as the artifact "Two dogs to two cats" and a PNG sheet sent in the chat. **The user likes choppy frames way better than the smooth in-game look, and prefers reading horizontal strips of 11.** 81 frames a pose, no duplicates: the slider's first and last 18% change nothing you can see, so those are skipped. **The user picks the keyframes** on a contact sheet, 11 to a row, the same for all poses or for each pose apart; Make sprite sheet saves the picked ones as a PNG. It starts with Claude's pick, **which the user loves (2026-12-26), so keep it**: 1, 15, 24, 31, 37, 41, 45, 52, 59, 67, 81. An Undo button sits right under Add / Remove key. Not on GitHub.
     - **The user noticed the dog's thigh looks different in arm 2 (2026-12-26).** That is from 3ba2501 too (`thigh` added to `loose` in `CATDOG`): flatter underneath. Arms 1 and 3 have the thigh from before. **Decided by the user, 2026-12-26: keep the flatter thigh** (arms 2 and 4, and the live site).
     - Seen in Claude's pictures: Standing at 80%, the wrist snaps back and the hand is a flat flap. "Sit, knees out" at 59 and 70%, the forearm pinches thin. "Sit, legs out" and the dog direction (Standing) look much milder.
     - Cause: the two arms are posed differently (standing, the cat's is bent forward and the dog's hangs straight), and `place()` in `tools/catdog/page.html` moves each point in a straight line to its partner, only near the line. So the arm is sheared where the line is.
     - The fix: swing the whole arm on its joints (shoulder, elbow, wrist, knuckles) from one pose to the other as the slider moves, for both characters alike, so only the shape changes near the line. Needs the posed arm joints from `prep.mjs`, and the arm amount and place along the arm for each point from `slide.mjs`. Both pairs share the page, so make both pairs' halves again. Check that the hands still hold the legs halfway in the sitting poses.

7. **Medium sized cat + Dalmatian (asked for by the user, 2026-12-25). Built the same day, waiting for the verdict**: see "Medium sized cat and Dalmatian as built" below. **Medium sized cat + Thin cat (another agent, asked for by the user, 2026-12-25): built the same day, waiting for the verdict**, see "Thin cat and Medium sized cat as built" below.

8. **The twin should be his real other half, not a flipped copy (the user, 2026-12-26: "I kinda expect his other half instead of a copy of that one side. Same goes to the other 2 cats"). BUILT AND LIVE since 2026-12-26 with the user's yes, together with arm 4 (main e9bb006).** Slide scene, both pairs, at https://liangforstudy.github.io/3D-Editor/cat-dog/. The code is in `merging-characters` (same as the branch `other-half`): build from there. Test page: the artifact "Real other halves test", updated with the user's yes on 2026-12-26. The artifact "Own heads test" is one step older and can go.
   - **Parting down the backs of Two Mediums and Two Thins (reported by the user with a picture, 2026-12-26). Fixed the same day**: no fur was allowed over the line, which left a bare strip next to the same cat. The second cat's fur now runs across the middle, above the hips (`close` in `sideBySide`). The first cats, the middle position and Examples are unchanged.
   - **The user's answers (2026-12-26)**: double the download is fine; Thin cat gets marks that differ left and right, "for comparability". "Twin" was unclear to them: say "the second dog".
   - Thin cat's left side, from the shoulders down (Claude's choice of marks, not confirmed): top arm band brown, one wide forearm band, lower thigh band, one green oval less on the back, a brown patch on the flank. Only in the Slide scene (`tools/examples/thin-cat-sides.mjs`); Examples, the merged pairs and his face are unchanged.
   - Spots near the middle came out twice; they now join into one (`after` in `half`).
   - **The second dog has random spots of his own on head and neck (the user, 2026-12-26: the two were "exact duplicates", "maybe you can write a script to generate the new spot positions at random")**: `tools/examples/second-dog-spots.mjs`. Claude also did his ears and tail, which were copies too. Same number and about the same sizes as the first dog's; one seed number gives one set (`SPOTS=7` in front of `prep.mjs`). **The user picked version 2 of four (2026-12-26)**; it is the standard now. The first dog, the middle position and Examples are unchanged. Only in the Slide scene.
   - **The second Thin and second Medium get heads of their own too (the user's yes, 2026-12-26)**: `tools/examples/second-cats.mjs`, only with marks and hair they already have. Thin: mask further down the left cheek, orange cutting into it on the right, half the brow mark, other brown patches on the neck. Medium: short forelock, ruffled hair on top, other forehead and cheek stripes. Built, waiting for the verdict; what exactly changes was Claude's choice.
   - Checked in pictures: the middle position is the same as before in all poses, steps in between both ways, soft divide, Merge scene opens; maths, rig and tools tests pass. Not tried on an iPhone.
   - Each pair now has two half files, about 7 to 8 MB each, and both load at the start: even in the middle, each side needs its partner at the line. The points below are the plan as it was.
   - Cause: `prep.mjs` builds one half of each and `page.html` flips it for the twin (`cat2`, `dog2`).
   - Measured, left against right: Dalmatian, 13% of the body, 16% of the tail and 7% of the ears have another colour (107 of 155 spot marks are one-sided). Medium: forelock over his right eye, mane, twigs, tail fur, a few stripes. Thin: about 1 to 2%, he is nearly symmetric, so he will hardly change.
   - Plan (Claude's proposal): build four halves for each pair, `half(kind,side)` can already do both sides. Match right with right (viewer's left) and left with left (viewer's right), so the morph still has a partner for every point. The twin's half goes in with its real side and head, no flip; the poses stay mirrored so heads and hands don't collide.
   - Check: spots that cross the middle must join up at the line (hips aren't widened, the chest is); arms (`swing`), hands on legs and inner ears for the new halves; the Divide slider. Slider at 0 must look the same as now.
   - Download: a pair's halves are about 5 to 6 MB now, about double after. Put the twins in a file of their own that loads after the first picture.
   - Not touched: Merge scene (no twins there), recipes in Examples. The arm verdict (item 6) is open and changes the same files.

Both poses are in `tools/examples/merge.mjs`, written as bone directions with `tools/examples/aim.mjs`. The cat's tail skin used to follow the shared spine and stretched like a fan; `split` now has `free` for that.

**Another agent will do face rigging and expressive faces for all characters** (the user, 2026-12-25). The film fakes ears, eyelids and eyebrows, so it shows what is wanted. The merged pair now uses all 64 of 64 bones, so faces there need sliders or a higher `MAX_JOINTS`.

Step 1 (cat + Dalmatian, standing) is built and shown. Rough collages were made from the live models (cut and pushed together, no blending); they were sent in the chat "Merge ideas - rough collages".

## What the user asked for
- **Side by side**: Thin cat + Dalmatian as one two-headed creature, with a **clean split down the middle**.
- Later the other two-legged animals too (frog, macaw). **Dolphin is out** (glass container). **The fat bobcat can't merge with anyone thinner for now.**
- **Taur**: the fat bobcat becomes the lower half, Thin cat the upper half, like the snow leopard taur ("imagine the leopard taur is 2 cats merged into 1, that explains the two torsos").
- **CatDog / pushmi-pullyu**, as in the realistic horse: both heads at one end, or a head at each end.
- **Pose reference** (pose only, with the user's own characters): one shared body, straight vertical split, two whole heads cheek to cheek and tilted together, one arm + one leg + one tail each; sitting, knees out to the sides, soles forward, hands together in front between the feet.

## Confirmed by the user, 2026-12-25
- "Fat bobcat" = **Chonk cat**.
- **Two tails.**

## Assumed, not confirmed
- Cat on the viewer's left, Dalmatian on the viewer's right.

## Step 1 as built
- `split` in `js/maths.js` (see MATHS.md, "One body, two characters"): near the middle both halves become the average of the two bodies, so they meet exactly. The skin at the line follows only Hips, Spine and Chest, and mouth shapes can't move it.
- `tools/examples/merge.mjs` makes the merge from two finished recipes. A new pair is a new entry in `PAIRS`: where each one's joints go. The Dalmatian's T-pose arm is let down by a quarter turn.
- 64 bones (62 before the dog's knuckles and thumb), 405,348 triangles, 29 parts. Poses: Standing, Mouths open, Cheek to cheek, Look apart, Bow, Lean and twist. Each jaw moves by itself.
- The cat is straightened up a little and his chest is 20% flatter front to back; the dog is 5% bigger. Without that the cat stuck out on both sides of the dog.
- Turning the heads towards each other makes the faces collide.
- **In the live app's Examples since 2026-12-25 as "Cat and Dalmatian" (asked for by the user)**, in its own folder: `examples/cat-dalmatian.json`, all eight poses, with the chest dent fixed. For it, `split` in `js/maths.js` (and its two tests) went to `main`, so recipes that use it now open in the live app. The rest of the branch isn't on `main`. After changing the pair, make the recipe again on the branch and copy it over.
- Tests: maths and rig passed, with a new test for the join. Not tried on an iPhone.

## Medium sized cat and Dalmatian as built
- **In the live app's Examples since 2026-12-25 as "Medium sized cat and Dalmatian" (asked for by the user)**, in its own folder: `examples/medium-dalmatian.json` on `main`. Tried in a desktop browser at iPhone size, not on an iPhone.
- Made with `node tools/examples/merge-medium-dog.mjs out.json` on the branch, using the pieces of `merge.mjs`. After changing it, make the recipe again and copy it over.
- The spike of skin under the dog's heel in "Sit, legs out" is fixed here with `loose`.
- The test versions (`play`, `maths`, `recording`, `growing-spots`) list the same Examples but don't know `split` yet, so there the merged pairs come out as two overlapping bodies until those branches take it in.
- Same rules as Thin cat + Dalmatian: clean straight line, two tails, the dog has the cat's chest, belly and hips in his own smooth spotted skin, normal width at the hips flowing out to the shoulders. Same eight poses, both sitting ones included, with the hands resting on the legs.
- **Slimmer chest on the dog's side (Claude's offer, the user said yes, 2026-12-25)**: 28% shallower front to back and 10% narrower, `SLIM` in the script. Belly and hips are still the cat's. The amounts are Claude's guess, waiting for the verdict.
- 58 bones (6 spare), 432,388 triangles.
- The Medium sized cat has no open-mouth version, so only the dog's jaw moves.
- Claude's choices, not confirmed: cat on the viewer's left; cat 6% and dog 4% bigger; the cat straightened up a little with his head further back; in "Sit, knees out" the dog's ear rests on the cat's hair.
- **For Medium sized cat + Thin cat**: `face` in `half` keeps his sunken face in one piece, and `fillFur` in `merge-medium-dog.mjs` covers the bald inner side of his neck.
- **Bug fixed for both pairs**: shutting the dog's mouth dented his chest. The cat and dog page on the site has the fix too.
- Not in the cat and dog page yet (twin slider, busts, hard to soft).

## Thin cat and Medium sized cat as built
- `node tools/examples/merge.mjs out.json two-cats` on the branch. 64 bones, about 426,000 triangles, the same eight poses, hands resting on the legs. Clean straight line, two tails, normal width at the hips flowing out to the shoulders.
- **On the cat and dog page as a second choice at the top ("Thin cat with: Dalmatian / Medium sized cat")**, in both scenes: Slide (three poses, two Thins, two Mediums) and Merge (1st, 3rd, 10th time), with hard to soft. **Live since 2026-12-25 with the user's yes**, at https://liangforstudy.github.io/3D-Editor/cat-dog/#cats. The page is now `index.html` plus two model files for each pair (`out/page/`), so all of them go into `cat-dog/` on `main`.
- Claude's choices, not confirmed: Thin on the viewer's left; both keep their own body and hunch (no borrowed trunk, unlike the dog); in the Merge scene Thin walks up to Medium, who hardly moves; the user's squash and wave settings are shared by both pairs.
- Medium's mouth stays shut: he has no opening mouth, so only his head, ears and eyes act.
- The recipe needs `slope` in `split`, on the branch only. `main` has `split` without it, and would cut into Medium's chin, which hangs lower than his shoulders.
- **Heel spike fixed in the cat and dog too (the user's yes, 2026-12-25)**, on the page and in Examples: in "Sit, legs out" a pointed cone stuck out under the heels, because the shared spine held on to them. `loose` in `sideBySide` fixes it (`CATDOG` and `CATS` in `merge.mjs`).
- Tests: maths, rig and tools passed, with a new one for the sloping join. The cat and dog on the new page are the same as on the live one, pixel for pixel. Not tried on an iPhone.

## Cat centaur as built (merge D)
- `node tools/examples/cat-centaur.mjs out.json` on the branch. Chonk cat on all fours, Thin cat (furry, open mouth) from the waist up, one skin, clean colour line round the waist. The colours below and above the line stay each cat's own.
- **Opens in the live app today** (File > Build from maths): it needs nothing new. Tried in the live version in a desktop browser at iPhone size, not on an iPhone.
- **Live in Examples since 2026-12-25 as three versions, for the user to compare (asked for by the user)**: v1 = first build, v2 = whole front smaller (chest, shoulders, front legs, paws), v3 = slim chest and narrow shoulders with v1's front legs. The user's pick is open. The rest of the branch is still not on `main`.
- **Slimmer chest and narrower shoulders on Chonk cat's half; leave the front legs alone (the user, 2026-12-25)**: chest 24% narrower and 20% shallower, front legs and paws at their first size and place, only their tops lean in under the shoulders. His back stays level and the belly tucks up towards the chest. `SLIM` in the script sets it. The amounts are Claude's guess, waiting for the verdict.
- 62 bones (2 spare), about 363,000 triangles. Poses: Standing, Snarl, Prowl, Sitting, Rearing up, Look back. He opens with his arms held out and mouth open, so the arms stay clear of the big shoulders; Standing lets them down.
- Claude's choices, not confirmed: one tail (Chonk cat's, with the twigs), front paws are copies of Chonk cat's feet, his body is 14% longer than when upright, the mane became a wedge down the back, the six poses.
- Joint names below the waist are the snow leopard's.
- Tail lesson: modelled close to the rump, it dragged the skin under it when lifted, so it now stands further out.

## The four merges
| | What is kept | Legs | Bones (limit 64) |
|---|---|---|---|
| A. Side by side, standing or sitting | half a body each, both whole heads | 1 arm + 1 leg each | about 62 |
| B. Side by side, on all fours | same model as A, another pose | same | same |
| C. A head at each end | both front halves, back to back at the waist, no hips or tails | the 4 arms are the legs | about 67: 3+ to drop |
| D. Taur | all of Chonk cat but his head; Thin cat from the waist up | his 4 limbs, plus the cat's 2 arms | about 82: 18 to drop |

- A and B are **one model**. CatDog "both heads at one end" is A leaning forward, so it needs poses, not a new build.
- C and D save bones at the finger ends. D: Chonk cat's hands are paws there, so they need no thumbs or fingertips (8), and the cat's last finger joints can go (10): exactly 64. Otherwise raise `MAX_JOINTS` (in both `js/maths.js` and `js/rig.js`), after checking on the phone.
- Two whole models are over the 480,000 triangle limit. Building only the kept halves should stay near one character's count; aim for 350,000 or fewer.

## How the join should work
1. **One shared body in the middle.** One Hips, Spine and Chest for both, so the split can't open when he bends. Each side keeps its own head, arm, leg and tail bones.
2. **Two parts with flat faces on the split**, not one part painted in two colours: the line then stays straight and sharp instead of following the mesh.
3. **The outlines must match at the line.** They don't today: the cat hunches forward and the dog is upright (chest at 75% height runs from -0.16 to 0.32 front to back on the cat, -0.11 to 0.11 on the dog). Each half keeps its own outer side and eases to one shared outline at the middle.
4. **Match the hips.** Cat 0.91 high, dog 0.78. Scale or lengthen legs so both feet stand flat.
5. **Only the trunk is cut, never heads, arms, legs or tails.** They must be free to cross the line (the hands meet there in the pose reference). The horse had this bug: legs vanished when they swung past the waist.
6. **Fur** stops at the line; no locks across it.
7. **C, the waist:** backs at equal height, then join like a hinge. On the horse a soft waist looked rubbery. The horse's rule holds: every leg faces its own half's head.
8. **D, the waist:** a real blend where the cat grows out of the stocky cat's neck, as on the snow leopard, with the colour change as a clean line round it.

One merge script takes two characters and a kind, so later pairs reuse it. Merges are their own entries in Examples; the originals don't change.

## Order
1. A: Thin cat + Dalmatian, standing, with bones. Show the user.
2. Sitting pose A (legs spread out) and sitting pose B (the reference), then the all-fours pose. (The A variant of the melt is done.)
3. D: the taur. (Built 2026-12-25.)
4. C: a head at each end. (First as two Dalmatians, with their lower halves joined as a second creature: see [the reverse catdog plan](reverse-catdog.md). Being discussed, 2026-12-25.)
5. A with the frog (easy: 3 parts, no tail), then the macaw (harder: wings, tail feathers, no jaw slider).
6. Later: a merge slider or animation from two characters to one; idles from the horse (both heads nuzzling); who leads when walking.

## Defaults unless the user says otherwise
Open-mouth versions of both, so each jaw moves by itself; the Dalmatian keeps his glasses; furry cat.

## Body motion: the horse's squash and stretch (the user's choice, 2026-12-25; replaces the lumpy clay motion below)
From Pop / Squeeze in `slim-body.html` of the realistic horse. `STYLE=spring` in `tools/squish/film.mjs`, works with pattern A or F.
- They squeeze together sideways, skin folds roll into the line and bunch up, they shiver at the tightest point, then spring out past their shape and wobble. The skin goes smooth when stretched.
- **No travelling bulge (the user, 2026-12-25): it is for the horse only, because it works well with the horse's long body.** It was tried and taken out, in the tug of war too. The line stays straight.
- **Strength slider (the user, 2026-12-25): 1st time 50%, 3rd 10%, 10th 0%.** It sets the squash and stretch only, not the skin wrinkles ("swirls"). 100% = the first clip. Live: the Merge scene of the cat and dog page. In the app it can follow the "how used to it" amount.
- **On GitHub as a standalone experiment (the user, 2026-12-25):** now part of https://liangforstudy.github.io/3D-Editor/cat-dog/. It isn't part of the app; the merged model itself is still only on the branch.
- **Latest: the user's own numbers (sent 2026-12-25), now the defaults** in `tools/squish/settings.json`; they replace every earlier number here:
  - 1st time: no squash and stretch, no waves, both ways.
  - 3rd time: squash and stretch 40% both ways, no waves.
  - 10th merge: squash and stretch 10%, no waves.
  - 10th pull apart: squash and stretch 9% until 0.67 s, rising steadily to 32% at 1.10 s; waves 9%, rolling out.
- **Wave direction is set for each time, and separately for merging and pulling apart (asked for by the user, 2026-12-25)**: In and Out buttons on the live page, `WAVEDIR` for a film.
- **Merging and pulling apart are separate animations, each with its own squash and stretch, skin waves and wave direction, and the turntable can be turned (asked for by the user, 2026-12-25)**: all on the live page. That makes six sets of values. The lights turn with the view.
- **Keyframed sliders, like Premiere Pro (asked for by the user, 2026-12-25)**: on the live page, squash and stretch and skin waves can both change over time in each animation. The user can send the text from its Copy settings button; `SETTINGS` in `tools/squish/film.mjs` films it.
- **Going through the times one by one, the 10th first (the user, 2026-12-25).** 10th: the skin waves roll outwards from the line. The 1st and 3rd still roll in.
- The live page works out the points on the graphics chip (`tools/squish/gpu.mjs`), after the user saw the fps drop. That answers part of "the melting worked out live may be slow on a phone"; not timed on the iPhone yet.
- Kept from before: merging starts at the first touch, the tug of war, and the 1st / 3rd / 10th time acting.

## The squish animation: three rough clips sent 2026-12-25 (clay motion, now replaced)
"Clay squish - rough test" (11.5 s, no sound): two clay busts on a board, no arms or legs. Filmed outside the app; nothing in the app changed.

**Decided by the user:**
- **They start merging the moment they touch**, like the user's Clay monster game. The first clip pressed them flat against the middle and only then blended: wrong.
- **The fur changes colour as the colour underneath slides.** So the fur grows first, then the colours move under it.

How the second clip moves:
- The two bodies are one melted surface (a smooth union of both bodies, worked out afresh on every frame). A bridge of clay forms where the shoulders touch at about 1.9 s, and the gap closes down from there.
- The change spreads outwards from the touching point: fur first, then from about 3.5 s the colours slide, and settle at about 9 s. Every tuft takes the colour under its root on each frame.
- The clay swells and gets lumpy near the join, the necks rise a little, the heads are shoved apart and then tilt cheek to cheek. The cat grimaces, the dog looks happy (Claude's idea, not confirmed).

### They get used to it (user's idea, 2026-12-25)
**Asked for by the user:** several variations of the merge.
- First time: surprised and shocked, the heads trying to pull out of each other as they merge.
- Every merge after that is quicker and more effortless, and the heads are calmer.
- Reversing: the first time they are relieved that it can be reversed; later they are used to that too.

**The first time is a tug of war (user, 2026-12-25):**
- They tug **at the same time first**, then take turns.
- **Each picks his own rhythm**, like a thumb fight or a mini wrestling game: the goal is to guess "did they stop trying to tug me?" So no steady beat.
- **When they are apart, the heads must sit straight over their own shoulders.** The merged model has them 0.10 further out, which is right only for the shared body. Fixed in the clip for every time they separate; the real merge animation needs the same shift.

Rough clip sent, waiting for the user's verdict: "Merging 1st 3rd and 10th time - rough test" (39.3 s, no sound; replaces the 34.7 s version where both only pulled away). The numbers 3 and 10 and the details below are Claude's choice.

Beats of the first time: touch, glance, shock; both strain and the clay stretches like toffee; both slump and eye each other; quick yank by the cat, answered at once by the dog; long pause, the dog relaxes, the cat ambushes him; the cat fakes a tug and the dog flinches; the dog's quick double yank; longest pause, then both weakly tug at the same moment; they give in. Each time they stop, the clay has crept further.

How it is made: each character has only a "how hard am I pulling" track. The sway, the stretch of the clay, and the pulling and dragged poses all follow from the two tracks, so a new match is just new timings (could be random or played by two people in the app).

| | Merge | Pull apart | Acting |
|---|---|---|---|
| 1st | 17 s | 7.6 s | The tug of war above; they tire and give in, worried. Apart: a small tug each, a gasp when it lets go, heads sag in a sigh, a glance at each other |
| 3rd | 5.6 s | 3.5 s | A small flinch, the cat grumbles, then they settle |
| 10th | 3.3 s | 2.3 s | No fuss: the cat half closes his eyes, the dog keeps smiling |

For the app: one merge plus a "how used to it" amount (0 = first time, 1 = old hands) that sets the speed and how strong the acting is, so every time in between comes for free. Needs ear, eyelid and eyebrow movement for both heads; the clip fakes them.

For the app: today's sliders move each point in a straight line, which can't melt two bodies together. The real version needs either ready-made in-between shapes or the melting worked out live, which may be slow on a phone. Test that before promising a slider that can stop anywhere.
Known rough spot: the inner ears overlap.

Earlier discussion:
The user asked on 2026-12-25 whether they will be seen squishing together, and chose **slow and squishy, like clay** (not a fast cartoon smack).

Proposed, not yet agreed:
- One model with a "Merge" slider, 0 = two whole characters, 1 = merged, so it can stop halfway and run backwards. The Animate tab plays it.
- Order: step together, shoulders and hips touch, inner arm and leg draw in (as on the snow leopard), inner sides press flat and become the split, clay bulges out and slowly settles, heads end cheek to cheek.
- Limits: two whole characters are about 800,000 triangles (limit 480,000) and about 93 bones (limit 64). Needs a lighter version, simpler inner hands or a higher bone limit.
- First step: a rough low-detail clip of only the bodies pressing together, made outside the app.
- Answered: neither wants to at first; they get used to it (see above).

## Patterns where they meet
**Decided by the user, 2026-12-25: keep A (clean line) and F (clay + fade + spots and fur, with the Fade slider).** B, C, D and E are not built as versions of their own.
**Decided by the user, 2026-12-25: one slider from hard (A) to soft (F).** Built on the cat and dog page as "Divide".

User's idea, 2026-12-25: instead of a straight line, a **zigzag** or a **gradient fade** (dog white and spots running into the cat, cat fur running into the dog). Swapped patches were a misunderstanding: not wanted.
Picture test sent in the chat ("Merge patterns - picture test"), colours only, not built: A clean line, B zigzag, C clay fingers, D smooth fade, E spots + fur fade (spots shrink into the cat, fur tufts thin out into the dog).
- B and C need a finer mesh near the line, or a wavy cut in `split`, to have crisp edges.
- D and E are paint and fur across the line. E adds fur tufts to the dog.
- **E, decided by the user:** each fur tuft takes the colour of the skin it sprouts from, so it is white on the dog (black from a spot) and gradually takes the cat's colours.
- **F, asked for by the user: C + D + E together, with a slider for D** (0 = sharp clay edges, 100 = soft). Shown as "Pattern F slider preview" (pictures at 11 slider steps, not the live model).
- To build F in the app the slider has to blend colours. Sliders only move skin today, so this is a new feature: two sets of colours on one model, mixed by the slider.
- Heads and necks stay unmixed in all of them.

## Tests to add
- No gap at the split in every pose, and no holes in either half.
- The colour line stays within one mesh edge of the middle.
- Both feet on the ground; 64 bones or fewer; triangle count.
- Heads, arms and tails are never cut when they cross the line.
