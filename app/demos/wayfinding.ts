import * as T from 'three'
import {carBay,consoleLayout,doorwayZ} from './floorplan'
import {allBays,bays,footprint} from './water'

type Stops={balcony:number,computer:number,car:number,gear:number,paper:number}
type Mark='play'|'raise'|'balcony'|'point'
type Pin={id:number,kind:Mark,anchor:T.Vector3,node:HTMLSpanElement,x:number,y:number}

// An overlay tied to the live camera. Keep all gestures, including drags that
// start on a hint, on the canvas so touch and mouse look work the same way.
export function wayfinding(host:HTMLElement,ids:Stops,gear:(id:number)=>T.Vector3,papers:T.Vector3[]){
 const layer=host.querySelector<HTMLElement>('.walk-hints')!
 const prompt=host.querySelector<HTMLElement>('.walk-prompt')!
 const pins:Pin[]=[]
 function add(id:number,kind:Mark,anchor:T.Vector3){
  const node=document.createElement('span')
  node.className='walk-mark '+kind
  if(kind==='balcony')node.textContent='Balcony'
  node.hidden=true
  layer.appendChild(node)
  pins.push({id,kind,anchor,node,x:0,y:0})
 }
 add(ids.balcony,'balcony',new T.Vector3(0,2.24,doorwayZ))
 allBays.forEach(([x,z],i)=>add(i,i<bays.length?'play':'raise',new T.Vector3(x,.04,z)))
 add(ids.computer,'point',new T.Vector3(consoleLayout.x,2.97,consoleLayout.z))
 add(ids.car,'point',new T.Vector3(carBay.x,1.85,carBay.front))
 // One invitation per rack. The remaining tools still respond individually.
 for(const i of [0,10])add(ids.gear+i,'point',gear(i))
 papers.forEach((p,i)=>add(ids.paper+i,'point',p))
 const ray=new T.Ray(),point=new T.Vector3()
 const visible:Pin[]=[]
 let width=0,height=0
 function hide(){
  if(layer.hidden)return
  layer.hidden=true
  prompt.classList.remove('anchored')
  visible.length=0
 }
 hide()
 function place(camera:T.PerspectiveCamera,w:number,h:number,armour:boolean,active:number,
  blocked:(ray:T.Ray,distance:number)=>boolean){
  width=w;height=h
  visible.length=0
  layer.hidden=false
  const origin=camera.position
  const top=h<590?65:w<=800?125:95
  for(const pin of pins){
   const {id,kind,anchor,node}=pin
   const lid=kind==='play'||kind==='raise'
   if(lid)anchor.y=id===active?.6*footprint(armour).y:.04
   const edge=kind==='balcony'?52:22
   point.copy(anchor).project(camera)
   const x=Math.round((1+point.x)*w/2),y=Math.round((1-point.y)*h/2)
   let show=point.z>0&&point.z<1&&x>edge&&x<w-edge&&y>top&&y<h-78
   if(lid)show=show&&(kind==='raise')===armour
   if(id===ids.balcony)show=show&&origin.z>doorwayZ+.8
   if(id===ids.car)show=show&&origin.z>carBay.returnZ-.8
   if(id===ids.gear||id===ids.gear+10)show=show&&origin.z>-2.8
   if(show&&active>=0&&id!==active){
    ray.origin.copy(origin);ray.direction.subVectors(anchor,origin).normalize()
    show=!blocked(ray,anchor.distanceTo(origin))
   }
   if(show&&id!==active&&visible.some(p=>Math.abs(p.x-x)<(p.kind==='balcony'?60:32)&&Math.abs(p.y-y)<32))show=false
   // The raised case already has a physical control. Keep the hover text
   // anchored to its base without covering the screen or the suit.
   const hidden=!show||id===active
   if(node.hidden!==hidden)node.hidden=hidden
   if(!show)continue
   if(pin.x!==x||pin.y!==y){
    pin.x=x;pin.y=y
    node.style.transform='translate3d('+x+'px,'+y+'px,0) translate(-50%,-50%)'
   }
   visible.push(pin)
  }
 }
 function highlight(id:number){
  let selected:Pin|undefined
  for(const p of visible){
   p.node.classList.toggle('hot',p.id===id)
   if(p.id===id)selected=p
  }
  prompt.classList.toggle('anchored',!!selected)
  if(selected){
   prompt.style.setProperty('--hint-x',selected.x+'px')
   prompt.style.setProperty('--hint-y',selected.y+'px')
  }
 }
 function hit(pointer:T.Vector2){
  const x=(1+pointer.x)*width/2,y=(1-pointer.y)*height/2
  for(const p of visible){
   const dx=x-p.x,dy=y-p.y
   if(p.kind==='balcony'?Math.abs(dx)<48&&Math.abs(dy)<20:dx*dx+dy*dy<17*17)return p.id
  }
  return -1
 }
 return {place,hide,highlight,hit,dispose(){hide();layer.replaceChildren()}}
}
