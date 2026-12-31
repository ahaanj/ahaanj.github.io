import * as T from 'three'

// The penthouse is modelled at two scene units per metre, the lounge at
// one. The landing panels slide in pockets just behind each finished wall.
export const landings={
 penthouse:{wall:11.32,z:11.75,scale:2},
 lounge:{wall:5.75,z:5.92,scale:1}
}
export const depth=3.52

const {lerp,smoothstep,clamp}=T.MathUtils

// Approach the clock along the open apron. A visitor can also select it
// from the side aisles, in which case the shot has to skirt the pool.
function approach(eye:T.Vector3){
 const points=[eye.clone()],side=eye.x<0?-1:1
 if(eye.z<4.78){
  if(eye.z< -6.5)points.push(new T.Vector3(side*7.15,3.76,-7))
  points.push(new T.Vector3(side*7.15,3.76,Math.max(-5.8,eye.z)),
   new T.Vector3(side*7.15,3.36,6.86))
 }else if(eye.z>8.45&&Math.abs(eye.x)>1.43){
  points.push(new T.Vector3(eye.x,3.36,7.38))
 }
 points.push(new T.Vector3(0,3.36,Math.abs(eye.x)>2?6.44:clamp(eye.z,4.83,6.44)))
 return new T.CatmullRomCurve3(points,false,'catmullrom',.2)
}

// Keep the live walking camera untouched. A return trip ends on its exact
// saved pose, even if the clock was activated from an angle.
export function liftWalk(cam:T.PerspectiveCamera,level:keyof typeof landings,boarding:boolean,
 draw:(shot:T.PerspectiveCamera,doors:number,clock:number,seconds:number,finished:boolean)=>void){
 const {scale,z}=landings[level],penthouse=level==='penthouse'
 const shot=cam.clone(),path=penthouse?approach(cam.position):null
 const length=path?.getLength()??0
 const align=length<.01?0:Math.min(4.4,.46+length*.19)
 const start=path?.getPoint(1)??cam.position
 const dock=z+depth*scale/2
 const distance=(dock-start.z)/scale
 const into=new T.Quaternion(),across=new T.Quaternion()
 const ypr=new T.Euler(0,0,0,'YXZ')
 const begin=penthouse?.32:.45
 const stop=begin+.69+distance*.62
 const clear=1.4+distance*.61
 const turnEnd=clear+1.43,clockEnd=turnEnd+.71
 const duration=boarding?align+stop:penthouse?clockEnd+align:clear
 const openAt=boarding?align+(penthouse?.79:.035):.24
 const sway=(walk:number)=>{
  const weight=Math.sin(walk*Math.PI)
  const stride=walk*distance*Math.PI/.72
  shot.position.x+=scale*weight*(.032*Math.sin(stride)+.056*Math.sin(walk*Math.PI))
  shot.position.y-=scale*weight*(.014*Math.sin(stride*2)+.028)
 }
 return {duration,openAt,draw(seconds:number){
  const end=seconds>=duration
  shot.aspect=cam.aspect
  const cabinFov=clamp(69/Math.min(1,cam.aspect/1.18),69,104)
  const landingFov=penthouse?cam.fov:clamp(66/Math.min(1,cam.aspect/1.31),64,87)
  let doors,clock
  if(boarding){
   const t=seconds-align
   clock=smoothstep(t,0,1.27)
   doors=smoothstep(seconds,openAt,align+(penthouse?1.9:1.1))
   const walk=smoothstep(t,begin,stop)
   if(path&&t<0)path.getPointAt(smoothstep(seconds,0,align),shot.position)
   else shot.position.set(0,lerp(start.y,1.63*scale,walk),lerp(start.z,dock,walk))
   sway(walk)
   const look=smoothstep(seconds,0,align+.79)
   into.setFromEuler(ypr.set(-.038-.119*Math.sin(Math.PI*walk),Math.PI,0,'YXZ'))
   shot.quaternion.copy(cam.quaternion).slerp(into,look)
   const wide=lerp(cam.fov,cabinFov+5,smoothstep(seconds,0,align+1.55))
   shot.fov=lerp(wide,cabinFov,smoothstep(walk,.55,1))
   // The landing leaves close behind the rider once clear of the sill.
   doors*=1-smoothstep(walk,.83,1)
  }else{
   const walk=smoothstep(seconds,.69,clear)
   doors=smoothstep(seconds,openAt,1.42)*(1-smoothstep(seconds,clear-.53,clear))
   clock=1-smoothstep(seconds,turnEnd-.34,clockEnd)
   const turn=penthouse?smoothstep(seconds,clear-.43,turnEnd):0
   const settle=penthouse?smoothstep(seconds,turnEnd,duration):0
   if(path&&align&&seconds>clockEnd)path.getPointAt(1-smoothstep(seconds,clockEnd,duration),shot.position)
   else shot.position.set(0,lerp(1.63*scale,start.y,walk),lerp(dock,start.z,walk))
   sway(walk)
   const tilt=lerp(-.038,penthouse?-.18:-.136,walk)
   across.setFromEuler(ypr.set(lerp(tilt,-.05,turn),turn*Math.PI,0,'YXZ'))
   shot.quaternion.copy(across).slerp(cam.quaternion,settle)
   shot.fov=lerp(cabinFov,landingFov,walk)
   if(end)shot.copy(cam)
  }
  shot.updateProjectionMatrix()
  draw(shot,doors,clock,seconds,!boarding&&end)
 }}
}
