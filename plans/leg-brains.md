# PLAN: leg brains, a physics simulation for the reverse catdog (lower pair)

Status, 2026-12-26: **the test page (step 1) is built, waiting for the verdict**: a Claude artifact called "Leg brains test". Code, training and brains: branch `leg-brains`, folder `tools/leg-brains/` (its README explains the files). Nothing on `main` or the live site. Not tried on an iPhone.

## New direction, from the user's story, 2026-12-26 (after trying the test page). Replaces the older behaviour ideas below where they differ. TALK FIRST: nothing is to be trained or built until the user says go.
**The user said:**
- Standing, he tiptoes and steps too often. When he balances he wants to stay upright, so it should show effort: **wide strides; smaller strides when he isn't cooperating.**
- **No magic floating to get up or change pose.** The weight of the other half gets him up, with his own effort. The "hand" can be the other one's leg when they cooperate, another body part, or momentum if they get lucky. **"Each body is its own counterweight to the other."**
- **At 100% he chooses, maybe from a choice tree, maybe at random:** wants to stand up / agrees to stay still and help the other stand; wants to walk his way / agrees to go with him; wants to sit / agrees to let the other sit on his legs; wants to rest on the other's legs; either wags his own tail; and more, like somersaults.
- They take turns asking, so neither is always the boss.
- **The less they cooperate, the less willing they are to cooperate.** They are in shock at their new self, want to get used to it, and work out what works.
- **It will be part of a web browser video game.** Then, 10:56: no player for now, "just a sim to see what the technology can offer currently", maybe just a fun sim to play around with, not video game ready yet.
- **Save copies of the brain along the way: "Yes! That's the idea".**
- **A dial where both pairs of legs never give up** (the user wrote "dile"; Claude reads it as a dial).
- The story: twin dogs merge themselves and find themselves in this situation.

**Claude's proposal (not all confirmed):**
- Every want is a pair: the one who asks and the one who helps. The tree offers only what is possible from where he is; the pick is random but weighted by tiredness, mood and what he just did. Choosing is plain rules; each move needs training for both roles.
- 100%: always agrees. Halfway: sometimes no, or gives up partway. 0%: nobody asks, each does his own want at the same time.
- Closeness becomes trust that changes by itself. It needs a way back up, or they get stuck at 0: lucky accidents and small wins.
- Two separate things grow: trust (willing) and practice (able). Brains saved early in training could be the clumsy beginners. Untested.
- Training order: getting up at 100%, then at lower closeness, balancing with wide strides, sitting and resting on legs, walking, somersaults. After each: a strip of 11 frames for the user's verdict.
- Keep the full-size paws: the physics paws touched the floor over 7 cm, the model's are 19 cm. Tried in Claude's workspace only (`train4`, stopped at the user's request); that training rewarded standing still, which is not what the user wants.

- Dials for the sim: Trust, Never give up, and How long they've been merged (moves through the saved copies, from clumsy to used to it).

**Approved by the user, 2026-12-26 11:06 ("Go"):** all of the proposal above, after Claude explained it in 11 points. One training step at a time, with the user's verdict after each.

**Step 1, getting up at 100%: done, waiting for the verdict (strips sent 2026-12-26).** Page not changed yet.
- Both dogs learned together from real heaps, still blind. Nothing lifts them. From 200 fresh heaps, with the wriggling he does while learning: first try 0%, 4 minutes 0.5%, 4.5 minutes 45.5%, 15 minutes 98% (up in 0.9 s).
- He found the "hand" by himself: blue in a wide stride, one yellow leg planted, the other stretched out as the counterweight. He then stays like that, leaning on the yellow leg.
- **The user: "Make sure the backbone doesn't bend too sharply" (11:23).** The back now bends over four joints, at most about 29 degrees each, 100 in all. It was about 160 at one point.
- Changed in the body: full-size paws; tails too soft to hold him up (he was propping himself on them); he feels what his hips, belly, thighs and shins lie on, by touch only, not which way is up.
- Copies saved from the first try. The clumsy stage is short (minutes 2 to 5), so it needs a copy every 10 seconds.
- Code and copies: `tools/leg-brains/getup/` on the branch `leg-brains`.

**Open:** the user's verdict on step 1; should the yellow leg stay down or lift once he is up; is it too fast.

## Test page as built, 2026-12-26
- His real skin on a physics body. Two dogs, called blue (starts at the bottom) and yellow. Scenes: Standing, Chaos, Overjoyed, Worn out, All fours, Sit and rest, Rest legs down, Tumble. Sliders: mood per leg, how close, patience, how fast legs tire, speed. Tap him to push him. iPhone haptic trick on the buttons (asked for by the user).
- **Two resting poses.** "Sit and rest": feet standing on feet (within 2 cm in the test). **"Rest, legs down": the user liked it in a working picture and asked for it as an alternative, "where the legs miss the other legs and rests on the floor instead".** He picks one of the two when he tires on All fours.
- Standing: a new brain trained 25 minutes more, with wagging tails, kicks, weaker legs and pushes. 200 fresh tries of 10 seconds: gentle 98% (was 88.5%), medium 56.5% (was 25.5%), wildest 13% (was 1%). On the page, all in: Standing lasts about 22 s before he tires or falls, Chaos about 5 s.
- Very happy: the hips swing with the tail, which makes him fall sooner (after about 11 s in Overjoyed).
- Tumbling is **not** a trained blind brain: that didn't learn. It is a rhythm tied to how far he has turned, found by trial and error (first 24 turns in 6 seconds, then calmed down). Up to about 4 turns, until he is tired. It works for either dog. Falls that don't go forwards end in a heap.
- **He can't get up, or change into a friendly pose, by himself yet:** an unseen hand lifts him. The page says so for getting up.
- Friendly poses are fixed muscle targets, no brain. They held 15 seconds in 54 of 60 tries.
- Simplified: no growing spots, moods and closeness between legs of one dog left out, no cat.
- Files ending .bin don't load in the artifact viewer, so data is packed as text in .json.

## Next
See "New direction" above. The cat and the upper pair come later (see Order).

## What the user said (2026-12-26)
- A simulation solver with bot AI for the legs of the lower pair. The AI must work offline.
- Standing is one of the concept art poses he can take: **0% cooperation**.
- Sit and flop: the bottom legs give way because of **low stamina**. In the simulation the bottom legs don't have to match the reference pose. The user imagines them tumbling forwards again and again, from the weight and speed of the legs above.
- All fours, and Sit and rest: both **100% cooperation**.
- **A slider for each leg, its mood**: how much it waves when it has been off the ground for a while and can't find it (that time has its own slider), and how willing it is to cooperate.
- The legs have different relationships to each other. Cooperation is worked out from how close they are.

## The user's answers (2026-12-26, second message)
- **Low mood kicks**, not limp: it makes the scene more chaotic.
- **The bottom pair of legs shares one brain: the dog whose head is elsewhere.** He can only feel and move them. He can't see where they are unless he is physically there. Same for the cat later ("the cat dog slider idea"). The user wants to discuss this point most.
- **The tumbling ends** as Claude proposed: when the twins get close enough to cooperate he settles into Sit and rest; if all the legs run out of stamina first, he ends in a heap.
- Idea ("maybe"): legs get stronger near 100% cooperation / stamina.

## The user's answers (2026-12-26, third message)
- **Mood stays one slider per leg.** A grumpy leg doesn't fully obey its owner: "good idea, it helps to make it realistic".
- **Cat and dog slider halfway: the cat moves one leg and the dog the other.** "Both sides can be a dog or a cat whenever they want."
- **The two talk to each other through their joined upper halves: yes, but later**, "when it comes" (Claude reads that as: once the upper pair exists).
- Background for whose legs are whose: [the reverse catdog plan](reverse-catdog.md). Each dog stays one whole dog; his legs only come out somewhere else, through the invisible portal.

## Claude's proposal (not confirmed)
- **Every leg has an owner** (a dog or a cat, elsewhere). Legs with the same owner share everything they feel, so they act as one brain. Legs with different owners share only as much as closeness allows. Technically: one small trained network, run once per leg, with a "what the other legs feel" input that is full for the same owner and scaled by closeness for the others. So 2 dogs = 2 minds; both twins halfway between cat and dog = 4 minds.
- Each twin gets his own dog-to-cat slider. Halfway, closeness between cat and dog also decides whether that pair of legs can stand at all.
- While a leg changes owner it goes numb for a moment.
- Train on both leg shapes and the shapes in between.
- "Whenever they want": sliders first, a switch where they choose by themselves later (like Wander).
- Physics body with muscles + the small trained brain above (reinforcement learning). It needs a short memory, because the owner is blind. Moods, closeness and stamina are plain rules, not AI.
- What he feels: how bent each joint is, pressure under the paws, how hard the muscles work, tiredness, and the other dog's weight tugging at the waist. What he doesn't know: where the floor is, which way is up (his balance sense is in his head, elsewhere), and whether his paw touches floor or the other dog.
- When his upper half is close enough to see: he also knows which way is up and where the floor and paws are.
- Closeness: one slider between the two twins, plus one inside a pair when a cat and a dog share it. It sets how much of what one owner feels reaches the other. At 0 he only feels the tug at the waist.
- Strength: stamina sets it. Full until about 30%, then shaking, then giving way. Cooperation only adds a bonus from about 80%, so a leg at 0% can still kick and stand.
- Kicking burns stamina faster than waving.
- Risk: with no sense of up at all he may never learn harder moves. Fallback: a faint sense of it at the waist. (Standing worked without it, see the first training test.)
- Stamina drains while a leg carries weight and comes back in the air.
- Tumbling: the flopping legs land and become the bottom, the tired ones go up and over and rest. Like a slinky.
- Engine: MuJoCo (Google DeepMind, Apache-2.0), because the same engine can train the brain and run in the browser. Rapier is the fallback.
- Own test page first, not the live app.

## Measured, 2026-12-26 (rough body: his real joint positions, guessed thickness, 70 kg, PC-class processor, not an iPhone)
- With stiff muscles and no brain he always fell, within 0.6 to 2.3 seconds (24 runs).
- Standing straight, his weight is about 1.5 cm from the back edge of his feet and 14 cm from the toes. So he tips backwards easily.
- With the top legs flopped 90 to 120 degrees forwards, the weight reaches the tips of his toes.
- Most falls stopped after about a quarter turn; 2 of 24 went past 250 degrees. So repeated tumbling needs the legs to push.
- MuJoCo 4.2.0 in Node: 0.1 ms a step, about 25 ms of work per second of simulation. Download about 1.8 MB compressed (Rapier 0.21.0: about 1.2 MB).
- An example brain with 8,584 numbers (34 KB): under 0.02 ms per leg per decision.

## First training test, 2026-12-26 (the user's idea: Claude trains and tunes in its workspace, or the user posts results to tune)
- Task: the bottom dog stands while the top dog's legs wave at random (0% cooperation). Full stamina, no moods, kicks or tumbling. Simplified body: 20 muscles, 50 kg (an earlier version of this note said 70), tails loose with no muscles.
- 200 fresh tries of 10 seconds each: no brain, 1.6 s on average, 0% made it. **Feels his legs only: 9.6 s, 93.5% made it**, after about 19 minutes of training (6.2 million decisions, about 34 hours of practice). Also knows which way is up: 9.9 s, 99%, after 9 minutes.
- So he can learn to stand without a sense of up; the fallback isn't needed for standing.
- He stays up by stepping all the time, and wanders and turns (2.8 m in the blind try that was drawn).
- How: PPO written in C against MuJoCo 4.2.0, one processor core per version, about 5,500 decisions a second. The brain sees 40 numbers at 4 moments (now, 0.04, 0.1 and 0.2 s ago); the critic also sees the truth while training. Brain file 89 KB.
- Tuning notes: the blind one goes up and down between checks (48% to 95%), so keep the best one and test it on fresh tries.
- The code (`mk.py`, `t2.c`, `draw.py`) and brains of this first test were only in Claude's workspace when this was written.

## Tails (the user's idea, 2026-12-26)
- **The user:** tail wags as a sign of the mood, like a real Dalmatian: happy, excited or working a lot = wags faster.
- Claude's proposal (not confirmed): the tail is the face of this half, because the heads are elsewhere. Each twin's tail shows its owner's mood, the average of his two legs' moods, so no extra slider. **Speed = excitement and effort; shape = which feeling:** happy is loose and wide with the hips swinging along, grumpy is high and stiff with small quick wags, scared (falling, or no floor to be found) is tucked, tired is slow and drooping. Happy wags lean to his right, unhappy ones to his left (from studies on real dogs).
- The wag runs by rules, not by the brain; the brain feels it and learns to balance with it.
- The cat, later: a fast, lashing tail usually means annoyed, so the same movement means the opposite.
- Measured with the blind brain, which never trained with a wagging tail, 200 tries each: no wag 94% still standing at 10 seconds; 1 to 2 wags a second 93%; 4 a second 84.5%; 5 a second 82%; 5 a second and wider 78.5%. A tail weighs about 0.9 kg of 50. So wagging hard makes him fall more, until he trains with it.

## Order (Claude's proposal, waiting for the user's go)
1. Test page: his physics body, two dogs, all the sliders, simple rules, no trained brain. Check weight, kicking, tumbling and iPhone speed.
2. Train the brain for the dog's legs.
3. The cat: his lower half as a model (not built yet), then the dog-to-cat slider for each twin, then training on both.
4. With the upper pair: seeing the legs when close enough, and talking.
