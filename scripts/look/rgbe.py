import numpy as np, re, sys
def read_hdr(p):
    f=open(p,'rb'); hdr=b''
    while True:
        l=f.readline(); hdr+=l
        if l.strip()==b'': break
    dims=f.readline().split(); H=int(dims[1]); W=int(dims[3])
    data=f.read(); arr=np.zeros((H,W,4),np.uint8); pos=0
    for y in range(H):
        assert data[pos]==2 and data[pos+1]==2; pos+=4
        for c in range(4):
            x=0
            while x<W:
                n=data[pos]; pos+=1
                if n>128:
                    n-=128; arr[y,x:x+n,c]=data[pos]; pos+=1
                else:
                    arr[y,x:x+n,c]=np.frombuffer(data[pos:pos+n],np.uint8); pos+=n
                x+=n
    e=arr[...,3].astype(np.int32)
    rgb=arr[...,:3].astype(np.float32)*np.ldexp(1.0,e-136)[...,None]
    rgb[e==0]=0
    return rgb
