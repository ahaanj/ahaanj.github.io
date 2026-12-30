import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {basin} from './water'
import {finish,paint} from './art'
import {mounts} from './racks'

export type Box=(x:number,y:number,z:number,w:number,h:number,d:number,color:string,lit?:boolean,yaw?:number,rx?:number)=>void
type Light=(x:number,y:number,z:number,w:number,h:number,color:string,intensity:number)=>T.Mesh
type Point=(x:number,y:number,z:number,color:string,intensity:number,distance:number)=>void

export function furnish(scene:T.Scene,rnd:()=>number,box:Box,light:Light,point:Point){
 const wood=finish('wood',rnd),stone=finish('slate',rnd)
 const brass='#bc8952',charcoal='#211f1d',walnut='#71503e'
 const material=(color:string,map?:T.Texture,shine=22)=>new T.MeshPhongMaterial({
  color,map:map||null,bumpMap:map||null,bumpScale:.024,shininess:shine,specular:map?'#141312':'#554739'
 })
 const add=(geo:T.BufferGeometry,mat:T.Material,x:number,y:number,z:number)=>{
  const mesh=new T.Mesh(geo,mat);mesh.position.set(x,y,z);scene.add(mesh);return mesh
 }
 function slab(x:number,y:number,z:number,w:number,h:number,d:number,color:string,map?:T.Texture,r=.025){
  return add(new RoundedBoxGeometry(w,h,d,2,r),material(color,map),x,y,z)
 }
 const bronze='#755638',basalt='#625c57',warm='#ffcd85'
 const {halfWidth:w,back,front}=basin
 const length=front-back
 const zMid=(front+back)*.5
 // Inside the pool coping a shadow joint separates the slabs from the
 // water. The same long lines continue through both stepped terraces.
 for(const side of [-1,1]){
  const sx=(n:number)=>side*n
  for(const offset of [3.15,6.36,9.9,13.5]){
   box(sx(offset),5.45,-8.37,.078,10.91,.16,'#181820')
   box(sx(offset)+.025,5.5,-8.28,.009,11,.008,bronze)
  }
  for(let i=0;i<7;i++){
   slab(sx(w+.165),.046,back+length*(i+.5)/7,.33,.108,length/7-.012,'#a99e8a',stone,.009)
  }
  box(sx(w),.026,zMid,.014,.045,length,bronze)
  box(sx(w+.35),.044,zMid,.04,.015,length,charcoal)
  slab(sx(7.91),.111,-.16,4.38,.22,12.83,basalt,stone)
  slab(sx(7.82),.23,-.17,4.34,.086,12.87,'#938776',stone,.012)
  box(sx(5.709),.159,-.17,.024,.036,12.66,warm,false)
  light(sx(5.59),.113,-.28,1.31,14,'#ffad57',.44).rotation.x=-Math.PI/2
  slab(sx(8.06),.404,-.63,4.08,.25,11.17,walnut,wood)
  slab(sx(8.02),.506,-.632,4.144,.057,11.19,walnut,wood)
  box(sx(5.997),.456,-.63,.061,.018,11.096,'#ffc476',false)
  light(sx(5.94),.279,-1,1.32,14.34,'#ff9f44',.57).rotation.x=-Math.PI/2
  slab(sx(7.73),.119,6.414,4.16,.224,.462,'#827663',stone)
  slab(sx(7.9),.316,5.23,3.81,.163,.503,walnut,wood)
  box(sx(7.9),.309,5.488,3.76,.023,.009,warm,false)
  for(let j=0;j<22;j++){
   box(sx(6.046),.398,-5.91+j*.49,.069,.247,.032,bronze)
  }
  // Full height dark oak, deep reveals and a stone chimney breast.
  slab(sx(9.32),5.46,-.7,.61,10.92,15.26,walnut,wood)
  for(let j=0;j<111;j++)box(sx(8.99),5.47,-8.02+j*.132,.1,10.94,.073,j%3?'#503320':'#402d1d')
  for(const z of [-5.24,2.82]){
   slab(sx(8.62),5.45,z,.98,10.9,1.56,'#867663',stone)
   box(sx(8.086),5.45,z,.055,10.9,.057,brass)
   box(sx(8.076),5.45,z+.055,.023,10.9,.022,'#ffd391',false)
  }
  slab(sx(11.55),5.45,6.85,5.26,10.9,.53,basalt,stone)
  slab(sx(14.15),5.45,10.45,.46,10.9,8.8,basalt,stone)
  slab(sx(7.27),5.45,-7.87,.95,10.9,1,basalt,stone)
  for(let j=-3;j<=3;j++)box(sx(7.27+j*.116),5.46,-7.29,.058,10.92,.18,bronze)
  for(let j=0;j<3;j++){
   box(sx(6.93+j*.145),4.55,-7.18,.024,6.8-j*1.2,.033,'#ffd9a5',false)
  }
  light(sx(7.06),4.32,-7.11,1.48,10.1,'#ffa457',.36)
  point(sx(7.46),2.97,-4.58,'#ffb16b',9.3,5.55)
  point(sx(7.62),2.86,2.11,'#ffc285',8.7,5.91)
  slab(sx(8.5),5.37,-1.17,1.04,.115,6.52,walnut,wood)
  box(sx(8.26),5.301,-1.17,.084,.013,6.394,warm,false)
 }
 for(const z of [front+.162,back-.162]){
  for(let i=-3;i<=3;i++)slab(1.626*i,.041,z,1.615,.114,.322,'#a99e8a',stone,.008)
  box(0,.035,z-Math.sign(z)*.164,w*2,.042,.018,bronze)
 }
 // Infinity edge at the foot of the window, with a wide sill.
 slab(0,.168,-7.35,13.84,.331,2.24,basalt,stone)
 slab(0,.369,-7.38,13.94,.11,2.46,'#90806d',stone,.009)
 box(0,.263,-6.211,13.68,.023,.028,warm,false)
 light(0,.115,-6.113,17,1.1,'#ffa359',.64).rotation.x=-Math.PI/2
 // The glazed returns flank a level, walk-through centre opening.
 for(const side of [-1,1]){
  box(side*9.32,.563,-8.26,12.36,.313,.329,charcoal)
  box(side*9.32,.727,-8.3,12.36,.063,.137,charcoal)
  box(side*3.15,4.56,-8.43,.11,8.15,.16,'#282627')
  box(side*3.15,3.68,-8.518,.025,6.45,.02,'#edc088',false)
  box(side*7.72,5.45,-8.434,2.64,10.8,.16,'#302824')
  for(let j=0;j<18;j++)box(side*(6.52+j*.14),5.45,-8.547,.07,10.8,.087,walnut)
  // Both flanks of the penthouse are visible when looking back from the rail.
  box(side*12.42,2.35,-8.16,6.86,16.95,.39,'#172031',false)
  for(let i=0;i<12;i++){
   const x=side*(9.15+i*.576)
   box(x,2.34,-8.42,.103,16.93,.176,'#0e131e',false)
   box(x,2.34,-8.514,.016,16.93,.025,i%3===0?'#ce995a':'#53647c',false)
  }
  for(let i=0;i<5;i++)box(side*12.44,-4.46+i*3.06,-8.375,6.89,.071,.085,'#3b4958',false)
  box(side*12.4,10.05,-8.52,6.94,.132,.12,'#946e47',false)
 }
 slab(0,.469,-8.28,6.24,.08,.48,'#918271',stone)
 box(0,.512,-8.52,6.23,.016,.039,'#ffce8c',false)
 for(const h of [8.59,10.05])box(0,h,-8.3,31,.063,.137,charcoal)
 box(0,10.89,0,32,.23,23,charcoal)
 box(0,10.735,-10.94,31.86,.086,.083,'#e6b480',false)
 for(let i=0;i<13;i++)box(0,10.747,-8.58-i*.208,31.86,.056,.088,'#49382c',false)
 for(let i=0;i<4;i++)box(0,10.34+i*.13,-7.9+i*.18,29,.124,.5,i===2?'#ffc481':bronze,i!==2)
 // Lockers and recessed equipment drawers beneath the side walls.
 for(const side of [-1,1]){
  slab(7.69*side,1.064,1.461,1.91,1.04,3.51,walnut,wood)
  slab(7.69*side,1.631,1.461,2.057,.109,3.6,'#736e65',stone)
  for(let j=0;j<4;j++){
   const z=.182+j*.86
   for(let k=0;k<3;k++){
    slab(side*6.721,.729+.324*k,z,.041,.307,.83,charcoal)
    box(side*6.69,.795+.324*k,z,.035,.014,.341,brass)
   }
  }
  box(side*6.703,1.554,1.461,.016,.023,3.44,warm,false)
 }
 // The reverse view includes the lift lobby behind the room camera.
 // Keep the studio camera's original sight line clear when it pulls back.
 const lobby=new T.Group()
 scene.add(lobby)
 const parts:{matrix:T.Matrix4,color:string}[]=[]
 function panel(x:number,y:number,z:number,w:number,h:number,d:number,color:string){
  parts.push({matrix:new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z),color})
 }
 panel(0,5.43,11.48,29,10.87,.36,'#17171b')
 panel(0,4.49,11.21,6.98,8.98,.32,'#34333a')
 panel(0,3.28,10.98,5.43,6.56,.39,'#0c0e12')
 for(const side of [-1,1]){
  panel(side*1.21,3.03,10.74,2.38,6.06,.11,'#423b38')
  for(let j=0;j<23;j++)panel(side*(.12+j*.1),3.02,10.67,.039,6,.04,'#514943')
  panel(side*2.62,3.18,10.72,.062,6.36,.084,warm)
  for(let i=0;i<4;i++){
   panel(side*(3.2+i*.257),4.85-i*.42,10.84-i*.04,.19,9.7-i*.84,.37,'#694930')
   panel(side*(3.2+i*.257),4.85-i*.42,10.64-i*.04,.037,9.7-i*.84,.04,i?'#b18350':warm)
  }
  for(let i=0;i<67;i++)panel(side*(4.23+i*.145),5.1,11.06,.077,10.2,.18,i%4?'#37261f':'#503627')
  for(const j of [5,8.24,11.38]){
   panel(side*j,4.59,10.88,.58,9.18,.44,'#201f22')
   panel(side*j,4.59,10.64,.054,8.61,.06,'#f9c57a')
  }
  panel(side*8.9,5.37,8.61,.34,10.8,5.36,'#35271e')
  panel(side*5.7,10.62,2.93,.098,.11,16.29,'#f1bc70')
  panel(side*5.7,10.52,2.93,.046,.06,16.29,'#ffe2b6')
  panel(side*8.73,1.04,8.61,.14,.047,5.36,warm)
 }
 for(let i=0;i<4;i++)panel(0,10.58-i*.125,10.76+i*.07,18,.115,.44,i===2?warm:bronze)
 panel(0,6.37,10.72,5.3,.068,.088,warm)
 const trim=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),parts.length)
 parts.forEach((p,i)=>{trim.setMatrixAt(i,p.matrix);trim.setColorAt(i,new T.Color(p.color))})
 lobby.add(trim)
 const name=new T.Mesh(new T.PlaneGeometry(5.49,1.2),new T.MeshBasicMaterial({transparent:true,map:paint(1024,224,c=>{
  c.textAlign='center';c.font='70px Georgia';c.fillStyle='#ffe0a9'
  c.fillText('W A Y N E    T O W E R',512,145)
 })}))
 name.rotation.y=Math.PI;name.position.set(0,7.48,10.91);lobby.add(name)
 return {slate:stone,objects:mounts(scene,wood),lobby}
}
