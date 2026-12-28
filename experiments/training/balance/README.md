# The balance formula, and the knee getup

**The formula** (LQR) works out how he sways and what his own muscles must do about it, 50 times a second. It is calculated, not learned. Nothing outside holds him.

- `stances.py`: standing on two feet, at full strength. Written in the chat "Robot dog idle transition". Run again here, it finds 18 stances he can hold for 6 seconds (`stances.bin`).
- `hold.py`: the same idea for any pose, with both dogs' muscles at half strength. `python3 hold.py poses.q` says which poses he can hold, and how he copes when pushed, with and without the formula.
- `knee-starters.json`: three kneeling poses he can hold, and how he stands in Calmer. In Dog-Dog test V2: **Animations**, **Open 3D file**.
- `m.xml`: his body, the same as in Round A, Slow and Calmer.

**First test, 126 random kneeling poses:** 20 hold by themselves, 19 of them really on one knee. After a hard push (1 m/s) 66% are still kneeling, with the formula 91%.

![Three kneeling poses and his standing pose, each from three sides](../pictures/knee-starters.jpg)

## Brief: the hand-made poses for the knee getup

**Not needed any more:** the knee getup works since 28 December 2026, with a guide drawn by a script. See [../knee/](../knee/README.md).

The plan: his brain gets him onto one knee, hand-made poses take him up, his brain keeps him standing. The poses are targets for his muscles, so he still carries his own weight and can still fall.

**Make four poses:**

1. **On one knee.** One pair is already up on two flat paws. In the other pair, one knee is on the floor and the other paw is planted flat, close under his hips, ready to push.
2. **Leaning forward** over that planted paw. The knee is still down, with less weight on it.
3. **Halfway up.** The knee has just left the floor. Three paws flat.
4. **Standing**, as close as possible to "Standing (Calmer)", because the brain takes over there.

**Rules**

- Use the body `m.xml` and stay inside its joint limits.
- Yellow kneels, on his left knee. The code mirrors it for the other knee and the other dog.
- Every paw that carries weight is flat, and stays in the same spot from pose to pose. A paw that has to move is lifted: say so in the note.
- The back stays smooth: no joint in it sharper than about 29 degrees.
- A knee on the floor: the middle of the `shin` body sits about 8.2 cm up. Hips: about 0.45 m for the pair that is up, 0.6 m for both when standing.
- His weight stays over whatever is on the floor. Check each pose with `hold.py`: 1 and 4 must hold. 2 and 3 may tip a little, he passes through them.

**Hand over** the same format as `knee-starters.json` (it can be opened in the page to look at). `row` is 43 body numbers in the order of `m.xml`, 8 for how the tails stand on the hips, and 7 labels (copy those from the starters). Put how long each step should take in `say`, for example "0.4 s from pose 1". Name the file `knee-poses.json`, in this folder.
