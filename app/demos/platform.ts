import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {basin,bays,suitBays,footprint} from './water'
import {cascades} from './cascades'
import {carriage,cycle,slots,slotWidth} from './hydraulics'

// A dry equipment pit around the water, with two recessed service decks.
// At rest the markings on the lids are refracted by the pool shader.
export function platform(scene:T.Scene,stone:T.Texture){
 const {halfWidth:w,back,front}=basin,length=front-back,mid=(front+back)*.5
 const steel=new T.MeshPhongMaterial({color:'#645d54',specular:'#908475',shininess:56})
 const rock=new T.MeshPhongMaterial({color:'#77736c',map:stone,bumpMap:stone,bumpScale:.036,shininess:37,specular:'#1c2023'})
 const trim=new T.MeshPhongMaterial({color:'#b8925c',shininess:46})
 const recess=new T.MeshBasicMaterial({color:'#0a0d12'})
 const lamp=new T.MeshBasicMaterial({color:'#ffcf91'})
 const unit=new T.BoxGeometry()
 function slab(group:T.Group|T.Scene,mat:T.Material,x:number,y:number,z:number,a:number,b:number,d:number,r=0){
  const part=new T.Mesh(r?new RoundedBoxGeometry(a,b,d,1,r):unit,mat)
  part.position.set(x,y,z)
  if(!r)part.scale.set(a,b,d)
  group.add(part);return part
 }
 const well=new T.Group();scene.add(well)
 const flow=cascades(scene)
 const lids:T.Group[]=[]
 for(const offset of slots){
  slab(well,recess,offset,-.094,back+.059,slotWidth+.11,.118,.09)
  slab(well,steel,offset,-.164,back+.076,slotWidth+.13,.026,.14)
  for(const side of [-1,1]){
   slab(well,recess,side*(w-.058),-.094,mid+offset,.09,.118,slotWidth+.11)
   slab(well,steel,side*(w-.076),-.164,mid+offset,.14,.026,slotWidth+.13)
  }
 }
 for(const side of [-1,1]){
  const edge=side===1?front:back
  slab(well,rock,side*(w+.07),-1.26,mid,.14,2.52,length)
  slab(well,rock,0,-1.26,edge+side*.074,w*2,2.52,.15)
  for(const y of [-.23,-1.35]){
   slab(well,steel,side*(w-.02),y,mid,.055,.112,length)
   slab(well,lamp,side*(w-.054),y,mid,.015,.025,length)
   slab(well,steel,0,y,edge-side*.02,w*2,.112,.05)
   slab(well,lamp,0,y,edge-side*.051,w*2,.025,.016)
  }
  for(let j=-4;j<=4;j++){
   slab(well,recess,side*(w-.042),-.757,mid+j*1.08,.089,.88,.18)
   slab(well,steel,side*(w-.093),-.757,mid+j*1.08,.05,.867,.073)
   slab(well,recess,j*1.18,-.757,edge-side*.03,.217,.88,.09)
   slab(well,steel,j*1.18,-.757,edge-side*.093,.104,.855,.05)
  }
 }
 function deck(armour:boolean){
  const group=new T.Group(),size=footprint(armour)
  const width=3.02*size.x,depth=1.14*size.z
  const widthAll=2*carriage.halfWidth,depthAll=2*carriage.halfLength
  slab(group,recess,0,-.22,mid,widthAll-.06,.36,depthAll-.06,.065)
  slab(group,steel,0,-.13,mid,widthAll,.034,depthAll)
  slab(group,rock,0,-.035,mid,widthAll,.093,depthAll,.04)
  for(const s of [-1,1]){
   slab(group,lamp,s*(carriage.halfWidth-.045),.015,mid,.024,.012,depthAll-.09)
   slab(group,lamp,0,.015,mid+s*(carriage.halfLength-.045),widthAll-.09,.012,.023)
  }
  const positions=armour?suitBays:bays
  for(const [i,[x,z]] of positions.entries()){
   slab(group,recess,x,.026,z,width+.117,.048,depth+.119,.039)
   const lid=new T.Group()
   lids[i+(armour?bays.length:0)]=lid
   group.add(lid)
   slab(lid,trim,x,.051,z,width,.036,depth,.018)
   slab(lid,steel,x,.077,z,width-.053,.048,depth-.053,.023)
   slab(lid,rock,x,.104,z,width-.146,.021,depth-.146)
   for(const s of [-1,1]){
    slab(lid,lamp,x,.117,z+s*(depth*.5-.115),width*.4,.009,.022)
    slab(lid,recess,x+s*(width*.5-.144),.117,z,.021,.009,depth*.79)
   }
  }
  scene.add(group)
  return group
 }
 const armour=deck(true),projects=deck(false)
 function animate(t:number,toArmour:boolean){
  const state=cycle(t)
  // The real plates stay in place under the pool even at rest. Swap the
  // hidden carriage only when both are below the light penetration depth.
  const showingArmour=(state.step===1||state.step===2)?!toArmour:toArmour
  armour.visible=showingArmour;projects.visible=!showingArmour
  const current=showingArmour?armour:projects
  current.position.y=state.deck
  flow.update(state)
  return state
 }
 animate(1,true)
 function lift(id:number,offset:number){
  lids.forEach((lid,i)=>lid.position.y=i===id?offset:0)
 }
 return {animate,lift,dispose:flow.dispose}
}

