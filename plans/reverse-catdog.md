# PLAN: reverse catdog (two Dalmatians, conjoined at the waist)

Status, 2026-12-26: the lower pair is **done and live in Examples** as "Reverse catdog", with four poses and the Long back slider (approved by the user). Next is the upper pair, not started. The user confirmed the portal idea ("it's basically like a mirror trick"). The portal sketch is live at the user's request: https://liangforstudy.github.io/3D-Editor/portal/ (folder `portal/` on `main`).

**Leg brains (asked for by the user, 2026-12-26):** a physics simulation where AI moves the lower pair's four legs. Being discussed: see [the leg brains plan](leg-brains.md).

**The story (the user, 2026-12-25):** there are two separate copies of the dog. Somehow they got conjoined, and when that happened "the other half has to go somewhere". So it is a merge, not a cut and swap. The lower halves end up joined to each other, and so do the upper halves.

**How it happens (the user, 2026-12-25): "think of portal".** When they start merging, for example heads first, the nose appears somewhere else, followed by the head and so on; pulling apart is the reverse. **The portal is invisible**: no ring. (Claude's earlier "pop" idea was wrong.)
- Reference: the Ring as a portal in the realistic horse (repo `fireship-fable-5-2-horse-with-addons`, `docs/horse-roadmap.md`, "Ring as a portal"; code in `pushmi-pullyu.html`, `pmThru` and `pmRingCutMat`). Cut per pixel, eyes, ears, tail and shadows too, or parts pop on and off.
- How it works: the two dogs walk into each other on all fours. A flat cut stands where they touch. Each dog is drawn twice: up to the cut where they meet, and past the cut in the other place, moved over. Both are the same dog at the same depth, so the outlines match at every step, and it can stop anywhere or run backwards. It needs only today's Dalmatian model, but on its own page: the app's sliders can't do it.
- On all fours, face to face, the result is the user's third drawing by itself.
- Both dogs must move as mirror images, or their arms won't match at the cut.
- **Second way (the user, 2026-12-25): rear first.** Push the dogs right through until they pop out of the other side as two whole dogs, then play that in reverse: two dogs back into each other by accident. Same two creatures, places swapped: head first, the bottoms stay where they met and the tops come out elsewhere; rear first, the tops stay and the bottoms come out elsewhere, tails first. The sketch has both, and goes past the waist and out the other side.

## Decided by the user, 2026-12-25
- **Lower pair (first):** the Dalmatian's lower half plus an upside-down twin of it, joined at the waist. Four legs, two tails, no head or arms.
- The yellow and grey picture is only a guide to who is who. Both twins are white with black spots.
- The twin gets **his own spots**, not a copy. Matching the spots to the artwork comes later.
- Paw pads: the model's dark brown for now, pink later.
- **Upper pair (the user's idea):** "their other side must be laying around somewhere, already conjoined". So the two upper halves are joined too: a head at each end, four arms, no legs or tails.
- Likes the idea of a slider for the change, later (offered by Claude: head and arms shrink away, the twin's legs and tail grow out).

## The user's three drawings (lower pair)
Bellies face the same way in all of them, so both tails are on the same side.
1. Standing: one twin holds everything up on shaky legs; the other's legs wave in the air like arms.
2. Sitting: one twin sits, knees out; the other flops forward over him, bum up, soles showing.
3. All fours: a tail at each end; each twin has one paw planted and one leg kicked out behind.

## Two more poses, from the user's sketches (2026-12-25; the 4th is built, the catdog pose waits for the upper pair)
- **4th pose, bottoms, side view.** One twin sits, knees up on the left, tail out to the right. The big curve is the back, rounding up and over. The other twin comes down in front of him, tail straight up. **The upper legs rest on the other's thighs (the user's correction; they are not tucked in the middle).** The near foot is drawn with its toes towards the sitter's belly.
  - Built as "Sit and rest": `rest()` in the script. It opens side on, like the sketch.
  - **Second version, 2026-12-26: the upper feet stand on top of the sitter's feet (the user's suggestion), not on his thighs.** That lets his knees go high, as in the sketch. Toes point back towards the sitter. The feet and the floor are fitted by measuring the skin.
  - **New slider "Long back"** (0 to 1): 0.1 more on each side of the waist, legs and tails go along. This pose uses it at 1, so the back curls right round (164 degrees in all) without crumpling. The other three poses set it to 0.
- **Future catdog pose, tops.** The body curls into a U and the two heads meet at the top, snout to snout: the left one in front with closed eyes, the right one's eye a short slanted line. One arm lies across the middle. Asked, not answered yet: lying on his side or sitting up; is the right head asleep; glasses on or off. He has no eyelids yet. Claude's guesses until the user says otherwise: on his side on the floor, both asleep, glasses on the floor beside him.

## Lower pair as built, 2026-12-25
- `node tools/examples/reverse-catdog.mjs out.json`, on `main`, from `examples/dalmatian-dog.json`. The script needs `aim.mjs`, copied unchanged from `merging-characters`. To publish a change: run it into `examples/reverse-catdog.json`, then `node tools/thumb.mjs reverse-catdog`.
- Cut 0.98 high, not 0.93: the body is then as long as in the drawings. One skin, 37 bones, 333,248 triangles. Poses: Standing, Sit and flop, All fours, Sit and rest.
- The waist is the root joint, with Belly and Hips on each side ("Twin belly", "Twin hips"), so the sitting fold is shared by four joints. Biggest turn 95 degrees.
- The twin has 68 spots of his own, placed at random with the dog's own sizes; change `seed` for others. No spots deep between the legs: they smeared. Growing spots on both rumps.
- `seat` in `softenNear` takes away a ledge of skin at the raised thigh.
- Checked in the app from the front, sides, back and underneath; maths, rig, dog and tools tests passed. Not tried on an iPhone.
- Different from the drawings: smaller and more spots, thinner tails without the fur tufts, slimmer legs, standing pose more upright.

## How to build the rest (Claude's proposal)
- Upper pair: about 47 bones. Two whole heads are the heavy part: measure the triangles. This is merge C in [the merging characters plan](merging-characters-notes.md), with the Dalmatian twice.
- Sitting drawing: spread the fold over three joints, keep each under about 120 degrees, look from underneath too.
- On all fours the lower twins' toes point at each other, so one always walks backwards.
- The upper pair's four legs are all arms, so he can stand level, only low.

## Order
1. ~~Lower pair with bones, then the three drawings as saved poses.~~ Live in Examples, with the 4th pose too.
2. Upper pair, lying around.
3. Both in one scene, and the change itself: the invisible portal above.
4. Pink pads, spots matched to the artwork.

## Upper pair as built, 2026-12-28 ("Catdog")
- `node tools/examples/catdog.mjs out.json` from `examples/dalmatian-dog.json`, then copy to `examples/catdog.json` and run `node tools/thumb.mjs catdog`. 47 bones, about 465,000 triangles (limit 480,000).
- The user's answers: two Dalmatians, arms and hands, a slightly longer body like the lower pair's, arms long enough to walk on two hands with the other head upside down, more poses later.
- Cut at 0.93 (the lower pair is cut at 0.98), so this body gets .05 more on each side too, plus the same Long back slider. Arms 60% longer from shoulder to wrist, spread out in the shapes, so spots stay round.
- The user's idea while it was being built: his head sinks into his body when upside down and stretches out to look around. Sliders Neck in and Neck out for each head. Short arms gives him his normal arms back; with Neck in he still stands on two hands, head 4 cm off the floor (28 cm with long arms).
- The sliders do not move by themselves yet.
- Poses: Standing; On two hands; On two hands, short arms.
- The twin's head and ears have the second dog's spots (version 2, the user's pick), the rest of him his own random ones.
- `fine` in a recipe can now list a second region (`also`), so both faces are sharp.
- Check for clipping: the script prints how close ears, glasses and noses are to the arms.
