"""Step 2: turns creature.json into body.xml, the physics body.   python make_body.py [creature.json]"""
import json, sys
import numpy as np, mujoco

FILE = sys.argv[1] if len(sys.argv) > 1 else 'creature.json'
C = json.load(open(FILE))
f = lambda v: ' '.join(f'{x:.4f}' for x in v)

# "mirror": true makes a left bone (as written) and a right one (sideways flipped).
bones = {}
for b in C['bones']:
    for side in (('left ', 'right ') if b.get('mirror') else ('',)):
        flip = np.array([1, -1, 1]) if side == 'right ' else np.ones(3)
        parent = b.get('parent')
        if parent and side + parent in bones: parent = side + parent
        name = side + b['name']
        if name in bones: sys.exit(f'Two bones are called "{name}". Give each its own name.')
        if parent and parent not in bones: sys.exit(f'"{name}" hangs on "{parent}", which isn\'t in the list above it.')
        bones[name] = dict(b, name=name, parent=parent, a=np.array(b['from']) * flip, b=np.array(b['to']) * flip, right=side == 'right ')
roots = [b for b in bones.values() if not b['parent']]
if len(roots) != 1: sys.exit(f'Exactly one bone must have no parent (the body). Found {len(roots)}.')

muscles, feet = [], []
AXIS = {'x': (1, 0, 0), 'y': (0, 1, 0), 'z': (0, 0, 1)}
def body(b, origin):
    x = f'<body name="{b["name"]}" pos="{f(b["a"] - origin)}">'
    if not b['parent']: x += '<freejoint/>'
    for i, j in enumerate(b.get('joints', [])):
        n, ax, s = f'{b["name"]} {i}', np.array(AXIS[j['turns']], float), j['strength']
        if b['right'] and j['turns'] != 'y': ax = -ax                       # so left and right move the same way
        # a limp bone only has a soft spring, the brain can't move it
        x += f'<joint name="{n}" axis="{f(ax)}" range="{j["min"]} {j["max"]}" damping="{s * .1}" armature=".01"' + (f' stiffness="{s}"' if b.get('limp') else '') + '/>'
        if not b.get('limp'): muscles.append(f'<position name="{n}" joint="{n}" kp="{s * 2}" forcerange="{-s} {s}"/>')
    x += f'<geom type="capsule" size="{b["thick"]}" fromto="0 0 0 {f(b["b"] - b["a"])}"/>'
    if b.get('foot'):                                                       # a foot feels how hard it is pressed
        x += f'<site name="{b["name"]}" type="sphere" size="{b["thick"] * 1.6}" pos="{f(b["b"] - b["a"])}"/>'
        feet.append(f'<touch name="{b["name"]}" site="{b["name"]}"/>')
    return x + ''.join(body(c, b['a']) for c in bones.values() if c['parent'] == b['name']) + '</body>'

inside = body(roots[0], np.zeros(3))
# bones that share a joint may overlap there, and so may any two that already touch at rest
xml = lambda skip, density=1000: f'''<mujoco><compiler angle="degree"/><option timestep=".004" integrator="implicitfast"/>
<default><geom density="{density:.1f}" friction="{C.get('grip', 1)} .02 .001"/></default>
<worldbody><geom name="floor" type="plane" size="50 50 1"/>{inside}</worldbody>
<contact>{skip}</contact><actuator>{''.join(muscles)}</actuator><sensor>{''.join(feet)}</sensor></mujoco>'''
m = mujoco.MjModel.from_xml_string(xml('')); d = mujoco.MjData(m); mujoco.mj_forward(m, d)
touching = {tuple(sorted((m.geom_bodyid[c.geom1], m.geom_bodyid[c.geom2]))) for c in d.contact}
text = xml(''.join(f'<exclude body1="{m.body(a).name}" body2="{m.body(b).name}"/>' for a, b in touching if a), 1000 * C['weight'] / m.body_mass.sum())
open('body.xml', 'w').write(text)

m = mujoco.MjModel.from_xml_string(text); d = mujoco.MjData(m); mujoco.mj_forward(m, d)
low = min(d.site_xpos[i][2] - m.site_size[i][0] / 1.6 for i in range(m.nsite)) if m.nsite else 0
print(f'body.xml: {len(bones)} bones, {m.nu} joints the brain can move, {len(feet)} feet, {C["weight"]} kg')
if not feet: print('No bone has "foot": true, so he will feel no floor. Mark at least one.')
if abs(low) > .03: print(f'His lowest foot is {low:.2f} m above the floor. Move him so that it is about 0.')
