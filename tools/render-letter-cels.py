"""Small cel cycle for the original IZRUK letter illustration. Input PNG and output folder via arguments.
No image or mesh warp: three registered plates, rigid head and rigid hand/pencil, individual forearm drawings."""
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
from scipy import ndimage as ndi
import math,sys
D=Path(__file__).resolve().parent
src=Image.open(sys.argv[1] if len(sys.argv)>1 else D.parent/'public/assets/letter.png').convert('RGB')
out=Path(sys.argv[2]) if len(sys.argv)>2 else D
out.mkdir(parents=True,exist_ok=True)
W,H=src.size;S=3
rgb=np.asarray(src);lum=rgb.mean(axis=2)
def poly(pts):
 im=Image.new('L',(W,H));ImageDraw.Draw(im).polygon(pts, fill=255);return np.asarray(im)>0
def cut(gate,keep=True):
 ink=gate&(lum<231); label,n=ndi.label(ink)
 if keep:
  sizes=np.bincount(label.ravel());sizes[0]=0;ink=label==np.argmax(sizes)
 imask=ndi.binary_fill_holes(ndi.binary_closing(ink,iterations=1))
 return imask
def mask(arr):return Image.fromarray((arr*255).astype('uint8'))
def as_layer(shape):
 layer=src.convert('RGBA');layer.putalpha(mask(shape));return layer
# Chin follows the lower edge of the contiguous black keyline, especially at the bib connections.
headgate=poly([(68,1),(508,1),(510,113),(483,125),(461,130),(428,125),(424,162),(423,211),(396,224),(378,223),(364,218),(360,222),(355,227),(350,232),(345,236),(340,238),(335,241),(330,244),(325,247),(320,248),(315,250),(310,251),(305,252),(300,254),(295,254),(287,255),(276,255),(265,255),(251,254),(246,253),(240,251),(235,250),(230,248),(225,246),(220,245),(215,243),(210,240),(205,238),(200,232),(195,229),(190,226),(181,218),(168,207),(156,189),(150,171),(145,143),(144,126),(82,132)])
head=cut(headgate)
# The hand and pencil are a single intact source drawing. No reorientation of finger joints.
handgate=poly([(96,182),(142,183),(151,214),(159,248),(159,254),(167,281),(173,302),(177,317),(180,327),(184,337),(182,376),(156,375),(146,347),(130,349),(116,345),(107,339),(102,335),(98,330),(96,327),(93,322),(89,317),(83,280),(98,262),(108,251),(99,231)])
hand=cut(handgate)
headlayer=as_layer(head);handlayer=as_layer(hand)
# Remove from hold plate; paper is reconstructed once, NOT in each cel.
bare=poly([(153,247),(172,247),(176,258),(188,270),(198,282),(205,293),(205,297),(195,305),(183,317),(178,324),(179,333),(152,340),(143,320)])
extra=poly([(83,247),(152,247),(173,252),(176,258),(189,272),(205,293),(207,299),(204,307),(201,328),(184,334),(182,374),(152,376),(142,351),(109,352),(79,347),(79,267)])
erase=ndi.binary_dilation(hand|bare|extra,iterations=2)
hdremove=ndi.binary_dilation(head,iterations=2)
arr=rgb.copy()
pat=rgb[1:18,3:46]
yy,xx=np.mgrid[0:H,0:W];white=pat[yy%pat.shape[0],xx%pat.shape[1]]
arr[erase|hdremove]=white[erase|hdremove]
# Restore material behind chin, extending exactly the original sleeve/bib inks a few pixels.
for x in range(184,363):
 col=np.where(head[:,x])[0]
 if len(col):
  y=col.max(); anchor=min(y+3,H-1)
  arr[y-9:y+3,x]=rgb[anchor,x]
base=Image.fromarray(arr)
# Cubics explicitly sampled into supersampled ink + original micro-grain.
rng=np.random.default_rng(99)
inkref=rgb[69:91,289:339].copy()
inkref[inkref.mean(axis=2)>78]=[49,48,47]
def bez(p0,p1,p2,p3,n=32):
 t=np.linspace(0,1,n)[:,None];q=1-t
 return q**3*p0+3*q*q*t*p1+3*q*t*t*p2+t**3*p3
def curve(a,b,c,d):return bez(*[np.array(p) for p in (a,b,c,d)]).tolist()
def spread(c):return [tuple(int(round(v*S)) for v in x) for x in c]
def linecanv(points,width):
 canvas=Image.new('L',(W*S,H*S));d=ImageDraw.Draw(canvas);p=spread(points);wid=max(1,int(round(width*S)));d.line(p,width=wid,fill=255,joint='curve');rr=wid/2
 for x,y in [p[0],p[-1]]: d.ellipse((x-rr,y-rr,x+rr,y+rr),fill=255)
 return canvas.resize((W,H),Image.Resampling.LANCZOS)
texture=Image.fromarray(inkref[yy%inkref.shape[0],xx%inkref.shape[1]])
def mark(im,p,w):im.paste(texture,(0,0),linecanv(p,w))
restore=base.copy()
mark(restore,[(65,361.4),(113.9,307.6),(218,314.3)],9.5)
base.paste(restore,(0,0),mask(erase))
# Fixed sleeve mouth from x174/258 to x206/294. Drawn hand/pen layers cover its wrist side.
def pose_transform(p,angle,dx,dy,pivot):
 x,y=np.array(p)-pivot; a=math.radians(angle);c=math.cos(a);s=math.sin(a)
 return np.array([c*x-s*y+dx+pivot[0],s*x+c*y+dy+pivot[1]])
def place(L,angle,dx,dy,piv):
 a=math.radians(angle);c=math.cos(a);s=math.sin(a);px,py=piv
 mat=(c,s,px-c*(px+dx)-s*(py+dy),-s,c,py+s*(px+dx)-c*(py+dy))
 return L.transform((W,H),Image.Transform.AFFINE,mat,Image.Resampling.BICUBIC)
# 11 drawn exposures: rest, a small continuous stroke, settle, pencil lift and return.
# Hand angle increases toward one side while the head counterbalances with a quiet delayed nod.
#   x,  y,  pencil angle, head angle, live stroke (0 = lifted)
keys=[(-6,0,4.0,-4.2,1),(-4,-1,3.7,-3.7,1),(-2,-2,2.4,-2.6,1),(0,-1,1.0,-0.8,1),
 (1,1,-0.2,1.2,1),(4,2,-1.0,2.4,1),(6,1,-1.9,3.1,1),(8,0,-2.6,3.25,1),(10,1,-3.4,3.1,1),
 (10,-2,-3.4,2.8,0),(8,-5,-2.5,2.3,0),(6,-7,-1.5,0.7,0),(3,-9,-0.3,-1.0,0),(0,-8,1.0,-2.9,0),(-4,-5,3.2,-4.1,0),(-6,-1,4.0,-4.5,0)]
durations=[210,115,115,115,115,115,115,115,250,120,115,120,115,120,115,120]
piv=np.array((150.,302.));hp=np.array((278.,246.))
tips=[pose_transform((172.6,366.7),a,dx,dy,piv) for dx,dy,a,ha,live in keys]
frames=[]
for i,(dx,dy,a,ha,live) in enumerate(keys):
 im=base.copy()
 # Grow only under the point; on return the previous mark remains until the pause/subsequent loop.
 if i>0:
  last=min(i,8)
  frac=[1]*13+[.82,.38,0]
  frac=frac[i]
  if frac:
   line=linecanv(tips[:last+1],9.1).point(lambda x:round(x*frac));im.paste(texture,(0,0),line)
 # Forearm silhouette with curved ink, rendered individually per exposure, continuous under rigid wrist.
 upper=pose_transform((155,262),a,dx,dy,piv);lower=pose_transform((170,321),a,dx,dy,piv)
 top=curve(upper,upper+(8,0),(171,257),(176.0,257.))
 bottom=curve((206,292.5),(200,300.5),lower+(8,-2),lower)
 arm=Image.new('L',(W*S,H*S));d=ImageDraw.Draw(arm)
 d.polygon(spread(top+[(186,266),(197,280),(206,292.5)]+bottom+[upper.tolist()]), fill=255)
 am=arm.resize((W,H),Image.Resampling.LANCZOS)
 im.paste(Image.fromarray(white),(0,0),am);mark(im,top,9);mark(im,bottom,9.5)
 # Keep short-sleeve seam exactly registered. The pen intersects no moving sheet geometry.
 seam=curve((174.5,256.2),(185,264),(197,278),(205.5,293.5));mark(im,seam,9.1)
 im=im.convert('RGBA');im.alpha_composite(place(headlayer,ha,0,-max(0,(ha-1))*1.6,hp));im.alpha_composite(place(handlayer,a,dx,dy,piv))
 frames.append(im.convert('RGB'))
frames[0].save(out/'letter-cels-v4.webp',save_all=True,append_images=frames[1:],duration=durations,loop=0,lossless=True,method=6,allow_mixed=False)
for i in [0,8,12]:frames[i].save(out/f'pose-v4-{i}.png')
sheet=Image.new('RGB',(605*2,470*2),'white')
for j,i in enumerate((0,4,8,12)):sheet.paste(frames[i],((j%2)*605,(j//2)*470))
sheet.save(out/'poses-v4.png')
# Compare DECODED export, not pre-encoding images only; fixed landmarks incl outer left paper edge to (90,335).
dec=Image.open(out/'letter-cels-v4.webp');dec.seek(0);first=np.array(dec.convert('RGB'))
static=poly([(0,345),(82,337),(90,337),(147,375),(222,374),(240,323),(280,283),(370,263),(415,228),(411,217),(430,198),(431,150),(485,132),(497,0),(604,0),(604,469),(0,469)])
# Exclude pen tip ink box from static paper test, include the bulk of page and polygon boundaries separately.
paper=poly([(0,378),(54,354),(90,336),(106,354),(140,357),(147,379),(213,379),(215,368),(260,379),(267,367),(291,354),(321,356),(312,380),(284,469),(0,469)])
env=poly([(321,379),(468,344),(507,407),(508,446),(345,466)])
feet=poly([(494,123),(550,118),(597,152),(600,307),(475,317),(470,237),(426,234),(441,194),(433,182),(435,153),(466,139)])
for label,roi in [('paper perimeter and type',paper),('envelope',env),('feet',feet)]:
 maxdiff=0
 for k in range(dec.n_frames):
  dec.seek(k);b=np.array(dec.convert('RGB'));maxdiff=max(maxdiff,int(np.abs(b.astype(int)-first)[roi].max()))
 print(label,'max RGB delta over decoded frames:',maxdiff)
 assert maxdiff==0, f'{label} must remain pixel-identical' 
# Optional compact preview GIF: a shared neutral palette avoids flickering of the straw-colored paper.
grey=[f.convert('L').convert('P') for f in frames]
grey[0].save(out/'letter-cels-v4.gif',save_all=True,append_images=grey[1:],duration=durations,loop=0,disposal=1)
print('export',dec.n_frames,'poses,', (out/'letter-cels-v4.webp').stat().st_size)
