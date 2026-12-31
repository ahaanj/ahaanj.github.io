import * as T from 'three'
import {bat,paint} from './art'
import {batarang} from './batarang'
import {seededNoise,type Workshop} from './club-materials'
import {alloy,assemble} from './finishes'

export function exhibit(pivot:T.Group,index:number,k:Workshop){
 const {cylinder,black,bronze,lathe}=k
 // Matching stepped plinths. The turntable is centred inside the glass.
 lathe(pivot,black,0,-.429,0,[[.282,0],[.294,.009],[.294,.035],[.28,.043],[.264,.043],[.255,.068],[.245,.075],[0,.075]])
 cylinder(pivot,bronze,0,-.401,0,.295,.006)
 cylinder(pivot,bronze,0,-.355,0,.248,.006)
 cylinder(pivot,black,0,-.349,0,.241,.008)
 if(index===0)tower(pivot,k)
 else if(index===1)blade(pivot,k)
 else signal(pivot,k)
 assemble(pivot)
}

function tower(p:T.Group,k:Workshop){
 const {group,box,cylinder,bronze,black,cream}=k
 const gold=alloy('#d1a166',71),piers=alloy('#535457',43)
 // A single lit window atlas for all four elevations. Map each setback
 // to its own number of floors so the scale stays the same all the way up.
 const windows=paint(512,1024,c=>{
  const rand=seededNoise(144)
  for(let j=0;j<64;j++)for(let i=0;i<32;i++){
   const x=i*16,y=j*16
   c.fillStyle='#0a101b';c.fillRect(x,y,16,16)
   const light=rand()
   c.fillStyle=light<.17?'#ffdb92':light<.28?'#ffefce':light<.37?'#aabdd4':light<.54?'#344052':'#1a2331'
   c.fillRect(x+2,y+3,12,10)
   c.fillStyle='#080e1d70';c.fillRect(x+2,y+3,12,rand()*6)
  }
 })
 const glass=new T.MeshBasicMaterial({map:windows})
 const model=group(p,0,-.345,0,-.34)
 for(let j=0;j<3;j++)box(model,j===1?bronze:black,0,.006+j*.011,0,.356-j*.019,.012,.301-j*.01,.003)
 function tier(x:number,y:number,w:number,h:number,d:number,bays:number){
  const shell=box(model,glass,x,y+h/2,0,w,h,d)
  shell.geometry=shell.geometry.clone()
  const uv=shell.geometry.attributes.uv
  const cols=Math.round(w/.009),rows=Math.round(h/.012)
  for(let i=0;i<uv.count;i++)uv.setXY(i,(uv.getX(i)*cols+2)/32,(uv.getY(i)*rows+Math.round(y*23))/64)
  for(const s of [-1,1]){
   for(let j=0;j<=bays;j++){
    const u=j/bays-.5,m=j===0||j===bays?gold:piers
    box(model,m,x+w*u,y+h/2,s*d/2,.005,h+.006,.009)
    box(model,m,x+s*w/2,y+h/2,d*u,.009,h+.006,.005)
   }
  }
  box(model,black,x,y+h,0,w+.013,.012,d+.013)
  box(model,bronze,x,y+h+.007,0,w+.013,.005,d+.013)
 }
 tier(0,.034,.295,.129,.227,8)
 tier(0,.17,.211,.148,.193,6)
 tier(0,.326,.143,.327,.146,4)
 for(const s of [-1,1]){
  tier(s*.113,.17,.053,.254,.127,2)
  box(model,bronze,s*.063,.09,.125,.009,.113,.023)
  box(model,cream,s*.049,.086,.123,.006,.098,.016)
 }
 box(model,black,0,.073,.119,.084,.083,.024)
 for(const i of [-1,0,1])box(model,gold,i*.023,.066,.132,.018,.056,.004)
 box(model,gold,0,.115,.134,.102,.006,.035)
 tier(0,.662,.111,.08,.115,4)
 for(let j=0;j<4;j++){
  const width=.103-.017*j
  box(model,j%2?gold:piers,0,.76+j*.025,0,width,.024,width,.004)
  box(model,cream,0,.775+j*.025,0,width-.005,.005,width-.005)
 }
 cylinder(model,bronze,0,.886,0,.013,.073,.026)
 cylinder(model,gold,0,.97,0,.003,.116,.01)
 cylinder(model,gold,0,.944,0,.012,.047)
 cylinder(model,cream,0,.944,0,.0125,.008)
 k.ball(model,cream,0,1.029,0,.005)
}

function blade(p:T.Group,k:Workshop){
 const {group,mesh,box,cylinder,bronze,black,steel}=k
 const edge=alloy('#c7cdd3',86),graphite=k.paintMat('#141b26',84)
 // A graduated brass arc and fork support the blade just behind its hinge.
 const mount=group(p,0,.068,-.085)
 box(p,bronze,0,-.33,-.085,.068,.036,.036,.006)
 for(const r of [.377,.396])mesh(mount,new T.TorusGeometry(r,r===.377?.003:.007,8,96),bronze,0,0,0)
 for(let j=0;j<48;j++){
  const tick=group(mount,0,0,0);tick.rotation.z=j*Math.PI/24
  box(tick,bronze,0,.386,0,.004,j%4?.01:.022,.005)
 }
 for(const s of [-1,1]){
  const x=s*.101
  cylinder(p,bronze,x,-.298,-.085,.027,.092,.043)
  cylinder(p,black,x,-.101,-.085,.014,.342)
  cylinder(p,bronze,x,.062,-.085,.02,.045)
  cylinder(p,bronze,x,.06,-.04,.014,.101).rotation.x=Math.PI/2
 }
 const wing=batarang(),blade=group(p,0,.103,.022)
 blade.rotation.z=.13
 function layer(m:T.Material,scale:number,bevel:number,z:number){
  const shape=new T.ExtrudeGeometry(wing,{depth:.012,bevelSize:bevel,bevelThickness:.006,bevelSegments:3,curveSegments:18})
  shape.scale(scale,scale,1)
  mesh(blade,shape,m,0,0,z)
 }
 layer(edge,.457,.019,-.006)
 for(const s of [-1,1]){
  layer(graphite,.439,.009,s*.012-.006)
  for(const d of [-1,1]){
   const front=group(blade,0,0,0,d<0?Math.PI:0)
   cylinder(front,black,s*.106,-.033,.024,.016,.008).rotation.x=Math.PI/2
   cylinder(front,bronze,s*.106,-.033,.03,.011,.005).rotation.x=Math.PI/2
   box(front,black,s*.106,-.033,.033,.012,.002,.001).rotation.z=.68*s
   box(front,steel,s*.029,-.062,.026,.003,.126,.003).rotation.z=-s*.234
  }
 }
}

function signal(p:T.Group,k:Workshop){
 const {group,box,mesh,lathe,cylinder,black,bronze,steel}=k
 const iron=alloy('#39424d',57)
 lathe(p,iron,0,-.347,0,[[.181,0],[.18,.027],[.123,.047],[.123,.061],[.097,.067],[.097,.105],[0,.105]])
 cylinder(p,bronze,0,-.289,0,.128,.008)
 const yoke=group(p,0,0,0,-.21)
 box(yoke,iron,0,-.226,0,.633,.062,.129,.025)
 for(const s of [-1,1]){
  box(yoke,iron,s*.309,-.053,0,.046,.394,.129,.02)
  box(yoke,bronze,s*.334,-.058,0,.007,.229,.023,.003)
  for(const [x,r,h,m] of [[.31,.078,.064,iron],[.349,.064,.017,bronze],[.363,.049,.018,black],[.38,.024,.019,steel]] as const){
   cylinder(yoke,m,x*s,.136,0,r,h).rotation.z=Math.PI/2
  }
 }
 const drum=group(yoke,0,.136,0)
 drum.rotation.x=-.21
 function ring(z:number,r:number,h:number,m:T.Material,back=r){
  cylinder(drum,m,0,0,z,r,h,back).rotation.x=Math.PI/2
 }
 ring(-.039,.268,.32,iron)
 ring(-.232,.264,.083,iron,.161)
 ring(-.28,.139,.027,black)
 for(const z of [-.196,-.16,.082,.119])ring(z,.277,.014,black)
 for(const z of [-.184,.098])ring(z,.278,.008,bronze)
 for(let j=0;j<24;j++){
  const rib=group(drum,0,0,0)
  rib.rotation.z=j*Math.PI/12
  box(rib,black,0,.268,-.04,.011,.011,.238,.003)
  if(j%2===0){
   box(rib,bronze,0,.276,.14,.024,.018,.088,.004)
   cylinder(rib,steel,0,.264,.198,.008,.011).rotation.x=Math.PI/2
  }
 }
 for(let i=-3;i<=3;i++)box(drum,iron,0,i*.028,-.299,.21-.009*i*i,.009,.014,.003)
 ring(.157,.286,.07,iron)
 ring(.191,.252,.009,bronze)
 ring(.199,.241,.012,black)
 const lens=paint(768,768,c=>{
  const g=c.createRadialGradient(384,358,10,384,384,384)
  g.addColorStop(0,'#fffef4');g.addColorStop(.72,'#fff0bf');g.addColorStop(.94,'#ffcd7b');g.addColorStop(1,'#c28248')
  c.fillStyle=g;c.fillRect(0,0,768,768)
  c.strokeStyle='#ae733b42';c.lineWidth=1.6
  for(let r=22;r<385;r+=10){
   c.beginPath();c.arc(384,384,r,0,Math.PI*2);c.stroke()
  }
  bat(c,384,392,660,'#101118')
 })
 mesh(drum,new T.CircleGeometry(.232,80),new T.MeshBasicMaterial({map:lens}),0,0,.206)
 mesh(drum,new T.TorusGeometry(.235,.008,8,80),bronze,0,0,.207)
}

