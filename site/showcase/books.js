
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
let data
const pi=Math.PI
const colors=['#263b2f','#602932','#192d48']
const TAU=pi*2
function tex(w,h,draw){
 const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d',{willReadFrequently:true}),w,h)
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 return map
}
function cloth(ctx,w,h,color){
 ctx.fillStyle=color;ctx.fillRect(0,0,w,h)
 const pixels=ctx.getImageData(0,0,w,h)
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const a=4*(j*w+i),n=(Math.random()-.5)*26+5*Math.sin(i*1.9)+6*Math.sin(j*1.7)+((i+j)%2?5:-4)
   for(let k=0;k<3;k++)pixels.data[a+k]+=n
 }
 ctx.putImageData(pixels,0,0)
}
function foil(c,w){
 const gold=c.createLinearGradient(0,0,w,0)
 ;['#9a6a2b','#ffe09a','#deb96e','#ffedbc','#ae762c','#f6d68b'].forEach((v,i)=>gold.addColorStop(i*.2,v))
 return gold
}
function panel(i,standing){
 return tex(1600,1080,(ctx,w,h)=>{
   cloth(ctx,w,h,colors[i])
   if(standing){ctx.translate(0,h);ctx.rotate(-pi/2);[w,h]=[h,w]}
   const x=standing?139:150,y=standing?176:100
   const iw=w-x-(standing?110:150),ih=h-y-(standing?219:152)
   ctx.strokeStyle=foil(ctx,w);ctx.lineWidth=6;ctx.strokeRect(x-4,y-4,iw+8,ih+8)
   ctx.lineWidth=1.5;ctx.strokeRect(x-15,y-15,iw+30,ih+30)
   ctx.fillStyle=foil(ctx,w);ctx.font='42px Georgia';ctx.textAlign='center';ctx.letterSpacing='8px'
   ctx.fillText('LAUTARO GÄRTNER',w/2+10,h-(standing?90:62))
   if(standing){
    const g=ctx.createLinearGradient(0,0,95,0)
    ;['#0008','#fff1','#0000','#0007','#fff1','#0000'].forEach((a,i)=>g.addColorStop(i*.2,a))
    ctx.fillStyle=g;ctx.fillRect(0,0,98,h)
   }
 })
}
function spine(i){
 return tex(1900,352,(c,w,h)=>{
   cloth(c,w,h,colors[i]);c.fillStyle=foil(c,w);c.shadowOffsetY=3;c.shadowBlur=4;c.shadowColor='#0c0a06'
   for(const x of [78,w-78])for(const n of [-16,0,16])c.fillRect(x+n,0,n?3:6,h)
   c.textBaseline='middle';c.textAlign='center'
   c.font='600 65px Georgia';c.fillText(data[i].title,w/2,147,w-310)
   c.font='37px Georgia';c.letterSpacing='5px';c.fillText('LAUTARO GÄRTNER',w/2,212)
   const light=c.createLinearGradient(0,0,0,h)
   ;['#07040588','#ffffff0d','#0000','#0001','#0009'].forEach((x,i)=>light.addColorStop(i/4,x))
   c.shadowColor='transparent';c.fillStyle=light;c.fillRect(0,0,w,h)
 })
}
function block(parent,x,y,z,a,b,d,mat,curve=.02){
 const o=new T.Mesh(new RoundedBoxGeometry(a,b,d,3,curve),mat);o.position.set(x,y,z);parent.add(o);return o
}
function material(map,color=0xffffff){return new T.MeshStandardMaterial({color,map,roughness:.76})}
function cover(img,i,standing){
 const g=new T.Group(),m=material(null,colors[i])
 const paper=material(tex(512,256,(c,w,h)=>{
   for(let y=0;y<h;y++){c.fillStyle='hsl(39 48% '+(79+Math.random()*13-27*Math.pow(Math.abs(y/h-.5)*2,7))+'%)';c.fillRect(0,y,w,1)}
 }))
 block(g,0,0,.005,3.72,.49,2.468,paper)
 block(g,0,-.273,0,3.8,.065,2.57,m)
 block(g,0,.273,0,3.8,.065,2.57,[m,m,material(panel(i,standing)),m,m,m])
 {
  const map=new T.Texture(img);map.needsUpdate=true;map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
  const target=standing?831/1205:1300/828,imgAspect=img.width/img.height
  map.repeat.set(Math.min(1,target/imgAspect),Math.min(1,imgAspect/target))
  map.offset.set((1-map.repeat.x)*.5,(1-map.repeat.y)*.5)
  const width=standing?2.57*831/1080:3.8*1300/1600
  const height=standing?3.8*1205/1600:2.57*828/1080
  const inset=new T.Mesh(new T.PlaneGeometry(width,height),material(map))
  inset.rotation.x=-pi/2
  if(standing)inset.rotateZ(pi/2)
  inset.position.set(standing?-21.5*3.8/1600:0,.306,(standing?-14.5:-26)*2.57/1080)
  g.add(inset)
 }
 const bend=new T.PlaneGeometry(3.8,1,1,36),v=bend.attributes.position
 for(let n=0;n<v.count;n++){
  const a=v.getY(n)*pi;v.setY(n,Math.sin(a)*.304);v.setZ(n,1.269+.113*Math.cos(a))
 }
 bend.computeVertexNormals()
 g.add(new T.Mesh(bend,material(spine(i))))
 block(g,0,0,1.239,3.793,.562,.12,m,.055)
 return g
}
function shadow(g,x,z,opacity){
 const texmap=tex(512,512,(c,w,h)=>{
    const gradient=c.createRadialGradient(256,256,10,256,256,256)
    gradient.addColorStop(0,'#291905ee');gradient.addColorStop(.56,'#2b1a0f85');gradient.addColorStop(1,'#2b140700')
    c.fillStyle=gradient;c.fillRect(0,0,w,h)
 })
 const m=new T.MeshBasicMaterial({map:texmap,transparent:true,depthWrite:false,opacity})
 const p=new T.Mesh(new T.PlaneGeometry(x,z),m)
 p.rotation.x=-pi/2;p.position.y=-.94;g.add(p)
}
export async function initBooks(host,still,rows){data=rows;
 const standing=host.classList.contains('piece')
 const imgs=await Promise.all(data.slice(0,standing?1:3).map(async e=>{const a=new Image();a.src=e.src;await a.decode();return a}))
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.1,120)
 const rnd=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'})
 const canvas=rnd.domElement
 cam.position.z=23;scene.add(new T.HemisphereLight(0xfffbf8,0xd3c9be,1.95))
 function lamp(pos,intensity,color){const l=new T.DirectionalLight(color,intensity);l.position.set(...pos);scene.add(l)}
 lamp([-3,6,3],2.15,0xfff3df);lamp([6,2,3],1.4,0xfff5e3)
 const table=new T.Group();scene.add(table)
 const books=imgs.map((img,i)=>{const g=cover(img,i,standing);table.add(g);return g})
 if(!standing){shadow(table,5.35,4.4,.46);shadow(table,4.9,3.84,.5)}
 const lifts=books.map(()=>0),buttons=[...host.querySelectorAll('a')]
 let x=0,y=0,yaw=0,pitch=0,focus=-1,frame=0,turn=0,target=0
 function paint(){
  frame=0
  const k=still.matches?1:.22
  yaw+=(x-yaw)*k;pitch+=(y-pitch)*k;turn+=(target-turn)*(still.matches?1:.4)
  let moving=Math.abs(x-yaw)+Math.abs(y-pitch)+Math.abs(turn-target)>.001
  if(standing){
   table.rotation.set(.05,.435+turn+yaw,.007+pitch,'XYZ')
   books[0].rotation.set(pi/2,-pi/2,0,'XYZ')
  }else{
   table.rotation.set(.442+pitch,-.58+yaw,0,'XYZ')
   books.forEach((b,i)=>{
     const lift=focus===-1?0:focus===i?.27:i<focus?.31:0
     lifts[i]+=(lift-lifts[i])*k
     if(Math.abs(lift-lifts[i])>.001)moving=true
     b.position.set([.06,-.076,0][i],.613*(1-i)+lifts[i]-.04,[.012,.075,0][i]+(i===focus?lifts[i]*1.36:0))
     b.rotation.y=[.03,-.066,.056][i]
   })
  }
  rnd.render(scene,cam)
  if(moving)frame=requestAnimationFrame(paint)
 }
 function draw(){if(!frame)frame=requestAnimationFrame(paint)}
 function resize(){
   const w=host.clientWidth,h=host.clientHeight
   if(!w||!h)return
   rnd.setPixelRatio(Math.min(2.75,Math.max(2,devicePixelRatio)));rnd.setSize(w,h,false)
   const height=standing?4.29:Math.max(3.99,5.13*h/w)
   cam.top=height/2;cam.bottom=-cam.top;cam.right=height*w/h/2;cam.left=-cam.right
   cam.updateProjectionMatrix();draw()
 }
 host.append(canvas);resize();new ResizeObserver(resize).observe(host)
 host.classList.add('modeled');canvas.setAttribute('aria-hidden','true')
 canvas.addEventListener('webglcontextlost',()=>host.classList.remove('modeled'))
 if(standing){host.setAngle=a=>{target=a;draw()};return}
 const pointer=new T.Vector2(),ray=new T.Raycaster()
 function cast(e){
   const r=canvas.getBoundingClientRect()
   pointer.set((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2)
   ray.setFromCamera(pointer,cam)
   const obj=ray.intersectObjects(books,true)[0]?.object
   return obj?books.indexOf(obj.parent):-1
 }
 function reset(){focus=-1;x=y=0;draw()}
 buttons.forEach((b,i)=>{b.onfocus=()=>{focus=i;draw()};b.onblur=reset})
 canvas.onpointermove=e=>{
  if(e.pointerType!=='mouse'||still.matches)return
  const hit=cast(e)
  if(hit!==-1||focus<0)focus=hit
  x=pointer.x*.085;y=-pointer.y*.035;draw()
 }
 canvas.onpointerleave=reset
 canvas.onclick=e=>{const i=cast(e);if(i!==-1){reset();if(e.metaKey||e.ctrlKey)window.open(buttons[i].href,'_blank','noopener');else buttons[i].click()}}
}
