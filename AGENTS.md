# Rules for every agent

Several sessions work on this repo at the same time, and `main` is the live site.

## Always check upstream before pushing
Every time, on every branch, right before the push, even if you checked when you started:

1. `git fetch origin`
2. See what others pushed: `git log --oneline HEAD..origin/main` (or the branch you push to). Look at the files they changed, not only the titles.
3. If there is anything new, rebase onto it: `git pull --rebase origin main`. In a shallow clone run `git fetch --unshallow origin` first.
4. Sort out conflicts by keeping both sides' work. If they can't both stay, ask the user.
5. If others changed the same feature, test theirs and yours together again.
6. Push. If it is rejected, start again from 1. Never force-push `main`.
7. Look at `git diff <their last commit> origin/main`: nothing of theirs may be missing.

## Built pages: a rebase doesn't protect them
Some folders on `main` are built from another branch and copied in, like `cat-dog/` from `merging-characters`. Copying an old build over them silently deletes what others added, and git shows no conflict. It happened on 2026-12-29. So, before copying:

1. Fetch and rebase the **source branch** as well.
2. Build again **after** the rebase. Never copy a build made before it.
3. Check that the live copy is what the source branch gave before your change. If it isn't, someone changed it: stop and find out.
4. Push the source branch too, or the next build loses your work.

If you overwrite someone's work anyway: put theirs back first, then combine the two, and tell the user.
