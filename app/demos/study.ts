import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {carBay,basin,aisleExtension as extra,pilasters,consoleLayout} from './floorplan'
import {slate,glow} from './art'
import {alloy,assemble,honedStone,trim} from './finishes'
import {grain,joinery,walnutFinish} from './walnut'
import {mounts} from './racks'
import {tabletops} from './tabletops'
import {quickView} from './quick-view'

export type Box=(x:number,y:number,z:number,w:number,h:number,d:number,color:string,lit?:boolean,yaw?:number,rx?:number)=>void
type Light=(x:number,y:number,z:number,w:number,h:number,color:string,intensity:number)=>T.Mesh
type Point=(x:number,y:number,z:number,color:string,intensity:number,distance:number)=>void

export function furnish(scene:T.Scene,rnd:()=>number,box:Box,light:Light,point:Point,changed:()=>void){
 const wood=walnutFinish(changed),stone=slate(rnd)
 const brass='#bc8952',charcoal='#211f1d',walnut='#71503e'
 const materials=new Map<string,T.MeshPhongMaterial>()
 function material(color:string,map?:T.Texture){
  const key=(map?'stone:':'solid:')+color
  if(!materials.has(key))materials.set(key,map?honedStone(map,color):new T.MeshPhongMaterial({color,shininess:25,specular:'#382e27'}))
  return materials.get(key)!
 }
 const add=(geo:T.BufferGeometry,mat:T.Material,x:number,y:number,z:number)=>{
  const mesh=new T.Mesh(geo,mat);mesh.position.set(x,y,z);scene.add(mesh);return mesh
 }
 function slab(x:number,y:number,z:number,w:number,h:number,d:number,color:string,map?:T.Texture,r=.025){
  const shape=new RoundedBoxGeometry(w,h,d,2,r)
  // Continue the grain through adjacent paving slabs, including the threshold.
  if(map===stone&&h<.4){
   const {uv,position}=shape.attributes
   const top=uv.count/3
   for(let i=top;i<top+uv.count/6;i++){
    const px=x+position.getX(i),pz=z+position.getZ(i)
    uv.setXY(i,(px+.26*pz)/4.51,(pz-.26*px)/3.04)
   }
  }
  return add(shape,material(color,map),x,y,z)
 }
 function panelWood(x:number,y:number,z:number,w:number,h:number,d:number){
  const surface=grain(new RoundedBoxGeometry(w,h,d,2,.018),x*.312+z*.487)
  return add(surface,wood,x,y,z)
 }
 const bronze='#755638',basalt='#625c57',warm='#ffcd85'
 const {halfWidth:w,back,front}=basin
 const length=front-back
 const zMid=(front+back)*.5
 // Inside the pool coping a shadow joint separates the slabs from the
 // water. The same long lines continue through both stepped terraces.
 for(const side of [-1,1]){
  const sx=(n:number)=>side*(n+extra)
  for(const x of [side*3.15,sx(6.36),sx(9.9),sx(12.82)]){
   box(x,5.45,-8.37,.078,10.91,.16,'#181820')
   box(x+.025,5.5,-8.28,.009,11,.008,bronze)
  }
  for(let i=0;i<7;i++){
   slab(side*(w+.165),.046,back+length*(i+.5)/7,.33,.108,length/7-.012,'#a99e8a',stone,.009)
  }
  box(side*w,.026,zMid,.014,.045,length,bronze)
  box(side*(w+.35),.044,zMid,.04,.015,length,charcoal)
  // A continuous stone aisle between the coping and the raised walnut cabinetry.
  // The inlaid strips turn down across two shallow risers at the lobby end.
  slab(side*(7.91+extra/2),.111,-.16,4.38+extra,.22,12.83,basalt,stone)
  slab(side*(7.82+extra/2),.23,-.17,4.34+extra,.086,12.87,'#938776',stone,.012)
  box(side*5.709,.159,-.17,.024,.036,12.66,warm,false)
  light(side*5.59,.113,-.28,1.31,14,'#ffad57',.44).rotation.x=-Math.PI/2
  const start=5.78,edge=5.95+extra,width=edge-start
  const mid=side*(start+width/2)
  slab(mid,.322,-.5,width,.10,11.34,charcoal,stone)
  for(let j=0;j<8;j++){
   slab(mid,.397,-6.17+(j+.5)*1.417,width-.03,.055,1.404,'#746b61',stone,.009)
  }
  for(const x of [start+.102,edge-.102]){
   box(side*x,.426,-.5,.021,.006,11.32,bronze)
   box(side*x,.274,5.712,.021,.006,1.05,bronze)
  }
  box(mid,.352,5.176,width-.04,.018,.012,warm,false)
  slab(sx(8.06),.404,-.63,4.08,.25,11.17,'#281912')
  joinery(scene,wood,side,sx(8.02),sx(8.99))
  box(sx(5.997),.456,-.63,.061,.018,11.096,'#ffc476',false)
  light(sx(5.94),.279,-1,1.32,14.34,'#ff9f44',.57).rotation.x=-Math.PI/2
  slab(side*(7.73+extra/2),.119,6.414,4.16+extra,.224,.462,'#827663',stone)
  panelWood(sx(7.9),.316,5.23,3.81,.163,.503)
  box(sx(7.9),.309,5.488,3.76,.023,.009,warm,false)
  for(let j=0;j<22;j++){
   box(sx(6.046),.398,-5.91+j*.49,.069,.247,.032,bronze)
  }
  // Recessed shadow behind the upright walnut battens.
  const end=side<0?carBay.returnZ:6.93
  slab(sx(9.32),5.46,(end-8.33)/2,.61,10.92,end+8.33,'#251711')
  for(const z of pilasters){
   slab(sx(8.62),5.45,z,.98,10.9,1.56,'#867663',stone)
   box(sx(8.086),5.45,z,.055,10.9,.057,brass)
   box(sx(8.076),5.45,z+.055,.023,10.9,.022,'#ffd391',false)
  }
  if(side>0){
   slab(sx(11.55),5.45,6.85,5.26,10.9,.53,basalt,stone)
   slab(side*14.15,5.45,10.45,.46,10.9,8.8,basalt,stone)
  }
  slab(sx(7.27),5.45,-7.87,.95,10.9,1,basalt,stone)
  panelWood(sx(8.53),5.45,-8.21,1.73,10.9,.28)
  for(let j=-3;j<=3;j++)box(sx(7.27+j*.116),5.46,-7.29,.058,10.92,.18,bronze)
  for(let j=0;j<3;j++){
   box(sx(6.93+j*.145),4.55,-7.18,.024,6.8-j*1.2,.033,'#ffd9a5',false)
  }
  light(sx(7.06),4.32,-7.11,1.48,10.1,'#ffa457',.36)
  point(sx(7.46),2.97,-4.58,'#ffb16b',9.3,5.55)
  if(side<0)point(sx(7.62),2.86,2.11,'#ffc285',8.7,5.91)
  else point(sx(7.01),4.69,1.72,'#ffd7ae',12,6.84)
 }
 for(const z of [front+.162,back-.162]){
  for(let i=-3;i<=3;i++)slab(1.626*i,.041,z,1.615,.114,.322,'#a99e8a',stone,.008)
  box(0,.035,z-Math.sign(z)*.164,w*2,.042,.018,bronze)
 }
 // Infinity edge at the foot of the window, with a wide sill.
 slab(0,.168,-7.35,17.84+2*extra,.331,2.24,basalt,stone)
 slab(0,.369,-7.38,17.94+2*extra,.11,2.46,'#90806d',stone,.009)
 box(0,.263,-6.211,13.68+2*extra,.023,.028,warm,false)
 light(0,.115,-6.113,17+2*extra,1.1,'#ffa359',.64).rotation.x=-Math.PI/2
 // The glazed returns flank a level, walk-through centre opening.
 for(const side of [-1,1]){
  box(side*9.32,.563,-8.26,12.36,.313,.329,charcoal)
  box(side*9.32,.727,-8.3,12.36,.063,.137,charcoal)
  box(side*3.15,4.56,-8.43,.11,8.15,.16,'#282627')
  box(side*3.15,3.68,-8.518,.025,6.45,.02,'#edc088',false)
  box(side*(7.72+extra),5.45,-8.434,2.64,10.8,.16,'#302824')
  for(let j=0;j<18;j++)box(side*(6.52+extra+j*.14),5.45,-8.547,.07,10.8,.087,walnut)
  // Both flanks of the penthouse are visible when looking back from the rail.
  const flank=side*(12.42+extra/2)
  box(flank,2.35,-8.16,6.86-extra,16.95,.39,'#172031',false)
  for(let i=0;i<8;i++){
   const x=side*(9.15+extra+i*.576)
   box(x,2.34,-8.42,.103,16.93,.176,'#0e131e',false)
   box(x,2.34,-8.514,.016,16.93,.025,i%3===0?'#ce995a':'#53647c',false)
  }
  for(let i=0;i<5;i++)box(flank,-4.46+i*3.06,-8.375,6.89-extra,.071,.085,'#3b4958',false)
  box(flank,10.05,-8.52,6.94-extra,.132,.12,'#946e47',false)
 }
 slab(0,.469,-8.28,6.24,.08,.48,'#918271',stone)
 box(0,.512,-8.52,6.23,.016,.039,'#ffce8c',false)
 for(const h of [8.59,10.05])box(0,h,-8.3,31,.063,.137,charcoal)
 box(-.7,10.89,0,33.45,.23,23,charcoal)
 box(0,10.735,-10.94,31.86,.086,.083,'#e6b480',false)
 for(let i=0;i<13;i++)box(0,10.747,-8.58-i*.208,31.86,.056,.088,'#49382c',false)
 for(let i=0;i<4;i++)box(0,10.34+i*.13,-7.9+i*.18,29,.124,.5,i===2?'#ffc481':bronze,i!==2)
 // Recessed ceiling and slatted reveals, visible from the circulation path.
 for(const side of [-1,1]){
  box(side*6.98,10.64,1.04,2.56,.26,19.28,'#332922')
  for(let j=0;j<14;j++)box(side*(5.8+j*.18),10.468,1.04,.09,.126,19.28,j%3?'#574034':'#483428')
  box(side*5.67,10.51,1.04,.065,.057,19.3,warm,false)
  box(side*8.32,10.56,1.04,.08,.2,19.31,brass)
  box(side*4.99,10.72,.03,.042,.087,13.62,bronze)
  box(0,10.72,.03+side*6.81,10,.087,.042,bronze)
 }
 // The west cabinet carries the contact icons. The Batcomputer has its own base.
 const tableX=7.69+extra,tableZ=1.461,tableY=1.631,thickness=.109
 const chest=new T.Group()
 chest.position.set(-tableX,0,tableZ);chest.rotation.y=Math.PI/2;scene.add(chest)
 const pull=alloy('#ba905c'),reveal=alloy('#231f20',33)
 const veneer=wood.clone()
 veneer.color.set('#47372e')
 trim(chest,reveal,0,.622,0,3.24,.17,1.67,.028)
 trim(chest,pull,0,.705,0,3.39,.022,1.79)
 trim(chest,reveal,0,1.124,0,3.46,.837,1.852,.034)
 for(const end of [-1,1]){
  const cheek=trim(chest,wood,end*1.73,1.12,0,.066,.884,1.955)
  grain(cheek.geometry,.18+end)
 }
 for(let j=0;j<4;j++)for(let k=0;k<3;k++){
  const x=(j-1.5)*.846,y=.858+.28*k
  const panel=trim(chest,veneer,x,y,.948,.831,.264,.063,.013)
  grain(panel.geometry,(k*.053+j*.135))
  for(const end of [-1,1])trim(chest,pull,x+end*.119,y+.046,1.004,.027,.025,.06)
  trim(chest,pull,x,y+.046,1.036,.297,.024,.036)
 }
 trim(chest,pull,0,1.546,0,3.509,.022,1.999)
 trim(chest,reveal,0,1.567,0,3.53,.024,2.01)
 assemble(chest)
 slab(-tableX,tableY,tableZ,2.057,thickness,3.6,'#575351',stone,.026)
 // A soft kick shadow grounds the cabinet and the feet of the desk.
 const shade=new T.MeshBasicMaterial({color:'#080402',map:glow(),transparent:true,depthWrite:false,opacity:.93})
 const desk=consoleLayout
 for(const [x,z,width,length] of [[-tableX,tableZ,3.47,6.7],[desk.x,desk.z,3.63,6.03],[desk.seatX,desk.seatZ,2.19,2.19]]){
  add(new T.PlaneGeometry(width,length),shade,x,.537,z).rotation.x=-Math.PI/2
 }
 const tables=tabletops(scene,tableX,tableY+thickness/2,tableZ)
 const preview=quickView(scene,tableZ,changed)
 // The reverse view includes the lift lobby behind the room camera.
 // Keep the studio camera's original sight line clear when it pulls back.
 const lobby=new T.Group()
 scene.add(lobby)
 return {wood,slate:stone,objects:mounts(scene,wood),lobby,tables,preview}
}
