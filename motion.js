/* One continuous ink surface per drawing. Each joint has a smooth influence
   on nearby points, so there are no separate pieces or exposed cut lines. */
(()=>{
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
const scenes={
 collect(t,a){
  const step=Math.sin(t),strength=.09+.91*a
  const bob=(1.8+3*a)*Math.cos(2*t)
  return (x,y)=>{
   const leg=smooth((y-395)/61),side=1-2*smooth((x-151)/85)
   const lift=Math.max(0,side*Math.cos(t))
   const shift=step*strength
   return [leg*side*shift*21+(1-leg)*Math.sin(t)*3,
    bob*(1-leg)-leg*strength*(lift*24+side*shift*(x-(side>0?105:290))*.16)]
  }
 },
 steps(t,a){
  const trace=Math.sin(t)*(1+.3*a),nod=Math.sin(t+.7)
  return (x,y)=>{
   const finger=smooth(1-((x-360)/69)**2-((y-315)/42)**2)
   const head=smooth((x-408)/63)*smooth((244-y)/50)
   return [-12*trace*finger-.035*(y-218)*nod*head,
    (4*trace+2*Math.cos(t*2))*finger+.035*(x-536)*nod*head]
  }
 },
 news(t,a){
  const tilt=.042*Math.sin(t)*(1+.25*a)
  const write=Math.sin(t*5),travel=Math.sin(t)
  return (x,y)=>{
   const head=smooth((y<180?1:(260-y)/80))*smooth((x-103)/69)*smooth((475-x)/88)
   const hand=smooth((x-48)/58)*smooth((238-x)/69)*smooth((y-151)/61)*smooth((389-y)/43)
   return [-(y-216)*tilt*head+hand*(8*travel+write*(y-295)*.055),
    (x-268)*tilt*head+hand*(3.1*Math.cos(t*5)+travel)]
  }
 }
}
for(const img of document.querySelectorAll('section .stamp,#success .stamp')){
 const id=img.closest('section')?.id||'steps',scene=scenes[id]
 if(!scene)continue
 img.decode().then(()=>{
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true})
  const scale=id==='steps'?2:1,w=canvas.width=img.naturalWidth,h=canvas.height=img.naturalHeight
  canvas.className=img.className
  canvas.setAttribute('role','img');canvas.setAttribute('aria-label',img.alt||'Дети читают книгу')
  ctx.drawImage(img,0,0)
  const original=ctx.getImageData(0,0,w,h),src=original.data,frame=ctx.createImageData(w,h),dst=frame.data
  const size=8*scale,columns=Math.ceil(w/size)+1
  let upper=new Float32Array(columns*2),lower=upper.slice()
  function draw(pose){
   function row(buf,y){
    for(let i=0;i<columns;i++){
     const [dx,dy]=pose(i*8,y/scale)
     buf[i*2]=dx*scale;buf[i*2+1]=dy*scale
    }
   }
   row(lower,0)
   for(let y=0;y<h;y++){
    if(y%size===0){const swap=upper;upper=lower;lower=swap;row(lower,y+size)}
    const f=y%size/size
    let u=0,v=0
    for(let x=0,j=2;x<w;x+=size,j+=2){
     const left=u,top=v
     u=upper[j]*(1-f)+lower[j]*f;v=upper[j+1]*(1-f)+lower[j+1]*f
     const end=Math.min(w,x+size)
     if(!left&&!top&&!u&&!v){
      const offset=(y*w+x)*4
      for(let d=offset;d<offset+(end-x)*4;d++)dst[d]=src[d]
      continue
     }
     for(let q=x;q<end;q++){
      const r=(q-x)/size
      const sx=Math.max(0,Math.min(w-1.001,q-left-r*(u-left)))
      const sy=Math.max(0,Math.min(h-1.001,y-top-r*(v-top)))
      const ix=sx|0,iy=sy|0,fx=sx-ix,fy=sy-iy
      const k=(iy*w+ix)*4,l=k+w*4,d=(y*w+q)*4
      for(let c=0;c<3;c++)
       dst[d+c]=(src[k+c]*(1-fx)+src[k+4+c]*fx)*(1-fy)+(src[l+c]*(1-fx)+src[l+4+c]*fx)*fy
      dst[d+3]=255
     }
    }
   }
   ctx.putImageData(frame,0,0)
  }
  let visible=false,t=0,last=0,raf=0,hot=false,a=0
  function loop(now){
   if(now-last>=62){
    const dt=Math.min(now-last,85)/1000
    a+=((hot||canvas.matches(':hover')?1:0)-a)*Math.min(1,dt*7)
    t+=dt*(id==='collect'?2.4+4.4*a:id==='steps'?2.4:1.95)
    draw(scene(t,a));last=now
   }
   raf=requestAnimationFrame(loop)
  }
  function update(){
   cancelAnimationFrame(raf)
   if(reduced.matches)ctx.putImageData(original,0,0)
   else if(visible&&!document.hidden)raf=requestAnimationFrame(loop)
  }
  canvas.onpointerdown=()=>hot=true
  canvas.onpointerleave=canvas.onpointerup=()=>hot=false
  img.replaceWith(canvas)
  new IntersectionObserver(([e])=>{visible=e.isIntersecting;update()}).observe(canvas)
  document.addEventListener('visibilitychange',update)
  reduced.addEventListener('change',update)
 }).catch(()=>{})
}
})()
