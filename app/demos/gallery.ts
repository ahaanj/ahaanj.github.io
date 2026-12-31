import * as T from 'three'
import {paint} from './art'
import {assemble,finish,fitting,trim} from './finishes'
import {grain} from './walnut'
import {entrance} from './lobby'
import {issues} from './issues'
export {issues}

function engraving(){
 return paint(1024,1024,c=>{
  c.translate(512,512)
  const dial=c.createRadialGradient(-146,-235,0,0,0,540)
  dial.addColorStop(0,'#3a4148');dial.addColorStop(.67,'#161c26');dial.addColorStop(1,'#070a10')
  c.fillStyle=dial;c.fillRect(-512,-512,1024,1024)
  const brass=c.createLinearGradient(-392,365,314,-432)
  brass.addColorStop(0,'#b98039');brass.addColorStop(.4,'#ffe8bc')
  brass.addColorStop(.69,'#d6a260');brass.addColorStop(1,'#ffedc7')
  function circle(r:number,color:string|CanvasGradient,width:number){
   c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke()
  }
  for(let i=0;i<360;i++){
   c.rotate(Math.PI/180);c.fillStyle=i%2?'#d6e5ff0c':'#0d10191a';c.fillRect(-1,-321,2,321)
  }
  for(let i=0;i<50;i++)circle(4+i*6.35,'#0b10193b',1.4)
  for(const r of [495,481,455,342,328,317,50])circle(r,brass,r===328||r===481?4:1.5)
  for(let i=0;i<120;i++){
   c.rotate(Math.PI/60);c.fillStyle=brass
   if(i%10===9)c.fillRect(-5,-488,10,46)
   else c.fillRect(-1,-481,2,i%2?26:12)
  }
  c.font='bold 68px Georgia, serif';c.textAlign='center';c.fillStyle=brass
  c.shadowColor='#08090b';c.shadowOffsetY=3;c.shadowBlur=3
  const marks=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI']
  marks.forEach((m,i)=>c.fillText(m,392*Math.sin(i*Math.PI/6),-392*Math.cos(i*Math.PI/6)+23))
  c.font='33px Georgia,serif';c.fillText('J A C O B',0,-153)
  c.fillRect(-52,-133,104,2)
  c.translate(0,179)
  circle(99,brass,3);circle(91,brass,1);circle(12,brass,4)
  for(let i=0;i<60;i++){
   c.rotate(Math.PI/30);c.fillRect(-1.3,-90,2.6,i%5===4?17:7)
  }
  c.rotate(.78);c.fillRect(-2,-79,4,110)
 })
}

// Print both paragraphs from the same edition the reader opens. Measure in
// the actual canvas font so a wider system serif never crops the last line.
function typeset(c:CanvasRenderingContext2D,paragraphs:string[]){
 const width=456
 function wrap(text:string){
  const lines:string[]=[]
  let line=''
  for(const word of text.split(/\s+/)){
   const next=line?line+' '+word:word
   if(line&&c.measureText(next).width>width){lines.push(line);line=word}
   else line=next
  }
  return [...lines,line]
 }
 let size=42,columns:string[][]
 do{
  c.font=size+'px Georgia, serif'
  columns=paragraphs.map(wrap)
  if(Math.max(...columns.map(lines=>lines.length))*size*1.18<=580)break
  size--
 }while(size>12)
 c.textAlign='left'
 const leading=Math.min(size*1.32,580/Math.max(...columns.map(lines=>lines.length)))
 columns.forEach((lines,i)=>lines.forEach((line,j)=>{
  const words=line.split(' '),y=872+size+j*leading
  let x=60+i*504
  const gap=(width-c.measureText(line).width)/(words.length-1)
  if(j===lines.length-1||gap>size*.36){c.fillText(line,x,y);return}
  for(const word of words){
   c.fillText(word,x,y)
   x+=c.measureText(word+' ').width+gap
  }
 }))
}
function frontPage(issue:typeof issues[number],index:number,refresh:()=>void){
 const ink='#231f1a'
 const paper=paint(1080,1560,c=>{
  const stock=c.createLinearGradient(0,0,1080,1560)
  stock.addColorStop(0,'#e1d3b6');stock.addColorStop(.5,'#f4ead2');stock.addColorStop(1,'#d4c3a3')
  c.fillStyle=stock;c.fillRect(0,0,1080,1560)
  c.fillStyle=ink;c.textAlign='center'
  c.fillRect(60,43,960,4)
  c.font='bold 122px Georgia, serif';c.fillText('Gotham Gazette',540,155,958)
  c.fillRect(60,181,960,6);c.fillRect(60,193,960,2)
  c.font='bold 25px Georgia, serif';c.textAlign='left';c.fillText(issue.tag.toUpperCase(),60,232)
  c.textAlign='right';c.font='24px Georgia, serif';c.fillText(issue.dateline.toUpperCase(),1020,232)
  c.fillRect(60,250,960,2);c.textAlign='center'
  c.font='bold 88px Georgia, serif'
  issue.headline.forEach((text,i)=>c.fillText(text,540,336+i*86,958))
  c.fillRect(60,456,960,374)
  c.fillStyle='#efe2c6';c.font='italic 100px Georgia, serif';c.fillText(issue.title,540,640)
  if(!issue.file){
   // A two-ink skyline cut for the enterprise edition.
   for(let i=0;i<32;i++){
    const x=60+i*30,h=52+(i*79%81)+Math.pow(Math.abs(i-16)/16,3)*138
    c.fillStyle='#93846c';c.fillRect(x,830-h,29,h)
    c.fillStyle=ink
    for(let j=1;j<4;j++)c.fillRect(x+7*j,841-h,3,h-11)
    if(i%5===0)c.fillRect(x+15,802-h,2,28)
   }
  }
  c.fillStyle=ink;c.fillRect(60,854,960,2)
  c.fillRect(540,881,1,567)
  typeset(c,issue.body)
  c.fillRect(60,1479,960,3)
  c.font='italic 26px Georgia, serif';c.fillText('Jacob Tower    /    '+issue.title,60,1522)
  c.textAlign='right';c.font='bold 24px Georgia, serif';c.fillText('Nº 0'+(index+1),1020,1522)
 })
 paper.anisotropy=8
 function illustrate(){
  if(!issue.file)return
  const pic=new Image()
  pic.onload=()=>{
   const c=paper.image.getContext('2d')!
   const h=pic.width*374/960
   c.filter='grayscale(1) sepia(0.45)'
   c.drawImage(pic,0,(pic.height-h)*.5,pic.width,h,60,456,960,374)
   paper.needsUpdate=true;refresh()
  }
  pic.src='/demos/'+issue.file+'.jpg'
 }
 return {paper,illustrate}
}
export function galleryObjects(lobby:T.Group,wood:T.MeshPhongMaterial,stone:T.Texture,refresh:()=>void){
 const pages=issues.map((issue,i)=>frontPage(issue,i,refresh))
 const papers=pages.map(page=>page.paper)
 let illustrated=false
 const {brass,bronze,ebony,clockShade,doors}=entrance(lobby,wood,stone,papers)
 const dark=new T.MeshPhongMaterial({color:'#110f13',specular:'#251e1b'})
 const clock=new T.Group(),casework=new T.Group()
 clock.position.set(0,0,10.27);clock.rotation.y=Math.PI;lobby.add(clock);clock.add(casework)
 const zone=(x:number,y:number,z:number,w:number,h:number,d:number,parent:T.Object3D)=>{
  const m=fitting(parent,dark,new T.BoxGeometry(w,h,d),x,y,z)
  m.visible=false
  return m
 }
 const zones=[zone(0,2.94,.073,1.99,5.93,1.02,clock)]
 for(let i=0;i<papers.length;i++)zones.push(zone(7.83+(1-i)*1.895,3.38,10.74,1.86,2.61,.41,lobby))
 function board(x:number,y:number,z:number,w:number,h:number,d:number,r=.024){
  const block=trim(casework,wood,x,y,z,w,h,d,r)
  grain(block.geometry,x*.12+y*.056)
 }
 function disc(m:T.Material,x:number,y:number,z:number,r:number,d:number){
  const face=new T.CylinderGeometry(r,r,d,96).rotateX(Math.PI/2)
  return fitting(casework,m,face,x,y,z)
 }
 function bead(m:T.Material,y:number,z:number,r:number,t:number){
  fitting(casework,m,new T.TorusGeometry(r,t,12,112),0,y,z)
 }
 function post(m:T.Material,x:number,y:number,z:number,r:number,h:number){
  return fitting(casework,m,new T.CylinderGeometry(r,r,h,24),x,y,z)
 }
 // Polished walnut trunk. The brass reveals sit just inside the stepped cornices.
 board(0,2.12,-.08,1.37,3.95,.49)
 trim(casework,dark,0,2.18,.19,1.103,2.96,.046)
 for(const [y,w,h,d] of [[.141,1.88,.282,.921],[.429,1.66,.284,.797],[.651,1.723,.143,.85],
  [3.663,1.65,.127,.815],[3.794,1.88,.142,.911],[5.477,1.967,.127,.923],[5.614,1.818,.151,.856],[5.753,1.655,.129,.764],[5.853,1.41,.073,.722]]){
  board(0,y,0,w,h,d)
  trim(casework,bronze,0,y-h*.44,0,w+.012,.027,d+.024)
  trim(casework,brass,0,y+h*.285,0,w+.006,.012,d+.008,.004)
 }
 board(0,4.632,0,1.8,1.61,.696)
 trim(casework,ebony,0,4.632,.344,1.633,1.564,.042)
 for(const s of [-1,1]){
  board(s*.626,2.168,.224,.193,2.916,.344)
  for(const x of [.563,.676])trim(casework,bronze,x*s,2.17,.389,.026,2.844,.025)
  for(const [x,center,r,len] of [[.691,2.17,.045,2.84],[.843,4.63,.057,1.516]]){
   post(ebony,x*s,center,.398,r,len)
   for(const end of [-1,1]){
    post(bronze,x*s,center+end*(len*.5-.098),.398,r+.018,.198)
    post(brass,x*s,center+end*(len*.5-.195),.398,r+.023,.035)
   }
  }
  for(const t of [-1,1]){
   // Inlaid fan spandrels at the four corners of the dial.
   for(let i=0;i<5;i++){
    const theta=(i+1)*Math.PI/12
    const length=.175+.089*Math.sin(theta*2)
    const arm=trim(casework,bronze,s*(.748-length*.5*Math.cos(theta)),4.63+t*(.72-length*.5*Math.sin(theta)),.372,.014,length,.018,.006)
    arm.rotation.z=-s*t*(Math.PI/2-theta)
   }
   disc(brass,.749*s,4.63+t*.721,.39,.026,.025)
  }
  for(const off of [0,.065]){
   const h=s===1?1.14:1.39
   post(bronze,s*(.332+off),3.61-h*.5,.303,.009,h)
   if(off===0){
    const y=3.61-h-.278
    post(bronze,s*.364,y,.313,.072,.607)
    for(const end of [-1,1]){
     post(brass,s*.364,y+end*.292,.313,.079,.047)
     post(ebony,s*.364,y+end*.24,.313,.074,.014)
    }
   }
  }
 }
 const dialY=4.632
 disc(bronze,0,dialY,.404,.773,.079)
 bead(brass,dialY,.443,.742,.031)
 bead(ebony,dialY,.45,.701,.016)
 fitting(casework,new T.MeshBasicMaterial({map:engraving()}),new T.CircleGeometry(.694,128),0,dialY,.449)
 bead(brass,dialY,.454,.687,.007)
 // Separate raised hands and arbor, so the bevels move with the viewer.
 for(const [angle,length,z] of [[-1.01,.383,.463],[1.044,.588,.48]]){
  const hand=new T.Shape()
  hand.moveTo(0,length);hand.lineTo(.032,length*.72);hand.lineTo(.012,length*.58)
  hand.lineTo(.015,-.074);hand.lineTo(-.015,-.074);hand.lineTo(-.012,length*.58)
  hand.lineTo(-.032,length*.72);hand.closePath()
  const cut=new T.ExtrudeGeometry(hand,{depth:.009,bevelSize:.003,bevelThickness:.003,bevelSegments:2})
  fitting(casework,brass,cut,0,dialY,z).rotation.z=-angle
 }
 disc(brass,0,dialY,.507,.05,.04);disc(ebony,0,dialY,.535,.023,.023)
 // Reflections skim the crystal and the trunk glass without hiding the dial.
 const glass=finish(new T.MeshPhongMaterial({color:'#345579',transparent:true,opacity:.072,depthWrite:false}),'clock-glass',`
  float streak=R.x+.39*R.y;
  float sheen=exp(-abs(streak+.27)*8.)+.7*exp(-abs(streak+.34)*43.);
  outgoingLight=skyTint*(.17+sheen*.87+rim)+amber*(.46*exp(-abs(streak-.48)*21.));
 `)
 fitting(clock,glass,new T.PlaneGeometry(1.075,2.82),0,2.17,.459)
 fitting(clock,glass,new T.CircleGeometry(.708,96),0,dialY,.554)
 assemble(casework)
 const pend=new T.Group()
 pend.position.set(0,3.601,.358);clock.add(pend)
 for(const x of [-.044,0,.044])trim(pend,x?bronze:brass,x,-1.069,0,.021,2.154,.021)
 trim(pend,brass,0,-.269,0,.15,.066,.041)
 const bob=fitting(pend,brass,new T.SphereGeometry(1,64,32),0,-2.119,0)
 bob.scale.set(.337,.337,.094)
 for(const r of [.171,.278,.322]){
  fitting(pend,bronze,new T.TorusGeometry(r,.009,8,72),0,-2.119,.094*Math.sqrt(1-(r/.337)**2))
 }
 trim(pend,brass,0,-2.483,0,.074,.074,.048)
 assemble(pend)
 return {
  paperPositions:zones.slice(1).map(zone=>zone.position),
  hit(ray:T.Raycaster){
   if(!lobby.visible||ray.ray.direction.z<=0)return -1
   const m=ray.intersectObjects(zones,false)[0]?.object
   return m?zones.findIndex(zone=>zone===m):-1
  },
  doors,
  update(time:number,slide=0){
   if(!illustrated){
    illustrated=true
    for(const page of pages)page.illustrate()
   }
   clock.position.x=-3.64*slide
   clockShade.position.x=-clock.position.x
   pend.rotation.z=.078*Math.sin(time*2.41)
  }
 }
}
