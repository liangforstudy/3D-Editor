"""Step 3: what earns points. This is the file to play with.

Every value holds one number for each of the creatures practising side by side.
  s.height   how high the body bone is: 0 lying on the floor, 1 as high as in creature.json
  s.upright  which way up the body bone is: 1 as in creature.json, 0 on its side, -1 upside down
  s.feet     how many of the feet are on the floor: 0 none, 1 all
  s.pose     how far the joints are from creature.json (0 is exactly the same)
  s.jerk     how suddenly the orders to the joints change
  s.speed    how fast the body moves over the floor, metres a second
"""
import numpy as np

def points(s):
    turned = (s.upright + 1) / 2                         # some points just for rolling the right way up
    up = np.clip(s.height, 0, 1) * turned
    return .4 * turned + up + .5 * up * s.feet + .5 * up * np.exp(-s.pose) - .02 * s.jerk - .1 * up * np.minimum(s.speed, 2)

def made_it(s):
    """When does a try count? He has to keep this up for the last second."""
    return (s.height > .8) & (s.upright > .8) & (s.feet > .7)
