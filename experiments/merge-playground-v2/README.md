# Merge playground, version 2

https://liangforstudy.github.io/3D-Editor/experiments/merge-playground-v2/

Plays like [version 1](../merge-playground/README.md), whose README explains everything on the page. What is underneath was written anew. Different from version 1:

- **Merged characters stay merged in the drawer.** They can be put in, moved about, found again after closing the page, and taken out as one. To take them apart use the button for that, or the round button, which puts everybody back.
- **The drawer always has one loose one of each** when it is opened, also of whoever is out in the room or merged. 24 at most are out or merged.
- **The round button asks first** if creations would be taken apart.
- **Your creations as a file:** the button below it saves all merged characters as JSON, and opens such a file again, into the drawer.
- **Nose to nose:** two on all fours who face each other become one body with legs at both ends.
- **A tap on a turntable** picks whoever stands on it.
- **Heads:** with somebody on top of others, the head buttons are for him.
- **Long turntables** for taurs, trains and whoever is on all fours.
- **The all fours button works for a taur or a train:** the one in front goes down as well, and up again when it is pressed once more.
- **Trains of up to twelve**, and merged ones can join a train.
- **Curled up:** with a whole train of three or more on all fours, a button rolls it up like a sleeping snake. Every pose has a number; type it in to get the same one back. The ice cream button next to it winds the train up in layers, in two ways (from four and from six characters).
- **In the drawer** taurs and trains lie along it, or stay curled up if they were.
- **The ? button** explains what dragging a body, head, legs or turntable does, and how to move the view.
- **Buttons keep their places:** one that can't be used right now is pale instead of gone.
- Somebody who hangs in the air drops first when a third one is pushed in. The lower one of a stack can be pulled out by his legs.

Add `?test` or `/test` for a one-minute test of how fast your device draws it, with a result to copy. Add `?debug` or `/debug`, `?fps` or `/fps` as on version 1. It uses the characters in `../merge-playground/models/`, so that folder has to stay.

Made on the branch `merging-characters`, `tools/catdog/playground/`; notes in `tools/catdog/README.md`, "The Merge playground, version 2". Don't edit `index.html` here: change the source, run `node tools/catdog/playground/page.mjs`, and copy `out/playground-v2/`.
