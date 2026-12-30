import * as T from 'three'
import {marquee} from './landmarks'

export type View='room'|'west'|'east'|'balcony'
const {clamp,lerp,smoothstep}=T.MathUtils
const viewpoint=-14.36,skylinePitch=-.238

// These stops move the same camera as the lift and item inspector.
// Keep the room pose underneath the trip, including its orbit and zoom.
export function tour(canvas:HTMLCanvasElement,changed:(view:View)=>void){
 let stop:View='room',leaving=false,progress=0,side=0,from=0,to=0,cross=1
 let yaw=0,pitch=0,zoom=1,x=0,y=0
 const keys=new Set<string>()
 let walkX=0,walkZ=viewpoint,vx=0,vz=0,stickX=0,stickY=0
 let doorFade=0,doorway=false
 let turn=1,startYaw=0,startPitch=0,endYaw=0,endPitch=0,startZ=0,endZ=0
 const eye=new T.Vector3(),at=new T.Vector3()
 const doors=Array.from(canvas.parentElement!.querySelectorAll<HTMLElement>('.destination'))
 const anchors=[new T.Vector3(-7.584,.56,-3),new T.Vector3(7.584,.56,-3),new T.Vector3(0,1.6,-8.28)]
 function placeDoors(cam:T.Camera){
  const w=canvas.clientWidth,h=canvas.clientHeight
  doors.forEach((door,index)=>{
   at.copy(anchors[index]).project(cam)
   door.style.left=(at.x+1)*w*.5+'px'
   door.style.top=(1-at.y)*h*.5+'px'
   door.style.visibility=at.z>1||at.z<0?'hidden':''
  })
 }
 function clearInput(){
  keys.clear();stickX=stickY=vx=vz=0
 }
 function key(code:string,pressed:boolean){
  if(pressed)keys.add(code)
  else keys.delete(code)
 }
 function walk(dt:number,instant:boolean){
  const forward=Number(keys.has('KeyW'))-Number(keys.has('KeyS'))-stickY
  const sideways=Number(keys.has('KeyD'))-Number(keys.has('KeyA'))+stickX
  const speed=3.98/Math.max(1,Math.hypot(forward,sideways))
  const smooth=instant?1:1-Math.exp(-16*dt)
  vx=lerp(vx,(Math.cos(yaw)*sideways+Math.sin(yaw)*forward)*speed,smooth)
  vz=lerp(vz,(Math.sin(yaw)*sideways-Math.cos(yaw)*forward)*speed,smooth)
  if(Math.abs(vx)+Math.abs(vz)<.002){vx=vz=0;return}
  const nextX=clamp(walkX+vx*dt,-8.44,8.44)
  const nextZ=clamp(walkZ+vz*dt,-15.16,-8.04)
  // Slide along the glazing. Only the opening between the two central
  // jambs lets the camera cross the threshold into the armoury.
  walkX=walkZ>-8.88?clamp(nextX,-2.68,2.68):nextX
  walkZ=Math.abs(walkX)<2.69?nextZ:Math.min(nextZ,-8.88)
  if(walkZ>=-8.23)visit('room')
 }
 function look(direction:number,altitude:number){
  startZ=endZ=walkZ
  startYaw=yaw;startPitch=pitch;endYaw=yaw+Math.atan2(Math.sin(direction-yaw),Math.cos(direction-yaw));endPitch=altitude;turn=0
 }
 function reset(street=false){
  if(stop==='balcony'){
   look(0,street?-1.274:skylinePitch)
   if(street)endZ=Math.min(walkZ,viewpoint)
  }
  else{yaw=0;pitch=skylinePitch;turn=1}
  zoom=1;x=y=0
 }
 function visit(next:View){
  if(leaving)return
  if(next==='room'){
   clearInput();leaving=true
   if(stop==='balcony'){
    if(document.pointerLockElement===canvas)document.exitPointerLock()
    doorway=progress>=.95&&(walkZ>-9.2||Math.cos(yaw)<.3||Math.abs(walkX)>4)
    if(!doorway)reset()
   }
   return
  }
  if(stop===next||stop==='balcony'||next==='balcony'&&stop!=='room')return
  reset();clearInput();walkX=0;walkZ=viewpoint;doorway=false;doorFade=0
  from=side;to=next==='west'?-1:1
  cross=stop==='room'?1:0
  stop=next;changed(next)
 }
 function pan(dx:number,dy:number){
  if(stop==='balcony'){
   turn=1
   yaw-=dx
   pitch=clamp(pitch+dy,-1.49,1.06)
  }else{
   x-=dx*3.4*zoom;y+=dy*3.4*zoom
  }
 }
 function wheel(step:number){
  if(stop==='balcony')pan(0,-step)
  else zoom=clamp(zoom+step,.45,1.12)
 }
 function aim(cam:T.PerspectiveCamera,target:T.Vector3,goal:T.Vector3,dt:number,instant:boolean){
  const outside=stop==='balcony'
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
  const duration=outside?2.18:1.33
  if(!doorway)progress=instant?(leaving?0:1):clamp(progress+(leaving?-1.32:1)*dt/duration,0,1)
  if(leaving&&progress===0){
   stop='room';leaving=false;cross=turn=1;changed(stop);return
  }
  const t=smoothstep(progress,0,1)
  let fov:number,shift=0
  if(outside){
   if(turn<1){
    turn=instant?1:Math.min(1,turn+dt/(leaving?.93:1.13))
    const u=smoothstep(turn,0,1)
    yaw=lerp(startYaw,endYaw,u);pitch=lerp(startPitch,endPitch,u)
    if(keys.size||stickX||stickY)startZ=endZ
    else if(startZ!==endZ)walkZ=lerp(startZ,endZ,u)
   }
   // Ease over the glass rail as the viewer looks down. The curb and
   // passing traffic remain visible even at a near-vertical pitch.
   if(progress===1&&!leaving)walk(Math.min(.1,dt),instant)
   const lean=smoothstep(-pitch,.16,.96)*smoothstep(-walkZ,12.2,14)*smoothstep(Math.cos(yaw),-.05,.7)
   eye.set(walkX+.78*Math.sin(t*Math.PI),3.86-.15*lean,lerp(walkZ,-16.15,lean))
   // Shift the lens toward the street for a near-level architectural
   // view. Ease back to ordinary perspective when looking up or down.
   shift=t*clamp(-pitch,-.18,.18)*(1-smoothstep(Math.abs(pitch),.25,.86))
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
   at.set(7.584*side+x,3.035+y,-3.16)
   // Pull back a little on the way across the room.
   eye.copy(at);eye.z+=4.83+3.7*Math.sin(cross*Math.PI)
   fov=2*Math.atan(height/9.66)*180/Math.PI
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
 return {visit,aim,placeDoors,pan,reset,wheel,key,clearInput,
  stick(dx:number,dy:number){stickX=dx;stickY=dy},
  faceDoor(){look(Math.atan2(-walkX,walkZ+8.2),-.16)},
  get walking(){return keys.size>0||!!(vx||vz||stickX||stickY)},
  get free(){return stop==='balcony'&&progress===1&&!leaving},
  get cut(){return doorway&&doorFade>=.5},
  get exiting(){return leaving},
  lookAtSigns(side:number){
   const dx=side*marquee.x-walkX,dz=walkZ-marquee.z
   look(Math.atan2(dx,dz),-Math.atan2(6.45-marquee.y,Math.hypot(dx,dz)))
  },
  get view(){return stop},
  get moving(){return leaving||progress<1&&stop!=='room'||cross<1||turn<1}
 }
}
