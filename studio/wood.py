"""Walnut, plaster, paper-fine roughness: tiling-free surface textures made from noise."""
import numpy as np, sys
from PIL import Image
out = sys.argv[1]; rng = np.random.default_rng(7)
def noise(h, w, fy, fx, oct=4, seed=0):
    r = np.random.default_rng(seed); a = np.zeros((h, w), np.float32); amp = 1; tot = 0
    for o in range(oct):
        gy, gx = max(2, int(fy*2**o))+3, max(2, int(fx*2**o))+3
        g = (r.random((gy, gx))*255).astype(np.uint8)
        im = Image.fromarray(g).resize((int(w*gx/(gx-3)), int(h*gy/(gy-3))), Image.BICUBIC).crop((0, 0, w, h))
        a += np.asarray(im, np.float32)/255*amp; tot += amp; amp *= .5
    return a/tot
def ramp(v, stops):
    v = np.clip(v, 0, 1); xs = [s[0] for s in stops]; return np.stack([np.interp(v, xs, [s[1][c] for s in stops]) for c in range(3)], -1)
W, H = 4096, 1420
def boards(W, H, edges, seed):
    col = np.zeros((H, W, 3), np.float32); rough = np.zeros((H, W), np.float32)
    for b, (y0, y1) in enumerate(zip(edges, edges[1:])):
        h = y1-y0; s = seed+b*17; r = np.random.default_rng(s)
        yy, xx = np.mgrid[0:h, 0:W].astype(np.float32); c = h*(.2+.6*r.random())
        bend = (noise(h, W, 1.2, 3, 3, s)-.5)*h*.75
        d = np.abs(yy-c+bend)/h; cath = np.sqrt(d*d + (((xx/W-.15-.6*r.random())*1.0)**2)*.10)   # plain-sawn cathedral
        ph = cath*26 + noise(h, W, 4, 6, 3, s+1)*1.7
        g = ph-np.floor(ph); late = np.where(g < .82, (g/.82)**2.2, 1-(g-.82)/.18)
        fibre = noise(h, W, h/3, 9, 3, s+2); pores = noise(h, W, h/1.6, 60, 1, s+3); blot = noise(h, W, 2, 5, 3, s+4)
        v = .30 + .34*late*(.55+.45*blot) + .34*(blot-.5) + .26*(fibre-.5) + (r.random()-.5)*.10
        cc = ramp(1-v, [(0, (48, 27, 17)), (.35, (77, 46, 30)), (.6, (104, 66, 43)), (.8, (128, 86, 58)), (1, (152, 108, 76))])
        p = np.clip((pores-.70)*5, 0, 1)*(.4+.6*late); cc *= (1-.55*p)[..., None]
        col[y0:y1] = cc; rough[y0:y1] = .40+.18*p+.12*(fibre-.5)+.08*late
        col[y0:y0+2] *= .45
    return col, rough
e = [0, 300, 610, 1010, H]
c, r = boards(W, H, e, 3)
Image.fromarray(np.clip(c, 0, 255).astype(np.uint8)).save(f'{out}/walnut.png')
Image.fromarray(np.clip(r*255, 0, 255).astype(np.uint8)).save(f'{out}/walnut_r.png')
n = noise(1024, 1024, 5, 5, 6, 40); f = noise(1024, 1024, 200, 200, 2, 41); v = 34+ (n-.5)*22 + (f-.5)*7
Image.fromarray(np.clip(np.stack([v*1.0, v*.985, v*.97], -1), 0, 255).astype(np.uint8)).save(f'{out}/plaster.png')
