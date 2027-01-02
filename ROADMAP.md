# Roadmap

**Rule: when an item here is completed, move it to [DONE.md](DONE.md).** Cut it from this file and paste it there, in the same commit as the work. This file lists only what is left.

Sections are in suggested order. Each item should work by touch on iPhone as well as on PC.

## 1. Objects and Melt
Parts stay separate and editable. Melt is a toggle that shows them blended into one skin; Apply makes that skin a normal object. Written from scratch: no GPL code, so the app stays MIT.

**1a. Object list**
- [ ] Hidden objects stay easy to find: greyed out in the list with an eye button, a "2 hidden" badge on the Objects button, Show all, and a Ghosts switch that shows them as faint see-through outlines that can't be edited by accident
- [ ] Find button: centres the view on an object
- [ ] Objects inside or behind others: the active object's outline always shows through whatever covers it
- [ ] X-ray switch: every other object turns see-through, and brushes pass through them to the active object
- [ ] Solo button: shows only the active object (and its children), then restores what was visible before
- [ ] Touch and hold on the model lists every object under the finger, nearest first, including buried ones
- [ ] Families: put objects under a parent. Moving, rotating, scaling, hiding or duplicating the parent takes its children along; moving a child leaves the parent alone. Sculpt and paint still affect one object only
- [ ] Set a family by dragging in the list, or with a Set parent button; children are indented and fold away
- [ ] Deleting a parent offers: delete the whole family, or keep the children
- [ ] GLB files keep their own families, and GLB export saves them

**1b. Melt shape and colours**
- [ ] Melt toggle with Blend (how soft the join is) and Detail
- [ ] Rough skin while dragging a part, sharp when let go
- [ ] Colours fade across the join
- [ ] Apply as one undo step, keeping hidden originals
- [ ] Seal gaps in imported models, or say clearly when one can't melt

**1c. Melt bones** (best after weight painting)
- [ ] Connect a joint on one part to a joint on another
- [ ] Skin at the join follows both, so it bends without tearing

**1d. Melt image textures** (needs section 2)
- [ ] Bake the parts' textures into one

## 2. Image textures
- [ ] Automatic UV unwrap
- [ ] Paint onto an image instead of mesh points, so low-poly models hold sharp detail
- [ ] Keep textures when importing GLB, FBX and DAE. (Done 2026-12-30 for a GLB whose picture lies on it in one piece, like the cups' labels: `js/label.js`. Left: pictures cut into pieces, FBX and DAE)
- [ ] Include textures in GLB export and project files. (Done for labels, 2026-12-30)

## 3. Rigging
- [ ] Weight painting: heat map for the selected joint, with add, remove and smooth brushes
- [ ] Keep painted weights when the model is sculpted afterwards
- [ ] Import existing bones and weights
- [ ] Joint limits, so a jaw stops when it is shut
- [ ] Fingers that move one at a time on the examples

## 4. Animation
- [ ] Touch timeline with keyframes
- [ ] Play, pause and loop
- [ ] Include animation in GLB export
- [ ] Dalmatian on all fours: getting down and up, a walk, and choosing moves by himself ([plan](plans/dalmatian-all-fours.md)). The player is being built separately
- [ ] Dalmatian's face in motion: a chewing loop, and drinking through a straw. (Easing and blinking: done 2026-12-29.) His cups are ready: `examples/soda-cup.glb` and `examples/coffee-cup.glb`, made by `experiments/takeout-cup/` (done 2026-12-30)

## 5. Sculpting
- [ ] Mirror for Move, Move Topo and SnakeHook
- [ ] Masking
- [ ] More brushes: Inflate, Pinch, Flatten, Crease

## 6. Files
- [ ] Save chosen projects to a private GitHub repo, like the Pixel Art App, sharing its connection if possible
- [ ] STL export for 3D printing
  - Exports the pose on screen, at a height you choose in mm
  - Print check (proposed: the app does it by itself, without Claude): holes, loose floating parts, parts too thin to print, a flat enough base to stand on, steep overhangs. Problem spots light up on the model
  - STL has no colours. 3MF could come later for colour printers

## 7. Growing body parts
For [Mixmo](https://github.com/liangforstudy/mixmo) and the [realistic horse](https://github.com/liangforstudy/fireship-fable-5-2-horse-with-addons). Needs Melt shape and bones (1b, 1c). The look (decided): the part stretches out of the skin like a bud, staying one continuous skin throughout.
- [ ] Decide which parts grow and what starts the growth
- [ ] Bud look, proposed stages on the Grow slider: the skin swells into a smooth bump, the bump stretches out along the part's bones, then the details (toes, claws, ears) form from the base to the tip
- [ ] The skin's colour stretches with the bud, then fades into the part's own colours
- [ ] Attach a part to a spot on the body with a 0-100% Grow slider, melted at its base
- [ ] Animate Grow on the timeline (section 4)
- [ ] Export the growth inside the GLB as a shape key with bones, so the games play it without running Melt live
- [ ] Try it in Mixmo, then plan the horse separately: his body is built by code, not a GLB

## 8. Stroke recording
[Plan](plans/stroke-recording.md). Like Mixmo and the realistic horse: every brush stroke is recorded, so the model can be rewound and played back like a video.
- [ ] Record each stroke (tool, settings, path, pressure) as it is made
- [ ] Pop-in video: made frame by frame from the player (js/player.js)
- [ ] Undone strokes are recorded too; Show strokes draws the paths, which blend into the exact result
- [ ] Timeline scrubber to rewind and replay, starting with a maths build's pop-in (it already plays and scrubs on its own)
- [ ] Camera paths
- [ ] Branch from any point: sculpting after rewinding starts a new take
- [ ] Save recordings in project files; export a playback video

## 9. Textures
- [ ] Bake the visible paint layers into an image texture (automatic UV unwrap) for GLB export to Unreal and other engines
- [ ] Layer blend modes (multiply, overlay) and clipping a layer to the one below

## 10. References and maths
- [ ] Crop one area from a reference sheet (front, side and back on one image)
- [ ] Edit a maths recipe in the app and rebuild in place ([plan](plans/sculpt-the-maths.md))

## 11. Video editing
- [ ] Decide scope
- [ ] Reuse the animation timeline

## 12. Merging characters

**Next up: one skin, starting with the fur off and the model recoloured.** Plan: [plans/one-skin.md](plans/one-skin.md).
The code is on the branch `merging-characters`. Notes: [merging characters](plans/merging-characters-notes.md), [reverse catdog](plans/reverse-catdog.md), [leg brains](plans/leg-brains.md).

**Character Merger**, before: Merge any two (the user's plan, 2026-12-26: [plan](plans/merge-any-two.md); the full body merge of the Thin cat and the Dalmatian, and the move between the two sitting poses, are built, 2026-12-28; the rest isn't started). Grows out of the [cat and dog page](https://liangforstudy.github.io/3D-Editor/cat-dog/).
- [ ] Choose who goes in slot A and slot B. They stand on their own sides, then press Merge. Both can be the same character
- [ ] Two ways to watch it: bust (head and shoulders, as today) and full body
- [ ] Moving between the three poses instead of switching: to sit, his left hand paw reaches down and he lowers himself; to get up, his legs unfold and he pushes himself up. The side swaps sometimes. (Between the two sitting poses: done 2026-12-28, with a hand on the floor and a player in Slide. Left: Standing to sitting and back)
- [ ] **One room:** choosing, merging and Mix in the same room, on one system that new things can be added to. Planned for the next agent, not started ([plan](plans/one-room.md))
- [ ] Two of the same cat, each with his own acting: Thin meets a mirror or an impostor (random, or chosen in the settings), Medium shoves his twin ([steps 4a to 4e](plans/merge-any-two.md))
- [ ] 1 head or 2 heads, chosen before Merge: with 1 head, a random tug of war decides who absorbs the other. If the cat wins, he took the glasses ([plan](plans/merge-any-two.md))
- [ ] More merge patterns, besides hard, soft and the slider between them
- [ ] The Thin cat's and the Dalmatian's wrists and armpits: [handover for another agent](plans/wrists-and-armpits.md) (the user, 2027-01-02)
- [ ] The Medium cat's clumpy fur (ask the user how it should look) and three bones in his fingers: [notes](plans/fix-arms-and-medium-cat.md)
- [ ] Shoulders, next: Medium still creases where the arm crosses his chest (Ready to fight, a little in Wave hello and Claws), hidden by his fur. Then the hands, which twist over in one frame at the end of Big stretch and Claws. Then the same shoulders for the models in the app's Examples, so posing them there doesn't pinch either
- [ ] An **Animations** tab of its own on the Character Merger. For now dizzy and the idles are in Tune, On their own (the user, 2026-12-29)

## 13. Grooming (licking)
The user's idea, 2026-12-26 ([plan](plans/grooming.md)). Talk the open questions through with the user before building.
- [ ] Licking animations: he brings a paw up to his mouth, or bends down to the spot, and grooms himself. Only spots he can really reach
- [ ] The cat and the dog groom in their own ways
- [ ] Merged characters: each head controls his own side. Where the cat and dog slider stands decides whose side a body part is, so it also changes who may groom it and how
- [ ] Asking first: to groom the other's side, he asks him in his mind. If the other says yes, he grooms it. It works both ways
- [ ] The same rules for every merged character in the future whose heads can groom each other, not only the cat and dog
- [ ] On a no: he stops, looks a bit put out, and asks again later. Sometimes he sneaks a lick anyway and gets a glare
- [ ] Their relationship changes this: he may groom the other anyway, who gets annoyed and watches helplessly, or that is how a fight starts
- [ ] The asking shows in body language (a glance, an ear flick). The more body language, the better
- [ ] The cat is neat: licks his paw, then wipes his face in slow, even strokes. The dog is messy: big sloppy licks and some nibbling at an itch
- [ ] Licking the other's head when it is low enough: while he stoops to groom himself, idles, or does something else. The first time is a surprise; after a few times the other simply ignores it
- [ ] Fights stay silly: head bumps, a paw pushing the other's face away, a tug of war, then both sulk. They can also try to pull themselves apart, like before they were merged

Open questions
- Start with one character alone, or with the merged pair?

Needs: tongues that can come out (check each model), and a reach test for each head and paw. Who owns which body part is also being worked out for the reverse catdog's legs (branch `leg-brains`), so share it.

## 14. Karaoke
The user's idea, 2026-12-26. Not started: talk it through with the user before building.
- [ ] They take turns to sing. The other one doesn't like it: a hand covers his ear, eyes shut. He always hates it and never gets used to it
- [ ] Works for a merged pair and for two separate characters
- [ ] Sound: made-up howls and meows to a tune

Other agents do these (the user, 2026-12-26):
- **Music:** the howls and meows
- **Faces and expressions**, for sections 14 to 16. The Dalmatian on his own has his (2026-12-29, `tools/examples/dalmatian-face.mjs`). Still needed: the same sliders on the merged pairs. The Thin cat and the Medium sized cat (2027-01-02) have theirs
- **Fingers and feet paws**

## 15. A paw in the mouth
The user's idea, 2026-12-26. Not started: talk it through with the user before building.
- [ ] When one yawns, sings, or opens his mouth at random for no purpose, the other cheekily puts a paw in it
- [ ] A foot or a tail can go in too, when the mouth is within range
- [ ] Not while he is eating or drinking
- [ ] He can feel it coming (yawning or singing): his mouth always shuts before the paw gets there. He gives the paw a surprised stare, then turns to whoever did it with an unamused face
- [ ] Liked by the user: the Dalmatian doesn't mind and just starts chewing; the cat is disgusted. With a tail, he bites down and finds out it's his own. Sometimes he catches the tail, sometimes he doesn't (the user, 2026-12-26)
- [ ] Works for a merged pair and for two separate characters
- [ ] Eating: from a metal or plastic pet bowl with his name on it, "cat" or "dog"
- [ ] Drinking: a takeaway drink through a straw. His cheek muscles do part of the sucking

## 16. Newspaper scene
The user's idea, 2026-12-26. Not started: talk it through with the user before building.
- [ ] A room with a door and a bed. Maybe physics for the bed
- [ ] One of them, merged already or not, is on the bed reading a newspaper
- [ ] The newspaper moves like paper, maybe a cloth simulation underneath
- [ ] The other opens the door and comes in. The one on the bed freaks out and jumps up; he lets go of the newspaper and it flies off to the side
- [ ] A cat sometimes starts hissing
- [ ] Whoever comes in is someone else, the second character, also when a merged pair is on the bed
- [ ] He freaks out because it's funny: no other reason needed

## 17. Ordering food
The user's idea, 2026-12-26. Not started: talk it through with the user before building.
- [ ] They sit on chairs at a table with a red cloth, like in a high class restaurant
- [ ] The cat is asleep on the table, his head resting on his folded arms like a regular cat, ears facing down. His face can be seen: eyes closed, sleeping peacefully
- [ ] The dog, to the cat's right, is asking for a waiter: a menu in front of him, held in one paw, while the other paw reaches up in the air

## 18. Better characters
The user's notes, 2026-12-26. Not started: talk it through with the user before building.
- [ ] Fur on the Thin cat and the Medium sized cat: it looks like clumps now
- [ ] Feathers on the macaw
- [ ] Tree frog: another agent will compare him with the user's original reference sheet. Maybe also smoother, shinier skin that looks glossy and wet
- [ ] Fur and feathers that can move in the wind
- [ ] Snow leopard taur: better face, paws and hands. Reuse whatever the face, finger and paw work has made by then. Her magic hands and paws have [their own plan](plans/spirit-paws.md)

## 19. The dolphin is an aquarium
The user's idea, 2026-12-26. Not started: talk it through with the user before building.
- [ ] His body is an aquarium: the seabed shows through the glass, with 2 seaweeds sticking out of it
- [ ] A smaller, blue dolphin inside controls the bigger red one. He uses the 2 seaweeds like levers to get around the outside world (the big one copying his swimming is not canon)
- [ ] Water in the belly: the pooltoy water simulation (Mixmo), a basic wave on the surface, or both. The basic wave is the fallback
- [ ] To get out, the big dolphin's head opens like a lid. The hinge is on his right side
- [ ] Out of the big dolphin, the small one can stay on land but can't go anywhere. The user will decide more about him later
- [ ] The big dolphin can swim, without his clothes
- [ ] When the red dolphin lies down, the seabed follows gravity and brings the seaweed with it

## 20. Clothes
The user's idea, 2026-12-26. Step 1 done for the Dalmatian.
- [ ] The big dolphin can wear clothes, and so can others, like the Dalmatian
- [ ] Animations for putting them on, taking them off, folding them and putting them on a shelf
- [ ] Follow the user's own plan in [Mixmo's roadmap](https://github.com/liangforstudy/mixmo/blob/main/roadmap.md), PF-3c: dressing and undressing, then five choices (fold and shelve; fold and leave; toss at the ground; just drop; toss in the air). Folding there is set fold poses, not loose cloth. Its W8 is real clothes. Build once and share
- [ ] Coming to rest by itself (proposed): loose cloth until it lies still, then he lays it flat and smooths it, which eases it into the first fold pose

The Dalmatian's explorer clothes (hat, shirt, vest). Steps 1 and 2 are in DONE.md. `tools/cloth-check.mjs` counts where cloth is inside him, in every pose. The user's order, 2026-12-30:
- [ ] The clothes don't fit the real dog's body yet, so its slider and poses (Real dog, Puppy sit) are left out of the example
- [ ] Step 3, cloth: take the table out of the restaurant's simulation (`experiments/restaurant/cloth-sim.js`) so it takes any net of points, then let the vest's hem and open fronts swing, and the open shirt. On all fours the open vest sticks out stiffly now: it should hang. Stiff canvas; the rest follows his body
- [ ] Step 4: dress, undress, drop, toss and fold (see above)

## 21. The Dalmatian's story: the ring in the temple
The user's story, 2026-12-26. Not started: talk it through with the user before building.
- [ ] The Dalmatian is an explorer. Deep in the jungle he looks for a lost, Mayan-styled temple, and a mysterious ring said to give great strength to whoever wields it
- [ ] On the way he meets a firefighting cat, and gets jumpscared because he thinks the cat is a monster. All 3 cats (Thin, Chonk and Medium sized) can fight fires
- [ ] In the end they both find the temple
- [ ] The dog touches the ring. What it really does is make the two of them conjoined
- [ ] The temple gives them trials, to prove they are worthy of this new form before they can leave. They can pull apart only once they have passed the trials

Open questions
- What are the trials?

## 22. Resting on each other
The user's idea, 2026-12-26. Not started: talk it through with the user before building.
- [ ] The conjoined pair rests, the backs of their heads leaning on each other
- [ ] In the "Sit, legs out" pose
- [ ] Both have their eyes shut and their mouths relaxed, a little open

Needs: eyes that shut, and a mouth that opens on the Medium sized cat (see section 14, faces).

## 23. Happy birthday
The user's idea, 2026-12-26. Not started: talk it through with the user before building.
- [ ] The other one wishes them a happy birthday, in a sitting, legs out pose

Open questions
- Who is the birthday wish for: the other head, or whoever is watching? The user will decide when we get there (2026-12-27)

## 24. The snow leopard throws a fireball
The user's idea, 2026-12-27, from a video still of her running on 4 that looked like she was "in the middle of a heavy game and about to throw a ball". For the [spirit paws page](https://liangforstudy.github.io/3D-Editor/spirit-paws-extras/). Not started: talk it through with the user before building.
- [ ] Throw, a new move: she winds up, leaning like in that still, and hurls a fireball from her hand
- [ ] It bursts where it lands (loved by the user)

Open questions
- Only from standing, or while running too?
- What do the blue ghost and gold glow looks throw?

## 25. The snow leopard separates into two cats
The user's idea, 2026-12-27. Not started: talk it through with the user before building.
- [ ] She can separate into two cats, and combine again
- [ ] From idle, from the slither, and from both runs
- [ ] The two are identical twins, one two-legged and one four-legged, each with her own spots and patterns (the user, 2026-12-27; corrected from "secretly the same cat")
- [ ] Synchronised cats: they blink together and turn their heads at the same moment (loved by the user, 2026-12-27)
- [ ] The magic hands go to the two-legged one, and the four paws to the four-legged one. The two-legged one also needs magic feet to run on (agreed, 2026-12-27)
- [ ] New body parts where they join: hips and legs for the two-legged one, a neck and head for the four-legged one

Both this and the throw are for later (the user, 2026-12-27).

Could share the pulling apart and squash and stretch from [merging characters](plans/merging-characters-notes.md).

## 26. The two dogs on two feet, drawn by hand
The user's idea, 2026-12-27, for the [Dog-Dog tests](https://liangforstudy.github.io/3D-Editor/experiments/). Looks matter more than realism here. Trained brains are kept for getting up after a ragdoll; [what we use for each animation](experiments/training/LOG.md#what-we-use-for-each-animation). Not started: the user said to write it down and not to start yet.

First, frantic kicking:
- [ ] The bottom legs are a hand-drawn pose, like the still tries (1 and 3) in the clip "On two feet"
- [ ] The upper legs kick frantically, and the lower legs seem to counterbalance them

Then, somersaults:
- [ ] He somersaults, switching from one dog's two feet to the other's, also by hand
- [ ] All four feet may touch the floor for a split second as he switches
- [ ] He lands on his feet: tumbling hurts and tears his skin in the long run

Claude's suggestions, not confirmed
- [ ] The paws stay pinned while they are on the floor, so they don't slide
- [ ] The counterbalance comes a moment after each kick: hips swing the other way, he leans, his knees dip
- [ ] Sliders for how frantic the kicks are and how hard he fights to stay up
- [ ] Draw half a somersault and turn it over for the other dog: the standing pose and three more (tipping over, both pairs down, pushing off)
- [ ] Speed from gravity (slow at the top, faster as he falls), and every turn a little different
- [ ] Real physics takes over when he is pushed, and now and then when he is young and clumsy, so he can still fall

Open questions
- Who draws the poses: the user in V2 (Save pose, Move joints), or Claude's stand-ins first?

A version with real physics stands on two feet already: about 2 small steps in 10 seconds instead of 42. It isn't on the site. Its training is stopped.

## 27. Idle and gaits on two feet
The user's idea, 2026-12-29, for the [getting-up page](https://liangforstudy.github.io/3D-Editor/experiments/getting-up/) ("On two feet" and "Up on one knee"). Written like the idle on four legs (experiments/getting-up/idle.js): drawn by code, blue's paws pinned to the floor, the legs follow (inverse kinematics). A push gives him back to the physics and his brains, as on four legs. Shares the frantic kicking in section 26.

The idle, the walk, the run, walking backwards, turning on the spot, wandering and the joystick are built (2026-12-29, see [done](DONE.md)). Still to do:

- [ ] On four legs a paw still slides now and then when he changes speed or swaps ends or is steered about wildly (about 0.2% of the time, 9 cm at worst). Steady walking, trotting and running have none
- [ ] Flipping backwards out of a run on four legs a paw can dip up to 8 cm into the floor for a moment, now and then
- [ ] A flip forwards while he trots on four legs slows him from 1.3 to about 0.9 m/s for a moment, a running one from 2.4 to about 1.8
- [ ] Hop on both feet
- [ ] A flick of the joystick the other way plays a quick turn, with a skid when he runs, like in Mixmo. Now he turns on the spot and sets off again
- [ ] How hard yellow kicks: a relationship meter will change it
- [ ] Fewer small hops on two feet: Flat paws hops a little more often than before, and paws still tip while the balance formula holds him ([what was tried](experiments/training/LOG.md#18-flat-paws-on-two-feet))

## 28. The getting-up page's new layout: what is left
Agreed 2026-12-29. The switch, the four tabs, Moves and Drop are built (see [done](DONE.md)). Replay and Settings keep the old controls: they are fine on the phone as they are (the user, 2026-12-29).

- [ ] Laptop: check the side panel with the user

## 29. More on the deer
Hair, ears and tail swing (DONE.md).
- [ ] The goo deer, an experiment of its own: she melts, the Dalmatian mops her up and gets her back out of a bucket (all built 2026-12-30), then: touch her, the cats. His side pocket (a pouch in his skin) is for another agent: [where it goes](experiments/goo-deer/README.md). [The plan](plans/goo-deer.md)

## Fixes
- [ ] iPhone check: two-finger zoom, long SnakeHook strokes, export share sheet
- [ ] Move can crease on big drag-back strokes
- [ ] SnakeHook dragged along a flat plane leaves dark specks
- [ ] Imports where two parts touch at a single point don't sculpt properly there
- [ ] Undo may lag on very large meshes
