"""Small hand-built cel cycle for the original IZRUK readers stamp.

Original book, stars, legs, and torso are one hold cell. The gestures are
layered cutout drawings, with separately drawn joining contours and discrete
eye/mouth poses. No global morphing or displacement field.
"""
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage as ndi
import math,sys
D=Path(__file__).resolve().parent
src=Image.open(sys.argv[1] if len(sys.argv)>1 else D.parent/'public/assets/readers-hd.png').convert('RGB')
# Work in original 900-unit proof coordinates, with native image pixels.
out=Path(sys.argv[2]) if len(sys.argv)>2 else D
out.mkdir(parents=True,exist_ok=True)
W,H=src.size;S=W/900;AA=2
rgb=np.array(src); lum=rgb.mean(axis=2)
def pts(p,s=S):return [(round(x*s),round(y*s)) for x,y in p]
def poly(p):
 im=Image.new('L',(W,H));ImageDraw.Draw(im).polygon(pts(p),255);return np.asarray(im)>0
def dil(m,n=1):return ndi.binary_dilation(m,iterations=max(1,int(round(n*S))))
def line_mask(p,width):
 im=Image.new('L',(W*AA,H*AA));d=ImageDraw.Draw(im);q=pts(p,S*AA); wid=round(width*S*AA)
 d.line(q,fill=255,width=wid,joint='curve');rr=wid/2
 for x,y in [q[0],q[-1]]:d.ellipse((x-rr,y-rr,x+rr,y+rr),fill=255)
 return im.resize((W,H),Image.Resampling.LANCZOS)
def cut(gate,closing=None):
 ink=gate&(lum<225)
 if closing:
  l=np.asarray(line_mask(closing,.85))>70;ink|=l&gate
 lab,n=ndi.label(ink)
 n=np.bincount(lab.ravel());n[0]=0
 ink=lab==np.argmax(n)
 ink=ndi.binary_closing(ink,iterations=1)
 imask=ndi.binary_fill_holes(ink)
 # Keep source's genuinely antialiased edge pixels and texture exactly.
 return ndi.binary_dilation(imask,iterations=1)&gate
def msk(a):return Image.fromarray((a*255).astype('uint8'))
def layer(a,img=src):
 l=img.convert('RGBA');l.putalpha(msk(a));return l
def cubic(a,b,c,d,n=30):
 a,b,c,d=np.array([a,b,c,d]);t=np.linspace(0,1,n)[:,None];q=1-t
 return (q**3*a+3*q*q*t*b+3*q*t*t*c+t**3*d).tolist()
def fill(im,m):
 im.paste(white,(0,0),m)
def mark(im,p,w=10.4):
 im.paste(ink,(0,0),line_mask(p,w))
def place(L,a,dx,dy,piv,sy=1.):
 a=math.radians(a);c=math.cos(a);s=math.sin(a);px,py=map(lambda x:x*S,piv);dx*=S;dy*=S
 # Only registered, isolated cels are transformed. sy is used solely for expression cels.
 M=(c,s,px-c*(px+dx)-s*(py+dy),-s/sy,c/sy,py+(s*(px+dx)-c*(py+dy))/sy)
 return L.transform((W,H),Image.Transform.AFFINE,M,Image.Resampling.BICUBIC)
def position(p,a,dx,dy,pivot):
 x,y=np.array(p)-pivot;a=math.radians(a);c=math.cos(a);s=math.sin(a)
 return np.array([c*x-s*y+dx+pivot[0],s*x+c*y+dy+pivot[1]])
# Fine roughness sampled from existing ink, stationary in these overlay contours.
yy,xx=np.mgrid[0:H,0:W]
wp=rgb[3:36,3:52]
white=Image.fromarray(wp[yy%wp.shape[0],xx%wp.shape[1]])
ref=rgb[int(479*S):int(493*S),int(574*S):int(591*S)].copy()
# source ink is rich black; select only ink sample pixels, avoiding accidentally tiled white edge.
ref[ref.mean(axis=2)>70]=[10,10,10]
ink=Image.fromarray(ref[yy%ref.shape[0],xx%ref.shape[1]])
# left open hand, ending on a closed wrist cross-section in its natural white interior.
left_gate=poly([(63,181),(146,181),(147,215),(153,226),(159,240),(138,279),(128,285),(102,294),(74,294),(64,273),(60,220)])
left=cut(left_gate,[(154,237),(136,275)])
# right (pointing) arm and finger silhouette. The sleeve boundary remains registered.
right_gate=poly([(365,284),(380,290),(400,303),(420,316),(438,332),(448,343),(450,357),(444,367),(435,371),(442,383),(438,396),(427,401),(415,399),(406,391),(402,383),(393,386),(384,383),(377,376),(373,363),(373,355),(377,350),(347,334),(340,330),(349,308)])
right=cut(right_gate,[(368,290),(347,330)])
# head / pigtails; chin gate follows original black chin at shirt neckline.
head_gate=poly([(495,43),(865,43),(871,280),(736,280),(731,252),(724,233),(716,236),(710,242),(705,245),(700,248),(695,251),(690,254),(685,257),(680,259),(675,261),(670,263),(665,266),(660,267),(655,268),(650,269),(645,269),(640,270),(635,270),(630,270),(625,270),(620,270),(615,269),(610,268),(605,267),(600,266),(595,262),(590,260),(585,258),(580,256),(575,254),(570,253),(565,250),(560,248),(555,245),(545,237),(530,226),(510,205),(496,158)])
head=cut(head_gate)
left_L=layer(left);right_L=layer(right);head_L=layer(head)
# plate masks include the static seam side, but do not touch boy's face or the star.
left_area=poly([(63,181),(147,181),(156,219),(169,232),(188,245),(204,254),(215,261),(204,280),(197,299),(194,311),(177,307),(150,293),(134,282),(115,298),(78,298),(62,280),(57,208)])
# right elbow and original fingertips erase. Top of book is restored beneath, then frozen.
right_area=poly([(365,283),(382,290),(404,304),(427,321),(445,337),(451,354),(450,364),(440,372),(444,385),(441,399),(425,403),(412,400),(403,386),(391,390),(379,385),(370,370),(369,360),(368,350),(345,338),(339,331),(348,307)])
arr=rgb.copy()
erase_left=dil(left|left_area,1.3)
erase_right=dil(right|right_area,1.3)
# never erase original head or fixed sleeve beyond the attachment seam. Tighten erase
# where the raised arm's upper edge meets the boy's face.
boy_face=poly([(151,209),(163,202),(174,202),(179,217),(190,234),(205,247),(221,258),(217,266),(204,260),(191,252),(177,236),(166,220)])
erase_left&=~boy_face
head_erase=dil(head,1.5)
all_erase=erase_left|erase_right|head_erase
arr[all_erase]=np.asarray(white)[all_erase]
# Restore neck behind girl's head with extending a continuous existing collar ink;
# the head nod never shifts or deforms the torso.
# Original collar is under a smiling round face. Rebuild only revealed 6px pockets.
for x0 in np.arange(566,698,.5):
 x=int(round(x0*S));col=np.where(head[:,x])[0]
 if len(col):
  y=col.max(); anchor=min(H-1,y+int(4.0*S))
  h=int(7*S)
  arr[y-h:y+int(3*S),x]=rgb[anchor,x]
base=Image.fromarray(arr)
restored=base.copy()
# Left shirt cuff is static: straight seam from boy's shoulder (217,269) to (194,322).
mark(restored,cubic((216.5,267),(210,279),(201,305),(194,319)),10)
base.paste(restored,(0,0),msk(erase_left))
restored=base.copy()
# Rebuild behind the pointing hand as a single frozen curve (book at left page top).
mark(restored,cubic((330,360.5),(369,350.1),(430,352.3),(463,375.7)),10.8)
# restore boy's shirt sleeve rim strictly unchanged for all poses.
mark(restored,cubic((369,289),(363,300),(352,321),(345,336)),10.)
base.paste(restored,(0,0),msk(dil(erase_right,3.)))
# Isolate two expressive crescent eyes and mouth from girl's head. Keep exact source marks.
eyeL=poly([(543,122),(594,122),(596,159),(541,159)])
eyeR=poly([(638,158),(688,160),(690,197),(637,197)])
mouth=poly([(574,179),(643,183),(643,238),(573,238)])
eyeL&=lum<234;eyeR&=lum<234;mouth&=lum<234
faceparts=[]
for q in [eyeL,eyeR,mouth]:
 q=dil(ndi.binary_fill_holes(q),.5)
 faceparts.append((q,layer(q)))
facebase=src.copy()
for q,L in faceparts:facebase.paste(white,(0,0),msk(dil(q,1.1)))
facebase=layer(head,facebase)
# Cel timing: a friendly two-part wave, a slight point toward the star, and
# the girl chuckles with two small rhythmic nods (closed eyes are never opened).
# wave angle, wave dx, wave dy, pointing angle, pointing dx, pointing dy,
# girl head tilt, girl vertical movement, smile openness, squeeze of closed eyes
keys=[
 (-3,0,0,-1.2,0,0,-1.15,0,1.,1.),
 (-8,-1,-5,-.4,0,0,-.7,-.5,1.01,.98),
 (-14,-2,-10,.4,.3,0,.1,-1.4,1.045,.92),
 (-18,-3,-12,1.2,.7,.5,1.1,-3,1.075,.85),
 (-14,-3,-10,2.1,1,1.2,1.8,-4,1.09,.79),
 (-5,-1,-4,2.5,1.2,1.8,2.0,-3.3,1.08,.81),
 (5,0,2,2.3,.8,1.6,1.2,-1.2,1.034,.9),
 (8,1,4,1.9,.7,1.,.1,0,1.,1.),
 (3,1,0,.4,.3,0,-.8,0,.98,1.),
 (-5,-1,-4,-1.0,0,-.5,-1.6,-.4,1.,.96),
 (-13,-2,-9,-1.4,0,-1,-.9,-2.5,1.05,.86),
 (-16,-3,-11,-.4,0,0,.3,-3.7,1.08,.80),
 (-9,-2,-6,.5,.5,.5,1.6,-3.5,1.07,.83),
 (-1,0,0,1.5,1,1.2,1.7,-1.6,1.035,.92),
 (5,1,3,.8,.5,.9,.4,0,1.,1.),
 (0,0,1,-.7,0,0,-.65,0,1.,1.),
]
timing=[180,105,95,115,100,95,100,130,120,105,95,115,100,105,125,155]
frames=[];lp=np.array((146.,252.));rp=np.array((356.,312.));hp=np.array((631.,263.))
for i,(a,dx,dy,ra,rdx,rdy,ha,hdy,mouthscale,eyescale) in enumerate(keys):
 im=base.copy()
 # individually drawn left arm bridging the pose of the cutout palm to the fixed cuff.
 top=position((151,237),a,dx,dy,lp);bot=position((135,271),a,dx,dy,lp)
 upper=cubic(top,top+(22,13),(188,257),(213,267))
 lower=cubic((201,304),(178,295),bot+(28,20),bot)
 arm=Image.new('L',(W*AA,H*AA));d=ImageDraw.Draw(arm)
 d.polygon(pts(upper+lower+[top],S*AA),fill=255)
 fill(im,arm.resize((W,H),Image.Resampling.LANCZOS))
 mark(im,upper,10.2);mark(im,lower,10.2)
 mark(im,cubic((216.5,267),(210,279),(201,305),(194,319)),10.)
 # Source arms over hold plate. Right arm moves as an intact hand and elbow cel,
 # and its short sleeve attachment is redrawn (hidden seam at near side).
 im=im.convert('RGBA')
 im.alpha_composite(place(left_L,a,dx,dy,lp))
 im.alpha_composite(place(right_L,ra,rdx,rdy,rp))
 # Paint the fixed cuff on the front plane of every pointing cel. The joining
 # contour is no longer hidden by the rotated arm's paper-coloured interior.
 im=im.convert('RGB')
 mark(im,cubic((364.2,286.7),(368.5,289),(352.3,314),(344.6,334.5)),11.)
 mark(im,cubic((336.4,330.1),(340.2,332.2),(342.7,334.1),(345.5,334.7)),10.4)
 im=im.convert('RGBA')
 # Reregister exact shirt cuff to conceal the small closed cut edge where it joins.
 # Keep source body above the cuff. No independent distortion to the original shirt.
 # Eyes/mouth are small separate isolated cels rendered in the rotating head.
 f=facebase.copy()
 for k,(_,L) in enumerate(faceparts):
  if k==0:f.alpha_composite(place(L,-.35*(1-eyescale)*10,0,.5*(1-eyescale),(569,133),eyescale))
  elif k==1:f.alpha_composite(place(L,.28*(1-eyescale)*10,0,.4*(1-eyescale),(665,169),eyescale))
  else:f.alpha_composite(place(L,0,0,0,(609,190),mouthscale))
 im.alpha_composite(place(f,ha,0,hdy,hp))
 frames.append(im.convert('RGB'))
# use 1200px for website (above rendered display resolution, image quality pinned)
frames=[f.resize((1200,800),Image.Resampling.LANCZOS) for f in frames]
for i in [0,3,7,11]:frames[i].save(out/f'pose-{i}.png')
sheet=Image.new('RGB',(1400,934),'white')
for j,i in enumerate((0,3,7,11)):
 sheet.paste(frames[i].resize((700,467),Image.Resampling.LANCZOS),((j%2)*700,(j//2)*467))
sheet.save(out/'poses.png')
frames[0].save(out/'readers-cels.webp',save_all=True,append_images=frames[1:],duration=timing,loop=0,lossless=True,method=5,allow_mixed=False)
# QA: compare every decoded frame in the fixed paper, stars and feet;
# the pointing fingers might cover a small part of the top book contour.
dec=Image.open(out/'readers-cels.webp');dec.seek(0);first=np.array(dec.convert('RGB'))
d=np.zeros(first.shape[:2],dtype=int)
for k in range(dec.n_frames):
 dec.seek(k);b=np.array(dec.convert('RGB'))
 d=np.maximum(d,np.abs(b.astype(int)-first).max(2))
def roi(p):
 m=Image.new("L",dec.size);ImageDraw.Draw(m).polygon(pts(p,1200/900),255);return np.asarray(m)>0
for name,p in [('book (outside gesture)',[(241,423),(269,390),(323,369),(359,367),(377,397),(448,412),(453,393),(462,382),(493,364),(540,352),(601,353),(672,375),(748,420),(756,456),(214,514)]),('body + legs',[(135,419),(185,408),(191,329),(220,330),(225,278),(250,292),(312,289),(336,351),(311,355),(320,377),(470,520),(610,532),(844,525),(843,380),(743,336),(716,312),(691,278),(652,289),(588,287),(538,289),(518,317),(550,330),(570,342),(470,368),(445,444)]),('star',[(412,405),(449,405),(449,435),(412,435)])]:
 m=roi(p)
 print(name,int(d[m].max()),np.sum(d[m]!=0))
g=[f.resize((900,600),Image.Resampling.LANCZOS).convert('L').convert('P') for f in frames]
g[0].save(out/'readers-cels.gif',save_all=True,append_images=g[1:],duration=timing,loop=0,disposal=1)
print('output',dec.n_frames,'poses,',(out/'readers-cels.webp').stat().st_size)
