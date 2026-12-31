import assert from 'node:assert/strict'
import test from 'node:test'
import {readFile} from 'node:fs/promises'
import {Group,Box3,Vector3} from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {axles,doorPose,loungeScale,pivotPoint,platformTop,positionCar} from '../app/demos/car-fit.ts'
import {carBay} from '../app/demos/floorplan.ts'

for(const name of ['walk','detail'])test(name+' GLB fits the bay through the whole door sweep',async t=>{
 const bytes=await readFile(new URL('../public/demos/garage/'+name+'.glb',import.meta.url))
 const {scene}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'')
 const group=new Group(),hinges=[new Group(),new Group()]
 const pivot=new Vector3(...pivotPoint)
 for(const h of hinges){h.position.copy(pivot);group.add(h)}
 for(const part of ['L_paint','L_mirror','L_glass','L_rubber','R_paint','R_mirror','R_glass','R_rubber','tail','projector','tyre','paint','shield','grille','rim','steel','L_black','R_black']){
  assert(scene.getObjectByName(part),part)
 }
 for(const mesh of [...scene.children[0].children]){
  mesh.scale.copy(scene.children[0].scale)
  if(mesh.name.includes('_')){
   mesh.position.copy(pivot).negate()
   hinges[Number(mesh.name.startsWith('R_'))].add(mesh)
  }else group.add(mesh)
 }
 // Both levels must have the same nose, rear grille, single exhaust and four
 // dished wheels. Check the decoded asset before rotating it into the room.
 group.updateMatrixWorld(true)
 const bounds=id=>new Box3().setFromObject(group.getObjectByName(id),true)
 const tip=bounds('steel'),net=bounds('grille')
 assert(net.max.z>4.8&&net.min.z< -5,'intakes and tail mesh')
 assert(Math.abs(tip.getCenter(new Vector3()).x)<.01&&tip.max.z< -5.5,'central exhaust')
 const shell=bounds('paint'),outlet=tip.getSize(new Vector3())
 const fraction=outlet.x/shell.getSize(new Vector3()).x
 assert(fraction>.13&&fraction<.145&&outlet.x/outlet.y>1.75&&outlet.x/outlet.y<2,'single wide outlet')
 // Measure the actual decoded tyres, independently of the fit used by the
 // exporter. Use the wheelbase as a ruler for the LP 640 coupe dimensions.
 const tyre=group.getObjectByName('tyre'),rubber=tyre.geometry.attributes.position
 const boxes=Array.from({length:4},()=>new Box3()),point=new Vector3()
 for(let j=0;j<rubber.count;j++){
  point.fromBufferAttribute(rubber,j).applyMatrix4(tyre.matrixWorld)
  boxes[(point.z>0?0:2)+(point.x>0?0:1)].expandByPoint(point)
 }
 const centres=boxes.map(box=>box.getCenter(new Vector3()))
 const mm=2665/(centres[0].z-centres[2].z)
 const check=(distance,target,label)=>{
  const actual=distance*mm
  assert(Math.abs(actual-target)<4,label+' '+actual.toFixed(2)+' mm, expected '+target)
 }
 check(shell.max.z-tip.min.z,4610,'length')
 check(shell.max.x-shell.min.x,2058,'body width')
 check(bounds('L_mirror').max.x-bounds('R_mirror').min.x,2240,'width over mirrors')
 check(shell.max.y-bounds('tyre').min.y,1135,'height')
 check(centres[1].z-centres[3].z,2665,'opposite wheelbase')
 for(const [i,c] of centres.entries()){
  const size=boxes[i].getSize(new Vector3())
  check(2*Math.abs(c.x),i<2?1635:1695,'track')
  check(size.x,i<2?245:335,'tyre width')
  check(size.z,i<2?628.7:658.2,'tyre diameter')
  check(size.y,size.z*mm,'tyre roundness')
 }
 const rim=group.getObjectByName('rim'),v=new Vector3(),wheels=new Set()
 const vertices=rim.geometry.attributes.position
 for(let j=0;j<vertices.count;j++){
  v.fromBufferAttribute(vertices,j).applyMatrix4(rim.matrixWorld)
  const axle=axles[v.z>0?0:1]
  assert(Math.abs(Math.abs(v.x)-axle.face)<.16&&Math.hypot(v.y-axle.y,v.z-axle.z)<.61,'wheel at tyre centre')
  wheels.add(axle.z*Math.sign(v.x))
 }
 assert.equal(wheels.size,4)
 group.rotation.y=1.276
 group.scale.setScalar(loungeScale)
 group.updateMatrixWorld(true)
 const lounge=new Box3().setFromObject(group,true)
 assert(Math.max(-lounge.min.x,lounge.max.x)<2.89,'lounge car clears side trim')
 assert(Math.max(-lounge.min.z,lounge.max.z)<1.9,'lounge car clears glass and rear wall')
 positionCar(group,carBay)
 const swept=new Box3(),pose=new Box3()
 for(let i=0;i<=20;i++){
  hinges.forEach((h,j)=>doorPose(h,!!j,i/20))
  group.updateMatrixWorld(true)
  pose.setFromObject(group,true)
  swept.union(pose)
  if(i===0){
   assert(Math.abs(pose.min.y-platformTop)<.012,'tyres meet the floor')
   assert(pose.max.y>2.72&&pose.max.y<2.82,'coupe height relative to the 3.36 eye level')
  }
 }
 const {x,z,width,depth,height}=carBay
 const across=Math.max(x-swept.min.x,swept.max.x-x),along=Math.max(z-swept.min.z,swept.max.z-z)
 assert(swept.max.y>3.5&&swept.max.y<height-.2)
 assert(width*.5-across>.18,'clear of bronze reveals')
 assert(depth*.5-along>.18,'clear of front and rear glass')
 t.diagnostic('Minimum clearances in scene units (sides, glass, lights) '+[width*.5-across,depth*.5-along,height-swept.max.y].map(v=>v.toFixed(3)))
})
