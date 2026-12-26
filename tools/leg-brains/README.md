# Leg brains

Training for the Reverse catdog's legs: a physics body, and small brains that learn to move it. The plan and the results are in the project note "PLAN - leg brains (reverse catdog)".

- `body.py` makes the physics body (`body.xml`) from `examples/reverse-catdog.json`: real joint positions, guessed thickness.
- `train.c` trains a brain (PPO, one processor core) with MuJoCo 4.2.0.
- `brains/` holds the results. Each is a list of numbers (float32): for each of 3 layers the weights, then the offsets. 160 inputs, 96, 64, 10 outputs. "knows-up" has 166 inputs.
- `draw.py` draws strips of 11 frames.

MuJoCo is Google DeepMind's, Apache-2.0.
