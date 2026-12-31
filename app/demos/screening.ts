import * as T from 'three'
import {mergeVertices} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type {Workshop} from './club-materials'
import {assemble} from './finishes'
import {nocturne} from './lounge-art'

function sectional(room:T.Group,k:Workshop){
 const {group,box,mesh,shadow,fabric,wood,bronze,black}=k
 const sofa=group(room,0,0,-5.06)
 const linen=fabric('#d6b992',true),welt=fabric('#ac8963'),moss=fabric('#32534b'),copper=fabric('#975032')
 const cushion=(p:T.Object3D,m:T.Material,x:number,y:number,z:number,w:number,h:number,d:number,loft:number,seam?:'seat'|'back')=>{
  const pillow=w<.6&&h>.28&&d<.25
  const r=Math.min(w,h,d)*(pillow?.49:.41)
  const form=new T.BoxGeometry(2,2,2,16,12,14)
  form.deleteAttribute('normal');form.deleteAttribute('uv')
  // Weld the patch boundaries before rounding so the light can wrap
  // continuously across every face. The weave uses world-space coordinates.
  const g=mergeVertices(form)
  form.dispose()
  const pos=g.getAttribute('position'),edgePoints:T.Vector3[]=[]
  const offset=new T.Vector3(),corner=new T.Vector3(w*.5-r,h*.5-r,d*.5-r)
  for(let i=0;i<pos.count;i++){
   const a=pos.getX(i),b=pos.getY(i),c=pos.getZ(i)
   const u=a*w*.5,v=b*h*.5,t=c*d*.5
   offset.set(Math.max(0,Math.abs(u)-corner.x),Math.max(0,Math.abs(v)-corner.y),Math.max(0,Math.abs(t)-corner.z))
   const edge=offset.length()
   offset.multiplyScalar(1-r/edge)
   const fold=pillow?.017*Math.cos(13*a+b*1.37)*Math.pow(Math.abs(b),5)*(1-a*a):0
   const pinch=pillow?.035*(1-c*c):.002
   pos.setXYZ(i,u-Math.sign(u)*offset.x+a*loft*.46*(1-b*b)*(1-c*c)-a*pinch*(1-b*b),
    v-Math.sign(v)*offset.y+b*loft*.74*(1-a*a)*(1-c*c)-b*pinch*(1-a*a),
    t-Math.sign(t)*offset.z+c*(loft*(1-a*a)*(1-b*b)+fold))
   if(seam==='seat'&&b===0||seam==='back'&&c===0)edgePoints.push(new T.Vector3().fromBufferAttribute(pos,i))
  }
  g.computeVertexNormals()
  g.setAttribute('uv',new T.BufferAttribute(new Float32Array(pos.count*2),2))
  if(edgePoints.length){
   const angle=(v:T.Vector3)=>Math.atan2(seam==='seat'?v.z:v.y,v.x)
   edgePoints.sort((a,b)=>angle(a)-angle(b))
   const ring=new T.CatmullRomCurve3(edgePoints,true,'centripetal')
   mesh(p,new T.TubeGeometry(ring,100,.004,5,true),welt,x,y,z)
  }
  return mesh(p,g,m,x,y,z)
 }
 shadow(sofa,0,.017,0,5.01,1.65)
 shadow(sofa,1.1,.018,-.62,1.99,2.62)
 box(sofa,black,0,.092,.015,3.37,.158,.893,.05)
 box(sofa,wood,0,.183,0,3.57,.119,1.059,.041)
 box(sofa,bronze,0,.137,0,3.52,.014,1.063,.006)
 cushion(sofa,linen,0,.28,0,3.603,.163,1.08,.011)
 for(const j of [-1,0,1])cushion(sofa,linen,1.191*j,.56,.416,1.19,.575,.27,.016)
 box(sofa,wood,0,.37,.549,3.586,.281,.073,.023)
 box(sofa,bronze,0,.502,.582,3.551,.01,.016,.003)
 for(const i of [-1,0,1]){
  const z=i===1?-.547:-.14,d=i===1?1.694:.887
  if(i===1){
   box(sofa,black,1.08,.106,-.91,1.28,.174,.83,.042)
   box(sofa,wood,1.08,.188,-.936,1.437,.112,.899,.031)
   cushion(sofa,linen,1.08,.28,-.93,1.44,.164,.913,.012)
  }
  const x=i*1.04
  cushion(sofa,linen,x,.433,z,1.036,.207,d,.022,'seat')
  const back=group(sofa,x,.765,.16)
  back.rotation.x=.158+.019*i
  cushion(back,linen,0,0,0,1.043,.592,.26,.054,'back')
 }
 for(const s of [-1,1]){
  cushion(sofa,linen,s*1.682,.485,-.073,.256,.399,.96,.025)
  const toss=group(sofa,s*1.273,.765,-.21,-s*.475)
  toss.rotation.z=-s*.204
  toss.rotation.x=.26
  cushion(toss,moss,0,0,0,.521,.486,.179,.059,'back')
  const second=group(sofa,s*.938,.693,-.229,-s*.273)
  second.rotation.x=.26;second.rotation.z=s*.08
  cushion(second,s<0?copper:welt,0,0,0,.47,.317,.166,.039,'back')
 }
}

function lowTable(room:T.Group,k:Workshop){
 const {group,cylinder,lathe,stone,black,shadow,bronze,box,wood}=k
 const table=group(room,-.255,0,-7.27)
 shadow(table,0,.018,0,2.18,2.18)
 shadow(table,0,.021,0,1.52,1.6)
 lathe(table,bronze,0,.023,0,[[.21,0],[.46,0],[.478,.01],[.483,.037],[.473,.051],[.36,.075],[.327,.22],[.354,.241],[.52,.281]])
 cylinder(table,black,0,.318,0,.639,.052,.545)
 cylinder(table,bronze,0,.352,0,.717,.021,.706)
 cylinder(table,stone,0,.392,0,.713,.062)
 const paper=k.paintMat('#bc9d73')
 const stack=group(table,-.191,.424,.049,-.27)
 for(let i=0;i<2;i++){
  const book=group(stack,0,.021+.046*i,0,.18*i)
  box(book,i?wood:black,0,0,0,.259,.045,.348,.005)
  box(book,paper,-.005,0,0,.255,.031,.345)
  box(book,bronze,.013,.023,.069,.133,.002,.009)
 }
 shadow(table,-.191,.425,.049,.498,.656)
 shadow(table,.22,.425,-.082,.62,.62)
 const tray=group(table,.22,.424,-.082,.39)
 cylinder(tray,bronze,0,.013,0,.208,.024)
 cylinder(tray,black,0,.025,0,.2,.002)
 for(const x of [-.078,.078]){
  cylinder(tray,stone,x,.095,0,.056,.137,.046)
  cylinder(tray,bronze,x,.165,0,.057,.004)
  cylinder(tray,black,x,.168,0,.05,.002)
 }
 const remote=group(table,.108,.435,.317,.265)
 box(remote,black,0,0,0,.054,.019,.166,.008)
 cylinder(remote,bronze,0,.011,-.031,.019,.004)
 for(let j=0;j<4;j++)box(remote,black,0,.011,.005+.016*j,.038,.006,.008,.002)
}

export function screeningRoom(scene:T.Scene,k:Workshop){
 const {group,box,sheet,lathe,cylinder,stone,black,bronze,rubber,wood,cream,aura,shadow,zone}=k
 const room=group(scene,0,0,0)
 k.rug(room,-6.66,5.35,4.96,'#534138','#a3855d')
 sectional(room,k)
 lowTable(room,k)
 const wall=group(room,0,0,-10.04)
 box(wall,black,0,1.91,0,6.38,4.18,.14)
 box(wall,wood,0,3.907,2.12,6.25,.242,4.78)
 box(wall,stone,0,1.93,.123,4.683,3.82,.13,.022)
 // Floating console with a shadow reveal, fluted fronts and a sound bar.
 shadow(wall,0,.01,.32,6.09,1.25)
 box(wall,black,0,.336,.354,4.87,.373,.58,.022)
 box(wall,stone,0,.537,.357,4.918,.053,.623,.016)
 for(let j=-43;j<=43;j++)box(wall,wood,j*.055,.339,.647,.046,.333,.045,.006)
 box(wall,bronze,0,.159,.652,4.8,.018,.022)
 box(wall,cream,0,.142,.541,4.47,.01,.021)
 aura(wall,0,.002,.568,6,1.32,'#ffac61',.43).rotation.x=-Math.PI/2
 box(wall,black,0,.619,.47,1.678,.11,.149,.04)
 box(wall,bronze,0,.613,.547,.061,.013,.005)
 const linen=k.fabric('#e9bc81')
 const silk=k.flat('#ffe2b1')
 for(const s of [-1,1]){
  const side=group(wall,3.07*s,0,2.16,-s*Math.PI/2)
  box(side,wood,0,1.96,0,4.75,4.05,.16)
  for(let j=-2;j<=2;j++){
   box(side,black,j*.91,1.982,.09,.897,3.68,.089,.017)
   box(side,k.dark,j*.91,1.977,.124,.865,3.63,.064,.024)
  }
  box(side,cream,0,3.689,.177,4.54,.021,.041)
  aura(side,0,3.67,.161,7.35,1.62,'#ffad65',.56)
  box(side,stone,0,.157,.137,4.64,.306,.18)
  box(side,bronze,0,.302,.219,4.59,.021,.032)
  for(let j=0;j<9;j++)box(wall,wood,s*(2.38+.069*j),1.889,.139,.048,3.78,.139,.004)
  box(wall,bronze,2.341*s,1.9,.19,.03,3.8,.053)
  box(wall,cream,2.399*s,1.9,.218,.023,3.74,.02)
  aura(wall,s*2.371,1.9,.231,.857,6.84)
  box(wall,cream,0,3.781,1.85+s*1.42,5.8,.016,.033)
  // Matched column speakers with recessed drivers.
  const speaker=group(wall,2.173*s,.562,.437,-s*.159)
  box(speaker,black,0,.54,0,.238,1.07,.271,.019)
  for(const y of [.208,.469,.731,.946]){
   const r=y>.9?.051:.097
   for(const [m,f,z] of [[bronze,1,.14],[rubber,.94,.151],[k.dark,.79,.158],[black,.4,.167]] as const)
    cylinder(speaker,m,0,y,z,r*f,.013).rotation.x=Math.PI*.5
  }
  // Brass reading lamps, pleated linen, and pools of light on the side walls.
  const lamp=group(wall,s*2.49,0,2.374)
  shadow(lamp,0,.018,0,1.31,1.31)
  cylinder(lamp,stone,0,.068,0,.29,.091)
  cylinder(lamp,bronze,0,.115,0,.281,.014)
  lathe(lamp,bronze,0,.107,0,[[.13,0],[.13,.04],[.043,.092],[.022,.225],[.018,1.448],[.06,1.49],[.06,1.6]])
  const shade=cylinder(lamp,silk,0,1.805,0,.237,.437,.354)
  shade.material.side=T.DoubleSide
  for(let i=0;i<42;i++){
   const rib=group(lamp,0,1.805,0,i*2*Math.PI/42)
   cylinder(rib,linen,0,0,.294,.004,.446,.006).rotation.x=-.26
  }
  cylinder(lamp,bronze,0,2.023,0,.24,.011)
  cylinder(lamp,bronze,0,1.589,0,.356,.012)
  aura(side,.206*s,1.798,.165,2.3,4.2,'#ffa753',.74)
  aura(lamp,0,1.79,.35,1.45,1.35,'#ffd597',.2)
  aura(lamp,0,.014,0,2.52,2.52,'#ffb876',.135).rotation.x=-Math.PI/2
 }
 aura(wall,0,2,.2,7.6,4.7,'#7eabff',.59)
 box(wall,black,0,1.908,.245,4.02,2.28,.075,.026)
 box(wall,bronze,0,.771,.263,3.96,.011,.04)
 const poster=nocturne()
 const display=new T.MeshBasicMaterial({map:poster,toneMapped:false})
 sheet(wall,display,0,1.908,.285,3.973,2.235)
 zone(7,wall,0,1.91,.28,4.1,2.34,.121)
 zone(7,room,0,.55,-5.08,3.58,1.04,1.09)
 zone(7,room,1.06,.28,-6,1.42,.56,.87)
 assemble(room)
 return {display,poster}
}
