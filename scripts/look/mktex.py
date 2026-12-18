# Bereitet CC0-Texturen (Poly Haven) und prozedurale Texturen für die App auf
import numpy as np, os
from PIL import Image, ImageFilter
S='/tmp/tex'; O='/home/user/build-it-yourself-app/public/textures'
os.makedirs(O, exist_ok=True)
def save(im, name, q=82):
    im.save(f'{O}/{name}.jpg', quality=q, subsampling=0 if 'nor' in name else 2)
def spruce(im):
    a=np.asarray(im.convert('L')).astype(np.float32)/255
    lo,hi=np.percentile(a,2),np.percentile(a,98); t=np.clip((a-lo)/(hi-lo),0,1)**0.8
    dark=np.array([150,108,62]);light=np.array([232,200,150])
    return Image.fromarray((dark+(light-dark)*t[...,None]).astype(np.uint8))
def rough_only(im):  # arm: G = Rauheit → als Graustufen in allen Kanälen (three liest G)
    g=im.split()[1]; return Image.merge('RGB',(g,g,g))
M={'kvh':'kitchen_wood','osb':'oriented_strand_board','beton':'concrete_floor_02','rasen':'leafy_grass','kies':'gravelly_sand'}
for k,a in M.items():
    for r in ['1k','2k']:
        d=Image.open(f'{S}/{a}_Diffuse_{r}.jpg').convert('RGB')
        if k=='kvh': d=spruce(d)
        save(d, f'{k}_diff_{r}')
        save(Image.open(f'{S}/{a}_nor_gl_{r}.jpg').convert('RGB'), f'{k}_nor_{r}', 88)
    save(rough_only(Image.open(f'{S}/{a}_arm_1k.jpg').convert('RGB')).resize((512,512), Image.LANCZOS), f'{k}_rough')

# ── prozedural: Holzfaserplatte (HFU) und Mineralwolle-Klemmfilz, nahtlos kachelbar ──
rng=np.random.default_rng(7)
def tile_noise(n, scale, seed):
    r=np.random.default_rng(seed); g=r.random((scale,scale)).astype(np.float32)
    im=Image.fromarray((g*255).astype(np.uint8)).resize((n,n), Image.BICUBIC)
    # nahtlos: Kachel aus wrap-gepaddetem Rauschen
    return np.asarray(im).astype(np.float32)/255
def wrap_blur(a, rad):  # periodische Gauß-Unschärfe per FFT (bleibt nahtlos)
    n=a.shape[0]; f=np.fft.fftfreq(n)
    k=np.exp(-2*(np.pi*rad)**2*(f[:,None]**2+f[None,:]**2))
    return np.real(np.fft.ifft2(np.fft.fft2(a)*k)).astype(np.float32)
def fibres(n, count, length, width, angle_spread, seed, horiz=True):
    r=np.random.default_rng(seed); h=np.zeros((n,n),np.float32)
    from PIL import ImageDraw
    im=Image.new('F',(n,n),0); dr=ImageDraw.Draw(im)
    for i in range(count):
        x,y=r.random()*n, r.random()*n; ang=(r.normal(0,angle_spread)) + (0 if horiz else np.pi/2)
        L=length*(0.4+r.random()); v=float(r.random()*0.8+0.2)
        dx,dy=np.cos(ang)*L/2, np.sin(ang)*L/2
        for ox in (-n,0,n):
            for oy in (-n,0,n):
                dr.line([(x-dx+ox,y-dy+oy),(x+dx+ox,y+dy+oy)], fill=v, width=width)
    return np.asarray(im)
def normal_from_height(h, strength):
    gx=(np.roll(h,-1,1)-np.roll(h,1,1))*strength; gy=(np.roll(h,-1,0)-np.roll(h,1,0))*strength
    nrm=np.stack([-gx, gy, np.ones_like(h)],-1); nrm/=np.linalg.norm(nrm,axis=-1,keepdims=True)
    return Image.fromarray(((nrm*0.5+0.5)*255).astype(np.uint8))
N=1024
# HFU: feiner Faserfilz, braun, leicht fleckig (Kachel = 0,5 m)
f1=fibres(N, 26000, 34, 1, 0.9, 1); f1=wrap_blur(f1,1)
blot=wrap_blur(np.random.default_rng(3).random((N,N)).astype(np.float32), 24); blot=(blot-blot.min())/(blot.max()-blot.min())
h=np.clip(f1/ (f1.max() or 1),0,1)*0.7+blot*0.3
t=h[...,None]
base=np.array([92,64,40]); hi=np.array([146,106,70])
col=base+(hi-base)*t; col*= (0.92+0.16*blot[...,None])
img=Image.fromarray(np.clip(col,0,255).astype(np.uint8))
save(img,'hfu_diff_1k'); save(normal_from_height(wrap_blur(h,1),6),'hfu_nor_1k',88)
r_=np.clip(0.85+0.1*(1-h),0,1); save(Image.fromarray((r_*255).astype(np.uint8)).convert('RGB').resize((512,512)),'hfu_rough')
# Klemmfilz: gelbliche Mineralwolle, wellige Fasern (Kachel = 0,6 m)
f2=fibres(N, 16000, 60, 1, 0.35, 5); f2=wrap_blur(f2,1)
cl=wrap_blur(np.random.default_rng(9).random((N,N)).astype(np.float32), 10); cl=(cl-cl.min())/(cl.max()-cl.min())
h2=np.clip(f2/(f2.max() or 1),0,1)*0.55+cl*0.45
base=np.array([196,170,92]); hi=np.array([236,214,140])
col=base+(hi-base)*h2[...,None]
save(Image.fromarray(np.clip(col,0,255).astype(np.uint8)),'wolle_diff_1k'); save(normal_from_height(wrap_blur(h2,2),5),'wolle_nor_1k',88)
print(sorted(os.listdir(O)))
