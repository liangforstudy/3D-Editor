"""Step 4 and 5: practice and testing.

  python train.py 10                  practise for 10 minutes, from zero
  python train.py 10 brains/010.npz   go on from a saved brain
  python train.py test                test every saved brain on 100 fresh drops
"""
import sys, os, time, json, base64, glob
from concurrent.futures import ThreadPoolExecutor
from types import SimpleNamespace
import numpy as np, mujoco
from points import points, made_it

SENSE_UP = True          # can he feel which way is up?
MANY, LONG = 64, 300     # how many practise side by side, and how long a try lasts (50 is one second)
HIDDEN = (128, 64)       # the size of the brain
DT, REACH = 5, .6        # physics steps for each decision; how far an order can move a joint, as a part of its range

M = mujoco.MjModel.from_xml_path('body.xml')
NU = M.nu
JQ = np.array([M.jnt_qposadr[M.actuator_trnid[i, 0]] for i in range(NU)]); JV = np.array([M.jnt_dofadr[M.actuator_trnid[i, 0]] for i in range(NU)])
RANGE = np.array([M.jnt_range[M.actuator_trnid[i, 0]] for i in range(NU)])
SCALE = REACH * (RANGE[:, 1] - RANGE[:, 0]) / 2
rest = mujoco.MjData(M); mujoco.mj_forward(M, rest)
TALL, LOW = rest.xpos[1, 2], M.geom_size[1, 0]
HEAVY = M.body_mass.sum() * 9.81 / max(1, M.nsensordata)
pool = ThreadPoolExecutor(os.cpu_count())


class Herd:
    """Many copies of him, each with his own floor."""
    def __init__(s, n, seed):
        s.n, s.r, s.d = n, np.random.default_rng(seed), [mujoco.MjData(M) for _ in range(n)]
        s.order, s.soft, s.t = np.zeros((n, NU)), np.zeros((n, NU)), np.zeros(n, int)
        s.old = np.zeros((n, 2 * NU + M.nsensordata)); s.before = s.old.copy(); s.heaps = []

    def heap(s):
        """Drop him any way round, let him thrash, then go limp."""
        d, r = mujoco.MjData(M), s.r
        q = r.normal(size=4); d.qpos[3:7] = q / np.linalg.norm(q)
        d.qpos[JQ] = RANGE[:, 0] + (RANGE[:, 1] - RANGE[:, 0]) * r.uniform(.2, .8, NU); d.qpos[2] = TALL + .4
        a = r.normal(size=NU) * SCALE
        for k in range(75): d.ctrl[:] = np.clip(a * (.5 if k > 40 else 1), RANGE[:, 0], RANGE[:, 1]); mujoco.mj_step(M, d, DT)
        return d.qpos.copy(), d.qvel.copy()

    def drop(s, i, halfway=0.):
        d = s.d[i]; mujoco.mj_resetData(M, d)
        if s.r.random() < halfway:                          # somewhere on the way down from standing: he learns the easy end first
            d.qpos[JQ] += s.r.normal(size=NU) * .2; q = np.array([1, 0, 0, 0]) + s.r.normal(size=4) * .12; d.qpos[3:7] = q / np.linalg.norm(q); d.qpos[2] += .04
            a = np.clip(d.qpos[JQ] + s.r.normal(size=NU) * SCALE, RANGE[:, 0], RANGE[:, 1]); d.ctrl[:] = a; mujoco.mj_step(M, d, DT * int(s.r.random() ** 1.3 * 60))
        else:
            if len(s.heaps) < 400: s.heaps.append(s.heap()); q, v = s.heaps[-1]
            else: q, v = s.heaps[s.r.integers(len(s.heaps))]
            d.qpos[:], d.qvel[:] = q, v; d.qpos[:2] = 0
        mujoco.mj_forward(M, d); s.t[i] = 0
        s.order[i] = s.soft[i] = np.clip(d.qpos[JQ] / SCALE, -1.5, 1.5); s.old[i] = s.before[i] = s.body(i)

    def body(s, i):
        d = s.d[i]; return np.concatenate([d.qpos[JQ], .1 * d.qvel[JV], np.minimum(d.sensordata / HEAVY, 3)])

    def feel(s, again=False):
        """Everything the brain gets: joints and feet, now and a moment ago, his last orders, and which way is up."""
        if not again: s.before = s.old.copy()
        now = np.array([s.body(i) for i in range(s.n)]); up = np.array([np.concatenate([d.xmat[1, 6:9], .2 * d.qvel[3:6]]) for d in s.d]) if SENSE_UP else np.zeros((s.n, 6))
        out = np.clip(np.concatenate([now, s.before, s.order, up], 1), -5, 5).astype(np.float32); s.old = now; return out

    def step(s, a):
        a = np.clip(a, -1.5, 1.5); jerk = ((a - s.order) ** 2).sum(1); s.order = a; s.soft = .5 * s.soft + .5 * a
        def one(i): s.d[i].ctrl[:] = np.clip(s.soft[i] * SCALE, RANGE[:, 0], RANGE[:, 1]); mujoco.mj_step(M, s.d[i], DT)
        list(pool.map(lambda c: [one(i) for i in c], np.array_split(range(s.n), os.cpu_count()))); s.t += 1
        q = np.array([d.qpos for d in s.d]); v = np.array([d.qvel[:2] for d in s.d]); R = np.array([d.xmat[1] for d in s.d]); touch = np.array([d.sensordata for d in s.d])
        z = np.array([d.xpos[1, 2] for d in s.d])
        see = SimpleNamespace(height=(z - LOW) / (TALL - LOW), upright=R @ np.array(rest.xmat[1] * [0, 0, 0, 0, 0, 0, 1, 1, 1]), feet=(touch > .1 * HEAVY).mean(1) if M.nsensordata else np.zeros(s.n), pose=(q[:, JQ] ** 2).sum(1), jerk=jerk, speed=np.hypot(*v.T))
        return see, ~np.isfinite(q).all(1)


class Net:
    def __init__(s, sizes, r, last=1.):
        s.w = [r.normal(size=(a, b)).astype(np.float32) * (last if k == len(sizes) - 2 else 1) / np.sqrt(a) for k, (a, b) in enumerate(zip(sizes, sizes[1:]))]; s.b = [np.zeros(b, np.float32) for b in sizes[1:]]; s.m = None; s.k = 0
    def __call__(s, x):
        s.a = [x]
        for k, (w, b) in enumerate(zip(s.w, s.b)): x = x @ w + b; x = np.tanh(x) if k < len(s.w) - 1 else x; s.a.append(x)
        return x
    def back(s, g):
        G = []
        for k in range(len(s.w) - 1, -1, -1):
            if k < len(s.w) - 1: g = g * (1 - s.a[k + 1] ** 2)
            G += [g.sum(0), s.a[k].T @ g]; g = g @ s.w[k].T
        return G[::-1]
    def learn(s, G, lr, extra=()):
        P = [p for wb in zip(s.w, s.b) for p in wb] + list(extra)
        if s.m is None: s.m = [np.zeros_like(p) for p in P]; s.v = [np.zeros_like(p) for p in P]
        s.k += 1; big = np.sqrt(sum((g ** 2).sum() for g in G)); c = min(1, .5 / (big + 1e-9))
        for p, g, m, v in zip(P, G, s.m, s.v): g = g * c; m += .1 * (g - m); v += .001 * (g * g - v); p -= lr * m / (1 - .9 ** s.k) / (np.sqrt(v / (1 - .999 ** s.k)) + 1e-6)


def save(pi, ls, name, minutes):
    os.makedirs('brains', exist_ok=True); np.savez(f'brains/{name}.npz', *pi.w, *pi.b, ls)
    # the same brain for the page, packed as text
    txt = lambda x: base64.b64encode(np.asarray(x, '<f4').tobytes()).decode()
    p = 'brains/page.json'; J = json.load(open(p)) if os.path.exists(p) and name != '000' else {'copies': []}
    J.update(sense_up=SENSE_UP, scale=SCALE.tolist(), heavy=HEAVY, steps=DT); J['copies'].append({'name': 'First try' if name == '000' else f'{minutes:.0f} min', 'w': [txt(w.T) for w in pi.w], 'b': [txt(b) for b in pi.b]}); json.dump(J, open(p, 'w'))

def load(pi, file):
    z = np.load(file); a = [z[k] for k in z.files]; n = len(pi.w)
    if [x.shape for x in a[:n]] != [w.shape for w in pi.w]: sys.exit('That brain was made for another body. Start from zero.')
    pi.w, pi.b = a[:n], a[n:2 * n]; return a[-1]

def test(pi, n=100, seed=9):
    h = Herd(n, seed); held = np.zeros(n, int)
    for i in range(n): h.drop(i)
    for _ in range(LONG): see, bad = h.step(pi(h.feel())); held = np.where(made_it(see) & ~bad, held + 1, 0)
    return (held >= 50).mean() * 100


def practise(minutes, start=None):
    r = np.random.default_rng(1); h = Herd(MANY, 2)
    for i in range(MANY): h.drop(i, .5); h.t[i] = r.integers(LONG)
    x = h.feel(); pi, vf = Net((x.shape[1], *HIDDEN, NU), r, .01), Net((x.shape[1], *HIDDEN, 1), r); ls = np.full(NU, -.5, np.float32)
    if start: ls = load(pi, start)
    T, t0, spent, nxt, n0, lr, count = 64, time.time(), 0, 0, 0, 3e-4, 0
    if start: n0 = int(os.path.basename(start)[:3])
    while True:
        if spent >= nxt * 60 and not (start and nxt == 0):
            save(pi, ls, f'{n0 + nxt:03d}', n0 + nxt); print(f'{n0 + nxt:3d} min  {count / 1e6:5.2f} million decisions  makes it {test(pi):3.0f}%', flush=True); nxt += 1
        elif nxt == 0: nxt = 1
        if spent >= minutes * 60: break
        t1 = time.time(); X, A, LP, V, R, D = [], [], [], [], [], []
        for _ in range(T):
            mu = pi(x); n = r.normal(size=mu.shape).astype(np.float32); a = mu + np.exp(ls) * n; X.append(x); A.append(a); LP.append((-.5 * n * n - ls).sum(1)); V.append(vf(x)[:, 0])
            see, bad = h.step(a); rew = .1 * np.nan_to_num(points(see)); end = bad | (h.t >= LONG)
            x = h.feel()
            if end.any():
                late = vf(x)[:, 0]; rew = np.where(end & ~bad, rew + .99 * late, rew)        # time is up, but he would have gone on
                for i in np.flatnonzero(end): h.drop(i, .5)
                x = h.feel(again=True)
            R.append(rew); D.append(end)
        V.append(vf(x)[:, 0]); g, adv = 0, [0] * T
        for k in range(T - 1, -1, -1): live = 1 - D[k]; g = R[k] + .99 * V[k + 1] * live - V[k] + .99 * .95 * live * g; adv[k] = g
        X, A, LP, adv = np.concatenate(X), np.concatenate(A), np.concatenate(LP), np.concatenate(adv).astype(np.float32); ret = adv + np.concatenate(V[:-1]); adv = (adv - adv.mean()) / (adv.std() + 1e-6); count += len(X)
        for ep in range(5):
            kl = []
            for ix in np.array_split(r.permutation(len(X)), 8):
                mu = pi(X[ix]); sd = np.exp(ls); n = (A[ix] - mu) / sd; lp = (-.5 * n * n - ls).sum(1); ratio = np.exp(np.clip(lp - LP[ix], -5, 5)); ad = adv[ix]; kl.append((LP[ix] - lp).mean())
                q = np.where(((ad > 0) & (ratio > 1.2)) | ((ad < 0) & (ratio < .8)), 0, -ad * ratio)[:, None] / len(ix)
                pi.learn(pi.back((q * n / sd).astype(np.float32)) + [((q * (n * n - 1)).sum(0) - .003).astype(np.float32)], lr, [ls])
                e = (vf(X[ix])[:, 0] - ret[ix])[:, None] / len(ix); vf.learn(vf.back(e.astype(np.float32)), 1e-3)
            if np.mean(kl) > .025: lr = max(5e-5, lr * .75); break
            if np.mean(kl) < .008: lr = min(6e-4, lr * 1.1)
        spent += time.time() - t1


if __name__ == '__main__':
    a = sys.argv[1:]
    if not a: sys.exit(__doc__)
    if a[0] == 'test':
        h = Herd(1, 0); h.drop(0, 1.); n = h.feel().shape[1]
        for f in sorted(glob.glob('brains/*.npz')): pi = Net((n, *HIDDEN, NU), np.random.default_rng(0)); load(pi, f); print(f, f'makes it {test(pi, 100, 31):.0f}%', flush=True)
    else: practise(float(a[0]), a[1] if len(a) > 1 else None)
