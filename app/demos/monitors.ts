import {paint} from './art'
import {monogram} from '../content'
import {penthouseFloor} from './lift-floors'
import {films} from './catalog'
import {sample} from './play/telemetry.mjs'

// Six contiguous regions of one screen texture. Keep typography and strokes
// in the same physical scale across the narrow wings and the wider centre.
export const panels=[704,880,704]
export const screenHeight=464
export const screenWidth=panels.reduce((a,b)=>a+b)
const ice='#92d9e5',white='#e2eee9',gold='#edc28a',dim='#6e9fae'
export function instruments(){
 return paint(screenWidth,screenHeight*2,c=>{
  function line(x:number,y:number,u:number,v:number,color:string,weight=2){
   c.strokeStyle=color;c.lineWidth=weight;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
  }
  function label(str:string,x:number,y:number,size:number,color=white,font='monospace'){
   c.font=size+'px '+font;c.fillStyle=color;c.fillText(str,x,y)
  }
  function ring(x:number,y:number,r:number,color:string,weight:number,start=0,end=2*Math.PI){
   c.beginPath();c.arc(x,y,r,start,end);c.strokeStyle=color;c.lineWidth=weight;c.stroke()
  }
  function panel(col:number,row:number,heading:string,caption:string,draw:(w:number)=>void){
   const w=panels[col]
   c.save();c.translate(col===0?0:col===1?panels[0]:panels[0]+panels[1],row*screenHeight)
   c.beginPath();c.rect(0,0,w,screenHeight);c.clip()
   const tint=c.createLinearGradient(0,0,w*.65,screenHeight)
   tint.addColorStop(0,'#152d39');tint.addColorStop(.55,'#0a1924');tint.addColorStop(1,'#101e2a')
   c.fillStyle=tint;c.fillRect(0,0,w,screenHeight)
   c.fillStyle=gold;c.fillRect(29,27,6,23)
   label(heading,49,48,24,white)
   c.textAlign='right';label(caption,w-28,47,21,ice);c.textAlign='left'
   line(28,72,w-28,72,'#679aaa88')
   draw(w)
   const glare=c.createLinearGradient(0,0,135,410)
   glare.addColorStop(0,'#e2f4ff10');glare.addColorStop(1,'#b9d1e400')
   c.fillStyle=glare;c.fillRect(0,0,w,screenHeight)
   c.restore()
  }

  panel(0,0,'FLIGHT COMPUTER','SAMPLE LOG',()=>{
   const peak=sample.reduce((a,b)=>a[6]>b[6]?a:b)
   label(peak[6]+' m',26,159,68,ice,'Arial')
   label('APOGEE',266,151,21,dim)
   label('T + '+peak[0]/1000+' s',511,149,27,gold)
   for(let x=36;x<=668;x+=39.5)line(x,190,x,387,'#8eddeb33',1)
   for(let i=0;i<6;i++)line(36,190+i*39.4,668,190+i*39.4,'#8eddeb44',1)
   function graph(col:number,color:string,getY:(n:number)=>number){
    c.beginPath()
    sample.forEach((row,i)=>c.lineTo(36+i*632/(sample.length-1),getY(row[col])))
    c.strokeStyle=color;c.lineWidth=4;c.stroke()
    c.lineTo(668,387);c.lineTo(36,387);c.fillStyle=color+'12';c.fill()
   }
   graph(6,ice,n=>387-n*.51)
   graph(5,gold,n=>387-(n-96500)*.038)
   ring(154.5,201,8,white,3)
   line(35,424,75,424,ice,5);label('ALTITUDE',89,431,21)
   line(264,424,304,424,gold,5);label('PRESSURE',318,431,21)
   label('64 s',596,431,21,ice)
  })
  panel(1,0,'JACOB TOWER','BUILDING SECTION',()=>{
   // Axonometric drawing of the tower, with the penthouse cut in brass.
   const project=(x:number,y:number,z:number)=>[415+x*.93-z*.62,417-y-x*.2-z*.33] as const
   function edge(a:readonly number[],b:readonly number[],color:string,width=1.5){
    line(a[0],a[1],b[0],b[1],color,width)
   }
   function floor(w:number,y:number,d:number,color:string,stroke=1.5){
    const pts=[project(-w,y,-d),project(w,y,-d),project(w,y,d),project(-w,y,d)]
    for(let i=0;i<4;i++)edge(pts[i],pts[(i+1)%4],color,stroke)
   }
   for(let i=-5;i<=5;i++){
    edge(project(i*48,0,-300),project(i*48,0,300),'#7cc6da38')
    edge(project(-300,0,i*48),project(300,0,i*48),'#7cc6da38')
   }
   for(const [w,d,y,h] of [[122,82,0,52],[99,67,52,43],[79,53,95,145],[66,42,240,37],[45,32,277,27]]){
    for(let k=0;k<h;k+=8)floor(w,y+k,d,'#81d8eb8a')
    for(const side of [-1,1])for(let i=-4;i<=4;i++){
     edge(project(w*i/4,y,side*d),project(w*i/4,y+h,side*d),side<0?ice:'#69a2b058',i%4===0?2.3:1)
     edge(project(w*side,y,i*d/4),project(w*side,y+h,i*d/4),side<0?ice:'#69a2b058',1.2)
    }
    floor(w,y+h,d,ice)
   }
   floor(73,270,49,gold,4);floor(73,277,49,gold,4)
   edge(project(0,304,0),project(0,335,0),white,3)
   line(497,137,598,137,gold);line(598,137,622,113,gold)
   label('PENTHOUSE',636,119,22,gold)
   label('ELEVATION',33,320,20,dim)
   line(31,339,212,339,dim)
   label('AJ  /  '+penthouseFloor,30,386,32,white)
  })
  panel(2,0,'ATTITUDE','T + 12 s',()=>{
   const [,heading,roll,pitch,temp]=sample[12]
   c.save();c.translate(216,267)
   for(let i=0;i<72;i++){
    line(0,-167,0,i%6?-158:-147,i%6?dim:ice,i%6?1.8:4)
    c.rotate(Math.PI/36)
   }
   ring(0,0,144,'#496e7e',2);ring(0,0,126,'#345262',6)
   c.rotate(roll*Math.PI/180)
   c.save();c.beginPath();c.arc(0,0,122,0,Math.PI*2);c.clip()
   c.fillStyle='#285567';c.fillRect(-125,-125,250,125+pitch*4)
   line(-125,pitch*4,125,pitch*4,ice,3)
   for(let i=-3;i<=3;i++)if(i)line(-28,i*28+pitch*4,28,i*28+pitch*4,white)
   c.restore();c.restore()
   line(134,267,186,267,gold,6);line(246,267,298,267,gold,6);ring(216,267,7,gold,4)
   ;[['HEADING',heading+'°'],['ROLL',roll+'°'],['PITCH',pitch+'°'],['TEMP',temp+'°C']].forEach(([k,v],i)=>{
    label(k,435,130+85*i,18,dim);label(v,435,171+85*i,37,i===0?gold:white)
   })
  })
  panel(0,1,'PHANTOM','TERRAIN STUDY',()=>{
   // Illustrative relief mesh for the Phantom display.
   const hill=(x:number,z:number)=>Math.exp(-(x*x+z*z)*.009)
   for(let j=0;j<=29;j++){
    c.beginPath();c.moveTo(16,465)
    for(let i=0;i<=84;i++){
     const x=i*8+16,h=hill(i-45,j-13)*165+hill(i-23,j-20)*110+hill(i-65,j-6)*86
     const y=230+6.9*j-h*(.76+.19*Math.cos(i*.45+j*.3)+.06*Math.sin(i*1.5+j*.8))-10*Math.sin(i*.19+j*.43)
     c.lineTo(x,y)
    }
    c.strokeStyle=j===18?gold:'#73cfd3';c.lineWidth=j===18?4:1.7;c.stroke()
    c.lineTo(688,465);c.closePath();c.fillStyle='#102832';c.fill()
   }
   label('WIREFRAME',31,127,20,dim)
  })
  panel(1,1,'BATCOMPUTER','PERSONNEL',w=>{
   c.save();c.translate(55,171);c.scale(3.6,3.6);c.strokeStyle=gold;c.lineWidth=6;c.stroke(new Path2D(monogram));c.restore()
   line(277,145,277,307,'#8eafba73')
   label('Ahaan Jacob',317,231,90,'#fff1d8','Georgia, serif')
   label('Software Engineer',321,290,34,ice,'Arial')
   line(32,365,w-32,365,'#679aaa88')
   label('TORONTO, ON',33,424,22,dim);label('OPEN PROFILE',630,424,24,gold)
   line(827,423,846,404,gold,3);line(829,404,846,404,gold,3);line(846,404,846,421,gold,3)
  })
  panel(2,1,'PROJECT ARCHIVE','DEMO REELS',()=>{
   films.forEach((film,i)=>{
    const y=124+70*i
    label(film.name,31,y,30,white,'Arial')
    line(388,y-9,548,y-9,'#344957',9)
    line(388,y-9,388+4.4*film.duration,y-9,i===0?gold:ice,9)
    label('00:'+film.duration,596,y,24,ice)
    line(30,y+24,674,y+24,'#85aabb38',1)
   })
  })
 })
}
