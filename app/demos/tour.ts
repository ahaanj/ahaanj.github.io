import * as T from 'three'
import {marquee} from './landmarks'
import {walkingGuide} from './steering'
import {advance,carBay,consoleLayout,doorwayZ,floorHeight,insideStart,rackX,railView} from './floorplan'

export type View='room'|'west'|'east'|'balcony'|'walk'
const {clamp,lerp,smoothstep}=T.MathUtils
// Leave the enlarged lower signs clear of the controls at the rail.
const skylinePitch=-.301

// These stops move the same camera as the lift and item inspector.
// Keep the room pose underneath the trip, including its orbit and zoom.
export function tour(canvas:HTMLCanvasElement,changed:(view:View)=>void){
 let stop:View='room',leaving=false,progress=0,side=0,from=0,to=0,cross=1
 let yaw=0,pitch=0,zoom=1,x=0,y=0
 const keys=new Set<string>()
 const guide=walkingGuide()
 const position={x:0,z:insideStart}
 const exploring=()=>stop==='walk'||stop==='balcony'
 let vx=0,vz=0,stickX=0,stickY=0
 let crossing=-1
 let destination:'gallery'|'balcony'='gallery'
 let doorFade=0,doorway=false
 let turn=1,startYaw=0,startPitch=0,endYaw=0,endPitch=0,startZ=0,endZ=0
 const eye=new T.Vector3(),at=new T.Vector3()
 function clearInput(){
  guide.reset();keys.clear();stickX=stickY=vx=vz=0
 }
 function key(code:string,pressed:boolean){
  if(pressed)keys.add(code)
  else{
   keys.delete(code)
   if(code==='KeyA'||code==='KeyD')guide.reset()
  }
 }
 function walk(dt:number,instant:boolean){
  const forward=Number(keys.has('KeyW'))-Number(keys.has('KeyS'))-stickY
  const sideways=Number(keys.has('KeyD'))-Number(keys.has('KeyA'))+stickX
  const manual=turn<1||document.pointerLockElement===canvas||!!(stickX||stickY)
  const motion=guide.step(yaw,sideways,forward,dt,manual)
  yaw=motion.yaw
  const {heading}=motion
  const speed=3.98/Math.max(1,Math.hypot(forward,sideways))
  const smooth=instant?1:1-Math.exp(-16*dt)
  vx=lerp(vx,(Math.cos(heading)*sideways+Math.sin(heading)*forward)*speed,smooth)
  vz=lerp(vz,(Math.sin(heading)*sideways-Math.cos(heading)*forward)*speed,smooth)
  if(Math.abs(vx)+Math.abs(vz)<.002){vx=vz=0;return}
  advance(position,vx*dt,vz*dt)
  const next=position.z<doorwayZ?'balcony':'walk'
  // The open doors are a continuous crossing. Change only the controls.
  if(stop!==next){stop=next;changed(stop)}
 }
 function look(direction:number,altitude:number){
  guide.reset()
  startZ=endZ=position.z
  startYaw=yaw;startPitch=pitch;endYaw=yaw+Math.atan2(Math.sin(direction-yaw),Math.cos(direction-yaw));endPitch=altitude;turn=0
 }
 function reset(street=false){
  if(stop==='balcony'){
   look(0,street?-1.274:skylinePitch)
   if(street)endZ=Math.min(position.z,railView)
  }
  else if(stop==='walk')look(Math.atan2(-position.x,position.z+.84),-.34)
  else{yaw=0;pitch=skylinePitch;turn=1}
  zoom=1;x=y=0
 }
 function visit(next:View){
  if(leaving)return
  if(next==='room'){
   clearInput();leaving=true
   if(exploring()){
    if(document.pointerLockElement===canvas)document.exitPointerLock()
    doorway=progress>=.95&&(stop==='walk'||position.z>-9.2||Math.cos(yaw)<.3||Math.abs(position.x)>4)
    if(!doorway)reset()
   }
   return
  }
  if(stop===next||exploring()||stop!=='room'&&(next==='walk'||next==='balcony'))return
  reset();clearInput()
  position.x=0;position.z=next==='balcony'?railView:insideStart
  if(next==='walk')pitch=-.28
  doorway=false;doorFade=0
  from=side;to=next==='west'?-1:1
  cross=stop==='room'?1:0
  stop=next;changed(next)
 }
 function pan(dx:number,dy:number){
  if(exploring()){
   if(keys.has('KeyA')||keys.has('KeyD'))guide.override()
   turn=1
   yaw-=dx
   pitch=clamp(pitch+dy,-1.49,1.06)
  }else{
   x-=dx*3.4*zoom;y+=dy*3.4*zoom
  }
 }
 function wheel(step:number){
  if(exploring())pan(0,-step)
  else zoom=clamp(zoom+step,.45,1.12)
 }
 // Shortcuts cross the pool with a brief cut, never through the furniture.
 function crossTo(next:'gallery'|'balcony'){
  if(stop!=='walk'||leaving||crossing>=0)return
  clearInput();destination=next;crossing=0;turn=1
 }
 function aim(cam:T.PerspectiveCamera,target:T.Vector3,goal:T.Vector3,dt:number,instant:boolean){
  if(crossing>=0){
   const last=crossing
   crossing=instant?1:Math.min(1,crossing+dt/.68)
   canvas.style.opacity=String(1-Math.sin(Math.PI*crossing))
   if(last<.5&&crossing>=.5){
    if(destination==='balcony'){
     position.x=0;position.z=railView
     yaw=0;pitch=skylinePitch;stop='balcony';changed(stop)
    }else{
     const portrait=cam.aspect<.76
     position.x=portrait?-7.76:-9.46;position.z=portrait?1.26:6.21
     yaw=Math.atan2(carBay.x-position.x,position.z-carBay.z)
     pitch=portrait?-.102:-.129
    }
   }
   if(crossing===1){crossing=-1;canvas.style.opacity=''}
  }
  const firstPerson=exploring()
  if(doorway){
   // Fade through the cut between the inward-facing door and the
   // front overview instead of swinging the camera through the pool.
   doorFade=instant?1:Math.min(1,doorFade+dt/.65)
   canvas.style.opacity=String(1-Math.sin(Math.PI*doorFade))
   if(doorFade>=.5){
    if(doorFade===1){
     canvas.style.opacity='';doorway=false;stop='room';leaving=false
     progress=0;cross=turn=1;changed(stop)
    }
    return
   }
  }
  const duration=stop==='balcony'?2.18:stop==='walk'?1.03:1.33
  if(!doorway)progress=instant?(leaving?0:1):clamp(progress+(leaving?-1.32:1)*dt/duration,0,1)
  if(leaving&&progress===0){
   stop='room';leaving=false;cross=turn=1;changed(stop);return
  }
  const t=smoothstep(progress,0,1)
  let fov:number,shift=0
  if(firstPerson){
   if(turn<1){
    turn=instant?1:Math.min(1,turn+dt/(leaving?.93:1.13))
    const u=smoothstep(turn,0,1)
    yaw=lerp(startYaw,endYaw,u);pitch=lerp(startPitch,endPitch,u)
    if(keys.size||stickX||stickY)startZ=endZ
    else if(startZ!==endZ)position.z=lerp(startZ,endZ,u)
   }
   // Ease over the glass rail as the viewer looks down. The curb and
   // passing traffic remain visible even at a near-vertical pitch.
   if(progress===1&&!leaving)walk(Math.min(.1,dt),instant)
   const lean=smoothstep(-pitch,.16,.96)*smoothstep(-position.z,12.2,14)*smoothstep(Math.cos(yaw),-.05,.7)
   eye.set(position.x+.78*Math.sin(t*Math.PI),3.36+floorHeight(position)-.15*lean,lerp(position.z,-16.15,lean))
   // Shift the lens toward the street for a near-level architectural
   // view. Ease back to ordinary perspective when looking up or down.
   shift=t*smoothstep(-position.z,8.6,12.2)*clamp(-pitch,-.18,.18)*(1-smoothstep(Math.abs(pitch),.25,.86))
   const tilt=pitch+shift
   at.set(Math.sin(yaw)*Math.cos(tilt),Math.sin(tilt),-Math.cos(yaw)*Math.cos(tilt))
    .multiplyScalar(10).add(eye)
   fov=clamp(70/Math.min(1,cam.aspect/1.5),70,86)
  }else{
   cross=instant?1:Math.min(1,cross+dt/1.28)
   side=lerp(from,to,smoothstep(cross,0,1))
   const height=Math.max(5.47,2.94/cam.aspect)*zoom
   const limitX=Math.max(0,(2.94-height*cam.aspect)/2)
   const limitY=Math.max(0,(5.47-height)/2)
   x=clamp(x,-limitX,limitX);y=clamp(y,-limitY,limitY)
   at.set(rackX*side+x,3.035+y,-3.16)
   // Settle in the gap between the Batcomputer and the east rack. Keep
   // the same framing on both walls as the camera clears the chair.
   const east=smoothstep(side,.45,1)
   const aisle=consoleLayout.z-consoleLayout.length/2-.3
   const distance=lerp(4.83,aisle-at.z,east)
   eye.copy(at);eye.z+=distance+3.7*Math.sin(cross*Math.PI)*(1-east)
   fov=2*Math.atan(height/(distance*2))*180/Math.PI
  }
  goal.lerp(eye,t);target.lerp(at,smoothstep(progress,0,.94))
  cam.fov=lerp(cam.fov,fov,t)
  cam.updateProjectionMatrix()
  if(shift){
   // The central ray still follows the requested pitch for sign picking.
   cam.projectionMatrix.elements[9]=-Math.tan(shift)*cam.projectionMatrix.elements[5]
   cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
  }
 }
 return {visit,crossTo,aim,pan,reset,wheel,key,clearInput,
  snapshot:()=>({stop,yaw,pitch,zoom,x,y,position:{...position}}),
  restore(saved:{stop:View,yaw:number,pitch:number,zoom:number,x:number,y:number,position:{x:number,z:number}}){
   ;({stop,yaw,pitch,zoom,x,y}=saved)
   Object.assign(position,saved.position)
   progress=stop==='room'?0:1
   changed(stop)
  },
  faceLobby(){
   const z=Math.abs(position.x)<1.5?Math.min(position.z,4.92):position.z
   look(Math.atan2(-position.x,z-10.04),-.05);endZ=z
  },
  stick(dx:number,dy:number){stickX=dx;stickY=dy},
  faceDoor(){look(Math.atan2(-position.x,position.z-doorwayZ),-.16)},
  get exploring(){return exploring()},
  get walking(){return keys.size>0||!!(vx||vz||stickX||stickY)},
  get free(){return exploring()&&progress===1&&!leaving},
  get cut(){return doorway&&doorFade>=.5},
  get exiting(){return leaving},
  lookAtSigns(side:number){
   const dx=side*marquee.x-position.x,dz=position.z-marquee.z
   const centre=marquee.y-marquee.pitch/2
   look(Math.atan2(dx,dz),-Math.atan2(3.36+floorHeight(position)-centre,Math.hypot(dx,dz)))
  },
  get view(){return stop},
  get moving(){return crossing>=0||leaving||progress<1&&stop!=='room'||cross<1||turn<1}
 }
}
