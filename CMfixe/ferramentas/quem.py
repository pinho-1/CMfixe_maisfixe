# que casas do jogo ficam à vista num ponto do Street View: quem.py "x,z,rumo[,pitch];..."  (imagem 1024x683, fov vertical 90)
import json, sys, math
T = json.load(open('/home/user/game/data/town.json')); N = T['names']; vis = T['vis']
def P(b): c = b[4]; return [(c[2*k] / 10, c[2*k+1] / 10) for k in range(len(c) // 2)]
R = [P(b) for b in T['b']]
def quem(X, Z, hd, pt=2, mn=14):
    f = 341.5; E = []; o = []
    for i, p in enumerate(R):
        if min(math.hypot(q[0] - X, q[1] - Z) for q in p) > 60: continue
        for k in range(len(p)): E.append((i, k, p[k], p[(k + 1) % len(p)]))
    def ray(a):
        dx, dz = math.sin(a), -math.cos(a); best = None
        for i, k, p, q in E:
            ex, ez = q[0] - p[0], q[1] - p[1]; d = dx * ez - dz * ex
            if abs(d) < 1e-9: continue
            wx, wz = p[0] - X, p[1] - Z; t = (wx * ez - wz * ex) / d; u = (wx * dz - wz * dx) / d
            if .3 < t < 60 and -1e-6 <= u <= 1 + 1e-6 and (best is None or t < best[0]): best = (t, i, k, u)
        return best
    runs = []
    for px in range(4, 1024, 6):
        r = math.atan((px - 512) * math.cos(math.radians(pt)) / f) + math.radians(hd); h = ray(r)
        if not h: continue
        if runs and runs[-1][0] == (h[1], h[2]) and px - runs[-1][2] <= 12: runs[-1][2] = px; runs[-1][3].append(h[0])
        else: runs.append([(h[1], h[2]), px, px, [h[0]]])
    for (i, k), a, b, d in runs:
        if b - a < mn: continue
        B = T['b'][i]; p = R[i][k]; q = R[i][(k + 1) % len(R[i])]; o.append(f'{a}-{b}:{i}/E{k} L{math.hypot(q[0]-p[0], q[1]-p[1]):.0f}{"*" if str(i) in vis else ""}{"" if B[0] in (0, 2) else " t%d" % B[0]}')
    return o
if __name__ == '__main__':
    for v in sys.argv[1].split(';'):
        if not v.strip(): continue
        a = [float(q) for q in v.split(',')]; print(v, '|', '  '.join(quem(*a)))
