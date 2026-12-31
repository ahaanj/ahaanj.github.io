import * as T from 'three'
import {assemble,fitting,trim} from './finishes'
import {paint} from './art'
import {axles} from './car-fit'

type Point=[number,number,number]
function tube(group:T.Group,mat:T.Material,path:Point[],r:number){
 const line=new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p)))
 return fitting(group,mat,new T.TubeGeometry(line,path.length*3,r,6,false),0,0,0)
}
function pad(group:T.Group,m:T.Material,x:number,y:number,z:number,w:number,h:number,d:number,r:number){
 return trim(group,m,x,y,z,w,h,d,r)
}

// All cabin fittings share the mesh's original units and axes. The front of the
// car is +Z, so the right-hand steering position is on the negative X side.
export function cockpit(root:T.Group,hinges:T.Group[],pivot:T.Vector3,fine:boolean){
 const inner=new T.Group()
 const hide=new T.MeshPhongMaterial({color:'#38373a',emissive:'#151418',shininess:18,specular:'#4a4b50'})
 const dark=new T.MeshPhongMaterial({color:'#17171c',emissive:'#09090c',shininess:9,specular:'#17161a'})
 const brushed=new T.MeshPhongMaterial({color:'#989794',shininess:55,specular:'#dfdbd5'})
 const seam=new T.MeshPhongMaterial({color:'#878387',shininess:9})
 const thread=new T.MeshPhongMaterial({color:'#1a191c',shininess:7})
 const carbon=new T.MeshPhongMaterial({color:'#38383b',shininess:70,specular:'#70685e'})
 const lamp=new T.MeshBasicMaterial({color:'#ffb852'})
 const reflector=new T.MeshBasicMaterial({color:'#ac1716'})
 const sill=new T.MeshBasicMaterial({map:paint(512,80,c=>{
  const edge=c.createLinearGradient(0,0,0,80)
  ;['#101215','#55575a','#222324','#15171a','#37393d','#0a0b0d'].forEach((v,i)=>edge.addColorStop(i/5,v))
  c.fillStyle=edge;c.fillRect(0,0,512,80)
  c.fillStyle='#c9c9cc';c.textAlign='center';c.font='italic bold 36px Georgia'
  c.fillText('Murciélago',256,52)
  for(const x of [16,496]){c.beginPath();c.arc(x,40,3,0,Math.PI*2);c.fill()}
 })})
 const block=(m:T.Material,x:number,y:number,z:number,w:number,h:number,d:number,r=.024)=>pad(inner,m,x,y,z,w,h,d,r)
 // Undertray, transmission tunnel, bulkheads and the curved shoulders over the wheels.
 block(dark,0,.33,-.1,3.87,.23,4.82,.09)
 block(dark,0,.79,2.97,3.36,1.01,1.68,.21)
 block(dark,0,.85,-2.98,3.48,1.12,3.6,.15)
 block(dark,0,1.22,-1.35,4.31,1.71,1.16,.16)
 block(dark,0,2.09,-1.16,3.17,.61,.24,.115).rotation.x=-.31
 block(carbon,0,.615,.54,.73,.67,2.6,.16)
 block(hide,0,.98,.04,.62,.17,1.25,.08)
 block(dark,0,.99,1.22,.57,.24,1.31,.06).rotation.x=-.20
 // Instrument cowl wraps across the bottom of the windshield.
 block(dark,0,1.72,2.63,3.93,.53,1.19,.21).rotation.x=.075
 block(hide,0,1.83,2.07,3.85,.31,.62,.145)
 block(dark,-1,1.928,1.96,1.23,.37,.716,.172)
 block(carbon,0,1.46,1.91,.84,.99,.44,.105).rotation.x=-.44
 block(dark,0,1.64,1.555,.68,.43,.027,.012).rotation.x=-.44
 for(const s of [1,-1]){
  const x=s*1.045
  block(dark,s*1.863,.601,.678,.61,.39,3.17,.065).rotation.x=.045
  block(carbon,s*1.932,.8,.68,.399,.048,2.812,.017).rotation.x=.059
  block(dark,s*1.948,1.36,-.882,.689,1.194,.38,.149)
  // Upholstered sill, tread plate, weather stripping and latch pillar.
  block(dark,s*2.111,.793,.733,.409,.14,2.69,.053).rotation.x=.075
  block(carbon,s*2.163,.854,.73,.298,.047,2.344,.021).rotation.x=.075
  const label=fitting(inner,sill,new T.PlaneGeometry(1.162,.194),s*2.165,.883,.681)
  label.rotation.set(-Math.PI/2+.075,0,s*Math.PI/2)
  if(fine){
   tube(inner,dark,[[s*2.17,2.006,-.714],[s*2.284,1.762,-.728],[s*2.312,1.26,-.66],[s*2.316,1.008,-.544],[s*2.319,.95,-.4],[s*2.319,.839,.847],[s*2.326,.779,1.998]],.032)
   block(carbon,s*2.248,1.398,-.726,.237,.786,.184,.065).rotation.x=-.107
   block(brushed,s*2.283,1.502,-.615,.132,.113,.033,.013)
   tube(inner,brushed,[[s*2.264,1.54,-.61],[s*2.264,1.529,-.558],[s*2.264,1.458,-.555],[s*2.264,1.454,-.609]],.013)
   block(brushed,s*2.271,1.276,-.62,.145,.131,.013,.004)
   block(reflector,s*2.271,1.13,-.617,.144,.074,.014,.004)
   for(const y of [1.254,1.28,1.304])block(dark,s*2.269,y,-.611,.117,.008,.004,.002)
   // Inboard buckle, seat rail and the shoulder-belt hardware.
   block(dark,s*.404,.999,.235,.123,.206,.142,.039).rotation.x=-.26
   block(reflector,s*.404,1.097,.20,.082,.037,.113,.015)
   block(brushed,s*1.56,.599,.49,.079,.079,1.24,.023)
   tube(inner,dark,[[s*1.721,.658,.018],[s*1.708,1.436,-.319],[s*1.68,2.034,-.538]],.038)
  }
  block(dark,s*1.995,1.20,2.323,.76,1.13,.55,.2).rotation.x=.24
  block(hide,x,.67,.39,1.23,.41,1.63,.174).rotation.x=-.08
  block(hide,x,1.39,-.288,1.21,1.53,.458,.21).rotation.x=-.204
  block(hide,x,2.16,-.426,.782,.585,.41,.17).rotation.x=-.13
  block(dark,x,1.39,-.43,1.24,1.51,.32,.15).rotation.x=-.204
  for(const edge of [-1,1]){
   const xx=x+edge*.512
   block(hide,xx,.817,.493,.337,.356,1.412,.164).rotation.x=-.082
   const bolster=block(hide,xx,1.355,-.054,.346,1.307,.427,.165)
   bolster.rotation.set(-.172,0,-edge*.105)
   if(fine){
    tube(inner,seam,[[xx,.963,1.11],[xx,1.006,.43],[xx,.989,.15],[xx,1.461,.14],[xx-edge*.066,1.94,.008]],.007)
    tube(inner,thread,[[x+edge*.339,1.03,.045],[x+edge*.364,1.551,-.09],[x+edge*.33,1.996,-.173]],.013)
   }
  }
  if(fine){
   // Stitch the leather along the rake of the seat, with a separate seam on each bolster.
   for(const dir of [-1,1])for(let i=-6;i<=6;i++){
    const start=Math.max(-.32,-.442-i*.116),end=Math.min(.32,.442-i*.116)
    if(start>=end)continue
    const at=(v:number):Point=>{
     const h=(v+i*.116)*1.04
     return [x+dir*v,1.44+h,-.059-h*.207]
    }
    tube(inner,thread,[at(start),at(end)],.0056)
   }
   block(brushed,x,2.198,-.202,.111,.123,.015,.006)
   for(const y of [1.22,1.33,1.44])block(brushed,s*.21,y,1.39+(y-1.22)*.46,.125,.046,.024)
   for(let j=0;j<4;j++)block(j===2?lamp:dark,s*(.065+.071*j),1.385,1.421,.041,.031,.022)
   for(const z of [.78,.96,1.14]){
    fitting(inner,brushed,new T.CylinderGeometry(.048,.055,.021,12),s*.149,1.117+(z-.78)*.19,z)
   }
   // Engine plenum visible through the four louvres.
   block(carbon,s*.371,1.981,-2.72,.58,.26,2.55,.11)
   for(let j=0;j<6;j++)block(brushed,s*.46,2.098,-1.88-j*.306,.52,.085,.123,.04)
  }
  const door=new T.Group()
  pad(door,dark,s*2.141,1.34,.68,.264,.884,2.662,.15).rotation.x=.057
  pad(door,hide,s*2.034,1.38,.706,.125,.754,2.31,.062).rotation.x=.047
  pad(door,carbon,s*2.01,1.393,.659,.191,.136,1.801,.067).rotation.x=.101
  tube(door,brushed,[[s*2.027,1.398,.017],[s*1.951,1.5,.496],[s*1.961,1.605,.874],[s*2.045,1.66,1.036]],.032)
  tube(door,dark,[[s*2.416,1.69,-.575],[s*2.44,1.671,-.4],[s*2.445,1.65,-.177]],.022)
  pad(door,brushed,s*2.44,1.68,-.38,.031,.034,.299,.013)
  if(fine){
   pad(door,dark,s*2.347,1.675,-.299,.102,.036,.341,.017)
   pad(door,dark,s*2.429,1.685,-.362,.041,.052,.31,.014)
   pad(door,brushed,s*2.433,1.67,-.366,.039,.017,.269,.006)
   tube(door,dark,[[s*2.315,.948,-.549],[s*2.379,.917,-.146],[s*2.382,.846,.812],[s*2.371,.761,1.984]],.019)
   pad(door,reflector,s*2.215,1.062,-.645,.097,.096,.038,.016)
  }
  assemble(door);door.position.copy(pivot).negate();hinges[Number(s<0)].add(door)
 }
 block(dark,-1,1.59,1.727,.52,.43,.69,.117)
 fitting(inner,dark,new T.TorusGeometry(.419,.057,10,48),-1,1.62,1.391).rotation.x=.278
 for(const side of [-1,1]){
  block(carbon,-1+side*.244,1.61,1.391,.311,.141,.083,.04).rotation.z=side*.096
  block(brushed,-1+side*.285,1.702,1.499,.06,.384,.049).rotation.z=side*-.24
 }
 block(carbon,-1,1.389,1.32,.115,.299,.076).rotation.x=.278
 block(hide,-1,1.615,1.35,.402,.34,.193,.099)
 block(lamp,-1,1.61,1.25,.082,.083,.018)
 block(dark,0,2.364,1.479,.641,.21,.142,.066)
 if(fine){
  block(brushed,0,2.37,1.41,.536,.154,.012)
  for(let j=-1;j<=1;j++){
   fitting(inner,brushed,new T.TorusGeometry(.127,.014,6,32),-1+j*.314,1.929,1.604)
   block(lamp,-1+j*.314,1.95,1.601,.014,.11,.012).rotation.z=-.52
  }
 }
 assemble(inner);root.add(inner)
}

export function bodyDetails(root:T.Group,fine:boolean){
 const group=new T.Group()
 const black=new T.MeshPhongMaterial({color:'#101115',specular:'#292929'})
 const bright=new T.MeshPhongMaterial({color:'#aaa79f',shininess:44,specular:'#aba393'})
 const gold=new T.MeshBasicMaterial({color:'#c0994c'})
 const caliper=new T.MeshPhongMaterial({color:'#ebb40a',emissive:'#744306',shininess:46,specular:'#9a7437'})
 const liner=new T.MeshBasicMaterial({color:'#090a0c',side:T.DoubleSide})
 const barrel=new T.MeshBasicMaterial({color:'#050508'})
 const rotor=new T.MeshBasicMaterial({map:paint(256,256,c=>{
  c.fillStyle='#252426';c.fillRect(0,0,256,256)
  c.translate(128,128)
  for(let j=0;j<96;j++){
   c.strokeStyle=j%3===0?'#504f4f':'#39383a'
   c.beginPath();c.arc(0,0,j+31,.04,2*Math.PI);c.stroke()
  }
  const patina=c.createRadialGradient(0,122,12,0,122,176)
  patina.addColorStop(0,'#000000c4');patina.addColorStop(.51,'#0a091030');patina.addColorStop(1,'#9a886e22')
  c.fillStyle=patina;c.fillRect(-128,-128,256,256)
  c.fillStyle='#111114'
  for(let i=0;i<28;i++){
   for(let j=0;j<3;j++){
    c.beginPath();c.arc(80+j*18,j*6,3,0,2*Math.PI);c.fill()
   }
   c.rotate(Math.PI/14)
  }
 })})
 for(const s of [1,-1]){
  for(const {z,face:x,y,radius,width} of axles){
   const rear=z<0
   const hub=(m:T.Material,r:number,u:number,w:number,cy=y,dz=0)=>{
    fitting(group,m,new T.CylinderGeometry(r,r,w,fine?40:20),s*u,cy,z+dz).rotation.z=Math.PI/2
   }
   hub(barrel,.607,x-width*.5-.091,width-.253)
   // Dark arch liners fill the return behind the tyre without covering
   // the rim or the brake disc at oblique viewing angles.
   const well=fitting(group,liner,new T.CylinderGeometry(radius+.064,radius+.064,width-.044,54,1,true,0,Math.PI),s*(x-width*.5-.046),y,z)
   well.rotation.set(0,0,s*Math.PI*.5)
   if(s<0)well.rotateY(Math.PI)
   fitting(group,liner,new T.CircleGeometry(radius+.087,54,0,Math.PI),s*(x-width-.081),y,z).rotation.y=s*Math.PI*.5
   hub(black,.483,x-.194,.031)
   fitting(group,rotor,new T.CircleGeometry(.478,fine?64:32),s*(x-.174),y,z).rotation.y=s*Math.PI/2
   const d=rear?1:-1
   pad(group,caliper,s*(x-.146),y-.003,z+d*.359,.117,.526,.212,.056)
   if(fine){
    for(const j of [-1,1]){
     pad(group,caliper,s*(x-.156),y+.001+j*.206,z+d*.322,.12,.18,.208,.039).rotation.x=-j*d*.42
     hub(black,.016,x-.083,.007,y+.001+j*.191,d*.34)
    }
    pad(group,black,s*(x-.086),y+.001,z+d*.35,.006,.178,.014,.003)
   }
   hub(black,.224,x-.157,.046)
   hub(black,.134,x-.097,.115)
   hub(black,.142,x-.05,.07)
   hub(gold,.061,x-.008,.009)
   hub(barrel,.052,x-.002,.008)
   hub(gold,.019,x+.003,.009,y+.004)
   if(fine)for(let j=0;j<5;j++){
    const a=j*Math.PI*.4
    hub(bright,.013,x-.011,.008,y+.104*Math.sin(a),.104*Math.cos(a))
   }
   if(fine)for(const r of [.602,.622,radius-.06])fitting(group,black,new T.TorusGeometry(r,.006,5,80),s*(x-.022),y,z).rotation.y=Math.PI/2
  }
  pad(group,black,s*1.955,1.02,-1.982,.409,.992,1.42,.097)
  pad(group,black,s*2.277,.666,-2.144,.111,.443,.759,.057)
  if(fine){
   // The chrome bezels sit just forward of the two projector lenses.
   for(const [x,y,z,r] of [[1.782,1.432,4.578,.105],[1.568,1.391,4.776,.069]]){
    fitting(group,bright,new T.TorusGeometry(r,.009,8,36),s*x,y,z).rotation.y=.245*s
    fitting(group,black,new T.TorusGeometry(r+.017,.012,6,36),s*x,y,z-.023).rotation.y=.245*s
   }
   pad(group,black,s*2.445,1.616,2.549,.026,.064,.198,.013).rotation.x=-.131
   pad(group,bright,s*2.457,1.619,2.55,.023,.041,.168,.011).rotation.x=-.131
  }
  pad(group,black,s*1.46,1.198,4.189,.937,.234,1.059,.114).rotation.x=.195
  pad(group,black,s*1.552,1.352,-4.59,1.246,.802,.57,.093)
  pad(group,black,s*1.38,.675,4.67,1.18,.719,.234,.04)
  pad(group,black,s*2.185,.24,-.181,.373,.038,4.715,.018)
  for(const x of [.774,1.126,1.478]){
   pad(group,black,s*x,.541,-5.202,.033,.213,.52,.013).rotation.x=.261
  }
 }
 // Plates at the bumper faces, following the rake of the recessed rear panel.
 const plate=new T.MeshBasicMaterial({map:paint(512,144,c=>{
  c.fillStyle='#08090e';c.fillRect(0,0,512,144)
  c.fillStyle='#e6e4e0';c.font='500 57px Arial';c.textAlign='right'
  c.fillText('JACOB',463,67);c.fillText('TOWER',463,117)
  c.fillStyle='#52535a'
  for(const x of [12,500]){c.beginPath();c.arc(x,72,3,0,Math.PI*2);c.fill()}
 })})
 for(const [z,y,w] of [[5.674,.666,1.012],[-5.557,1.352,1.042]]){
  const slope=z>0?.27:.32,offset=Math.sign(z)*.026
  pad(group,barrel,0,y,z,w,.281,.048,.012).rotation.x=slope
  const face=fitting(group,plate,new T.PlaneGeometry(w-.01,.267),0,y-offset*Math.sin(slope),z+offset*Math.cos(slope))
  face.rotation.set(slope,z<0?Math.PI:0,0)
 }
 if(fine){
  const blade:T.Vector3[]=[
   new T.Vector3(-1.81,2.019,2.958),new T.Vector3(-1.346,2.042,3.19),
   new T.Vector3(-.811,2.049,3.336),new T.Vector3(-.242,2.047,3.383),new T.Vector3(.32,2.055,3.367)
  ]
  fitting(group,black,new T.TubeGeometry(new T.CatmullRomCurve3(blade),30,.014,8),0,0,0)
  tube(group,black,[[.581,2.017,3.521],[.27,2.058,3.383],[-.338,2.074,3.334],[-.81,2.068,3.338]],.014)
  pad(group,black,-.817,2.066,3.327,.18,.037,.051,.016)
 }
 assemble(group);root.add(group)
}
