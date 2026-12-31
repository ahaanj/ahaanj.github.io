import * as T from 'three'
import {paint} from './art'

// Reuse the objects hanging on the wall. A smoked backing screen drops
// behind the selected object once the camera reaches its mounting point.
export function inspection(scene:T.Scene,objects:T.Group[],canvas:HTMLCanvasElement,onChange:(id:number)=>void){
 scene.updateMatrixWorld(true)
 const pins=Array.from(canvas.parentElement!.querySelectorAll<HTMLButtonElement>('.gear-pin'))
 const entries=objects.map((object,i)=>{
  const bounds=new T.Box3().setFromObject(object)
  const points:T.Vector3[]=[]
  for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])
   for(const z of [bounds.min.z,bounds.max.z])points.push(new T.Vector3(x,y,z))
  return {object,pin:pins[i],points,hit:bounds.clone().expandByScalar(.031),center:bounds.getCenter(new T.Vector3()),
   size:bounds.getSize(new T.Vector3()),rest:object.position.clone()}
 })
 // The curved belt projects farther out from the wood than the small
 // tools. Put the screen in front of the deepest mount on either wall.
 const screenZ=Math.max(...entries.map(({center,size})=>center.z+size.z/2))+.035
 const clamp=T.MathUtils.clamp,lerp=T.MathUtils.lerp,ease=T.MathUtils.smoothstep
 const backing=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({
  transparent:true,depthWrite:false,map:paint(1024,1024,c=>{
   const g=c.createRadialGradient(515,469,8,512,512,338)
   g.addColorStop(0,'#474943');g.addColorStop(.32,'#282929');g.addColorStop(.75,'#101419');g.addColorStop(1,'#06090e')
   c.fillStyle=g;c.fillRect(0,0,1024,1024)
  })
 }))
 const key=new T.PointLight('#ffe2b3',0,2.8),rim=new T.PointLight('#aedbff',0,2.8)
 backing.visible=false;backing.renderOrder=3;backing.layers.set(1)
 scene.add(backing,key,rim)
 let id=-1,wanted=-1,progress=0,zoom=1,azimuth=0,elevation=0
 const at=new T.Vector3(),eye=new T.Vector3(),projection=new T.Vector3()
 // Render the lifted item and backing together, clear of the projecting
 // woodwork at the ends of the cabinets, even at ultrawide aspect ratios.
 function render(renderer:T.WebGLRenderer,cam:T.Camera){
  if(!backing.visible||backing.material.opacity<1)renderer.render(scene,cam)
  if(!backing.visible)return
  const background=scene.background
  scene.background=null;renderer.autoClear=false
  renderer.clearDepth();cam.layers.set(1)
  renderer.render(scene,cam)
  cam.layers.set(0);renderer.autoClear=true;scene.background=background
 }
 function reset(){azimuth=0;elevation=0;zoom=1}
 function select(index:number){
  if(index===wanted||index>=entries.length)return
  wanted=index
  if(index>=0||id<0)onChange(index)
 }
 function aim(cam:T.PerspectiveCamera,target:T.Vector3,goal:T.Vector3,dt:number,instant:boolean,backdrop:number){
  if(id!==wanted){
   progress=instant?0:Math.max(0,progress-dt/(wanted<0?.93:.55))
   if(progress===0){
    if(id>=0){
     const old=entries[id]
     old.object.children.forEach(m=>m.layers.set(0))
     old.object.position.copy(old.rest)
     old.object.rotation.set(0,0,0)
    }
    id=wanted;reset()
    if(id<0){
     onChange(-1)
     backing.visible=false;key.intensity=rim.intensity=0
     return
    }
    azimuth=entries[id].center.x<0?.295:-.295
    elevation=.126
   }
  }
  if(id<0)return
  if(id===wanted)progress=instant?1:Math.min(1,progress+dt/1.28)
  const {object,center,size,rest}=entries[id]
  const turn=ease(progress,.56,.98)
  const approach=ease(progress,0,1)
  const fov=cam.aspect<1?41:32
  cam.fov=lerp(cam.fov,fov,approach)
  cam.updateProjectionMatrix()
  const extent=Math.max(size.x,size.y,size.z)
  const height=Math.max(size.y/.57,size.x/(cam.aspect*.677),extent*.91/Math.min(1,cam.aspect))
  const radius=(height*.5/Math.tan(fov*Math.PI/360)+size.z*.48)*zoom
  // Make enough room to rotate the longest part clear of the wall.
  const lift=(screenZ-center.z+.14+size.length()*.52)*turn
  object.position.z=rest.z+lift
  object.rotation.set(elevation*turn,azimuth*turn,0,'YXZ')
  at.copy(center);at.z+=lift
  eye.copy(at);eye.z+=radius
  // Lead with the look-at point so a side-wall selection is centred
  // before the last part of the push in.
  target.lerp(at,ease(progress,0,.72));goal.lerp(eye,approach)
  // The profile shortcut can take the camera away mid-inspection.
  const light=ease(progress,.775,.97)*backdrop
  backing.visible=light>0
  object.children.forEach(m=>m.layers.set(backing.visible?1:0))
  backing.material.opacity=light
  backing.position.set(center.x,center.y,screenZ)
  backing.scale.setScalar(Math.max(3.1,height*4+1,height*zoom*cam.aspect+2.2))
  const d=.39+extent*.64
  key.position.set(at.x+d*.78,at.y+.98*d,at.z+d*1.14)
  rim.position.set(at.x-d,at.y+d*.45,at.z+d*.43)
  key.intensity=light*d*d*5.9;rim.intensity=light*d*d*2.4
 }
 function placePins(cam:T.Camera){
  const w=canvas.clientWidth,h=canvas.clientHeight
  for(const {pin,points} of entries){
   let x1=Infinity,y1=Infinity,x2=-Infinity,y2=-Infinity
   for(const p of points){
    projection.copy(p).project(cam)
    const x=(1+projection.x)*w/2,y=(1-projection.y)*h/2
    x1=Math.min(x1,x);y1=Math.min(y1,y);x2=Math.max(x2,x);y2=Math.max(y2,y)
   }
   const small=w<=720,hit=small?12:24
   pin.style.left=(x1+x2)/2+'px';pin.style.top=(y1+y2)/2+'px'
   pin.style.width=Math.max(hit,x2-x1+(small?3:10))+'px'
   pin.style.height=Math.max(hit,y2-y1+(small?3:10))+'px'
   pin.classList.toggle('east',x1>w/2)
  }
 }
 return {select,aim,placePins,reset,render,
  center:(index:number)=>entries[index].center,
  hit(ray:T.Ray){
   if(ray.origin.z< -2.8||ray.direction.z>=0)return -1
   return entries.findIndex(e=>ray.intersectsBox(e.hit))
  },
  get active(){return id>=0||wanted>=0},
  get moving(){return id!==wanted||id>=0&&progress<1},
  rotate(dx:number,dy:number){
   azimuth+=dx;elevation=clamp(elevation+dy,-Math.PI*.5,Math.PI*.5)
  },
  zoomBy(delta:number){zoom=clamp(zoom+delta,.66,1.6)}
 }
}
