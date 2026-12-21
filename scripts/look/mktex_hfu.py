# Holzfaser-Unterdeckplatte (HFU) neu, ohne Poly-Haven-Downloads (21.12.2026):
# feiner, gleichmäßiger Faserfilz wie STEICO/Gutex-Platten, nur leichte Wolken – die alte Fassung (mktex.py)
# wirkte auf großen Dachflächen fleckig ("Tarnmuster").
import numpy as np, os, sys
from PIL import Image, ImageDraw
O = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), '../../public/textures')
N = 1024
def wrap_blur(a, rad):
    n = a.shape[0]; f = np.fft.fftfreq(n)
    k = np.exp(-2 * (np.pi * rad) ** 2 * (f[:, None] ** 2 + f[None, :] ** 2))
    return np.real(np.fft.ifft2(np.fft.fft2(a) * k)).astype(np.float32)
def fibres(n, count, length, width, spread, seed):
    r = np.random.default_rng(seed); im = Image.new('F', (n, n), 0); dr = ImageDraw.Draw(im)
    for _ in range(count):
        x, y = r.random() * n, r.random() * n; ang = r.normal(0, spread)
        L = length * (0.4 + r.random()); v = float(r.random() * 0.8 + 0.2)
        dx, dy = np.cos(ang) * L / 2, np.sin(ang) * L / 2
        for ox in (-n, 0, n):
            for oy in (-n, 0, n):
                dr.line([(x - dx + ox, y - dy + oy), (x + dx + ox, y + dy + oy)], fill=v, width=width)
    return np.asarray(im)
def norm(a): return (a - a.min()) / (a.max() - a.min() + 1e-9)
def normal_from_height(h, s):
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * s; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * s
    n = np.stack([-gx, gy, np.ones_like(h)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
    return Image.fromarray(((n * 0.5 + 0.5) * 255).astype(np.uint8))
f = norm(wrap_blur(fibres(N, 42000, 22, 1, 1.2, 11), 0.8))          # kurze, wirre Fasern (Kachel 0,6 m → ~1 cm)
speck = norm(wrap_blur(np.random.default_rng(4).random((N, N)).astype(np.float32), 1.5))
cloud = norm(wrap_blur(np.random.default_rng(5).random((N, N)).astype(np.float32), 40))
h = 0.6 * f + 0.25 * speck + 0.15 * cloud
base = np.array([104, 74, 47]); hi = np.array([150, 112, 74])
col = base + (hi - base) * h[..., None]
col *= (0.96 + 0.08 * cloud[..., None])
Image.fromarray(np.clip(col, 0, 255).astype(np.uint8)).save(f'{O}/hfu_diff_1k.jpg', quality=84)
normal_from_height(wrap_blur(0.8 * f + 0.2 * speck, 0.7), 5).save(f'{O}/hfu_nor_1k.jpg', quality=88, subsampling=0)
r_ = np.clip(0.86 + 0.1 * (1 - h), 0, 1)
Image.fromarray((r_ * 255).astype(np.uint8)).convert('RGB').resize((512, 512)).save(f'{O}/hfu_rough.jpg', quality=82)
print('hfu neu')
