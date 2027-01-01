import * as T from 'three'
import {buildClub} from './club'
import {distance,pathTo,screeningSeat,walk} from './lounge-layout'
import {lookSpeed,sceneDisplay} from './display-size'
import {walkingGuide} from './steering'
import {entries} from './exhibits'
import {liftWalk} from './lift-walk'

export type LoungeAction='hoops'|'sprint'|'pool'|number

export function createLounge(canvas:HTMLCanvasElement,renderer:T.WebGLRenderer,open:(a:LoungeAction|null)=>void,up:()=>void,lost:()=>void){
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(63,1,.035,45)
 const {clamp,lerp,smoothstep}=T.MathUtils
 let dirty=true,paused=false,disposed=false,frame=0,last=0,focus=-1
 const club=buildClub(scene,()=>dirty=true)
 const {targets,artifacts,screens,previews,display,poster}=club
 const screenPoint=new T.Vector3()
 const mounts=artifacts.map(item=>item.position.clone())
 let video:T.VideoTexture|null=null,toggleTV:(()=>void)|undefined
 let version=-1
 function bindTV(element:HTMLVideoElement|null,toggle?:()=>void){
  toggleTV=toggle
  video?.dispose()
  video=element?new T.VideoTexture(element):null
  if(video)video.colorSpace=T.SRGBColorSpace
  display.map=poster
  version=-1;dirty=true
 }
 const position={x:0,z:4.69}
 const guide=walkingGuide()
 let yaw=0,pitch=-.136,stickX=0,stickY=0,zoom=1
 const keys=new Set<string>(),abort=new AbortController(),opts={signal:abort.signal}
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const host=canvas.parentElement!,ray=new T.Raycaster(),pointer=new T.Vector2()
 let down:{x:number,y:number,ox:number,oy:number,id:number,drag:boolean}|null=null
 let hover=-1,turned=false
 const prompt=host.querySelector<HTMLElement>('.walk-prompt')!
 function mark(id:number){
  if(hover===id)return
  hover=id;prompt.textContent=entries[id]?.name||''
  canvas.style.cursor=id<0?'grab':'pointer'
 }
 function clear(){guide.reset();keys.clear();stickX=stickY=0;down=null;mark(-1)}
 const viewport=sceneDisplay(renderer)
 function resize(){
  const w=canvas.clientWidth,h=canvas.clientHeight
  cam.aspect=w/Math.max(1,h);viewport.resize(w,h);dirty=true
 }
 const observer=new ResizeObserver(resize);observer.observe(canvas);resize()
 const base=()=>clamp(66/Math.min(1,cam.aspect/1.31),64,87)
 function look(){
  cam.fov=base();cam.updateProjectionMatrix()
  cam.position.set(position.x,1.69,position.z)
  cam.rotation.set(pitch,yaw,0,'YXZ')
 }
 look()
 const home=()=>({eye:cam.position.clone(),q:cam.quaternion.clone(),fov:cam.fov})
 let origin=home()
 let route:ReturnType<typeof pathTo>=[],time=0,duration=1,returning=false,travelling=false
 const aim=new T.PerspectiveCamera(),eye=new T.Vector3(),at=new T.Vector3()
 function target(id:number){
  targets[id].getWorldPosition(at)
  eye.copy(at)
  if(id===0){eye.set(0,2.18,2.42);at.set(0,.86,.45)}
  else if(id<3){
   screens[id-1].getWorldPosition(at)
   eye.set(at.x+.08,at.y,at.z+.687)
  }else if(id<6){
   at.copy(mounts[id-3]);at.y+=.045
   eye.set(at.x,at.y+.08,at.z+1.515)
  }else if(id===7){
   eye.set(screeningSeat.x,1.155,screeningSeat.z)
   at.set(0,canvas.clientHeight<=540?1.85:1.73,-9.755)
  }else{eye.set(0,1.66,3.52);at.y=1.54}
  aim.position.copy(eye);aim.lookAt(at)
 }
 function start(id:number){
  if(!entries[id]||paused||travelling||focus>=0)return
  clear();origin=home();target(id)
  route=pathTo(position,{x:eye.x,z:id===1||id===2?-3.57:eye.z})
  if(!route.length)return
  focus=id;returning=false;travelling=true;time=0
  duration=id===7?1.14+.14*distance(position,eye):Math.min(2.05,.94+.12*distance(position,eye))
  if(id===6)duration=Math.max(duration,1.56)
  canvas.focus({preventScroll:true})
 }
 function back(){
  if(focus<0)return
  clear();canvas.style.cursor='grab';paused=false;travelling=true;returning=true;zoom=1
  duration=focus===7?duration*.7:.84;time=0
 }
 function zoomBy(factor:number){if(focus>=3&&focus<=5&&!travelling){zoom=clamp(zoom*factor,.55,1.28);dirty=true}}
 function angle(dx:number,dy:number,pointerType='mouse'){
  if(focus===7)return
  if(focus>=3&&focus<=5){
   const obj=artifacts[focus-3]
   obj.rotation.y+=dx*.011;obj.rotation.x=clamp(obj.rotation.x+dy*.009,-1.08,1.08)
  }else{
   const speed=lookSpeed(pointerType)
   yaw-=dx*speed;pitch=clamp(pitch-dy*speed,-1.39,1.36)
   turned=true
  }
  dirty=true
 }
 function hit(e:PointerEvent){
  const b=canvas.getBoundingClientRect()
  pointer.set(2*(e.clientX-b.left)/b.width-1,1-2*(e.clientY-b.top)/b.height)
  ray.setFromCamera(pointer,cam)
  return ray.intersectObjects(targets,false)[0]?.object.userData.action??-1
 }
 function follow(dt:number){
  const id=focus
  if(travelling)time=reduced.matches?1:Math.min(1,time+dt/duration)
  const f=returning?1-time:time,t=smoothstep(f,0,1)
  target(id)
  if(id>=3&&id<=5){
   // Retract the glass into the canopy before moving the piece forward.
   const pane=club.panes[id-3]
   pane.scale.y=1.33*(1-smoothstep(f,.42,.67))
   pane.position.y=2.433-pane.scale.y*.5
   pane.visible=pane.scale.y>0
   const piece=artifacts[id-3],lift=smoothstep(f,.64,1)
   piece.position.copy(mounts[id-3])
   piece.position.y+=.078*lift;piece.position.z+=.263*lift
   if(returning){
    const decay=Math.exp(-dt*10)
    piece.rotation.x*=decay
    piece.rotation.y=Math.atan2(Math.sin(piece.rotation.y),Math.cos(piece.rotation.y))*decay
   }
  }
  let length=0
  for(let i=1;i<route.length;i++)length+=distance(route[i-1],route[i])
  let run=t*length
  for(let i=1;i<route.length;i++){
   const a=route[i-1],b=route[i],span=distance(a,b)
   if(run>span&&i<route.length-1){run-=span;continue}
   const u=span?Math.min(1,run/span):1
   const sit=id===7?smoothstep(f,.69,1):t
   cam.position.set(lerp(a.x,b.x,u),lerp(origin.eye.y,eye.y,sit),lerp(a.z,b.z,u));break
  }
  if(id===1||id===2)cam.position.lerp(eye,smoothstep(t,.77,1))
  let fov
  if(id===7){
   // Stay aimed at the screen through the side aisle. Only settle into the
   // tighter, seated composition once the sofa is behind the camera.
   aim.position.copy(cam.position);aim.lookAt(at)
   const height=canvas.clientHeight,short=height<=540
   const picture=Math.max(.32,1-(short?162:221)/Math.max(1,height))
   const slope=Math.max(.404,.62/Math.max(.34,cam.aspect),(short?.287:.301)/picture)
   fov=2*T.MathUtils.radToDeg(Math.atan(slope))
  }else fov=id===0?58:id<3?Math.min(76,46/Math.min(1,cam.aspect)):id===6?base():clamp(61*zoom/Math.min(1,cam.aspect*1.55),30,88)
  cam.quaternion.copy(origin.q).slerp(aim.quaternion,smoothstep(f,0,id===7?.46:.81))
  cam.fov=lerp(origin.fov,fov,smoothstep(f,id===7?.69:.46,1));cam.updateProjectionMatrix()
  if(travelling&&time===1){
   travelling=false
   if(returning){
    if(id>=3&&id<=5)artifacts[id-3].rotation.set(0,0,0)
    focus=-1;look();canvas.focus({preventScroll:true})
   }else if(id===6)up()
   else if(id<3){paused=true;updateCabinets();open(id===0?'pool':id===1?'hoops':'sprint')}
   else open(id)
  }
 }
 function updateCabinets(){
  const play=!paused&&!document.hidden&&!reduced.matches
  for(let i=0;i<screens.length;i++){
   let visible=false
   if(play&&(focus<0||focus===i+1)){
    screens[i].getWorldPosition(screenPoint)
    if(hover===i+1||screenPoint.distanceToSquared(cam.position)<36){
     screenPoint.project(cam)
     visible=Math.abs(screenPoint.x)<1.35&&Math.abs(screenPoint.y)<1.35&&Math.abs(screenPoint.z)<1
    }
   }
   if(previews[i].update(visible))dirty=true
  }
 }
 function render(){
  renderer.render(scene,cam);dirty=false
 }
 function draw(now:number){
  if(disposed)return
  frame=requestAnimationFrame(draw)
  if(paused||document.hidden)return
  updateCabinets()
  if(video){
   const el:HTMLVideoElement=video.image
   const map=el.readyState>=el.HAVE_CURRENT_DATA?video:poster
   // VideoTexture increments its version on a decoded frame. A paused
   // movie or an idle TV should cost no extra WebGL renders.
   if(display.map!==map||version!==video.version||(!el.paused&&!('requestVideoFrameCallback' in el))){
    display.map=map;version=video.version;dirty=true
   }
  }
  const dt=Math.min(.086,Math.max(.001,(now-last)*.001));last=now
  if(viewport.update(now,focus<0,!!(keys.size||stickX||stickY||turned)))dirty=true
  if(!dirty&&!keys.size&&!stickX&&!stickY&&!travelling)return
  if(focus>=0)follow(dt)
  else{
   const axis=(a:string,b:string)=>Number(keys.has(a))-Number(keys.has(b))
   const turn=axis('ArrowLeft','ArrowRight'),tilt=axis('ArrowUp','ArrowDown')
   yaw+=turn*dt*1.7
   pitch=clamp(pitch+tilt*dt*1.32,-1.4,1.4)
   const x=axis('KeyD','KeyA')+stickX,z=axis('KeyS','KeyW')+stickY
   // The lounge uses Three's Y rotation, positive to the left.
   const motion=guide.step(-yaw,x,-z,dt,!!(turn||tilt||turned||down?.drag||stickX||stickY))
   yaw=-motion.yaw
   const heading=-motion.heading
   const scale=dt*3.24/Math.max(1,Math.hypot(x,z))
   walk(position,scale*(Math.cos(heading)*x+Math.sin(heading)*z),scale*(Math.cos(heading)*z-Math.sin(heading)*x))
   look()
  }
  turned=false
  render()
 }
 canvas.addEventListener('pointerdown',e=>{
  if(paused||travelling||down||e.button!==0)return
  canvas.setPointerCapture(e.pointerId)
  down={x:e.clientX,y:e.clientY,ox:e.clientX,oy:e.clientY,id:e.pointerId,drag:false}
 },opts)
 canvas.addEventListener('pointermove',e=>{
  if(paused||travelling)return
  if(!down){
   if(focus<0&&e.pointerType!=='touch')mark(hit(e))
   if(focus===7)canvas.style.cursor=hit(e)===7?'pointer':'default'
   return
  }
  if(e.pointerId!==down.id)return
  if(Math.hypot(e.clientX-down.ox,e.clientY-down.oy)>6)down.drag=true
  if(down.drag){mark(-1);angle(e.clientX-down.x,e.clientY-down.y,e.pointerType);down.x=e.clientX;down.y=e.clientY}
 },opts)
 canvas.addEventListener('pointerup',e=>{
  if(down?.id!==e.pointerId)return
  const tap=!down.drag&&Math.hypot(e.clientX-down.ox,e.clientY-down.oy)<=6
  down=null
  if(tap&&focus<0)start(hit(e))
  else if(tap&&focus===7&&hit(e)===7)toggleTV?.()
 },opts)
 canvas.addEventListener('pointercancel',()=>down=null,opts)
 canvas.addEventListener('pointerleave',()=>mark(-1),opts)
 canvas.addEventListener('wheel',e=>{if(!e.ctrlKey)zoomBy(e.deltaY<0?.9:1.1)},opts)
 window.addEventListener('keydown',e=>{
  if(paused||travelling||e.metaKey||e.ctrlKey||e.altKey)return
  if(e.code==='Escape'&&focus>=0){open(null);back();return}
  if(focus===7&&e.code==='Space'&&e.target===canvas&&!e.repeat){e.preventDefault();toggleTV?.();return}
  if(focus>=0){
   if(e.key.startsWith('Arrow'))angle(e.key==='ArrowRight'?17:e.key==='ArrowLeft'?-17:0,e.key==='ArrowUp'?-17:17)
   return
  }
  if(/^(Key[WASD]|Arrow(Up|Down|Right|Left))$/.test(e.code)){keys.add(e.code);e.preventDefault()}
  if(e.code==='KeyE'&&!e.repeat){
   ray.setFromCamera(pointer.set(0,0),cam)
   start(ray.intersectObjects(targets,false)[0]?.object.userData.action??-1)
  }
 },opts)
 window.addEventListener('keyup',e=>{
  keys.delete(e.code)
  if(e.code==='KeyA'||e.code==='KeyD')guide.reset()
 },opts)
 window.addEventListener('blur',clear,opts)
 document.addEventListener('visibilitychange',()=>{clear();updateCabinets()},opts)
 canvas.addEventListener('webglcontextlost',lost,opts)
 draw(performance.now())
 return {start,back,zoomBy,bindTV,
  liftWalk(boarding:boolean){
   return liftWalk(cam,'lounge',boarding,(shot,doors,_clock,_seconds,finished)=>{
    club.cabin.show(!finished);club.cabin.open(doors)
    renderer.render(scene,shot)
   })
  },
  // Refresh textures loaded during the ride without enabling walk controls.
  prepareArrival(){if(dirty){look();render()}},
  stick(x:number,y:number){if(!travelling&&focus<0){stickX=x;stickY=y}},
  pause(value:boolean){paused=value;if(value)video?.image.pause();clear();updateCabinets();dirty=true},
  destroy(){
   disposed=true;abort.abort();observer.disconnect();cancelAnimationFrame(frame);clear()
   bindTV(null);club.dispose()
   scene.traverse(obj=>{
    if(obj instanceof T.Mesh){obj.geometry.dispose();if(obj.material.map!==poster)obj.material.map?.dispose();obj.material.normalMap?.dispose();obj.material.dispose()
     if(obj instanceof T.InstancedMesh)obj.dispose()}
   })
   renderer.renderLists.dispose()
  }}
}
