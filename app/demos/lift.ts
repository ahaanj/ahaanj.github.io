import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {allBays,footprint,suitScale} from './water'
import {lidHeight as height,type LiftPose} from './hydraulics'
import {paint} from './art'


export function cabinet(scene:T.Scene,stone:T.Texture,covers:T.Texture[],createSuit:(id:number)=>T.Mesh){
 const frame=new T.Group()
 const enclosure=new T.Group(),screen=new T.Group(),stand=new T.Group()
 frame.add(enclosure,screen,stand)
 let mount=enclosure
 scene.add(frame)
 const metal=new T.MeshPhongMaterial({color:'#898279',shininess:75,specular:'#ffe8c4',bumpMap:stone,bumpScale:.004})
 const black=new T.MeshPhongMaterial({color:'#201f23'})
 const slate=new T.MeshPhongMaterial({color:'#afa496',map:stone,bumpMap:stone,bumpScale:.029,shininess:48,specular:'#b7b7b7'})
 const gold=new T.MeshBasicMaterial({color:'#efd4a2'})
 const silver=new T.MeshBasicMaterial({color:'#b6d0db'})
 function part(geo:T.BufferGeometry,mat:T.Material,x:number,y:number,z:number){
  const m=new T.Mesh(geo,mat);m.position.set(x,y,z);mount.add(m);return m
 }
 function box(x:number,y:number,z:number,w:number,h:number,d:number,mat:T.Material,r=0){
  return part(r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d),mat,x,y,z)
 }
 // Leave room for the actual marked hatch, which travels on top.
 box(0,height-.106,0,3.02,.132,1.14,slate,.025)
 box(0,height-.2,0,2.96,.058,1.11,metal,.016)
 box(0,height-.242,0,2.82,.022,1.02,gold)
 box(0,height-.259,0,2.71,.022,.94,black)
 box(0,.153,0,2.95,.28,1.09,slate,.028)
 box(0,.309,0,2.91,.04,1.06,metal)
 box(0,.346,0,2.81,.022,.98,gold)
 box(0,.362,0,2.73,.019,.917,metal)
 box(0,.379,0,2.65,.021,.86,black)
 const glaze=new T.MeshPhongMaterial({color:'#5683be',specular:'#eaffff',shininess:72,transparent:true,opacity:.038,depthWrite:false,side:T.DoubleSide})
 for(const side of [-1,1]){
  mount=enclosure
  box(side*1.406,1.58,0,.012,2.447,.99,glaze)
  box(0,1.58,side*.495,2.8,2.45,.013,glaze)
  for(const s of [-1,1]){
   box(side*1.404,1.58,s*.49,.043,2.46,.043,metal)
   box(side*1.426,1.58,s*.511,.009,2.46,.009,silver)
  }
  for(const y of [.5,.84,2.42,2.67])box(side*1.411,y,0,.045,.032,1.036,metal)
  part(new T.CylinderGeometry(.054,.054,2.55,20),metal,side*1.23,1.59,-.316)
  box(side*1.23,.441,-.316,.231,.102,.218,metal,.02)
  for(const y of [.45,.63,2.55,2.74])part(new T.CylinderGeometry(.089,.089,.06,20),black,side*1.23,y,-.316)
  box(side*1.316,1.571,.31,.014,1.546,.014,gold)
  mount=screen
  box(side*1.23,1.61,-.13,.1,.41,.28,metal)
  box(side*.57,1.61,-.297,.123,2.48,.103,black)
  box(side*.57,1.61,-.235,.029,2.48,.011,gold)
 }
 box(0,1.61,.043,2.586,1.506,.081,metal,.034)
 box(0,1.61,.092,2.569,1.485,.031,black,.014)
 const panel=new T.MeshBasicMaterial()
 part(new T.PlaneGeometry(2.523,1.419),panel,0,1.61,.109)
 box(0,.622,-.121,1.83,.49,.31,black,.026)
 for(let i=0;i<32;i++)box((i-15.5)*.056,.614,.055,.022,.37,.051,metal)
 const key=part(new T.CircleGeometry(.179,48),black,0,.603,.154)
 const bezel=part(new T.TorusGeometry(.172,.009,8,48),gold,0,.603,.156)
 const triangle=new T.Shape()
 triangle.moveTo(-.043,-.076);triangle.lineTo(.078,0);triangle.lineTo(-.043,.076)
 part(new T.ShapeGeometry(triangle),gold,0,.603,.159)
 mount=stand
 const back=new T.Mesh(new T.PlaneGeometry(1.39,2.38),new T.MeshBasicMaterial({
  color:'#070a0e',transparent:true,opacity:.61,depthWrite:false
 }))
 back.position.set(0,1.575,-.546)
 frame.add(back)
 // Anchor the stand in the boots. A shoulder bracket would pass through
 // the draped cape when the case is viewed from behind.
 const bracket=new T.MeshPhongMaterial({color:'#677381',specular:'#e6f3ff',shininess:68})
 const collar=new T.MeshPhongMaterial({color:'#171a20',shininess:27})
 for(const s of [-1,1]){
  box(.187*s,.423,-.075,.145,.059,.081,bracket,.01)
  box(.187*s,.453,-.101,.111,.101,.037,collar,.008)
 }
 const contact=new T.MeshBasicMaterial({map:paint(256,256,c=>{
  const g=c.createRadialGradient(128,128,12,128,128,128)
  g.addColorStop(0,'#000000ff');g.addColorStop(.54,'#000000bf');g.addColorStop(1,'#00000000')
  c.fillStyle=g;c.fillRect(0,0,256,256)
 }),transparent:true,depthWrite:false})
 for(const side of [-1,1]){
  const shadow=part(new T.PlaneGeometry(.39,.64),contact,.21*side,.391,.03)
  shadow.rotation.x=-Math.PI/2
 }
 // Build each detailed mesh once, on its first lift. No suit geometry is
 // needed to visit the balcony, watch a project or inspect the gadget walls.
 const models:T.Mesh[]=[]
 function mountSuit(i:number){
  if(models[i])return
  const model=createSuit(i)
  models[i]=model
  model.position.y=.395;model.scale.setScalar(suitScale)
  stand.add(model)
 }
 // The outer case is the tap target. Keep high-detail meshes out of
 // pointer hit testing, especially when rotating on a touch screen.
 const bounds=new T.Box3(),half=new T.Vector3(),entry=new T.Vector3()
 return {
  hit(ray:T.Ray,distance=Infinity){
   if(!frame.visible)return false
   half.set(1.51*enclosure.scale.x,height/2,.57*enclosure.scale.z).multiplyScalar(frame.scale.y)
   bounds.min.copy(frame.position).setY(0)
   bounds.min.x-=half.x;bounds.min.z-=half.z
   bounds.max.copy(frame.position).add(half)
   bounds.max.y+=half.y
   return !!ray.intersectBox(bounds,entry)&&entry.distanceTo(ray.origin)<distance
  },
  update(id:number,pose:LiftPose,turn:number){
   frame.visible=id>=0&&pose.h>0
   const [x,z]=allBays[id]||[0,0]
   const armour=id>=covers.length
   const size=footprint(armour)
   if(!frame.visible)return
   frame.position.set(x,pose.base,z)
   frame.scale.setScalar(size.y)
   enclosure.scale.set(size.x/size.y,1,size.z/size.y)
   screen.visible=!armour;stand.visible=armour;back.visible=armour
   stand.rotation.y=turn
   if(armour){
    const selected=id-covers.length
    mountSuit(selected)
    models.forEach((m,i)=>m.visible=i===selected)
   }else panel.map=covers[id]
  },
  highlight(hover:boolean){
   key.material=hover?metal:black
   bezel.scale.setScalar(hover?1.12:1)
  }}
}
