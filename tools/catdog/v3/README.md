# Merge playground v3: the shared body and the third leg

https://liangforstudy.github.io/3D-Editor/experiments/merge-playground-v3/ . v2 with four things added; v2 and its address stay as they are. Plan: `plans/one-skin.md` on `main`.

- `shared.js` **the shared body** (the user, 2027-01-02: "Meet halfway"). When the page loads each character gets a map of his trunk: how far round and how high up, and how far out his skin is there. So no files for pairs. Two who merge go halfway to each other close to the line (20 cm), after the bones, with the bones of both; the outer sides stay their own. `WITH`: who has it (Thin cat and Dalmatian). Only for pairs who stand or are upside down; on all fours it fades out.
- `legs.js` **the third leg** (the user, 2027-01-02), as on the cat and dog page: the inner legs meet and stand as one, swing out behind as a third tail without the paw, which shrinks and sinks in. Backwards when pulled apart. `PACE`: seconds for all of it. For any two single characters side by side who stand.
- `look.js` the fur off, a colour for each body part, plain clay.
- `switches.js`, `switches.html`, `style.css` the Look panel. Remembered on the device under names of its own.
- `../playground/engine.js` has hooks for these (`shared`, `look`). Without them it is v2 as before: same pictures, same checks.

```
node tools/catdog/v3/page.mjs                              # -> out/playground-v3/: copy to experiments/merge-playground-v3/ on main
node tools/catdog/v3/look.mjs out.jpg "over=0,body=1;..."  # pictures; its first lines say how
PLAYGROUND=playground-v3 node tools/catdog/playground/check.mjs merge above   # v2's checks on v3, play.mjs too. In `seen`, "starts without words" fails on purpose: v3 has the Look button
```

Known: the Medium cat keeps his own body (his edge is ragged at the waist); three in a row, taurs and all fours too. Revealing one side still leaves slivers of the other's head and arm. Seen with the fur off: the Thin cat's skin is jagged at the shoulders and torn between the legs, and the Dalmatian has a tiny hole between the shoulder blades (both in v2 as well).
