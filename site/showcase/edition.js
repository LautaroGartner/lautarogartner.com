const $=(s,p=document)=>p.querySelector(s), all=(s,p=document)=>[...p.querySelectorAll(s)]
const still=matchMedia('(prefers-reduced-motion: reduce)')
const stack=$('.stack'),room=$('.museum'),objects=$('.objects')
let lastX=0
const data=all('.exhibit').map(frame=>{
 const image=$('img',frame)
 const resize=()=>{if(image.naturalHeight)frame.style.setProperty('--ratio',image.naturalWidth/image.naturalHeight)}
 image.addEventListener('load',resize,{once:true})
 resize()
 return {src:image.src,title:frame.getAttribute('aria-label'),caption:image.alt,href:frame.dataset.article}
})
if(!room&&objects)data.push({src:$('.standing').src,title:$('.standing').dataset.title})
function drag(el,{start,move,finish,cancel}){
 let d
 el.addEventListener('dragstart',e=>e.preventDefault())
 el.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0){d=null;return}
  d={x:e.clientX,y:e.clientY,t:performance.now(),lock:false,id:e.pointerId}
  start?.()
 })
 el.addEventListener('pointermove',e=>{
  if(!d||d.id!==e.pointerId)return
  const x=e.clientX-d.x,y=e.clientY-d.y
  if(!d.lock){
    if(Math.max(Math.abs(x),Math.abs(y))<8)return
    if(Math.abs(y)>Math.abs(x)){d=null;cancel?.();return}
    d.lock=true;el.setPointerCapture(e.pointerId);el.classList.add('grip')
  }
  move?.(x)
 })
 function end(e){
  if(!d||d.id!==e.pointerId)return
  const a=d;d=null;el.classList.remove('grip')
  if(e.type==='pointercancel'){cancel?.();return}
  if(a.lock){lastX=performance.now()+350;finish?.(e.clientX-a.x,performance.now()-a.t)}
 }
 el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end)
 el.addEventListener('click',e=>{if(e.detail&&performance.now()<lastX){e.preventDefault();e.stopImmediatePropagation()}},true)
}
document.addEventListener('pointerdown',()=>{lastX=0},{passive:true,capture:true});const swipe=(dx,dt)=>Math.abs(dx)>(dt<280?18:38)?-Math.sign(dx):0
function exhibition(){
 const wall=$('.wall'),frames=all('.exhibit'),count=frames.length
 const name=$('.artname'),credit=$('.credit')
 let index=0,wheelTick=0
 function go(delta=0){
   index=(index+count+delta)%count
   const book=data[index]
   name.textContent=book.title;name.href=book.href;name.dataset.read=index;credit.textContent=book.caption
   frames.forEach((b,i)=>{
    const offset=(i-index+count+Math.floor(count/2))%count-Math.floor(count/2)
    b.style.setProperty('--offset',offset)
    b.style.visibility=Math.abs(offset)>1?'hidden':'visible'
    b.tabIndex=offset===0?0:-1
    b.classList.toggle('central',!offset)
   })
   wall.style.setProperty('--pan','0px')
 }
 function shift(dir){go(dir);if(document.activeElement?.classList.contains('exhibit'))frames[index].focus({preventScroll:true})}
 frames.forEach((el,i)=>el.addEventListener('click',()=>{if(i===index)name.click();else go(i-index)}))
 $('.prev',room).onclick=()=>shift(-1);$('.next',room).onclick=()=>shift(1)
 const pan=x=>wall.style.setProperty('--pan',Math.max(-wall.offsetWidth*.39,Math.min(wall.offsetWidth*.39,x))+'px')
 drag(wall,{move:pan,cancel:()=>pan(0),finish:(dx,dt)=>shift(swipe(dx,dt))})
 wall.addEventListener('wheel',e=>{
  if(e.ctrlKey||e.metaKey)return
  const horiz=Math.abs(e.deltaX)>Math.abs(e.deltaY)
  if(!horiz&&!e.shiftKey&&(stack||Math.abs(e.deltaY)<48))return
  const amount=horiz?e.deltaX:e.deltaY,now=performance.now()
  if(!horiz&&!e.shiftKey&&(amount<0&&index===0||amount>0&&index===count-1))return
  if(!horiz&&!e.shiftKey&&wall.getBoundingClientRect().top>innerHeight*.34)return
  e.preventDefault()
  if(Math.abs(amount)>6&&now-wheelTick>530){shift(Math.sign(amount));wheelTick=now}
 },{passive:false})
 window.addEventListener('keydown',e=>{if(!e.defaultPrevented&&(!stack||room.contains(e.target))&&!e.target.closest('input,textarea,select')&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();shift(e.key==='ArrowLeft'?-1:1)}})
 go()
}
function projectShelf(){
 const imgs=[]
 function renderPhone(a){
  let n=(Math.round(a/Math.PI*36)%72+72)%72
  const phone=$('.turnphone')
  if(!imgs[n]){const im=imgs[n]=new Image();im.src='/phone/'+n+'.webp'}
  phone.dataset.want=n;if(imgs[n].complete||n===0)phone.src=imgs[n].src
  else{phone.dataset.want=n;imgs[n].onload=()=>{if(phone.dataset.want===String(n))phone.src=imgs[n].src}}
 }
 all('.piece').forEach((p,i)=>{
   let angle=0,base=0,armed=false
   function paint(rad){
    if(i===0)renderPhone(rad)
    if(i===1)$('iframe',p).contentWindow.postMessage({angle:rad},location.origin)
    if(i===2)p.setAngle?.(rad)
   }
   function warm(){if(i===0&&imgs.length<72)for(let j=0;j<72;j++)if(!imgs[j]){imgs[j]=new Image();imgs[j].src='/phone/'+j+'.webp'}}
   p.onpointerenter=warm
   function preview(delta){
    if(i===1)$('iframe',p).contentWindow.postMessage({hover:delta},location.origin)
    else paint(angle+delta)
   }
   p.onpointermove=e=>{if(!armed&&e.pointerType==='mouse'&&!still.matches)preview((e.clientX-p.getBoundingClientRect().left-p.clientWidth/2)/p.clientWidth*.52)}
   p.onpointerleave=()=>{if(!armed)preview(0)}
   p.closest('a').addEventListener('click',e=>{if(e.detail&&performance.now()<lastX){e.preventDefault();e.stopImmediatePropagation()}},true)
   p.closest('a').onkeydown=e=>{if(!e.defaultPrevented&&!e.target.closest('input,textarea,select')&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();warm();angle+=e.key==='ArrowLeft'?-.52:.52;paint(angle)}}
   drag(p,{start(){armed=true;base=angle;warm()},move(dx){angle=base+dx/p.clientWidth*Math.PI*1.9;paint(angle)},finish(){armed=false},cancel(){armed=false}})
   p.addEventListener('pointerup',()=>armed=false)
 })
}
function start(){
 all('.site-menu a[href^="#"]').forEach(a=>a.addEventListener('click',()=>{
   const menu=$('.menu-toggle')
   if(menu?.getAttribute('aria-expanded')==='true')menu.click()
 }))
 if(room)exhibition()
 if(objects)projectShelf()
 if(stack||objects)import('./books.js').then(m=>{
   for(const host of [stack,$('.item2')])if(host)m.initBooks(host,still,data).catch(console.warn)
 }).catch(console.warn)
}
start()
