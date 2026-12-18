# Licht-HDRI: Boden (untere Hälfte) weitgehend entsättigt, Himmel leicht – sonst färbt die grüne Wiese die Schattenseiten oliv
import sys;sys.path.insert(0,__import__('os').path.dirname(__file__));from rgbe import read_hdr;import numpy as np
r=read_hdr('/tmp/hdr/meadow_2.hdr').astype(np.float32); H,W,_=r.shape
lum=(r*np.array([0.2126,0.7152,0.0722])).sum(-1,keepdims=True)
y=(np.arange(H)+0.5)/H
k=np.where(y>0.5, 0.7, 0.2)[:,None,None]
# weicher Übergang am Horizont
t=np.clip((y-0.47)/0.06,0,1)[:,None,None]; k=0.2+(0.7-0.2)*t
out=r*(1-k)+lum*k
# Weißabgleich: Mittel der oberen Hälfte ohne Sonne neutral (leicht warm), sonst wirken Schattenseiten blau-grün
up=out[:H//2]; m=up.reshape(-1,3); m=m[m.max(-1)<5]; mean=m.mean(0)
wb=(mean.mean()/mean)**0.55*np.array([1.0,1.0,0.97]); print('mean',mean,'wb',wb)
out=out*wb
from PIL import Image
c=np.clip(out/4,0,1); sr=np.where(c<=0.0031308,12.92*c,1.055*np.power(c,1/2.4)-0.055)
Image.fromarray((sr*255+0.5).astype(np.uint8)).save('/home/user/build-it-yourself-app/public/env/meadow_2_licht_1k.jpg',quality=92)
