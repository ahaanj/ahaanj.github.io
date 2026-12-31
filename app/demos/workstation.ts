import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {alloy,assemble,finish} from './finishes'
import {glow,paint} from './art'
import {instruments,panels,screenHeight,screenWidth} from './monitors'
import {consoleLayout} from './floorplan'

// Sand, aggregate and small casting voids. Separate the texture seed from
// the room seed so moving the furniture never changes the skyline.
function concrete(){
 const stone=paint(768,384,c=>{
  let seed=617
  function random(){seed=Math.imul(seed,1664525)+1013904223>>>0;return seed/4294967296}
  c.fillStyle='#b6b1a7';c.fillRect(0,0,768,384)
  for(const f of [6,16,44,120,300,768]){
   const tile=document.createElement('canvas');tile.width=f;tile.height=f/2
   const p=tile.getContext('2d')!,data=p.createImageData(f,f/2)
   for(let i=0;i<data.data.length;i+=4){
    const v=128+random()*99
    data.data[i]=v+6;data.data[i+1]=v;data.data[i+2]=v-10;data.data[i+3]=f===768?137:57
   }
   p.putImageData(data,0,0);c.drawImage(tile,0,0,768,384)
  }
  for(let i=0;i<5600;i++){
   const x=random()*768,y=random()*384,r=.26+random()**6*1.34
   c.fillStyle='#fbefe179';c.fillRect(x,y+r,r*1.45,.68)
   c.fillStyle='rgba(53,49,43,'+(.1+random()*.44)+')'
   c.beginPath();c.ellipse(x,y,r*1.37,r,random(),0,Math.PI*2);c.fill()
  }
 })
 stone.wrapS=stone.wrapT=T.RepeatWrapping
 stone.anisotropy=8
 return new T.MeshPhongMaterial({map:stone,bumpMap:stone,bumpScale:.029,color:'#aea99f',shininess:12,specular:'#211e1b'})
}

export function workstation(scene:T.Scene){
 const {x,z,seatX,seatZ,length,depth}=consoleLayout
 const surface=1.56
 const root=new T.Group()
 root.position.set(x,.535,z);root.rotation.y=-Math.PI/2;scene.add(root)
 const frame=alloy('#1b1c20',54),steel=alloy('#4b4b4d',62)
 const brass=alloy('#a48254',48),rubber=new T.MeshPhongMaterial({color:'#100f10',shininess:8})
 const leather=finish(new T.MeshPhongMaterial({color:'#2f2521',shininess:21,specular:'#66584b'}),'chair-leather',`
  float nap=fract(52.982*fract(dot(floor(partPoint.xy*417.),vec2(.06711,.00584))));
  outgoingLight=outgoingLight*(.89+.19*nap)+skyTint*(.027*rim+.016*max(R.y,0.));
 `),piping=alloy('#614631',31)
 const light=new T.MeshBasicMaterial({color:'#ffda93'})
 const halo=glow()
 const shade=new T.MeshBasicMaterial({map:halo,color:'#070403',transparent:true,depthWrite:false,opacity:.95})
 const spill=new T.MeshBasicMaterial({map:halo,color:'#5895b3',transparent:true,depthWrite:false,opacity:.44,blending:T.AdditiveBlending})
 const zones:T.Mesh[]=[]
 function group(parent:T.Object3D,x:number,y:number,z:number,yaw=0){
  const o=new T.Group();parent.add(o);o.position.set(x,y,z);o.rotation.y=yaw;return o
 }
 function mesh(parent:T.Object3D,m:T.Material,g:T.BufferGeometry,x:number,y:number,z:number){
  const o=new T.Mesh(g,m);parent.add(o);o.position.set(x,y,z);return o
 }
 function block(parent:T.Object3D,m:T.Material,x:number,y:number,z:number,w:number,h:number,d:number,r=0){
  return mesh(parent,m,r?new RoundedBoxGeometry(w,h,d,r<.01?1:2,r):new T.BoxGeometry(w,h,d),x,y,z)
 }
 function tube(parent:T.Object3D,m:T.Material,x:number,y:number,z:number,r:number,h:number,r2=r){
  return mesh(parent,m,new T.CylinderGeometry(r,r2,h,24),x,y,z)
 }
 function pool(parent:T.Object3D,m:T.Material,x:number,y:number,z:number,w:number,d:number){
  mesh(parent,m,new T.PlaneGeometry(w,d),x,y,z).rotation.x=-Math.PI/2
 }
 function target(parent:T.Group,x:number,y:number,z:number,w:number,h:number,d:number){
  const zone=block(parent,rubber,x,y,z,w,h,d)
  zone.visible=false;zones.push(zone)
 }

 const desk=group(root,0,0,0)
 // The heavy slab sits on two dark telescoping columns with turned brass shoes.
 const slab=block(desk,concrete(),0,surface-.127,0,length,.254,depth,.033)
 const uv=slab.geometry.attributes.uv
 for(let i=0;i<uv.count;i++){
  const axis=Math.floor(i*3/uv.count)
  uv.setXY(i,uv.getX(i)*(axis===0?depth/length:1),uv.getY(i)*(axis===1?1:.254/depth))
 }
 block(desk,rubber,0,surface-.286,0,length-.19,.075,depth-.16,.022)
 block(desk,brass,0,surface-.319,0,length-.22,.014,depth-.18)
 block(desk,light,0,surface-.301,depth*.5-.071,length-.36,.011,.014)
 pool(desk,shade,0,.004,0,5.76,3.45)
 for(const side of [-1,1]){
  const a=side*1.44
  pool(desk,shade,a,.007,0,1.64,1.82)
  tube(desk,rubber,a,.048,0,.318,.088)
  tube(desk,brass,a,.163,0,.224,.181,.302)
  tube(desk,steel,a,.702,0,.152,.951)
  for(const y of [.27,.38,1.06])tube(desk,frame,a,y,0,.175,.08)
  tube(desk,brass,a,1.178,0,.297,.131,.172)
  block(desk,frame,side*1.095,surface+.018,-.72,.62,.05,.344,.024)
  block(desk,steel,side*1.095,surface+.45,-.74,.106,.88,.119,.024)
  for(const y of [.06,.36])block(desk,brass,side*1.095,surface+y,-.74,.115,.032,.123,.009)
 }
 // Leather writing surface, a low keyboard with staggered keys, and a mouse.
 const mat=group(desk,0,surface,.458)
 pool(mat,shade,0,.004,0,3.61,1.02)
 block(mat,piping,0,.01,0,2.23,.022,.888,.011)
 block(mat,leather,0,.02,0,2.211,.016,.868,.008)
 block(mat,steel,-.213,.047,.013,1.218,.048,.427,.018)
 block(mat,rubber,-.213,.072,.013,1.192,.013,.405)
 for(let row=0;row<5;row++){
  const count=row===4?10:15
  let left=-.79
  for(let i=0;i<count;i++){
   const w=row===4&&i===3?.456:.076
   block(mat,frame,left+w/2+.008*(row%3),.09,-.149+row*.078,w-.008,.027,.066,.006)
   if(row!==4)block(mat,steel,left+w/2+.008*(row%3),.104,-.16+row*.078,.022,.001,.008)
   left+=w
  }
 }
 const mouse=group(mat,.762,.045,.06,-.13)
 pool(mouse,shade,0,-.014,0,.435,.547)
 mesh(mouse,frame,new T.SphereGeometry(1,20,12),0,.014,0).scale.set(.086,.068,.148)
 block(mouse,brass,0,.079,-.046,.015,.018,.047,.007)
 // A small field notebook with an elastic closure and a machined pen.
 const book=group(desk,-1.57,surface,.315,.14)
 pool(book,shade,0,.003,0,.97,1.1)
 block(book,rubber,0,.039,0,.505,.072,.665,.021)
 block(book,piping,0,.043,.007,.499,.044,.653,.009)
 block(book,leather,0,.079,0,.51,.028,.667,.012)
 block(book,brass,.161,.095,0,.029,.006,.668)
 tube(book,steel,.322,.019,0,.018,.481).rotation.x=Math.PI/2
 tube(book,brass,.322,.019,.251,.019,.045,.001).rotation.x=Math.PI/2
 pool(desk,spill,0,surface+.011,-.323,4.73,1.39)
 mesh(desk,spill,new T.PlaneGeometry(5.46,5.52),0,surface+1.1,-1.10)
 assemble(desk)
 target(root,0,surface-.075,0,length,.355,depth)

 // The chair is deliberately tucked under the front edge, slightly turned.
 const seat=group(root,seatZ-z,0,x-seatX,-.16)
 const chair=group(seat,0,0,0)
 pool(chair,shade,0,.01,0,2.4,2.37)
 for(let i=0;i<5;i++){
  const leg=group(chair,0,0,0,i*Math.PI*2/5+.16+Math.PI/5)
  block(leg,steel,0,.225,.257,.082,.076,.545,.029).rotation.x=.19
  for(const s of [-1,1])tube(leg,rubber,s*.037,.088,.492,.087,.063).rotation.z=Math.PI/2
  pool(leg,shade,0,.013,.49,.284,.36)
 }
 tube(chair,frame,0,.44,0,.096,.534,.124)
 tube(chair,brass,0,.58,0,.103,.06)
 tube(chair,steel,0,.764,0,.067,.31)
 block(chair,rubber,0,.847,0,.909,.121,.815,.053)
 block(chair,leather,0,.975,0,1.023,.237,.928,.11)
 function curved(m:T.Material,w:number,h:number,d:number,y:number,z:number,r:number){
  const part=block(chair,m,0,y,z,w,h,d,r)
  const {position:p,normal:n}=part.geometry.attributes
  const normal=new T.Vector3()
  for(let i=0;i<p.count;i++){
   const u=p.getX(i),v=p.getY(i)
   p.setZ(i,p.getZ(i)-.48*u*u+.095*v)
   p.setX(i,u*(1+v*.09))
   // Transform the original smooth bevel normals with the leather's curve.
   const nx=(n.getX(i)+.96*u*n.getZ(i))/(1+v*.09)
   normal.set(nx,n.getY(i)-.09*u*nx-.095*n.getZ(i),n.getZ(i)).normalize()
   n.setXYZ(i,normal.x,normal.y,normal.z)
  }
 }
 curved(frame,1.003,1.36,.146,1.599,.414,.068)
 curved(piping,.973,1.344,.138,1.608,.44,.066)
 curved(leather,.956,1.326,.139,1.61,.451,.067)
 for(let i=0;i<4;i++){
  const y=1.178+i*.296
  curved(leather,.811,.291,.075,y,.502+(y-1.61)*.095,.036)
 }
 for(let i=0;i<4;i++)curved(leather,.979,.29,.178,1.22+i*.292,.311+i*.025,.083)
 for(const side of [-1,1]){
  const a=side*.546
  block(chair,steel,a,.904,.07,.064,.098,.504,.025)
  for(const s of [-1,1])block(chair,steel,a,1.113,.061+s*.215,.058,.464,.082,.022).rotation.x=s*.13
  block(chair,brass,a,1.338,.067,.099,.024,.618,.012)
  block(chair,leather,a,1.389,.067,.123,.091,.641,.043)
 }
 assemble(chair)
 target(seat,0,1.061,0,1.18,.637,.974)
 target(seat,0,1.716,.371,.995,1.187,.208)

 // The bank rides on the posts. The side pairs turn towards the seat on wake.
 const bank=group(root,0,surface,-.68)
 const rail=group(bank,0,0,0)
 for(const s of [-1,1]){
  block(rail,frame,s*1.095,1.061,-.064,.146,1.64,.152,.021)
  block(rail,steel,s*1.095,1.84,-.064,.163,.103,.16,.021)
 }
 for(const y of [.608,1.509]){
  block(rail,frame,0,y,0,2.91,.093,.109,.014)
  block(rail,steel,0,y+.049,0,2.873,.009,.089)
 }
 assemble(rail)
 const screens=new T.MeshBasicMaterial({map:instruments()})
 const edge=new T.MeshBasicMaterial({color:'#6a6252'})
 const wings:T.Group[]=[]
 for(let col=0;col<3;col++){
  const side=col-1,w=panels[col]/560,h=screenHeight/560
  const pivot=group(bank,side*.842,0,.117)
  const body=group(pivot,side*w/2,0,0)
  if(side)wings.push(pivot)
  const shell=group(body,0,0,0)
  for(let row=0;row<2;row++){
   const y=1.509-row*.901
   block(shell,steel,0,y,-.098,.235,.236,.144,.021)
   if(side)block(shell,frame,-side*.28,y,-.151,.55,.089,.074,.014)
   block(shell,frame,0,y,0,w+.048,h+.049,.069,.022)
   block(shell,edge,0,y,.036,w+.013,h+.014,.006,.003)
   const glass=new T.PlaneGeometry(w,h),tex=glass.attributes.uv
   const u=side===-1?0:side===0?panels[0]:panels[0]+panels[1]
   for(let i=0;i<tex.count;i++)tex.setXY(i,(u+2+tex.getX(i)*(panels[col]-4))/screenWidth,(tex.getY(i)+1-row)*.499+.001)
   mesh(shell,screens,glass,0,y,.04)
  }
  assemble(shell)
  target(body,0,1.06,.02,w+.05,1.809,.1)
 }
 const cool=new T.Color('#91d1e2'),idle=edge.color.clone()
 return {
  hit(ray:T.Raycaster){return ray.intersectObjects(zones,false).length>0},
  update(rise:number,hover:number){
   seat.position.x=(seatZ-z)*(1-rise)
   seat.rotation.y=-.16*(1-rise)
   bank.position.y=surface+.087+rise*.199
   wings[0].rotation.y=.374+rise*.096;wings[1].rotation.y=-wings[0].rotation.y
   edge.color.lerpColors(idle,cool,Math.max(hover,rise))
   spill.opacity=.43+rise*.17+hover*.09
  }
 }
}
