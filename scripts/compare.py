import sys
from PIL import Image, ImageChops
import numpy as np
T='/workspace/email-signature/synthesys-signature-template.png'
S=sys.argv[1] if len(sys.argv)>1 else '/workspace/synthesys-email-signature-samples/sample.png'
t=Image.open(T).convert('RGBA');bg=Image.new('RGBA',t.size,'white');bg.alpha_composite(t);t=bg.convert('RGB')
s=Image.open(S).convert('RGB').resize(t.size,Image.LANCZOS)
def bbox(im,x0,y0,x1,y1,dark=True,thr=600):
    a=np.array(im).astype(int)[y0:y1,x0:x1].sum(2); m=(a<thr) if dark else (a>thr)
    ys,xs=np.where(m); return (xs.min()+x0,xs.max()+x0,ys.min()+y0,ys.max()+y0) if len(xs) else None
regs={'logo':(0,0,185,180,True,600),'name':(205,15,500,52,True,600),'title':(205,55,500,80,True,600),
 'r1i':(205,90,238,112,True,600),'r1t':(240,90,500,112,True,600),'r2i':(205,113,238,135,True,600),'r2t':(240,113,500,135,True,600),
 'r3i':(205,136,238,160,True,600),'r3t':(240,136,500,160,True,600),
 'ptxt':(22,243,533,260,False,560),'h1':(0,190,550,213,False,420),'h2':(0,215,550,236,False,420),'pill':(0,238,550,268,False,500)}
for k,(x0,y0,x1,y1,d,th) in regs.items():
    print(f'{k:5} tmpl {bbox(t,x0,y0,x1,y1,d,th)}  mine {bbox(s,x0,y0,x1,y1,d,th)}')
d=np.abs(np.array(t).astype(int)-np.array(s).astype(int)).sum(2)
print('mean abs diff',d.mean())
w,h=t.size
out=Image.new('RGB',(w*2*2,h*2*2+0))
a=t.resize((w*2,h*2),Image.LANCZOS);b=s.resize((w*2,h*2),Image.LANCZOS)
out=Image.new('RGB',(w*2,h*4));out.paste(a,(0,0));out.paste(b,(0,h*2));out.save('/tmp/cmp.png')
