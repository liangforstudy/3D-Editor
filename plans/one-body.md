# PLAN: one body for everything

**Next up: the skin, starting with the fur off and the model recoloured: [one-skin.md](one-skin.md).**

The user, 2026-12-30: "the model still fade from one model to the next tho", "Can one system does the models instead?", and "it will add taur support as well maybe an api system that can hook into it when we add stuff on it?"

**Status: test page built (2026-12-30). The user: Mix and Puff run at 60 pictures a second, merging and separating feel like 60 and very smooth; for a moment the models sometimes don't connect. Now talking about how the bodies should melt and share, before more is built:** [One body](https://liangforstudy.github.io/3D-Editor/experiments/one-body/). Code: branch `merging-characters`, `tools/catdog/one/`, notes in `tools/catdog/README.md`, "One body".

## Decided by the user (2026-12-30)
- One system for all models. First a test page, then the rest bit by bit. The live page stays as it is meanwhile.
- Where the shapes differ, **Mix's look wins**.
- Features plug into the body through a system of hooks. Taurs should be possible too.

## Now: three kinds of model
Turntables (bones), merge (whole bodies that melt), Mix (halves that turn into each other). Every change from one to another is a fade.

## Then: one skin, and add-ons
Mix's skin is the body: his right and left half together are all of him. Every point knows its place and bones on him standing alone. **Everything he can do is an add-on** (`body.js`), with: when it is on, its numbers, code that moves points, code that colours them, and what happens as time goes by. What is off costs nothing.

| Add-on | State |
|---|---|
| Mix's line | the body itself for now |
| Merge and pull apart | works on the test page |
| Puff, the example | works on the test page |
| Sitting and the fold | exists for this skin in Mix, to be turned into an add-on |
| Idles and dizzy | written for the turntables' models; the bones have the same names |
| 1 head, absorbing | Mix's part exists; the tug of war comes with the merge |
| Taur | see below |

## Steps
- [x] 1. Test page: stand, merge, Mix, pull apart
- [x] 2. The user tried it: smooth
- [x] 2b. Skins that always connect: the hole down the back, the hips while the inner legs turn into the tail, the root of the tail. Found and checked with `holes.mjs` (the inside of a body showing: at worst 0.1 thousandths of the picture, it was 4.7; scanned: the 10th merge and all three pull aparts, front and back)
- [x] 2c. How they join. **Decided by the user (2026-12-30): like plasticine, not slimy goo. They don't stretch and no volume moves over: what goes into the other one disappears. The bulge where they meet is not exaggerated.** Gooey strings and a drawn-out neck were tried and turned down
- [x] 2d. How much bulge: **as in the live merge** (the user, 2026-12-30, after comparing none, small and live)
- [x] 2e. After Pull apart he came apart for a moment before the animation began: it was already playing while he left Mix. Fixed, and `check.mjs` looks for it
- [x] 2f. Skin popping in and out at the neck and chest: his inner side showed through his outer one
- [x] 2g. **The T pose merge and the overlap slider** (the user, 2026-12-30): both in T pose, the turntables slide towards each other, the claws merge first, then the hands, the arms and the bodies. Two whole characters overlap and what is past the middle isn't drawn; the slider **Slide** says how far. Much simpler than the old merge (melting, sinking arms, legs that become a tail), where every fix showed the next flaw. The user asked "are you going in circles?": partly yes
- [ ] 2h. **The rule for joining comes first** (the user, 2026-12-30), see below. Nothing after this is started before it is right
- [ ] 3. Two Thins and 1 head, on the test page
- [ ] 4. The turntables' idles and dizzy on this skin
- [ ] 5. Sitting as an add-on, so he can also be pulled apart from there. That needs a way to get up: `merge-any-two.md`, "How he sits and gets up"
- [ ] 6. Into the live page, in place of the three models, together with step 4 of [one room](one-room.md)
- [ ] 7. Thin cat + Medium sized cat get their merge, on this body
- [ ] 8. Taur

## The rule for joining (agreed with the user, 2026-12-30: "go, the rule is right")
**Decided by the user:**
- All animations (1st, 3rd, 10th, T pose) are set aside. They stay as they are, as a reference, and are built again on top of the new way of joining.
- The model is a Blender add-on that makes two objects look like one: the skins warp over each other, live, while you move them. Probably Merge Master or Fusion (Superhive); to be confirmed.
- Two ways to join by the arms: **arms out to the side**, and **palm to palm**.
- The third tail is the user's own idea and stays.
- Still true: like plasticine, no strings, no drawn-out neck, a bulge as in the live merge.

**The rule:**
1. Both are always whole characters on their own bones, in any pose. Only where they are counts, not the time.
2. What is inside the other one is gone.
3. Where the skins meet, both bend to one smooth surface, at any angle and for any part.
4. The colour changes right at the join; Divide can soften it.
5. What would come out on the other side is gone too (the user: "I don't think so, that's not how it works"): along an arm or a tail, everything past the join.

**What has to be written anew:** only the join. Today it knows the shape of the two trunks, standing (`gCat`, `gDog`), and cuts the rest at a flat plane in the middle. It has to know the shape of every part where it is now: a small block of distances for each part, moving with its bone. The skins, the bones, Mix and the add-ons stay.

**Not known yet:** whether the iPhone can do that at 60, and how well it works for fingers, which are thin.

**First test, built 2026-12-30:** [Join test](https://liangforstudy.github.io/3D-Editor/experiments/join/), code in `tools/catdog/join/`. No acting: both characters, the two poses, and moving them by hand. Joining one behind the other works in it too, as a first look at the taur: only the pose of the heads and arms isn't made for that yet. On the slow test computer a picture takes 13% longer than without the join when they are apart or hold arms, and 40% longer when the bodies are in each other. Rough still: small smudges on the skin close to the line and tufts of fur at it.
- [x] The newest cat and dog (their new heads of 29 December) and zooming and panning with two fingers, on this page only (the user, 2026-12-30)
- [x] **The arms are connected all the way in** (the user, 2026-12-31: "Make sure the arms are connected when merging"). Decided by the user:
  - Side by side, nobody is ever in front or behind: they are always in line. In front and behind is a merge of its own, where they join fronts and backs.
  - Palm to palm sinks in evenly: hands, forearms, elbows, with both arms at the same height.
  - Pulling apart is the exact reverse; the arms let go where they joined.
  - Built: at the line the middles of the two arms are at most 1.3 cm apart, it was up to 9. Claude's choice, to be judged by the user: the two arms that join get straight on their way in, because cuts through slanted arms don't match
- [x] **Front and back, all four ways** (the user, 2026-12-31): Dog in front, Cat in front (both facing the same way), Back to back, Face to face. Each has its own button. They stop at 20 cm, because the skins tear closer than that
- [x] **They disappear with the slider all the way, in every way** (the user, 2026-12-31, first only face to face). In the middle of the slider they are half cat, half dog, and it snaps there
- [x] **Face to face: palm to palm in front** (the user, 2026-12-31). Hands, forearms, then noses
- [ ] **Face to face: a hug** (the user, 2026-12-31: "once that is smooth we can hug each other")
- [ ] The arms in Dog in front, Cat in front and Back to back are still straight out
- [ ] **Turntables that decide the direction, and more than two characters**: needs a rewrite first, see below
- [ ] The user's verdict, and pictures a second on the iPhone and the GTX 1050
- [x] The cat's new shoulders (no dip with his arms out), and he stands straight as in the user's side view, on this page only (the user, 2026-12-30)
- [ ] The new heads and the cat's shoulders on Character Merger itself: every pair and the turntables have to be built again together

## Rewrite: the Merge playground (agreed with the user, 2026-12-31: "it's a merge playground!")
**Built 2026-12-31:** [Merge playground](https://liangforstudy.github.io/3D-Editor/experiments/merge-playground/), code in `tools/catdog/any/`, notes in `tools/catdog/README.md`, "The Merge playground", both on `merging-characters`. The Join test stays as it is, to compare with.

**Decided by the user:**
- Three characters: Thin cat, Dalmatian, Medium cat. One slider for each join, and one that moves them all.
- Tables turn them, and how they stand decides the direction. Also **from above**: at half and half the top half is one, the bottom half the other.
- Merged, a slider or a swipe up and down **reveals** one side. The line follows how they merged.
- **A real 3D wooden drawer** on the left that works like a menu: characters are dragged out into the world and back in. The scene starts empty and asks to open the drawer. **No labels, those are for debugging only.** The toys react to the drawer being pulled.
- They should seem alive and react to how they are merged. All four, **once the system is right**: watching who comes closer; how fast you go; which side touches; after the merge (looking at their new half, dizzy from wild scrubbing).

**The order (the user, 2026-12-31): 1. the merge system, the gestures and how it plays; 2. rewrite what is underneath (the data); 3. the skin; 4. animations, which react to that data. No animations before the skin is seamless.**

**Decided after trying it (the user, 2026-12-31):** "So far, no lag or slowdowns on iPhone".
- Three in a row: the one in the middle is squashed between the other two, whoever he is. Only his head is left, with part of his upper body as a thin line under it (softer later).
- Squashed further, the side that is more takes over and they become one body; a roll of the dice if both are equal.
- Let go above somebody he drops onto him and they merge; dragged by his upper half he comes out again.
- Buttons for how many heads.
- The drawer is on the right, without sections (those are for debugging). Everybody lies loose, can be moved about in it, and that is remembered on the device, with a reset button. The hint is one big jump and then two smaller ones. From the drawer into the world and back without a seam, inspired by Superliminal; in the drawer they push each other, also the one in the hand, with his shadow.

- **Merged is one character** (half and half or further, like the cat-dog): the body moves him, the turntable turns him, the legs pull him apart, a flick of the upper half does it at once. Half way there or back they are still two.
- **Can't be:** a character who faces the side of another one merging with that side, also not with a merged one. Arms reaching behind one's own back or across one's chest.
- Brought near somebody, a character turns and snaps to the nearest way in which they can be merged.
- Standing behind somebody and facing his back can still be merged, half and half.
- Upside down he stands on his head with his arms stretched out to the floor. The button shows a man on his hands, and one on his feet while he is upside down.
- The drawer: scrolls and can be pulled further out, for extra characters. It stays where it is let go. It closes by itself when somebody is put out, and opens when somebody is held over its handle.
- One character can have one, two or three heads, picked from a dropdown, or by dragging his head: it becomes two, dragged again three. Pulled apart by the legs or with the split button.
- The sliders take up the whole width of the room, and both of them snap half way.
- Two of the same merged again are one, with one head. Splitting is a button, not a drag.
- The turntable has four marks: a paw in front and behind, a red dot at each side. A swipe down on it orbits the camera.
- Out of the drawer he is put beside the others, not into them. No walls in the play area.
- The drawer takes several of one kind, they pile up. Closed and opened again there is one of each, and none of whoever is still out in the world.
- Turntables with clear inscriptions that show they turn.
- **More than one of the same:** a character is split into two (with a button). All can be split unless a rule says no; then a copy is in the drawer the next time it is opened.
- **Upside down** before he is dropped: two dogs joined at the waist, as on the getting-up page.
- The drawer has its own gravity, separate from the 3D scene. No pose snaps on the way between them.
- **Taur:** who merges from behind has to stand on all fours first, or he can't become one. A button puts him there: tap a character, then the button.
- **Snap lines** like in Illustrator while somebody is moved, from his sides, his front and his back.
- All three characters can be split (for now).
- **Trains have no limit, and a merged character can later be part of one.** The test page's limits (twelve characters, three in one) are only of this version.

- [x] On all fours, the taur and a train of three, picking with a tap, snap lines, no text selected by a double tap (2026-12-31)
- [x] The list above, everything about him in one panel under the turntable, simpler versions of each character for the speed, only neighbours count in the engine (2026-12-31)
- [x] Turning and snapping, split and one again, the four marks (2026-12-31)
- [x] One to three heads for one character, wide sliders (2026-12-31). A thin crease down the chest with three heads is for the skin step
- [x] The headstand, the bigger drawer, a button for the two layouts (2026-12-31)
- [x] Bugs that broke the rules (the user, 2026-12-31): splitting undid other merges and moved him, upside down while merged, the second slider alone, a fourth one inside three, landing in somebody after a flick, two heads lost, a pair that vanished. Found and checked with a random player, `tools/catdog/any/play.mjs`
- [x] Never merged at a slant, side by side only facing the same way (two pictures), arrows for the heads instead of a dropdown, heads upside down, no standing still while it loads (the user, 2026-12-31). The loading is waiting for the user's verdict
- [ ] More characters for the drawer: there is room now
- [ ] The user chooses where the buttons go ("later"): on the left or under the turntable (`?buttons=left`, `?buttons=under`)
- [x] The five points above, and only working out and drawing what has changed, with a switch in `?debug` to compare (2026-12-31)
- [x] All of that (2026-12-31), and: a body goes in and out by its own side, the shadow is there while he is held, the view turns round who you look at
- [x] One character = one file; any direction; from above; three at once; tables; reveal; the drawer
- [x] Seamless out of the drawer and back; the Dalmatian smooth and his spots sharp close up; faster (the iPhone dropped pictures with the Medium cat and the dog) (2026-12-31)
- [ ] Still in step 1: how it feels in the hand, and pictures a second with the Medium cat on the iPhone (the user)
- [ ] Step 2, the data ([the plan](#step-2-the-data-plan-2027-01-01-not-started), not started): who is where, the joins, how much of everybody is left, what is being done to them now. Animations and parts read it from there. **For trains (the user, 2026-12-31):** whoever is merged counts as one carriage, whatever he is made of, and has places in front and behind for the next one. Each only asks his own neighbours, not everybody as now, so a train can be as long as the phone can draw
- [ ] Step 3, the skin ([the plan](one-skin.md)). Known: the cats' stripes smear close up, as the dog's spots did; the cats are hollow where they are cut open (the dog is filled), a bit of the dog's mouth can show, smudges at the line, arms cut at the waist from above
- [ ] The reactions
- [ ] The hug (face to face)
- [ ] **The second drawer: body parts** (the user, 2026-12-31, inspired by Mr. Potato Head): "body parts are stored into the drawer instead of whole figures, so that you can assemble them or merge them as is": limbs, torsos (upper and lower half) and heads. What it needs: each character cut into parts that are closed where they were cut, sockets (neck, shoulders, waist, hips, tail) that a part snaps to, and the join from the playground to make the skins one there. The engine already knows every part and its shape. **Decided (the user, 2026-12-31): all parts are alive, and any part fits anywhere (mix and match).** The parts roam freely in the drawer too
  - **Being discussed, not started (the user, 2027-01-01).** The user looks for bugs in v2 first: wait for their word. It was to be called V3; since 2027-01-02 v3 is the page with the shared body, so this one needs another number. At an address of its own; v2 stays.
  - **Heads only attach to other heads and to the tail, at its base or its tip** (this replaces "any part fits anywhere" for heads). A head that is off doesn't grow back, but there is a way to get it back (read by Claude as: put a head on the empty neck again; to be confirmed). Later: **dragons with the hydra tag can grow heads.**
  - **Head on a head: beside it, up to three. Never a totem pole.**
  - **The body left behind** keeps standing and breathing. It can idle and choose a pose: feeling around for its head, or sitting down cross-legged like in the cat and dog merge experiment (`cat-dog/`).
  - He doesn't do much: at best he wanders about aimlessly (the user), so no holding things without a head. He bumps into things, and can walk right past his own head without noticing (the user: "that's a fun idea").
  - **Four arms** are possible (the user: "I think they can be 4armed"): by attaching a loose pair of arms, just below the first pair.
  - **Characters can handle parts:** hold one with their front hands, a limb in the mouth, or hug a pile of them like a pile of toys.
  - Claude's proposal, not confirmed: start with heads only, as a small test. No rewrite needed, except that the code assumes everybody has a whole skeleton.
- [ ] More than three in one (with step 2)
- [ ] Into Character Merger

### Step 2, the data: plan (2027-01-01, not started)
**Built 2027-01-01 (the user: "Do the rewrite with the end goal to publish it as v2"): [Merge playground v2](https://liangforstudy.github.io/3D-Editor/experiments/merge-playground-v2/).** Code: `tools/catdog/playground/` on `merging-characters`, notes in `tools/catdog/README.md`. Decided by the user the same day: v2 has an address of its own and version 1 stays where it is; longer trains come after it; with merged ones in the drawer there is always one loose one of each as well. New bugs of version 1 that are fixed in `any/` have to be looked at in `playground/` too. Waiting for the user's verdict, also on the iPhone.

**After the user tried v2 on the iPhone (2027-01-01):**
- [x] Turntables long enough for taurs and trains: an oval with straight sides, as long as their feet need
- [x] An all fours button for taurs and trains: the one in front goes down too; pressed again, the same in reverse
- [x] 9 to 25 pictures a second with merged ones in the drawer: at rest they are not worked out any more. Waiting for the user's numbers
- [x] Nose to nose on all fours is a merge (picture): heads and arms go into each other, legs at both ends
- [x] The back half of a taur sinks into the front one's body when that one is down (picture)
- [x] A turntable didn't turn when taken by its front rim; tapping one picks whoever stands on it
- [x] The round button asks before it takes creations apart; creations can be saved as JSON and opened again
- [x] The drawer always has more, also of whoever is out
- [x] Half of a stack vanished while the drawer was scrolled (pictures)
- [x] One on top of the other: he can go upside down and on all fours as one (picture). Not yet with two side by side below, or with several heads
- [x] Dropped above somebody with two or three heads: the heads become one first, then he comes down; lifted off again the lower one grows them back (the user)
- [x] Dropped onto a taur: his upper half takes the place of the front one's, the back stays; not when the taur is on all fours (the user, two drawings)
- [x] Dragging merged ones lifts them, also onto somebody or onto a taur; press and hold, then drag, wipes (the user). Whoever is completely inside is remembered. Up to four in one
- [x] A taur behind a stack: the stack stays as it is and stands on the legs of its lower one, the taur joins behind him (the user, 2027-01-01: "Your A is correct"; unfolding the stack into four in a row was considered and taken back)
- [x] The help card is called Manual; what it says about body, head and turntable is in the user's words
- [x] Manual: the part about a character has no words on the left any more, only sentences
- [x] Somebody new put down: the camera makes room for everybody, above the sliders (the user, picture)
- [x] The bar at the edge of the drawer can be pulled with a finger
- [x] A merged character that only stands there is no longer worked out all at once: every picture moves him, the seam is redone bit by bit
- [x] Merged side by side he can go on all fours and do a headstand; two on all fours, or two taurs, combine sideways when they face the same way
- [x] From all fours he gets up on twos first, then he and his neighbour reach out their hands (was: the hand shot out while he was still bent over)
- [x] **A curled-up pose for trains, to fit a round turntable** (the user's idea): a button once all are on all fours, other poses each time, with a seed to get one back (the user's answers, 2027-01-01)
- [x] The same wound up like ice cream, in two versions; the user likes the first one and wants both. Tears in the skin don't count against a pose: the models are unfinished (the user)

**Decided by the user (2027-01-01):** a rewrite is better in the long run. There are quite a few gesture bugs to iron out. **Don't start yet: wait for the user's go.** Merged characters can be stored in the drawer and stay merged (that was the user's idea from the beginning). The user now also uses the drawer as an emergency exit, when he doesn't get a character apart, for example all three merged side by side: so there has to be a clear way out before the drawer stops taking them apart.

Everything below is Claude's proposal, from reading `page.html` and `any.js` on `merging-characters` (7e0d057). The user hasn't gone through the details.

**Why**
- Merges are nested pairs: three together is a join with a join in it (`j.a={j:i}`), and the code asks for that in many places. So three is the practical limit, and a train has no row of carriages to be stored in.
- A join has about 30 loose fields (`s`, `snap`, `part`, `fuse`, `goal`, `wins` and more) and no named state. "Merged" means "slider at 47 or more".
- The rules are in two files: who can merge in `any.js` (`clash`), bumping, taking over, heads and becoming one again in `page.html`. `clash` also changes the join while it is asked (it sets `taur`).
- `page.html` is about 100 KB in 289 lines: rules, gestures, buttons, camera and drawing in one.

**The new data**
1. **Characters:** who he is, where he stands, which way he faces, upright, upside down or on all fours, in the drawer or in the world.
2. **Carriages:** who is merged into one, how much of each is left, how many heads, and a free place in front and behind. A lone character is a carriage of one. Each only asks his own neighbours.
3. **Joins:** which side meets which (side, front, back, above), how far in, what is revealed, and one named state: apart, touching, merging, merged, separating.
4. **Rules:** one file with a table of what can merge with what. It only answers and never changes anything.
5. **Actions:** fingers, sliders and buttons all ask for the same few: move, turn, merge, separate, split, flip, all fours, heads, reveal. Only these change the data. Animations and body parts read it.

**Between the drawer and the room** (the user, 2027-01-01: "maybe the part where you drag the toys out of the drawer and into the 3D view and back needs a rewrite?")
- Now: three scenes (drawer, air, room), each with its own light, blended to hide the change. "Air" is also used for falling and jumping aside in the room. One character follows the finger into the drawer; merged ones only go in when let go, past another line, and come apart. Where a toy is, is kept twice (`c.place` and `drawer.toys[i].in`).
- Each carriage has one place: in the drawer, in the hand or in the room. Falling and jumping are movements in the room.
- One "pick up" and one "put down", for single and merged ones alike, and one line that decides between drawer and room.
- The Superliminal effect is one piece that only says how he looks in the hand, never where he is.
- The drawer's own physics have to learn the shape of a merged one, and what is remembered on the device has to hold who is merged with whom.

**Always a way out, without the drawer**
- A "separate" button for every merged character, however many are in him: he comes apart completely, everybody beside each other on a free place.
- The round button that puts everybody back takes all of them apart too, as now.

**What stays:** the skin, the drawer itself (wood, sliding, pushing, scrolling), the look, and every rule decided above. The rewrite keeps what works and fixes what is on the bug list; it doesn't copy the bugs.

**Order**
- [ ] The user's list of gesture bugs, sorted in two (below)
- [x] A failing check in `check.mjs` for each bug that comes from the data
- [x] The rules file, with its own checks that need no browser
- [x] Characters, carriages and joins, still three at most
- [x] The actions: first the sliders and buttons, with "separate"
- [x] Between the drawer and the room; merged ones stay merged in the drawer, only once "separate" always works
- [x] Then the fingers
- [x] The old fields and nested joins out, `page.html` split into files
- [x] Then, as a separate change: more than three in one, and merged characters in a train (up to twelve, 2027-01-01)

After each step: the groups of `check.mjs` it touches, `play.mjs`, and the speed compared with the live page.

**Gesture bugs** (waiting for the rest of the user's list: what you did, what happened, what you expected)
- [x] **How to separate isn't clear, not a broken rule** (the user, 2027-01-01). Three merged side by side: the user's instinct is to drag their sides to split them, but that is the gesture that moves them, so he put them in the drawer instead. He hadn't tried the legs yet and never touches the sliders. Played without a browser on the live version, all three at half and half: the legs of an outer one pull him out, and a flick of an outer one's body sends all three apart. Proposed by Claude, not decided: two fingers on a merged character, pulled away from each other, take him apart (elsewhere two fingers still zoom). **Done in the old code (the user, 2027-01-01: "Add the split button where it should have been one"):** the split button is there for merged ones, without a tap after merging or dragging them, and takes all of them apart. The rewrite keeps it
- From the data (wrong state, somebody left behind, the wrong one grabbed): fixed by the rewrite, not patched before it.
- About feel (how far to drag, how fast a flick is, when it snaps): mostly numbers, can be fixed at any time and carried over.

The list so far:
- [x] (v2) **A (data): whoever hangs in the air is swallowed too** (found by `play.mjs`, 2027-01-01; happens every time). Drop the Thin cat onto the dog, drag the top merge slider all the way to the left so that he hangs above him, then push the Medium cat into the dog and a little past him. Wrong: the Medium cat merges with a pair that isn't merged, and if he wins both others are gone. **Decided by the user (2027-01-01): he drops first**, then all three merge.
- [x] (v2) **B (data): the legs of the lower one don't pull him out** (found by `play.mjs`, 2027-01-01; happens every time). One on top of the dog, one merged into their side; drag the dog's legs. Wrong: nothing comes out, and near a fourth one who stands a quarter turned only his legs twist. Proposed by Claude: he comes out, the one on top drops to the floor and stays merged with the one at the side.
- [x] (v2) **C (data): the head buttons do nothing when somebody is on top** (the user, 2027-01-01, two pictures). Merge the dog and the Medium cat side by side with 3 heads chosen, then drop the Thin cat on them, half and half. Only his head is left, as it should be, but 3 stays lit and pressing it changes nothing. **Decided by the user: the Thin cat should then have 3 heads.** So the buttons are for whoever's upper half shows. Why not in the old code: each further head is a hidden copy merged into him, so this would be five in one (dog, Medium cat, three Thin cats) where three is the limit, and the upper side of a join from above can only be a single character. In the rewrite the number of heads belongs to a character in the carriage, without copies that count. Proposed by Claude: lifted off again he keeps his heads and the two below get back theirs; upside down two at most, as now.

Rules added to the old code on 2027-01-01, to be kept by the rewrite (each has a check in `check.mjs`):
- Two who are only part way in each other and a third one pushed into one of them: he takes them along until they are one, as the sliders do. Before, he slid past the one in the middle ("the cat phased through").
- The mark on the side by which somebody is about to merge lights up, on both turntables.
- Of several who are one, only he reaches out whose arm can be seen on that side; when somebody else is revealed, his arm takes over. Before, it was whoever's shoulder was nearest in height, also from inside another one (the user: "Dog is not putting his arms out"). In the rewrite the carriage should know who shows on each of its sides.
- A button for how the hands meet, palms or fingertips (the user), one choice for everybody.
- No room beside somebody: at the edge of the screen his side is meant, not in front of him, and the camera moves over and back until both fit. Put down, it comes in again.

**Done in the old code (the user, 2027-01-01: "It is not clear who the icons belong to"), to be kept by the rewrite:** a simple face on a plate by the buttons (all faces of those who are one), a ring of gold round the turntable of whoever is picked and the others darker, two pictures for the split button (a copy, or taking apart), faces above the ends of the merge sliders. The ends of a slider are where they stand on the screen (the user said yes, 2027-01-01). The slider for everybody has all their faces, a small button that takes everybody apart (the user, 2027-01-01; in portrait above the middle of the slider, on its side behind the faces), and only merges; the second one, which revealed for everybody, is gone (the user said yes, 2027-01-01).

**Still open:** the speed with the Medium cat on the iPhone (step 1).

## Taur
What the hooks can't do yet, and need first:
- **Parts:** an add-on that brings skin and bones of its own (a second trunk with four legs) and says where it is joined on, and which of his own parts it hides.
- **Bones as a list of chains** (trunk, arm, leg, tail, as many as there are). Today the merge counts on one trunk, two arms and two legs a side.
- **The line** has to run through the new parts too, so that Mix works.

**The user (2026-12-30): both.** Two normal characters start the taur, one in front and one behind; they can connect front and back. The finished taur can merge with somebody again, and repeated many times that gives a train. So a body can't count on one partner: it needs places where another one can be joined on, and what comes out has such places too.

**How two make a taur (the user, 2026-12-30):**
- The head and arms of the one behind sink into the front one's back. His body and legs become the back half.
- The front one keeps his head and arms, and his legs become the front legs.
- **A train** grows with the same merge animation: the new one's front half, head and arms sink into the back of the animal in front of him, and that one's tail sinks into the new one.

So the joining places are a side, a back (behind the hips, round the tail) and a front (the chest). Each says what of him disappears into the other one. The join itself is as in 2c.

There is a Cat centaur in Examples (`examples/cat-centaur-v3.json`) and a Snow leopard taur in the roadmap.

## Measured (2026-12-30, on a slow software renderer, only good for comparing)
Merging takes about 15% longer to draw than the live merge, with as many triangles. Mix is as it was. The change into Mix: 0.007% of the picture differs in the last frame, so no jump.
