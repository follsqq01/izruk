(()=>{
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
// Ankle positions and shoe angles from heel contact through toe-off and swing.
const walk=[
 [245,481,-.16],[228,485,0],[210,485,0],[192,485,0],
 [174,485,0],[156,485,0],[138,480,.10],[120,469,.27],
 [109,453,.43],[111,443,.49],[127,437,.41],[153,434,.28],
 [180,435,.07],[205,444,-.14],[226,458,-.23],[241,472,-.20]
]
// A restrained continuous writing gesture. The sleeve is the fixed anchor.
const letterPose=Array.from({length:32},(_,i)=>{
 const t=i<=20?i/20:(32-i)/12
 const eased=t*t*(3-2*t)
 return [-10+eased*34, Math.sin(t*5*Math.PI)*2.7-2*Math.sin(t*Math.PI)-(i>20?7*Math.sin((i-20)/12*Math.PI):0), .024*Math.sin(i/32*2*Math.PI), 3.5*Math.sin(i/32*2*Math.PI)]
})
const smooth=(a,b,v)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t)}
function makeLetterFrames(img){
 const w=img.naturalWidth,h=img.naturalHeight
 const source=document.createElement('canvas');source.width=w;source.height=h
 const sc=source.getContext('2d',{willReadFrequently:true});sc.drawImage(img,0,0)
 const original=sc.getImageData(0,0,w,h)
 const frames=new Array(letterPose.length)
 // Smooth displacement is exactly zero outside the joint's neighborhood.
 // The pencil, fingers and the adjoining arm keep their original texture.
 // The original illustration remains connected at all points. The hand
 // moves more visibly, with the fabric yielding gradually into the sleeve.
 function weight(x,y){
  return smooth(68,104,x)*(1-smooth(181,241,x))*smooth(168,194,y)*(1-smooth(368,382,y))
 }
 function nodWeight(x,y){
  return smooth(88,112,x)*(1-smooth(467,495,x))*(1-smooth(211,250,y))*(x<160?1-smooth(145,188,y):1)
 }
 function sample(out,idx,x,y){
  const u=Math.floor(x),v=Math.floor(y),fx=x-u,fy=y-v
  const p=(v*w+u)*4
  for(let k=0;k<4;k++){
   const t=original.data
   out[idx+k]=((1-fx)*t[p+k]+fx*t[p+4+k])*(1-fy)+((1-fx)*t[p+w*4+k]+fx*t[p+w*4+4+k])*fy
  }
 }
 return function frame(i){
  if(frames[i])return frames[i]
  const [dx,dy,angle,bob]=letterPose[i]
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
  const cx=canvas.getContext('2d');const pixels=cx.createImageData(w,h)
  pixels.data.set(original.data)
  for(let y=0;y<382;y++)for(let x=68;x<495;x++){
   let ox=x,oy=y
   const f=weight(x,y)+nodWeight(x,y)
   if(f===0)continue
   // Invert the smooth source displacement so every destination pixel is
   // sampled from the original, including all pixels around the sleeve.
   for(let j=0;j<7;j++){
    const v=weight(ox,oy),n=nodWeight(ox,oy)
    const headX=-(oy-236)*angle*n,headY=((ox-275)*angle+bob)*n
    ox=x-dx*v-headX;oy=y-dy*v-headY
   }
   ox=Math.max(0,Math.min(w-1.001,ox));oy=Math.max(0,Math.min(h-1.001,oy))
   sample(pixels,(y*w+x)*4,ox,oy)
  }
  cx.putImageData(pixels,0,0);frames[i]=canvas;return canvas
 }
}
const scenes={
 collect({part,stroke,move,shape},i,active){
  const phase=i%16
  const bounce=active?[0,4,7,5,1,-3,-5,-3][phase%8]:[0,0,-1,-2,-3,-3,-2,-1][Math.floor(i/4)]
  function leg(hip,pose){
   const [x,y,a]=pose
   const knee=(hip+x)/2+Math.max(0,480-y)*.57
   const path='M'+hip+' '+(395+bounce)+' Q'+knee+' '+(441+bounce)+' '+x+' '+y
   stroke(path,55);stroke(path,35,'white')
   move(x,y,a,()=>{
    shape('M-25 -5 Q-8 9 23 -4 Q50 -10 59 10 C75 45 38 47 -10 42 Q-46 40 -35 10 Q-32 1 -25 -5Z',10)
   })
  }
  leg(211,active?walk[(phase+8)%16]:[270,472,-.31])
  leg(152,active?walk[phase]:[104,460,.39])
  part('M0 0H430V395H269L272 408L260 415L207 438L195 438L179 410L164 434L150 433L107 413L94 405L100 390H0Z',180,384,0,0,bounce)
 },
 steps({base,erase,stroke,part,shape},i){
  base()
  const head='M430 41L548 12L740 50V231L640 224L624 185L607 207L578 222Q540 237 490 219L454 193L433 174Z'
  erase(head)
  stroke('M487 227 Q534 204 586 227',10)
  const nod=[0,0,0,0,.015,.04,.063,.078,.073,.052,.026,0,-.015,-.018,-.012,0]
  part(head,537,216,nod[Math.floor(i/2)])
  erase('M318 241L386 272V341H316V298L294 285Z')
  stroke('M295 306 Q357 298 397 322',10)
  const point=[0,0,-.024,-.07,-.12,-.16,-.17,-.17,-.13,-.08,-.025,.015,.055,.07,.07,.055,.04,.048,.075,.08,.063,.025,0,0,0,0,0,0,0,0,0,0]
  // The sleeve stays fixed. The fingers rotate as one unit around the elbow.
  const a=point[i],c=Math.cos(a),s=Math.sin(a)
  function pt(x,y){return [308+(x-308)*c-(y-265)*s,265+(x-308)*s+(y-265)*c].join(' ')+' '}
  shape('M315 249 Q'+pt(389,282)+pt(377,307)+'Q'+pt(374,315)+pt(366,313)+
    'L'+pt(365,307)+'Q'+pt(378,336)+pt(363,337)+'Q'+pt(354,338)+pt(347,311)+
    'L'+pt(350,322)+'Q'+pt(322,335)+pt(329,295)+'L301 278Q304 264 315 249Z',10)
  stroke('M318 245L297 288L281 281',10)
 },
 news({letterFrame,stroke},i){
  // Use one continuous deformation of the original ink, never separate the
  // hand from its sleeve or replace it with a synthetic polygon.
  letterFrame(i)
  // Trace only during the writing motion, then fade on the return.
  const path=[]
  for(let k=0;k<=Math.min(i,20);k++){
   const [dx,dy]=letterPose[k]
   path.push((173+dx)+' '+(369+dy))
  }
  if(i>1 && i<29){
   const alpha=i<23?1:Math.max(0,(29-i)/6)
   stroke('M'+path.join('L'),4.0,'rgba(38,37,40,'+alpha+')')
  }
 }

}
for(const img of document.querySelectorAll('section .stamp,#success .stamp')){
 const id=img.closest('section')?.id||'steps',scene=scenes[id]
 if(!scene||id==='news'||id==='steps')continue // Writing is a native animated WebP; other scenes retain canvas.
 img.decode().then(()=>{
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
  const scale=id==='steps'?1:2,w=canvas.width=img.naturalWidth*scale,h=canvas.height=img.naturalHeight*scale
  canvas.className=img.className
  canvas.setAttribute('role','img');canvas.setAttribute('aria-label',img.alt||'Дети читают книгу')
  ctx.scale(2,2);ctx.lineJoin=ctx.lineCap='round'
  const base=()=>ctx.drawImage(img,0,0,w/2,h/2)
  function move(x,y,a,draw){
   ctx.save();ctx.translate(x,y);ctx.rotate(a);draw();ctx.restore()
  }
  function part(d,x,y,a,dx=0,dy=0){
   move(x+dx,y+dy,a,()=>{ctx.translate(-x,-y);ctx.clip(new Path2D(d));base()})
  }
  function erase(d){ctx.fillStyle='white';ctx.fill(new Path2D(d))}
  function stroke(d,width,color=id==='steps'?'#080808':'#262528'){
   ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke(new Path2D(d))
  }
  function shape(d,width){erase(d);stroke(d,width)}
  let letterFrames=null
  const letterFrame=i=>{
   if(!letterFrames)letterFrames=makeLetterFrames(img)
   ctx.drawImage(letterFrames(i),0,0,w/2,h/2)
  }
  const parts={part,move,stroke,erase,shape,base,letterFrame}
  let visible=false,i=0,timer=0,hot=false
  function loop(){
   const active=id==='collect'||hot||canvas.matches(':hover')
   ctx.fillStyle='white';ctx.fillRect(0,0,w/2,h/2)
   scene(parts,i,active)
   i=(i+1)%32
   timer=setTimeout(loop,id==='collect'?120:id==='steps'?95:85)
  }
  function update(){
   clearTimeout(timer)
   if(reduced.matches)base()
   else if(visible&&!document.hidden)loop()
  }
  canvas.onpointerdown=()=>hot=true
  canvas.onpointerleave=canvas.onpointerup=()=>hot=false
  base();img.replaceWith(canvas)
  new IntersectionObserver(([e])=>{visible=e.isIntersecting;update()}).observe(canvas)
  document.addEventListener('visibilitychange',update)
  reduced.addEventListener('change',update)
 }).catch(()=>{})
}
})()
