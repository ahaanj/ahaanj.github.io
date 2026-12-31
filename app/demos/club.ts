import * as T from 'three'
import {paint} from './art'
import {cabinetPreview} from './cabinet-preview'
import {exhibit} from './club-collection'
import {entries} from './exhibits'
import {assemble} from './finishes'
import {seededNoise,workshop} from './club-materials'
import {interior,sideGallery} from './club-room'
import {screeningRoom} from './screening'

export function buildClub(scene:T.Scene,invalidate:()=>void){
 const k=workshop(scene,invalidate)
 const {mesh,group,box,ball,cylinder,sheet,sign,aura,zone,shadow,flat,
  black,bronze,wood,steel,cream,rubber,targets}=k
 const center=group(scene,0,0,0),cabinetry=group(scene,0,0,0)
 const artifacts:T.Group[]=[],panes:T.Mesh[]=[]
 k.rug(center,.45,5.79,3.79,'#302327','#93704a')
 shadow(center,0,.014,.45,5.13,3.25)
 // Inlaid tournament table with brass pocket castings and hanging billiard lamps.
 const table=group(center,0,0,.45)
 for(const s of [-1,1])for(const d of [-1,1]){
  const x=s*1.17,z=d*.53
  k.lathe(table,wood,x,.013,z,[[.14,0],[.155,.024],[.153,.079],[.121,.12],[.121,.158],[.104,.173],[.098,.227],[.127,.397],[.167,.51],[.168,.646]])
  for(const [y,r,h] of [[.055,.157,.037],[.147,.125,.014],[.17,.123,.009],[.539,.171,.028]])cylinder(table,bronze,x,y,z,r,h)
  shadow(table,x,.02,z,.74,.71)
 }
 box(table,wood,0,.705,0,3.08,.32,1.64,.075)
 box(table,bronze,0,.585,0,3.09,.028,1.65,.013)
 box(table,black,0,.82,0,3.22,.12,1.76,.052)
 const cloth=paint(1536,768,c=>{
  const rnd=seededNoise(9834)
  c.fillStyle='#0e302a';c.fillRect(0,0,1536,768)
  c.save();c.translate(768,384);c.scale(1.54,1)
  for(const x of [-325,0,325]){
   const h=c.createRadialGradient(x,0,0,x,0,435)
   h.addColorStop(0,'#267460');h.addColorStop(.7,'#20645298');h.addColorStop(1,'#12524900')
   c.fillStyle=h;c.fillRect(-500,-384,1000,768)
  }
  c.restore()
  for(let j=0;j<36;j++){
   c.strokeStyle='rgba(0,6,5,'+.11*Math.exp(-j*.08)+')'
   c.strokeRect(39+j+.5,39+j+.5,1457-2*j,689-2*j)
  }
  const pixels=c.getImageData(0,0,1536,768)
  for(let i=0;i<pixels.data.length;i+=4){
   const v=(rnd()-.5)*27
   for(let j=0;j<3;j++)pixels.data[i+j]+=v
  }
  c.putImageData(pixels,0,0)
 })
 cloth.anisotropy=8
 const felt=k.fabric('#155640')
 box(table,felt,0,.884,0,3.02,.036,1.54,.016)
 sheet(table,new T.MeshPhongMaterial({map:cloth,specular:'#102c23',shininess:3}),0,.903,0,3.02,1.54).rotation.x=-Math.PI/2
 for(const s of [-1,1]){
  box(table,wood,1.534*s,.91,0,.151,.112,1.73,.026)
  box(table,felt,1.464*s,.922,0,.077,.072,1.339,.017)
  box(table,bronze,1.608*s,.902,0,.009,.019,1.53)
  for(const d of [-1,1]){
   box(table,wood,d*.77,.914,s*.803,1.44,.11,.155,.021)
   box(table,felt,d*.744,.922,s*.715,1.303,.072,.082,.017)
   box(table,bronze,d*.77,.9,s*.88,1.42,.021,.01)
   for(const y of [.64,.671])box(table,bronze,d*1.106,y,s*.819,.617,.006,.012,.003)
  }
  for(const x of [-1.49,0,1.49]){
   const z=s*(x?.759:.745)
   k.lathe(table,bronze,x,.907,z,[[.092,0],[.104,.041],[.103,.059],[.097,.068],[.08,.068],[.076,.062],[.074,.024]])
   cylinder(table,rubber,x,.971,z,.078,.006)
   cylinder(table,k.black,x,.975,z,.064,.003)
  }
  for(let j=-3;j<=3;j++)if(j)box(table,cream,j*.37,.972,s*.808,.02,.004,.02).rotation.y=.785
  for(let j=-1;j<=1;j++)box(table,cream,s*1.522,.968,j*.37,.02,.004,.02).rotation.y=.785
  cylinder(table,bronze,s*.72,3.563,0,.011,1.364)
  for(const y of [2.94,4.19])cylinder(table,bronze,s*.72,y,0,.046,.116)
  cylinder(table,black,s*.72,4.229,0,.113,.029)
 }
 const bar=cylinder(table,bronze,0,2.89,0,.027,2);bar.rotation.z=1.57
 for(const x of [-.88,0,.88]){
  k.lathe(table,bronze,x,2.636,0,[[.12,0],[.099,.046],[.069,.054],[.069,.121],[.041,.139],[.041,.279],[.028,.289],[0,.289]])
  k.lathe(table,black,x,2.432,0,[[.356,0],[.355,.026],[.309,.051],[.257,.1],[.241,.139],[.209,.181],[.148,.214],[.12,.255],[.062,.263]])
  cylinder(table,bronze,x,2.452,0,.361,.015)
  cylinder(table,bronze,x,2.646,0,.151,.012,.164)
  cylinder(table,cream,x,2.433,0,.343,.007)
  ball(table,cream,x,2.432,0,.338,.027,.338)
  aura(table,x,2.424,.235,1.54,.509,'#ffc66e',.19)
 }
 const colors=['#eee8ce','#f2af24','#2657aa','#af2026','#60377c','#e26523','#176147','#792328','#08080d']
 const atlas=paint(1536,768,c=>{
  for(let id=0;id<16;id++){
   c.save();c.translate((id%4)*384,Math.floor(id/4)*192)
   c.fillStyle=colors[0];c.fillRect(0,0,384,192)
   c.fillStyle=colors[id>8?id-8:id];c.fillRect(0,id>8?51:0,384,id>8?90:192)
   if(id)for(const x of [96,288]){
    c.fillStyle='#fff6e6';c.beginPath();c.arc(x,96,29,0,Math.PI*2);c.fill()
    c.fillStyle='#16151a';c.font='bold 37px Arial';c.textAlign='center';c.fillText(String(id),x,108)
   }
   c.restore()
  }
 })
 const resin=new T.MeshPhongMaterial({map:atlas,shininess:68,specular:'#d8cdac'})
 function billiard(id:number,x:number,z:number){
  const g=new T.SphereGeometry(.038,24,16),uv=g.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setXY(i,(id%4+.012+uv.getX(i)*.976)*.25,(3-Math.floor(id/4)+.012+uv.getY(i)*.976)*.25)
  const item=mesh(table,g,resin,x,.941,z)
  item.rotation.set(-.41-.29*Math.sin(3.5*id),.82*Math.cos(id*2),.47*Math.sin(id))
  shadow(table,x,.905,z,.129,.123)
 }
 billiard(0,-.75,0)
 const rack=[1,9,13,4,8,7,11,6,2,12,14,3,10,15,5]
 for(let row=0,i=0;row<5;row++)for(let j=0;j<=row;j++)
  billiard(rack[i++],.58+row*.067,(j-row*.5)*.077)
 zone(0,table,0,.58,0,3.26,.89,1.82)
 // Two independent cabinets. Marquees, screen graphics and controls share a palette.
 const screens:T.Mesh[]=[]
 const previews=['hoops','sprint'].map(game=>cabinetPreview(game,invalidate))
 for(const [id,x] of [[1,-4.95],[2,-3.36]]){
  const g=group(cabinetry,x,0,-4.962,.115)
  const color=id===1?'#ffba71':'#91d1fb'
  const accent=flat(color)
  shadow(g,0,.024,.1,2.3,2.1)
  box(g,black,0,1.16,-.22,1.32,2.33,.695,.038)
  box(g,wood,0,.585,.18,1.32,1.13,.65,.044)
  for(const s of [-1,1]){
   box(g,bronze,s*.585,.56,.509,.012,.896,.018)
   box(g,bronze,s*.64,1.652,.401,.036,1.45,.062,.014)
   for(let j=0;j<6;j++)box(g,black,s*.439,.843-j*.047,.516,.169,.016,.026,.005)
  }
  box(g,bronze,0,1.04,.72,1.349,.014,.014)
  box(g,black,0,.101,.5,1.235,.122,.069,.024)
  box(g,bronze,0,.174,.51,1.24,.01,.027)
  box(g,black,0,.67,.522,.53,.51,.036,.012)
  for(const s of [-1,1]){
   box(g,bronze,s*.096,.736,.543,.112,.203,.023)
   box(g,accent,s*.096,.763,.559,.012,.084,.009)
   box(g,wood,s*.64,1.635,.138,.091,1.34,.52,.031)
   box(g,accent,s*.64,1.64,.401,.017,1.34,.01)
   box(g,rubber,s*.095,.604,.556,.102,.029,.013,.005)
  }
  for(let j=0;j<4;j++){
   const bx=.052+.133*j,bz=.581-.06*Math.sin(j)
   cylinder(g,steel,bx,1.174,bz,.056,.012)
   ball(g,j<2?cream:accent,bx,1.181,bz,.047,.022,.047)
  }
  box(g,black,0,1.091,.31,1.403,.154,.82,.045)
  cylinder(g,black,-.287,1.184,.536,.082,.033,.107)
  ball(g,accent,-.287,1.32,.536,.067)
  cylinder(g,steel,-.287,1.23,.536,.012,.163)
  box(g,bronze,0,2.248,.15,1.399,.347,.77,.021)
  sign(g,entries[id].name,0,2.249,.543,1.335,.283,color,'#181616')
  aura(g,0,2.21,.57,2,.6,color,.26)
  const screen=sheet(g,previews[id-1].material,0,1.641,.384,1.14,.84)
  scene.attach(screen);screens.push(screen)
  zone(id,g,0,1.228,.11,1.43,2.46,1.18)
 }
 // Glass display cases hold three separate objects, mounted on rotating pivots.
 for(const x of [2.85,6.21]){
  box(cabinetry,wood,x,1.752,-5.222,.027,1.394,.808)
  box(cabinetry,bronze,x,1.752,-4.822,.029,1.394,.016)
 }
 const glass=new T.MeshBasicMaterial({color:'#fff1ca',opacity:.055,transparent:true,depthWrite:false})
 for(let i=0;i<3;i++){
  const x=3.4+i*1.13
  const g=group(scene,x,1.69,-5.187);artifacts.push(g)
  box(cabinetry,wood,x,.533,-5.18,1.106,1.06,.736)
  box(cabinetry,bronze,x,1.049,-5.18,1.115,.058,.773)
  box(cabinetry,black,x,1.092,-5.18,1.10,.045,.76)
  sign(cabinetry,entries[3+i].name,x,.842,-4.803,.985,.158)
  box(cabinetry,black,x,2.46,-5.18,1.108,.1,.752)
  // Line all three cases, including the end that overhangs the TV room.
  box(cabinetry,black,x,1.76,-5.637,1.128,1.42,.045)
  for(let j=-6;j<=6;j++)box(cabinetry,wood,x+j*.087,1.76,-5.605,.081,1.4,.026)
  box(cabinetry,black,x,2.423,-5.475,1.108,.052,.34)
  box(cabinetry,k.stone,x,1.108,-5.58,1.096,.026,.133)
  box(cabinetry,cream,x,2.402,-5.16,.83,.013,.57)
  aura(cabinetry,x,1.96,-5.52,1.47,2.84)
  for(const s of [-1,1]){
   box(cabinetry,bronze,x+s*.527,1.76,-5.581,.009,1.362,.013)
   box(cabinetry,bronze,x+s*.54,1.77,-4.82,.019,1.39,.016)
   box(cabinetry,bronze,x+s*.482,.523,-4.808,.012,.934,.011)
  }
  box(cabinetry,k.stone,x,1.108,-5.18,1.096,.026,.762)
  box(cabinetry,bronze,x,.708,-4.806,.348,.009,.015)
  shadow(cabinetry,x,.005,-5.053,1.89,1.55)
  shadow(cabinetry,x,1.124,-5.18,.85,.78)
  panes.push(sheet(scene,glass,x,1.768,-4.81,1.06,1.33))
  zone(i+3,scene,x,1.49,-5.19,1.105,1.98,.76)
  exhibit(group(g,0,-.14,0),i,k)
 }
 assemble(center)
 assemble(cabinetry)
 const cabin=interior(scene,k)
 const {display,poster}=screeningRoom(scene,k)
 const gallery=sideGallery(scene,k,invalidate)
 scene.updateMatrixWorld(true)
 return {targets,screens,previews,artifacts,panes,display,poster,cabin,ready:gallery.ready,dispose(){
  gallery.abort();k.dispose();poster.dispose()
  for(const preview of previews)preview.dispose()
 }}
}
