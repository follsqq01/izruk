"""Render looping ink-preserving writing animation from original stamp."""
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw
from scipy.ndimage import map_coordinates
root=Path(__file__).resolve().parents[1]
src=Image.open(root/'public/assets/letter.png').convert('RGB')
im=np.asarray(src,dtype=np.float32)
h,w=im.shape[:2]; Y,X=np.mgrid[0:h,0:w].astype(np.float32)
def smooth(a,b,v):
 t=np.clip((v-a)/(b-a),0,1);return t*t*(3-2*t)
def arm_weight(x,y):
 return smooth(62,101,x)*(1-smooth(175,248,x))*smooth(166,193,y)*(1-smooth(369,384,y))
def head_weight(x,y):
 return smooth(80,108,x)*(1-smooth(470,500,x))*(1-smooth(207,252,y))*(1-(1-smooth(148,185,x))*smooth(146,185,y))*(1-smooth(402,426,x)*smooth(112,146,y))
def pose(i):
 t=i/40
 u=i/26 if i<=26 else (40-i)/14
 progress=u*u*(3-2*u)
 # shoulder rotation + translation; pen tip traces a small but clearly visible line
 angle=.11*(1-2*progress)
 dx=-11+25*progress
 dy=2.2*np.sin(6*np.pi*u) - (7*np.sin(np.pi*(i-26)/14) if i>26 else 0)
 nod=.077*np.sin(2*np.pi*t-.45)
 bob=5.5*np.sin(2*np.pi*t+.4)
 return angle,dx,dy,nod,bob
def displacement(x,y,p):
 a,dx,dy,n,b=p
 A=arm_weight(x,y);H=head_weight(x,y)
 # rotation about the immobile sleeve socket
 c,s=np.cos(a),np.sin(a)
 fx=((x-218)*(c-1)-(y-265)*s+dx)*A
 fy=((x-218)*s+(y-265)*(c-1)+dy)*A
 c,s=np.cos(n),np.sin(n)
 fx+=((x-275)*(c-1)-(y-237)*s)*H
 fy+=((x-275)*s+(y-237)*(c-1)+b)*H
 return fx,fy
frames=[];trace=[]
for i in range(40):
 p=pose(i)
 ox=X.copy();oy=Y.copy()
 for _ in range(9):
  fx,fy=displacement(ox,oy,p);ox=.25*ox+.75*(X-fx);oy=.25*oy+.75*(Y-fy)
 out=np.stack([map_coordinates(im[:,:,k],[oy,ox],order=1,mode='nearest',prefilter=False) for k in range(3)],axis=-1).astype(np.uint8)
 frame=Image.fromarray(out)
 # The point of the pencil tracks the stroke precisely, drawn in the white paper.
 fx,fy=displacement(np.array(173.,dtype=np.float32),np.array(368.,dtype=np.float32),p)
 if i<=26:trace.append((float(173+fx),float(369.5+fy)))
 if i>1 and i<37:
  opacity=1 if i<=27 else max(0,(37-i)/10)
  pen=ImageDraw.Draw(frame)
  color=tuple(round(255+(c-255)*opacity) for c in (38,37,40))
  pen.line(trace,fill=color,width=3,joint='curve')
 frames.append(frame)
dest=root/'public/assets/letter-motion-v2.webp'
frames[0].save(dest,save_all=True,append_images=frames[1:],duration=80,loop=0,quality=86,method=6)
for i,f in enumerate(frames):f.save('/tmp/letter-v2-%02d.png'%i)
print(dest,dest.stat().st_size,Image.open(dest).n_frames)
