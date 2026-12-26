(()=>{
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
// Ankle positions and shoe angles from heel contact through toe-off and swing.
const walk=[
 [245,481,-.16],[228,485,0],[210,485,0],[192,485,0],
 [174,485,0],[156,485,0],[138,480,.10],[120,469,.27],
 [109,453,.43],[111,443,.49],[127,437,.41],[153,434,.28],
 [180,435,.07],[205,444,-.14],[226,458,-.23],[241,472,-.20]
]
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
 news({base,erase,stroke,part,shape},i){
  base()
  const head='M76 0H506V105L467 129L438 129L421 135L401 145L400 160L427 186L406 222L367 222L358 219L345 231Q276 280 204 231L174 204L149 169L147 116L86 125Z'
  const hand='M100 191H146L164 253L162 267L182 332L181 374H157L138 347Q91 346 91 302Q88 272 121 259L100 231Z'
  erase(head);erase(hand)
  erase('M14 392L70 332L70 244L155 247L179 286L191 335L185 374H70L42 400L14 399Z')
  erase('M194 230Q278 250 356 229L350 245Q280 266 195 244Z')
  stroke('M190 244Q276 256 353 237M25 409L116 311L205 313',10)
  const tilt=[0,0,-.01,-.025,-.04,-.055,-.065,-.066,-.065,-.06,-.045,-.02,0,.02,.034,.04,.04,.04,.03,.015,0,0,0,.012,.02,.02,.01,0,0,0,0,0]
  part(head,271,218,tilt[i],0,4)
  // A short second line grows from the point of the pencil. Lift to return.
  const pen=[[151,361],[153,357],[156,355],[159,358],[161,362],[164,364],[167,363],[169,358],[171,357],[173,360],[175,365],[178,365],[180,363],[182,360],[185,361],[187,366],[190,367],[193,364],[196,364],[198,366],[201,366],[202,363],[201,358],[198,353],[191,350],[183,348],[173,347],[164,347],[157,348],[151,350],[150,353],[150,356]]
  const [x,y]=pen[i]
  if(i&&i<29)stroke('M'+pen.slice(0,Math.min(21,i+1)).map(p=>p.join(' ')).join('L'),6)
  const angle=(174-x)*.003
  const wristX=x-17+90*angle,wristY=y-82
  shape('M173 260L'+(wristX-10)+' '+(wristY-20)+'L'+wristX+' '+(wristY+40)+'L208 294Z',10)
  part(hand,173,366,angle,x-173,y-366)

 }
}
for(const img of document.querySelectorAll('section .stamp,#success .stamp')){
 const id=img.closest('section')?.id||'steps',scene=scenes[id]
 if(!scene)continue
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
  const parts={part,move,stroke,erase,shape,base}
  let visible=false,i=0,timer=0,hot=false
  function loop(){
   const active=hot||canvas.matches(':hover')
   ctx.fillStyle='white';ctx.fillRect(0,0,w/2,h/2)
   scene(parts,i,active)
   i=(i+1)%32
   timer=setTimeout(loop,id==='collect'?(active?63:110):id==='steps'?95:85)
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
