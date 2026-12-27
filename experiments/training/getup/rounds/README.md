# Less sliding, with and without more grip

The story is in section 11 of [LOG.md](../../LOG.md). Play both in `../../../getting-up/` (**Round A**, **Round B**).

- `g.c`: the training. `PADS=1.5 FUR=1.2 SC=.3 ./g 1500 4 b start.bin` is round B; round A has `PADS=1 FUR=1`. `SC` is how strict the rules are at the start.
- `start.bin`: the Four legs brain, with three empty inputs added for feeling which way is up (389 inputs).
- `a-best.bin`, `b-best.bin`, `copies/`: the brains. `practice-a.txt`, `practice-b.txt`: the scores.
- `slide.py` measures the sliding. Paths point at the workspace it was made in.
- `crab/`: gets up belly up.
