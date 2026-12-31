import * as T from 'three'
import {paint} from './art'

// A cylindrical reflection probe for the stationary car. The exposed wall,
// window rhythm and dark floor are shared by the paint, glass and polished trim.
// Project against the probe in world space so the reflections follow the orbit.
export function galleryProbe(fine:boolean,room:'penthouse'|'lounge'='penthouse'){
 const w=fine?2048:1024,h=w/2
 const map=paint(w,h,c=>{
  c.scale(w/2048,h/1024)
  const fill=(x:number,y:number,width:number,height:number,color:string|CanvasGradient)=>{
   c.fillStyle=color;c.fillRect(x,y,width,height)
  }
  const gradient=(y:number,length:number,colors:string[])=>{
   const g=c.createLinearGradient(0,y,0,y+length)
   colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color))
   return g
  }
  if(room==='lounge'){
   // The basement bay has stone panels behind the car, walnut end walls
   // and an open glass front. Keep the long ceiling reflections continuous.
   fill(0,0,2048,1024,gradient(0,1024,['#65656a','#555459','#29262a','#16151a','#241d1a','#514c49','#302c2d','#222125']))
   const wall=gradient(280,284,['#675f59','#39373a','#1e1e24','#141316'])
   for(let j=0;j<7;j++)fill(1211+j*93,280,91,284,wall)
   for(const x of [182,902]){
    for(let i=0;i<9;i++)fill(x+i*34,280,32,290,gradient(280,290,['#312827','#76604e','#47372d','#221918']))
    for(const i of [0,4,8])fill(x+i*34+13,290,7,269,'#ffdda6')
   }
   fill(487,298,413,267,gradient(298,267,['#786e66','#363641','#1d202c','#0a0b0f','#3e3430']))
   for(const x of [487,891,1213,1851])fill(x,273,7,284,'#ffe4b8')
   for(const [y,h] of [[64,31],[156,26],[227,16]]){
    fill(0,y-53,2048,h+106,gradient(y-53,h+106,['#f7f3ff00','#e6edff9a','#f7f3ff00']))
    fill(0,y,2048,h,gradient(y,h,['#d6d5d8','#fffaf0','#dcdce1']))
   }
   // Soft spill where the ceiling strips meet the graphite panels.
   const spill=c.createRadialGradient(1472,269,8,1472,269,202)
   spill.addColorStop(0,'#dae4f6da');spill.addColorStop(.6,'#bac8de54');spill.addColorStop(1,'#acb6c900')
   fill(1269,66,406,406,spill)
   return
  }
  fill(0,0,2048,1024,gradient(0,1024,['#504d49','#373739','#555354','#15141b','#130e0b','#393432','#221f1e','#1e1c1a']))
  let seed=98
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296
  const skyline=(x:number,y:number,width:number,count:number)=>{
   fill(x,y,width,558-y,gradient(y,558-y,['#74849e','#adbdd3','#e1e9fa','#b4bed2','#6b7280','#25262e']))
   let u=x
   while(u<x+width){
    const d=Math.min(x+width-u,8+random()*36),v=508-random()**2*91
    fill(u,v,d,551-v,random()>.5?'#252831':'#494f5d')
    fill(u,v,d*.3,551-v,'#15151e88')
    if(random()>.6)fill(u+d*.3,v-14,d*.56,15,'#2e3643')
    for(let row=v+4;row<547;row+=5)for(let col=u+2;col<u+d-2;col+=4){
     if(random()>.7)fill(col,row,1.6,2,random()>.5?'#efd6aa':'#99afd6')
    }
    u+=d
   }
   for(let i=0;i<=count;i++){
    const edge=x+i*width/count
    fill(edge-3,y-6,7,567-y,'#100e10');fill(edge+3,y,1.25,553-y,'#95765c')
   }
   fill(x,y-13,width,13,'#0b0d11')
   fill(x,523,width,4,'#101116');fill(x,555,width,3,'#b69871')
  }
  skyline(-344,304,688,6);skyline(1704,304,688,6)
  skyline(677,264,694,6)
  for(const x of [351,1380]){
   for(let i=0;i<4;i++){
    fill(x+79*i,251,76,300,gradient(251,300,['#181212','#74635a','#3d342d','#100c0b']))
    fill(x+79*i,251,2,300,'#f1c68a')
   }
   fill(x-8,277,326,9,'#fff2d7')
   fill(x,553,311,3,'#ffdb95')
  }
  for(const [x,y,width] of [[57,232,339],[589,161,372],[1052,207,310],[1570,132,356]]){
   const halo=c.createLinearGradient(0,y-78,0,y+80)
   halo.addColorStop(0,'#d4deff00');halo.addColorStop(.5,'#f7f6fed0');halo.addColorStop(1,'#d4deff00')
   fill(x,y-78,width,158,halo)
   fill(x,y,width,23,'#fffaf4');fill(x,y+31,width,3,'#fffafa')
   for(let j=1;j<4;j++)fill(x+j*width/4,y,1.7,23,'#534e49')
  }
 })
 map.wrapS=T.RepeatWrapping
 return map
}

