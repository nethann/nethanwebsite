"""Denoise the baked light and pack it: R = desk lamp, G = amber, B = cool, square-root encoded.
   python pack.py <work> <public/studio>"""
import sys, json, numpy as np, bpy, oidn
from PIL import Image
W, OUT = sys.argv[1], sys.argv[2]
def denoise(a):
    a = np.ascontiguousarray(a, np.float32); out = np.zeros_like(a); d = oidn.NewDevice(); oidn.CommitDevice(d); f = oidn.NewFilter(d, 'RTLightmap')
    oidn.SetSharedFilterImage(f, 'color', a, oidn.FORMAT_FLOAT3, a.shape[1], a.shape[0]); oidn.SetSharedFilterImage(f, 'output', out, oidn.FORMAT_FLOAT3, a.shape[1], a.shape[0])
    oidn.CommitFilter(f); oidn.ExecuteFilter(f); print(oidn.GetDeviceError(d)); oidn.ReleaseFilter(f); oidn.ReleaseDevice(d); return out
info = {}
for o in ('desk', 'shell', 'still'):
    chans, scale = [], []
    for g in ('lamp', 'amber', 'cool'):
        a = np.load(f'{W}/bake_{o}_{g}.npy'); y = denoise(a) @ np.array([.2126, .7152, .0722], np.float32)
        s = float(np.percentile(y[y > 0], 99.7)); scale.append(round(s, 4)); chans.append(np.sqrt(np.clip(y/s, 0, 1)))
    im = np.stack(chans, -1)[::-1]; im = im*255 + np.random.default_rng(1).random(im.shape) - .5
    Image.fromarray(np.clip(im + .5, 0, 255).astype(np.uint8)).save(f'{OUT}/light-{o}.webp', quality=92, method=6); info[o] = scale
json.dump(info, open(f'{OUT}/light.json', 'w')); print(info)
