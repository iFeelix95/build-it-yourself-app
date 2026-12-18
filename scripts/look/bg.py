# Hintergrund der HDRI als JPG: linear/4, sRGB-kodiert (in three: color = 4 → wieder linear, gleiches Tone-Mapping wie die Szene)
import sys;sys.path.insert(0,__import__('os').path.dirname(__file__));from rgbe import read_hdr;import numpy as np
from PIL import Image
r=read_hdr('/tmp/hdr/meadow_2_4k.hdr').astype(np.float32)
c=np.clip(r/4,0,1)
s=np.where(c<=0.0031308,12.92*c,1.055*np.power(c,1/2.4)-0.055)
im=Image.fromarray((s*255+0.5).astype(np.uint8))
O='/home/user/build-it-yourself-app/public/env/'
im.save(O+'meadow_2_4k.jpg',quality=88); im.resize((2048,1024),Image.LANCZOS).save(O+'meadow_2_2k.jpg',quality=88)
