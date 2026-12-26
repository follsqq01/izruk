/* Each stamp is articulated at the joints in the original drawing. */
(()=>{
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const tau=2*Math.PI
const scenes={
 collect:{w:430,h:540,draw({layer},t,active){
  const cycle=t*tau,step=Math.sin(cycle),stride=active?.62:.028
  const lift=active?8*Math.cos(cycle*2):2*Math.sin(t*3)
  // The two legs turn behind the lower edge of the shorts.
  layer('M45 419 L99 419 L108 402 L164 425 L169 467 L153 535 H35 Z',132,410,-stride*(1+step),0,lift-5*Math.max(0,step))
  layer('M192 425 L261 397 L361 446 L352 537 H225 Z',230,408,stride*(1+step),0,lift-5*Math.max(0,-step))
  layer('M0 0 H430 V411 L273 411 L260 419 L195 447 L180 421 L164 441 L87 409 H0 Z',183,398,.012*step,0,lift)
 }},
 steps:{w:768,h:512,draw({ctx,base,layer,line},t,active){
  base()
  // Restore the edge of the page behind the moving hand.
  const arm='M313 245 Q400 276 381 317 L376 320 L379 341 L343 339 L316 322 L320 298 L299 283 Z'
  ctx.fillStyle='white';ctx.fill(new Path2D(arm))
  line('M311 305 Q363 300 397 322',8,'#080808')
  const s=Math.sin(t*tau)
  layer('M313 244 Q397 277 381 315 L374 318 L376 341 H346 L321 329 L321 301 L300 283 Z',304,266,(active?.135:.09)*s,0,2+2*s)
 }},
 news:{w:605,h:470,draw({ctx,base,layer,line},t,active){
  base()
  const head='M88 0 H500 V112 L423 108 L420 222 L354 222 Q282 291 177 223 L134 210 L145 111 L75 125 Z'
  const hand='M97 185 H151 L184 310 L189 373 L140 374 L79 327 L87 276 L105 254 Z'
  ctx.fillStyle='white';ctx.fill(new Path2D(head));ctx.fill(new Path2D(hand))
  line('M196 236 Q265 268 348 235',10)
  line('M78 348 L104 320 L189 314',9)
  const a=Math.sin(t*tau),b=Math.sin(t*tau*5)
  layer(head,273,236,a*(active?.073:.045))
  layer(hand,164,293,.062*b,8*a+2*b,7+4*Math.cos(t*tau*5))
 }}
}
for(const img of document.querySelectorAll('section .stamp')){
 const section=img.closest('section'),id=section.id,scene=scenes[id]
 if(!scene)continue
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
 const {w,h}=scene
 canvas.width=w*2;canvas.height=h*2;canvas.className=img.className
 canvas.setAttribute('role','img');canvas.setAttribute('aria-label',img.alt)
 const base=()=>ctx.drawImage(img,0,0,w,h)
 function layer(path,x,y,a=0,dx=0,dy=0){
  ctx.save();ctx.translate(x+dx,y+dy);ctx.rotate(a);ctx.translate(-x,-y)
  ctx.clip(new Path2D(path));base();ctx.restore()
 }
 function line(d,width,color='#272629'){
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.stroke(new Path2D(d))
 }
 const parts={ctx,base,layer,line}
 let visible=false,clock=0,prev=0,raf=0,hot=false
 function loop(now){
  if(now-prev>55){
   const active=hot||canvas.matches(':hover')
   clock+=Math.min(now-prev,85)/1000*(id==='collect'?(active?1.08:.37):id==='steps'?.38:.31)
   prev=now
   ctx.setTransform(2,0,0,2,0,0);ctx.clearRect(0,0,w,h)
   scene.draw(parts,clock,active)
  }
  raf=requestAnimationFrame(loop)
 }
 function update(){
  cancelAnimationFrame(raf)
  if(reduced.matches){ctx.setTransform(2,0,0,2,0,0);base();return}
  if(visible&&!document.hidden)raf=requestAnimationFrame(loop)
 }
 canvas.onpointerdown=()=>hot=true
 canvas.onpointerleave=canvas.onpointerup=()=>hot=false
 img.decode().then(()=>{
  img.replaceWith(canvas)
  new IntersectionObserver(([e])=>{visible=e.isIntersecting;update()}).observe(canvas)
  document.addEventListener('visibilitychange',update)
  reduced.addEventListener('change',update)
 }).catch(()=>{})
}
})()
