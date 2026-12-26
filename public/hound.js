(()=>{
 const button=document.querySelector('.hound'), picture=button.querySelector('img')
 const ctx=button.querySelector('canvas').getContext('2d',{willReadFrequently:true})
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 // The original illustration is the registration guide for each ink pose.
 // Rotate the original ink increasingly towards the tip. Pixels at the joint stay fixed.
 const tails=[], poses=new Map()
 const wag=[0,1,2,3,4,5,5,4,3,2,1,0]
 let ink
 function prepare(){
  const source=document.createElement('canvas')
  source.width=200;source.height=202
  const pen=source.getContext('2d',{willReadFrequently:true})
  pen.clip(new Path2D('M0 0 H200 V119 L175 161 L140 185 L70 204 H0 Z'))
  pen.drawImage(picture,70,45)
  const pixels=pen.getImageData(0,0,200,202).data
  for(const angle of [0,.24,.52,.86,1.22,1.51]){
   const tile=document.createElement('canvas')
   tile.width=200;tile.height=232
   const c=tile.getContext('2d'),frame=c.createImageData(200,232)
   for(let y=0;y<232;y++)for(let x=0;x<200;x++){
    const dx=x-152,dy=y-172,r=Math.hypot(dx,dy)
    const a=angle*Math.max(0,Math.min(1,(r-22)/76))
    const u=Math.round(152+dx*Math.cos(a)-dy*Math.sin(a))
    const v=Math.round(172+dx*Math.sin(a)+dy*Math.cos(a))
    if(u<0||u>=200||v<0||v>=202)continue
    const j=(v*200+u)*4,k=(y*200+x)*4
    for(let n=0;n<4;n++)frame.data[k+n]=pixels[j+n]
   }
   c.putImageData(frame,0,0)
   tails.push(tile)
  }
  const grain=document.createElement('canvas')
  grain.width=32;grain.height=42
  grain.getContext('2d').drawImage(picture,434,103,32,42,0,0,32,42)
  ink=ctx.createPattern(grain,'repeat')
 }
 function roughen(){
  // Disturb only the edges of the moving legs. Keep the same grain across frames.
  const patch=ctx.getImageData(0,202,540,168),copy=patch.data.slice()
  for(let y=2;y<166;y++)for(let x=2;x<538;x++){
   const k=4*(y*540+x)
   const dx=Math.round(.8*Math.sin(.28*y+.18*x)+.45*Math.sin(1.82*x+y))
   const dy=Math.round(.9*Math.sin(x*.31-y*.21)+.52*Math.cos(1.46*y+x))
   for(let n=0;n<4;n++)patch.data[k+n]=copy[k+4*(dy*540+dx)+n]
  }
  ctx.putImageData(patch,0,202)
 }
 const body=new Path2D('M70 140 L105 116 L129 84 L200 -2 H670 V296 H491 L483 183 L439 195 L360 206 L233 207 L115 200 L69 195 L33 166 Z')
 const standing=new Path2D('M70 140 L105 116 L129 84 L200 -2 H670 V296 H0 V159 Z')
 // Hip-to-paw offsets in twelve successive contact, push and flight frames.
 const paws=[[55,40],[37,53],[13,62],[-15,62],[-45,49],[-63,30],[-69,15],[-47,13],[-18,23],[6,33],[33,27],[56,25]]
 function leg(x,y,i,back){
  const [dx,dy]=paws[i%12]
  ctx.save();ctx.translate(x,y)
  ctx.rotate(-Math.atan2(dx,dy))
  ctx.scale(1,Math.hypot(dx,dy)/62)
  const foot=new Path2D('M-17 0 Q-24 26 -20 47 C-18 68 29 66 30 51 Q31 41 13 40 Q10 26 17 0')
  ctx.fillStyle=back?'#efefef':'white';ctx.fill(foot);ctx.stroke(foot)
  ctx.restore()
 }
 function paint(i,run){
  if(!ink)prepare()
  const key=run?i+10:wag[i]
  if(poses.has(key)){ctx.putImageData(poses.get(key),0,0);return}
  ctx.clearRect(0,0,760,370)
  ctx.save()
  const bob=[-6,1,7,9,6,-1,-10,-15,-13,-10,-7,-6][i]
  ctx.translate(70,45+(run?bob:0))
  ctx.strokeStyle=ink;ctx.lineWidth=12;ctx.lineJoin='round';ctx.lineCap='round'
  ctx.drawImage(tails[run?[4,4,3,3,2,2,3,4,5,5,5,4][i]:wag[i]],-70,-45)
  if(run){
   leg(120,207,(i+8)%12,true);leg(410,204,(i+2)%12,true)
   ctx.fillStyle='white'
   const belly=new Path2D('M65 193 Q133 204 194 216 Q320 249 448 196 L444 164 L94 166 Z')
   ctx.fill(belly)
   ctx.stroke(new Path2D('M65 193 Q133 204 194 216 Q320 249 448 196'))
   leg(87,197,(i+6)%12,false);leg(375,217,i,false)
  }
  ctx.clip(run?body:standing);ctx.drawImage(picture,0,0)
  ctx.restore()
  if(run)roughen()
  poses.set(key,ctx.getImageData(0,0,760,370))
 }
 let frame=0,mode='',hover=false
 function reset(){
  cancelAnimationFrame(frame);mode=''
  button.style.transform='';button.classList.remove('play')
 }
 function start(run){
  if(mode==='run'||!picture.naturalWidth)return
  reset()
  if(reduce.matches){if(run){paint(3,false);button.classList.add('play');setTimeout(reset,360)}return}
  mode=run?'run':'wag'
  const t0=performance.now(),w=button.offsetWidth
  const distance=button.parentElement.clientWidth
  const edge=parseFloat(getComputedStyle(button.parentElement).paddingRight)
  const out=w+edge, entry=distance-edge, speed=Math.max(370,w*2.35)
  let last=-1
  button.classList.add('play')
  function tick(now){
   const t=Math.max(0,now-t0),step=Math.floor(t/(run?38:55))
   if(run){
    const x=t*speed/1000
    if(x>=out+entry+speed*.16){reset();return}
    const shift=x<out?x:Math.min(0,x-out-entry-speed*.16)
    button.style.transform='translateX('+shift+'px)'
   }else if(!hover&&!button.matches(':focus-visible')){reset();return}
   if(step!==last){paint(step%12,run);last=step}
   frame=requestAnimationFrame(tick)
  }
  tick(t0)
 }
 button.onpointerenter=e=>{if(e.pointerType==='mouse'){hover=true;start(false)}}
 button.onpointerleave=()=>{hover=false}
 button.onfocus=()=>{if(button.matches(':focus-visible'))start(false)}
 button.onclick=()=>start(true)
 window.addEventListener('hashchange',reset)
 reduce.addEventListener('change',reset)
})()
