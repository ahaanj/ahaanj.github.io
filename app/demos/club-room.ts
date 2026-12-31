import * as T from 'three'
import {assemble} from './finishes'
import {loadVehicle,release} from './garage'
import {contactShadow} from './showroom'
import {groundY,loungeScale} from './car-fit'
import {penthouseFloor} from './lift-floors'
import {liftCabin} from './lift-cabin'
import {study} from './lounge-art'
import type {Workshop} from './club-materials'

export function interior(scene:T.Scene,k:Workshop){
 const {group,box,cylinder,point,sheet,aura,stone,bronze,wood,black,cream,rubber,sign,zone,paintMat}=k
 const room=group(scene,0,0,0)
 scene.background=new T.Color('#16141c')
 scene.add(new T.HemisphereLight('#f6eae1','#665460',.68))
 const rim=new T.DirectionalLight('#abc4e8',.7)
 rim.position.set(-3,7,-7);scene.add(rim)
 point(0,2.42,.45,'#ffe6be',6.1,5.8)
 point(-4.15,2.78,-2.61,'#ffca88',5.2,6.2)
 point(4.41,2.5,-3.48,'#ffdfb4',5.6,6.1)
 point(0,2.8,4.5,'#ffbe7b',5.9,7.5)
 point(-4.8,2.6,.49,'#ffc17c',4.1,6.3)
 point(0,2.3,-8.8,'#9bbfff',6.2,6.9)
 point(1.14,2.59,-4.81,'#ffd4a1',6.8,6)
 point(-2.12,2.23,-5.13,'#ffd69b',3.8,5)
 point(7.1,2.72,.24,'#deebff',8,6.8)

 // Large honed slabs, a single inlaid perimeter, and a continuous floor
 // through the rear arch. The two rooms share the same finished floor level.
 box(room,rubber,0,-.16,-2,13,.17,16.74)
 for(let i=-4;i<=4;i++)for(let j=-6;j<=3;j++){
  if(j< -3&&Math.abs(i)>2)continue
  box(room,stone,i*1.45,-.046,j*1.73-.59,1.447,.088,1.727,.002)
 }
 for(const s of [-1,1]){
  box(room,bronze,s*5.49,.001,0,.021,.004,10.5)
  box(room,bronze,s*5.54,.001,0,.009,.004,10.5)
  box(room,bronze,s*4.02,.001,5.25,2.95,.004,.021)
 }
 const plaster=paintMat('#393231',6)
 box(room,plaster,0,4.32,0,13,.15,12)
 for(const s of [-1,1]){
  // The light sources are set back inside a dark stepped cornice.
  for(const axis of [0,1]){
   const edge=group(room,0,0,0,(s===1?0:Math.PI)+axis*Math.PI/2)
   const length=axis?9.94:12.9
   box(edge,wood,0,3.99,5.65,length,.42,1.37)
   box(edge,black,0,3.88,4.97,length,.24,.12)
   box(edge,bronze,0,3.807,4.898,length,.023,.036,.005)
   box(edge,cream,0,4.056,4.94,length,.028,.032)
   aura(edge,0,4.23,4.85,length*1.45,1.36,'#ffb467',.6).rotation.x=Math.PI/2
   for(const x of [-4,-2.1,2.1,4]){
    cylinder(edge,bronze,x,3.776,5.28,.111,.02)
    cylinder(edge,black,x,3.76,5.28,.099,.02)
    cylinder(edge,cream,x,3.75,5.28,.071,.01)
    aura(edge,x,.006,4.87,3.6,3.56,'#ffb978',.135).rotation.x=-Math.PI/2
   }
  }
  // Shallow ribs frame the arcade and the collector's display.
  const bay=group(room,s*4.65,0,-5.91)
  box(bay,black,0,1.95,0,3.48,4.1,.18)
  for(let j=-13;j<=13;j++)box(bay,wood,j*.125,1.96,.109,.093,3.89,.104)
  for(const side of [-1,1]){
   box(bay,bronze,side*1.63,1.99,.165,.028,3.79,.057,.004)
   box(bay,cream,side*1.59,1.99,.146,.014,3.79,.024)
  }
  box(bay,stone,0,2.743,.478,3.42,.128,1.016,.021)
  box(bay,bronze,0,2.728,.986,3.38,.021,.012)
  box(bay,cream,0,2.675,.64,3.1,.012,.045)
  aura(bay,0,2.605,.167,5.8,2,'#ffc07c',.62)
  box(bay,black,0,3.51,.04,3.45,.75,.26)
  box(bay,bronze,0,3.13,.17,3.41,.021,.02)
  sign(bay,s<0?'A R C A D E':'C O L L E C T I O N',0,3.397,.176,s<0?1.18:1.92,.223)
  // Stone and walnut returns around the side walls and elevator.
  const rear=group(room,3.94*s,0,5.82,Math.PI)
  box(rear,black,0,1.98,0,4.94,4.05,.18)
  for(let i=-3;i<=3;i++)box(rear,wood,.704*i,1.94,.114,.698,3.86,.082)
  box(rear,stone,0,1.94,.183,2.91,3.84,.072)
  box(rear,black,0,1.878,.255,1.586,2.167,.082,.018)
  box(rear,bronze,0,1.878,.295,1.544,2.118,.026,.007)
  sheet(rear,new T.MeshBasicMaterial({map:study(s),color:'#cbbca7'}),0,1.878,.311,1.496,2.074)
  box(rear,bronze,0,3.098,.309,.96,.045,.187,.019)
  box(rear,cream,0,3.067,.381,.853,.017,.024)
  aura(rear,0,3.04,.32,2.55,1.58,'#ffba65',.28)
  for(const x of [-1.48,1.48]){
   box(rear,bronze,x,1.94,.222,.042,3.79,.061)
   aura(rear,x,2.51,.258,.94,4.7)
   box(rear,cream,x,2.18,.26,.019,2.77,.012)
  }
  for(const end of [-1,1]){
   const pier=group(room,s*6.42,0,4.43*end,-s*Math.PI/2)
   box(pier,black,0,1.94,0,3.05,4.04,.21)
   for(let j=-11;j<=11;j++)box(pier,wood,j*.129,1.906,.129,.104,3.81,.119)
   box(pier,stone,0,.171,.212,3,.34,.18)
   box(pier,bronze,0,.338,.277,3,.024,.05)
   box(pier,black,0,2.18,.27,.239,2.42,.13,.026)
   box(pier,bronze,0,2.18,.344,.108,2.31,.056,.016)
   box(pier,cream,0,2.18,.373,.044,2.16,.022,.01)
   aura(pier,0,2.2,.194,2.4,5.4,'#ffb265',.52)
  }
 }
 // Recessed cue locker. Cues are held away from the felt on brass collars.
 const rack=group(room,-6.35,0,.16,Math.PI/2)
 box(rack,wood,0,1.96,0,6.52,3.96,.17)
 box(rack,stone,0,1.68,.114,4.66,3.36,.072)
 box(rack,k.fabric('#233a32'),0,1.53,.188,3.42,2.53,.093)
 for(const s of [-1,1]){
  box(rack,wood,s*1.795,1.54,.268,.169,2.77,.42,.016)
  box(rack,bronze,s*1.735,1.54,.482,.034,2.75,.012)
  box(rack,cream,s*1.695,1.53,.32,.011,2.55,.057)
  aura(rack,s*1.704,1.45,.237,1.4,4.25)
 }
 for(const y of [.24,2.89])box(rack,wood,0,y,.25,3.84,.151,.54,.019)
 for(const y of [.425,2.067])box(rack,bronze,0,y,.327,3.43,.06,.169,.011)
 for(let j=0;j<10;j++){
  const x=j*.327-1.47
  cylinder(rack,wood,x,1.431,.424,.012,2.09,.033)
  cylinder(rack,j%2?black:wood,x,.746,.424,.034,.69)
  for(const y of [.491,.521,1.082,2.07])cylinder(rack,bronze,x,y,.424,y>2?.022:.036,.019)
  cylinder(rack,cream,x,2.477,.424,.012,.013)
 }
 const cabin=liftCabin(scene,'lounge')
 const door=group(room,0,0,cabin.wall,Math.PI)
 box(door,black,0,3.483,0,3.25,.888,.16)
 for(const [i,s] of [-1,1].entries()){
  box(door,black,s*1.38,1.53,0,.424,3.06,.18)
  box(door,bronze,s*1.248,1.53,.117,.148,3.06,.069)
  box(door,black,s*1.342,1.531,.186,.291,3.062,.121)
  box(door,bronze,s*1.207,1.531,.248,.013,3.06,.009)
  box(door,cream,s*1.46,1.63,.25,.028,3.22,.04)
  const panel=group(cabin.leaves[i],0,0,0)
  box(panel,bronze,s*.587,1.52,.038,1.161,3.04,.073)
  box(panel,black,s*.584,1.522,.078,1.094,2.931,.012)
  box(panel,stone,s*.584,1.522,.09,1.056,2.88,.015)
  for(let j=0;j<4;j++)box(panel,bronze,s*(.79+j*.084),1.27,.104,.022,2.26-j*.2,.024)
  assemble(panel)
 }
 sign(door,'P E N T H O U S E  ·  '+penthouseFloor,0,3.427,.16,2.31,.274)
 zone(6,door,0,1.76,.18,3.2,3.6,.11)
 assemble(room)
 cabin.show(false)
 return cabin
}

export function sideGallery(scene:T.Scene,k:Workshop,invalidate:()=>void){
 const {group,box,sheet,aura,cream,bronze,black,stone,wood}=k
 const bay=group(scene,6.23,0,0,-Math.PI/2)
 box(bay,stone,0,-.032,-2.05,6.26,.23,4.18)
 box(bay,black,0,3.65,-2.05,6.33,.42,4.21)
 box(bay,wood,0,1.8,-4.1,6.29,3.72,.22)
 const white=k.flat('#f4ede2')
 for(let i=-3;i<=3;i++){
  box(bay,stone,.86*i,1.73,-3.951,.848,3.42,.104)
  box(bay,white,0,3.41,-.52-.484*(i+3),5.32,.021,.124)
 }
 for(const s of [-1,1]){
  box(bay,black,3.064*s,1.86,-2.06,.16,3.84,4.26)
  const reveal=group(bay,2.981*s,0,-1.945,-s*Math.PI/2)
  for(let j=-5;j<=5;j++){
   box(reveal,wood,j*.341,1.742,.022,.331,3.386,.035)
   if(j%4===0){
    box(reveal,bronze,j*.341,1.742,.054,.042,3.266,.026)
    box(reveal,cream,j*.341,1.742,.069,.013,3.181,.012)
    aura(reveal,j*.341,1.742,.051,.976,5.741,'#e5bc8c',.31)
   }
  }
  box(bay,bronze,s*2.976,1.857,.02,.071,3.72,.198)
  box(bay,cream,s*2.87,1.8,-3.86,.02,3.6,.032)
  aura(bay,s*2.87,1.84,-3.847,1.91,5.84,'#ffe0a2',.29)
  box(bay,bronze,0,1.746+s*1.634,.06,5.98,.039,.104)
 }
 box(bay,black,0,.055,-.015,6.15,.111,.22)
 box(bay,black,0,3.603,-.015,6.15,.42,.22)
 sheet(bay,new T.MeshBasicMaterial({color:'#a2bcd3',opacity:.038,transparent:true,depthWrite:false}),0,1.739,0,5.92,3.4)
 assemble(bay)
 const stand=group(bay,0,.083,-2,1.276),scale=loungeScale
 // This model is always at inspection distance when walking up to the glass.
 // Only use the coarse mesh if the detailed asset could not be fetched.
 const request=new AbortController()
 const ready=loadVehicle(true,request.signal,'lounge').catch(error=>{
  request.signal.throwIfAborted()
  console.warn('Detailed lounge car unavailable',error)
  return loadVehicle(false,request.signal,'lounge')
 }).then(car=>{
  if(request.signal.aborted){release(car);return}
  contactShadow(stand,scale,.003)
  car.root.position.y=-groundY*scale
  car.root.scale.setScalar(scale);car.set(0,0,0,0)
  stand.add(car.root);invalidate()
 }).catch(()=>{/* Keep the room usable if the optional car is offline. */})
 return {ready,abort:()=>request.abort()}
}
