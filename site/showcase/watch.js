import * as T from 'three'
import parts from './parts.json'
import {vertex,fragment} from './surface.js'
const $=s=>document.querySelector(s)
const stage=$('main'),product=$('#product'),canvas=$('canvas'),dial=$('dialog'),nav=[...document.querySelectorAll('nav button')]
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const P=Math.PI,TAU=2*P, limit=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t
function smooth(x){x=limit(x);return x*x*(3-2*x)}
const mini=location.search.includes('object'), spanish=document.documentElement.lang.startsWith('es')
if(new URLSearchParams(location.search).get('from')==='home' && $('#return')){
 $('#return').href=spanish?'/es#projects':'/#projects'
}
let inView=!mini,played=false,reveal=0,hover=0
if(mini){
 document.body.classList.add('small')
 // Let the visitor see the two halves separate and latch once, on entering Projects.
 new IntersectionObserver(([entry])=>{
  inView=entry.isIntersecting
  if(!played && entry.intersectionRatio>=.64 && window.parent!==window){
   played=true
   if(!reduced.matches)reveal=6.5
  }
  dirty=true
 },{threshold:[0,.64]}).observe(stage)
 window.addEventListener('message',e=>{
  if(e.origin!==location.origin||e.source!==window.parent)return
  if(Number.isFinite(e.data?.angle)){
   played=true;reveal=0;goalY=e.data.angle;hover=0;dirty=true
  }else if(Number.isFinite(e.data?.hover)){
   hover=e.data.hover;dirty=true
  }
 })
}
const labels=!spanish?[
 ['Meridiano','Brushed steel · Midnight blue · 40 mm','Explore the watch','Meridiano watch with a midnight blue dial'],
 ['Movement','Automatic rotor · Exhibition back','See the parts','Rotor, balance and gear train'],
 ['Exploded view','From crystal to movement','Back to the start','Exploded watch assembly']
]:[
 ['Meridiano','Acero cepillado · Azul noche · 40 mm','Explorar el reloj','Reloj Meridiano con esfera azul noche'],
 ['Movimiento','Rotor automático · Fondo transparente','Ver el despiece','Vista posterior del rotor, volante y engranajes'],
 ['Despiece','Del cristal al movimiento','Volver al inicio','Reloj desmontado en capas, con caja, agujas y movimiento']
]
let w,h,mobile,step=0,phase=0,target=0,drag=null,ry=0,rx=0,goalY=0,goalX=0,distance=0,vx=0,vy=0,spin=0
let zoom=0,zoomGoal=0,press=null
let renderer,scene,root,cam,material,depth,shadowMap,lightCam,meshes=[],ready=false,dirty=true,probe=true
const action=$('#next'),cue=$('#drag')
cue.disabled=true
function range(){return Math.max(1,document.documentElement.scrollHeight-innerHeight)}
function go(i){
 spin=0;goalY=goalX=zoomGoal=0;drag=null;press=null;dirty=true
 window.scrollTo({top:range()*limit(i,0,2)/2,behavior:reduced.matches?'instant':'smooth'})
}
function labelsFor(i){
 step=i;stage.dataset.step=i
 const [title,note,next,alt]=labels[i]
 $('h1').textContent=title;$('#copy p').textContent=note;$('#next strong').textContent=next
 $('#count span').textContent='0'+(i+1);product.setAttribute('aria-label',alt)
 nav.forEach((b,n)=>{if(n===i)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')})
 if(!ready)stage.style.setProperty('--progress',((i+1)/3*100)+'%')
}
function track(){
 const now=limit(scrollY/range()*2,0,2)
 if(Math.abs(now-target)>.001){spin=0;goalX=goalY=zoomGoal=0;drag=null;press=null;product.classList.remove('grip')}
 target=now
 if(!ready||reduced.matches){labelsFor(Math.round(now));phase=Math.round(now)}
 dirty=true
}
// Downsample in the GPU so small hands and polished bevels stay smooth at CSS size.
let fine,screen,flat
function setupThumbnail(){
 fine=new T.WebGLRenderTarget(1,1)
 flat=new T.OrthographicCamera(-1,1,1,-1,0,2)
 screen=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
   uniforms:{photo:{value:fine.texture}},depthTest:false,depthWrite:false,
   vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:`uniform sampler2D photo;
   void main(){
    ivec2 p=ivec2(gl_FragCoord.xy)*3;
    vec4 col=vec4(0.);
    for(int x=0;x<3;x++)for(int y=0;y<3;y++)col+=texelFetch(photo,p+ivec2(x,y),0);
    gl_FragColor=col/9.;
   }`
 }))
 screen.frustumCulled=false
}
function layout(){
 w=stage.clientWidth;h=stage.clientHeight;mobile=matchMedia('(max-aspect-ratio:11/10)').matches
 if(renderer){
  renderer.setPixelRatio(mini?Math.min(devicePixelRatio,2,Math.sqrt(342000/(w*h))):Math.min(2.3,Math.sqrt(3250000/(w*h))))
  renderer.setSize(w,h,false)
  if(mini)fine.setSize(canvas.width*3,canvas.height*3)
  cam.left=-w/2;cam.right=w/2;cam.top=h/2;cam.bottom=-h/2;cam.updateProjectionMatrix()
 }
 probe=dirty=true;track()
}
window.addEventListener('scroll',track,{passive:true});window.addEventListener('resize',layout)
window.addEventListener('pageshow',layout)
reduced.onchange=layout
$('#logo').onclick=()=>go(0)
nav.forEach((b,i)=>b.onclick=()=>go(i))
action.onclick=()=>go((step+1)%3)
$('#spec').onclick=()=>dial.showModal()
$('#close').onclick=()=>dial.close()
dial.addEventListener('click',e=>{if(e.target===dial)dial.close()})
window.addEventListener('keydown',e=>{
 if(dial.open||e.ctrlKey||e.metaKey||e.altKey)return
 const plus=['ArrowDown','ArrowRight','PageDown'].includes(e.key),minus=['ArrowLeft','ArrowUp','PageUp'].includes(e.key)
 if(plus||minus){e.preventDefault();go(step+(plus?1:-1))}
 if(e.key==='Escape'){spin=0;goalY=goalX=zoomGoal=0;dirty=true}
 if(e.key==='Home'||e.key==='End'){e.preventDefault();go(e.key==='Home'?0:2)}
})
cue.onclick=()=>{
 if(reduced.matches){goalY=goalY===0?P:0}
 else{spin=1;goalY=ry}
 goalX=zoomGoal=0;dirty=true
}
product.onpointerdown=e=>{
 if(!ready||!e.isPrimary||e.button!==0)return
 spin=0;goalY=ry;goalX=rx;product.setPointerCapture(e.pointerId)
 press=[e.clientX,e.clientY]
 drag=[e.clientX,e.clientY,ry,rx];product.classList.add('grip')
}
product.onpointermove=e=>{
 if(drag){
  if(press&&Math.hypot(e.clientX-press[0],e.clientY-press[1])<5)return
  press=null
  goalY=drag[2]+(e.clientX-drag[0])*TAU/(mobile?w*.93:w*.48)
  goalX=limit(drag[3]+(e.clientY-drag[1])*3.5/h,-1.23,1.23)
 }else if(e.pointerType==='mouse'){vx=(e.clientX/w-.5)*.13;vy=(e.clientY/h-.5)*.105}
 dirty=true
}
product.onpointerleave=()=>{vx=vy=0}
function release(){drag=press=null;product.classList.remove('grip')}
product.onpointercancel=release
product.onpointerup=e=>{
 if(press&&Math.abs(e.clientX/w-(mobile?.5:.66))<(mobile?.46:.243)&&Math.abs(e.clientY/h-(mobile?.38:.48))<(mobile?.23:.41)){
   zoomGoal=1-zoomGoal;dirty=true
 }
 release()
}
product.ondblclick=e=>e.preventDefault()

function graphics(){
 const art=document.createElement('canvas');art.width=art.height=2048
 const ctx=art.getContext('2d')
 ctx.fillStyle='black';ctx.fillRect(0,0,2048,2048);ctx.fillStyle='white';ctx.textAlign='center';ctx.textBaseline='middle'
 ctx.font='89px Roman,serif';ctx.letterSpacing='21px';ctx.fillText('GÄRTNER',1035,555);ctx.font='540 34px Sans';ctx.letterSpacing='15px';ctx.fillText('WATCHES',1032,654)
 ctx.font='540 45px Sans,sans-serif';ctx.letterSpacing='14px';ctx.fillText('AUTOMATIC',1031,1464)
 const t=new T.CanvasTexture(art);t.anisotropy=4;return t
}
function unpack(buffer,part){
 const {count,start,size}=part
 const r=new DataView(buffer),g=new T.BufferGeometry(),pos=new Float32Array(count*3),norm=new Int8Array(count*3),id=new Uint8Array(count)
 for(let j=0;j<count;j++){
  const p=start+j*10
  for(let k=0;k<3;k++){
    pos[3*j+k]=r.getInt16(p+k*2,true)/500
    norm[3*j+k]=r.getInt8(p+6+k)
  }
  id[j]=r.getUint8(p+9)
 }
 g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(norm,3,true))
 g.setAttribute('alloy',new T.BufferAttribute(id,1))
 g.setIndex(new T.BufferAttribute(new Uint16Array(buffer,start+count*10,size),1))
 const obj=new T.Mesh(g,material)
 obj.name=part.name;obj.userData=part
 root.add(obj);meshes.push(obj)
}
async function init(){
 const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:true})
 if(!gl)return fallback()
 canvas.addEventListener('webglcontextlost',fallback)
 const [buffer]=await Promise.all([fetch('/watches/media/calibre.bin').then(r=>{if(!r.ok)throw Error('Modelo no disponible');return r.arrayBuffer()}),document.fonts.load('80px Roman'),document.fonts.load('540 45px Sans')])
 renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true})
 cam=new T.OrthographicCamera(-1,1,1,-1,1,24000);cam.position.z=12000
 scene=new T.Scene();root=new T.Group();scene.add(root)
 lightCam=new T.OrthographicCamera(-1,1,1,-1,1,24000)
 shadowMap=new T.WebGLRenderTarget(1536,1536,{depthTexture:new T.DepthTexture(1536,1536),minFilter:T.NearestFilter,magFilter:T.NearestFilter})
 depth=new T.MeshBasicMaterial({side:T.DoubleSide})
 const uniforms={lightMatrix:{value:new T.Matrix4()},shade:{value:shadowMap.depthTexture},angle:{value:new T.Vector3()},direction:{value:new T.Vector2()},separate:{value:0},typePlate:{value:graphics()},glare:{value:0},paper:{value:mini?1:0}}
 material=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,uniforms,side:T.DoubleSide})
 if(mini)setupThumbnail()
 for(const p of parts)unpack(buffer,p)
 layout();ready=true;cue.disabled=false;dirty=true
 requestAnimationFrame(loop)
}
function fallback(){ready=false;stage.classList.remove('live');cue.disabled=true;track()}
let panX=0,panY=0,last=0,elapsed=0
const pi3=new T.Vector3()
// Retain Meridiano's virtual studio coordinates. Only the camera pulls back
// to fit the silhouette as both articulated bracelet halves open.
function fitBracelet(){
 root.updateMatrixWorld(true)
 let left=Infinity,right=-Infinity,top=-Infinity,bottom=Infinity
 for(const mesh of meshes){
  if(!/^(Brazalete|Cierre|Corona|Carrura|Bisel|Fondo)/.test(mesh.name))continue
  const m=mesh.matrixWorld.elements,points=mesh.geometry.attributes.position.array
  for(let i=0;i<points.length;i+=21){
   const a=points[i],b=points[i+1],c=points[i+2]
   const x=m[0]*a+m[4]*b+m[8]*c+m[12]
   const y=m[1]*a+m[5]*b+m[9]*c+m[13]
   left=Math.min(left,x);right=Math.max(right,x)
   top=Math.max(top,y);bottom=Math.min(bottom,y)
  }
 }
 const extent=Math.max((right-left)/(.88*w),(top-bottom)/(.92*h))
 cam.position.x=(left+right)/2
 cam.position.y=(top+bottom)/2
 cam.zoom=1/extent;cam.updateProjectionMatrix()
}
// Solve the symmetric four pivots in the YZ plane. Both spring bars stay
// fixed to the case and the blades stay pinned to the bridge and end links.
function deployment(t){
 const alpha=t*2.56
 const dy=-17.35,dz=-4.25
 const endpoint=19.6+dy*Math.cos(alpha)-dz*Math.sin(alpha)
 const beta=Math.asin((endpoint-21)/Math.hypot(18.75,47.75))+Math.atan2(18.75,47.75)
 const h=-2.6-18.75*Math.sin(beta)-47.75*Math.cos(beta)
 const lift=h-(dy*Math.sin(alpha)+dz*Math.cos(alpha))+46.1
 return {alpha,beta,lift}
}
function aroundBar(obj,angle,y,z,lift=0){
 obj.rotation.x=angle
 obj.position.y+=y*(1-Math.cos(angle))+z*Math.sin(angle)
 obj.position.z+=z*(1-Math.cos(angle))-y*Math.sin(angle)+lift
}
function frame(dt){
 const still=reduced.matches
 const ease=still?1:1-Math.exp(-dt*11)
 if(mini){
  reveal=still?0:Math.max(0,reveal-dt)
  const t=6.5-reveal
  target=limit((t-.21)/2.35)*(1-limit((t-3.03)/3.13))
 }
 phase=mix(phase,target,ease)
 if(Math.abs(phase-target)<.0006)phase=target
 if(spin){
   const remaining=Math.max(0,spin-dt/1.72)
   goalY+=TAU*(smooth(spin)-smooth(remaining));spin=remaining
   if(!spin){const full=TAU*Math.round(goalY/TAU);goalY-=full;ry-=full}
 }
 ry=mix(ry,goalY,drag?.52:ease);rx=mix(rx,goalX,drag?.52:ease)
 if(still){ry=goalY;rx=goalX}
 panX=mix(panX,still?0:vx,ease*.56);panY=mix(panY,still?0:vy,ease*.56)
 zoom=mix(zoom,zoomGoal,ease);stage.classList.toggle("zoom",zoom>.1)
 const n=Math.round(phase)
 if(n!==step)labelsFor(n)
 if(dirty||phase!==target||stage.dataset.shown!==String(phase)){stage.style.setProperty("--progress",((1+phase)/3*100)+"%");stage.dataset.shown=phase}
 const a=smooth(phase),b=smooth(phase-1),explode=smooth((phase-1.06)/.94)
 const macro=Math.sin(phase*P)**2


 const vw=mini?1568:w,vh=mini?1003:h,portrait=!mini&&mobile
 const tx=portrait?.5:mix(.657,.691,a)+.005*b
 const ty=portrait?(h<=640?.376:.379):mix(.467,.495,a)
 const diam=portrait?Math.min(w*.847,h*.37):Math.min(vw*.477,vh*.734)

 const scale=1+.041*a-.454*b+macro*(phase<=1?.07:0)
 const size=diam/40*scale*(1+zoom*(portrait?.68:.61))
 const leanX=-.277+.48*a-.3*b+panY+(mini?0:.013*Math.sin(elapsed*.61))
 const leanY=-.309-(mini?2.84:2.025)*a+.342*b+panX+(mini?hover:.022*Math.sin(elapsed*.66))
 const leanZ=-.263+.375*a+.36*b
 root.scale.setScalar(size)
 root.position.set((tx-.5)*vw,(.5-ty)*vh,0)
 root.rotation.set(leanX+rx,leanY+ry,leanZ,'ZXY')
 const pivot=material.uniforms.angle.value
 pivot.set(-TAU*((10+9.6/60)/12+elapsed/43200),-TAU*(9.6/60+elapsed/3600),-TAU*(36/60+elapsed/60))
 material.uniforms.direction.value.set(leanY+ry,leanX+rx)
 material.uniforms.separate.value=explode
 // Dragging inspects the latched watch. The presentation opens it in profile.
 const unfold=mini?smooth((reveal-3.28)/.42)*smooth((phase-.19)/.28)*(1-smooth((phase-.57)/.29)):smooth((phase-.13)/.74)
 const {alpha,beta,lift}=deployment(unfold)
 const partsByHand={Horas:pivot.x,Minutos:pivot.y,Segundero:pivot.z}
 for(const obj of meshes){
   const {name,center,travel,rpm}=obj.userData
   obj.position.fromArray(center).addScaledVector(pi3.fromArray(travel),explode)
   if(name.startsWith('Brazalete')||name.startsWith('Cierre')){
     const sign=name.endsWith('06')?-1:1
     if(name.startsWith('Brazalete'))aroundBar(obj,sign*beta,sign*21,-2.6)
     else if(name==='Cierre puente')obj.position.z+=lift
     else aroundBar(obj,sign*alpha,sign*19.6,-46.1,lift)
   }else if(name in partsByHand)obj.rotation.z=partsByHand[name]
   else if(rpm===100)obj.rotation.z=.78*Math.sin(elapsed*P*5)
   else if(rpm===101)obj.rotation.z=.72*Math.sin(elapsed*1.3)+.15*Math.sin(elapsed*2.9)-.3*ry
   else if(rpm)obj.rotation.z=elapsed*TAU*rpm/60
 }
 if(mini)fitBracelet()
 // The depth pass excludes the transparent crystal.
 const lightSize=(58+10*unfold)*size
 lightCam.left=lightCam.bottom=-lightSize;lightCam.right=lightCam.top=lightSize
 lightCam.near=size*37;lightCam.far=size*189
 lightCam.position.set(-.41,.54,1).normalize().multiplyScalar(size*110).add(root.position)
 lightCam.lookAt(root.position);lightCam.updateProjectionMatrix();lightCam.updateMatrixWorld()
 material.uniforms.lightMatrix.value.multiplyMatrices(lightCam.projectionMatrix,lightCam.matrixWorldInverse)
 const crystal=root.getObjectByName('Cristal')
 crystal.visible=false;root.getObjectByName('Fondo').visible=!(phase>.36&&phase<1.6)
 scene.overrideMaterial=depth;renderer.setRenderTarget(shadowMap);renderer.render(scene,lightCam)
 crystal.visible=true;root.getObjectByName('Fondo').visible=true
 scene.overrideMaterial=null;renderer.setRenderTarget(mini?fine:null);renderer.render(scene,cam)
 if(mini){renderer.setRenderTarget(null);renderer.render(screen,flat)}
 if(probe){
  const gl=renderer.getContext(),sample=new Uint8Array(4)
  gl.readPixels(Math.floor(tx*gl.drawingBufferWidth),Math.floor((1-ty)*gl.drawingBufferHeight),1,1,gl.RGBA,gl.UNSIGNED_BYTE,sample)
  if(sample[3]||mini||phase>.02||ry||rx)stage.classList.add('live');else fallback()
  probe=false
 }
}
function loop(time){
 if(!ready)return
 requestAnimationFrame(loop)
 if(dial.open||document.hidden||(reduced.matches&&!dirty))return
 const dt=last?Math.min(.18,(time-last)/1000):.016
 if(mini){
  if(!inView&&!dirty)return
  if(!dirty&&!reveal&&phase===target&&Math.abs(ry-goalY)<.0001&&time-last<110)return
 }
 if(!dirty&&dt<((spin||drag||Math.abs(phase-target)>.002||Math.abs(zoom-zoomGoal)>.002||Math.abs(ry-goalY)>.003)?.013:.03))return
 last=time;dirty=false
 if(!reduced.matches)elapsed+=dt
 try{frame(dt)}catch(e){console.error(e);fallback()}
}
layout();init().catch(e=>{console.error(e);fallback()})
