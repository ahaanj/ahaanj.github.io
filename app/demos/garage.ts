import * as T from 'three'
import {displayRatio,parkedAngle,positionCar} from './car-fit'
import {carBay} from './floorplan'
import {showroom} from './showroom'
import type {vehicle} from './murcielago'

export type Switch='left'|'right'|'headlights'|'taillights'
export type CarSettings=Record<Switch,boolean>
export type CarView=CarSettings & {inspecting:boolean,load:'waiting'|'walk'|'detail'|'retry'|'failed'}
export const parked:CarSettings={left:false,right:false,headlights:false,taillights:false}
const {lerp,clamp,smoothstep}=T.MathUtils
type Car=ReturnType<typeof vehicle>

export function release(car:Car){
 car.root.removeFromParent()
 car.root.traverse(obj=>{
  if(obj instanceof T.Mesh){
   obj.geometry.dispose()
   obj.material.map?.dispose()
   obj.material.dispose()
  }
 })
}

export async function loadVehicle(fine:boolean,signal:AbortSignal,room:'penthouse'|'lounge'='penthouse'){
 const [module,response]=await Promise.all([import('./murcielago'),fetch('/demos/garage/'+(fine?'detail':'walk')+'.glb',{signal})])
 if(!response.ok)throw new Error('Car display unavailable')
 const buffer=await response.arrayBuffer()
 signal.throwIfAborted()
 return module.fromBuffer(buffer,fine,room)
}

export function garage(scene:T.Scene,canvas:HTMLCanvasElement,wood:T.MeshPhongMaterial,stone:T.Texture,
 changed:()=>void,notify:(view:CarView)=>void,prepare:(group:T.Group)=>Promise<T.Object3D>,settings:CarSettings=parked){
 const room=showroom(scene,wood,stone)
 const center=new T.Vector3(carBay.x,1.31,carBay.z)
 const state:CarView={...settings,inspecting:false,load:'waiting'}
 const values={left:+state.left,right:+state.right,headlights:+state.headlights,taillights:+state.taillights}
 let current:Car|null=null,loading=false,dead=false,started=false,approached=false,modelChanged=false
 const requests=new AbortController()
 function publish(){notify({...state});changed()}
 async function load(fine:boolean){
  if(dead||loading)return
  loading=true
  try{
   const car=await loadVehicle(fine,requests.signal)
   // Keep the prior model visible while the GPU prepares its replacement.
   try{if(!dead)await prepare(car.root)}
   catch(error){release(car);throw error}
   if(dead){release(car);return}
   if(current)release(current)
   current=car
   positionCar(car.root,carBay)
   room.root.add(car.root)
   state.load=fine?'detail':'walk'
   modelChanged=true
  }catch{
   if(dead)return
   state.load=current?'retry':'failed'
   publish()
   return
  }finally{loading=false}
  changed()
  if(approached&&state.load==='walk')void load(true)
 }
 function approach(){
  approached=true
  if(!started){started=true;void load(false)}
  else if(state.load==='walk')void load(true)
 }
 function retry(){
  if(loading)return
  state.load=current?'walk':'waiting'
  publish();void load(!!current)
 }
 function warm(){
  // The car is only visible to visitors exploring the room.
  if(!dead&&!started){started=true;void load(false)}
 }
 let travel=0,azimuth=0,pitch=0,zoom=1,heading=0,elevation=0,scale=1
 function reset(){
  const delta=.444-azimuth
  heading=azimuth+Math.atan2(Math.sin(delta),Math.cos(delta))
  elevation=.164;scale=1
 }
 function open(){
  if(travel||state.inspecting)return
  approach()
  if(state.load==='failed')retry()
  reset()
  azimuth=heading;pitch=elevation;zoom=scale
  state.inspecting=true;publish()
 }
 function close(){
  state.inspecting=false;touches.clear()
  if(!travel)publish()
  else changed()
 }
 const flip=(key:Switch)=>{
  if(!state.inspecting)return
  state[key]=!state[key];publish()
 }
 function rotate(dx:number,dy:number){
  heading+=dx;elevation=clamp(elevation+dy,-.073,1.09);changed()
 }
 function zoomBy(step:number){scale=clamp(scale+step,.46,1.31);changed()}
 const basis=new T.Matrix4()
 const eye=new T.Vector3(),direction=new T.Vector3(),look=new T.Quaternion(),end=new T.Quaternion()
 function animate(cam:T.PerspectiveCamera,target:T.Vector3,goal:T.Vector3,dt:number,instant:boolean,visible:boolean){
  if(visible&&!started)requestAnimationFrame(warm)
  if(visible&&!approached&&goal.z>1&&goal.x<-3)approach()
  const delta=instant?1:dt/(state.inspecting?1.39:1.01)
  const prior=travel
  if(!current&&state.load==='failed'&&state.inspecting)close()
  travel=clamp(travel+(state.inspecting?(current?delta:0):-delta),0,1)
  // Announce readiness in the frame that positions the new mesh. A click
  // immediately after the label appears must hit the displayed door or lens.
  if(modelChanged||prior&&travel===0){modelChanged=false;publish()}
  const t=smoothstep(travel,0,1)
  const ease=instant?1:1-Math.exp(-16*dt)
  azimuth=lerp(azimuth,heading,ease);pitch=lerp(pitch,elevation,ease);zoom=lerp(zoom,scale,ease)
  const speed=instant?1:dt/.98
  for(const name of Object.keys(values) as Switch[]){
   const step=name==='left'||name==='right'?speed:speed*4
   values[name]=clamp(values[name]+(state[name]?step:-step),0,1)
  }
  const door=(v:number)=>v*v*(3-2*v)
  current?.set(door(values.left),door(values.right),values.headlights,values.taillights)
  room.update(visible||!!travel,t,values.headlights,values.taillights)
  if(!travel){
   if(cam.near!==.045){cam.near=.045;cam.updateProjectionMatrix()}
   return
  }
  // Rotate the view direction separately from the camera path, so even a
  // visitor right beside the pane can enter without crossing the bodywork.
  // Unwind around the car before going back through the entrance. A straight
  // interpolation from behind the car would cut through the cabin.
  const origin=Math.atan2(goal.x-center.x,center.z-goal.z)
  const deltaYaw=Math.atan2(Math.sin(azimuth-origin),Math.cos(azimuth-origin))
  const angle=origin+deltaYaw*smoothstep(t,.38,1)
  const raised=door(Math.max(values.left,values.right))
  center.y=(1.26+.244*raised)*displayRatio
  // Ease into a longer lens. Back up in the same proportion so the wheelbase
  // stays in frame without exaggerating the near bumper in three-quarter views.
  const lens=1+.37*t
  const halfFrame=Math.tan(clamp(41*1.62/cam.aspect,38,82)*Math.PI/360)/lens
  const baseFov=360/Math.PI*Math.atan(halfFrame)
  // Allow for the long overhang when looking straight at either bumper.
  const axial=Math.abs(Math.cos(angle-parkedAngle))
  const margin=1+.093*axial**4+.027*raised
  const radius=Math.max(11.62*margin*lens,5.57/(cam.aspect*halfFrame))*displayRatio
  const d=Math.max(5.86*displayRatio,radius*Math.sqrt(zoom))
  eye.set(Math.sin(angle)*Math.cos(pitch),Math.sin(pitch),-Math.cos(angle)*Math.cos(pitch))
  eye.multiplyScalar(d).add(center)
  eye.y=Math.max(.36,eye.y)
  room.coverForeground(eye,t)
  look.setFromRotationMatrix(basis.lookAt(goal,target,cam.up))
  end.setFromRotationMatrix(basis.lookAt(eye,center,cam.up))
  direction.set(0,0,-1).applyQuaternion(look.slerp(end,smoothstep(travel,0,.63)))
  const distance=lerp(Math.hypot(goal.x-center.x,goal.z-center.z),Math.cos(pitch)*d,t)
  goal.x=center.x+Math.sin(angle)*distance
  goal.z=center.z-Math.cos(angle)*distance
  goal.y=lerp(goal.y,eye.y,t)
  goal.y+=.32*Math.sin(Math.PI*t)
  target.copy(goal).addScaledVector(direction,10)
  cam.fov=lerp(cam.fov,baseFov*Math.sqrt(zoom),t)
  cam.near=lerp(.045,Math.max(.06,d-5.61*displayRatio),smoothstep(t,.36,1))
  cam.updateProjectionMatrix()
 }

 const touches=new Map<number,T.Vector2>()
 let distance=0,tap=true,travelled=0
 function pinch(){
  const [one,two]=touches.values()
  return one&&two?one.distanceTo(two):0
 }
 function press(e:PointerEvent){
  if(!state.inspecting||e.button!==0)return
  canvas.setPointerCapture(e.pointerId)
  touches.set(e.pointerId,new T.Vector2(e.clientX,e.clientY))
  tap=touches.size===1;distance=pinch();travelled=0
 }
 function drag(e:PointerEvent){
  const pt=touches.get(e.pointerId)
  if(!pt)return
  const dx=e.clientX-pt.x,dy=e.clientY-pt.y
  pt.set(e.clientX,e.clientY);travelled+=Math.hypot(dx,dy)
  if(touches.size>1){
   const gap=pinch()
   zoomBy((distance-gap)*.003);distance=gap
  }else rotate(-dx*.007,dy*.005)
 }
 function lift(e:PointerEvent,ray:T.Raycaster){
  if(!touches.delete(e.pointerId)||!tap||travelled>6||!current||travel<1||e.type!=='pointerup')return
  const mesh=ray.intersectObject(current.root,true)[0]?.object
  if(!mesh)return
  const index=current.hinges.findIndex(h=>h.getObjectById(mesh.id))
  if(index>=0)flip(index?'right':'left')
  else if(['lens','projector','indicator'].includes(mesh.name))flip('headlights')
  else if(mesh.name==='tail')flip('taillights')
 }
 function key(e:KeyboardEvent){
  switch(e.key){
   case 'ArrowLeft':rotate(-.185,0);break
   case 'ArrowRight':rotate(.185,0);break
   case 'ArrowUp':rotate(0,.108);break
   case 'ArrowDown':rotate(0,-.108);break
   case '+':case '=':zoomBy(-.12);break
   case '-':zoomBy(.12);break
   case 'Home':reset();changed();break
   default:return
  }
  e.preventDefault()
 }
 return {animate,open,close,hit:room.hit,press,drag,lift,key,zoomBy,reset,flip,retry,approach,
  get active(){return state.inspecting||travel>0},
  get moving(){
   return (state.inspecting?travel<1:travel>0)||Math.abs(heading-azimuth)+Math.abs(elevation-pitch)+Math.abs(scale-zoom)>.00005||
    values.left!==+state.left||values.right!==+state.right||values.headlights!==+state.headlights||values.taillights!==+state.taillights
  },
  get atGlass(){return travel<.42},
  get settings(){const {left,right,headlights,taillights}=state;return {left,right,headlights,taillights}},
  destroy(){dead=true;requests.abort();touches.clear()}}
}
