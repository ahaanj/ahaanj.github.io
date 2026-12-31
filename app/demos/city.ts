import * as T from 'three'
import {billionairesRow,marquee,masonry,pavement,type Block} from './landmarks'
import {facades} from './facades'
import {avenue,streetEnds} from './intersection'

// The skyline, rooftops and landmark structures share one draw call.
export function skyline(scene:T.Scene,random:()=>number){
 const blocks:{x:number,y:number,z:number,w:number,h:number,depth:number,style:number,left:number,right:number,roll:number,hip:number}[]=[]
 const block:Block=(x,y,z,w,h,depth,style,left=0,right=0,roll=0,hip=0)=>{
  blocks.push({x,y,z,w,h,depth,style,left,right,roll,hip})
 }
 const roof=8,beacon=9,trim=10,strip=11,vent=12,cool=13
 function tower(x:number,z:number,top:number,width:number,depth:number,style:number,tiers=1,hero=false){
  let y=pavement
  const near=Math.hypot(x,z+15)<65
  for(let i=0;i<tiers;i++){
   const w=width*(hero?[1,.84,.62,.37,.246,.149][i]:1-i*.21)
   const h=i===0?top-y:hero?[0,3.62,1.7,1.18,4.11,2.12][i]:.78+random()*2.5
   const d=depth*w/width
   block(x,y+h/2,z,w,h,d,hero?2+i:style)
   if(near||hero){
    block(x,y+h-.23,z,w+.05,.23,d+.05,trim)
    const band=hero||style>.77?strip:style<.22?cool:roof
    block(x,y+h-.115,z,w+.072,.083,d+.072,band)
    if(i===0){
     for(let j=1;j<5;j++){
      const level=pavement+j*9.6
      if(level<y+h-1)block(x,level,z,w+.088,.18,d+.088,trim)
     }
     // Vertical piers and a recessed crown on the nearest masonry towers.
     if(style>.47||hero){
      const n=hero?11:7
      for(let j=0;j<=n;j++){
       const px=x+(j/n-.5)*(w-.21)
       block(px,y+h*.5,z,.122,h,d+.16,trim)
       if(hero||j===0||j===n)block(px,y+h-.9,z,.055,1.81,d+.19,strip)
      }
     }
    }
   }
   y+=h
   block(x,y+.065,z,w+.14,.13,d+.14,roof)
   y+=.13
   if(near&&!hero&&i===tiers-1){
    for(const sign of [-1,1]){
     block(x,y+.16,z+sign*(d*.5-.06),w,.32,.12,trim)
     block(x+sign*(w*.5-.06),y+.16,z,.12,.32,d,trim)
    }
    if(z===-34){
     // On the lower terraces the view is from above. Skylights and
     // duct runs break up the roofline on the way down to the street.
     for(const s of [-1,1]){
      block(x,y+.17,z+3.5*s,w-.82,.134,.153,trim)
      for(let j=0;j<16;j++)block(x-5.5+j*.735,y+.09,z+3.5*s,.063,.18,.352,roof)
      block(x+s*5.72,y+.175,z,.14,.133,6.86,trim)
      for(let j=0;j<3;j++)block(x+(j-1)*5.55,y+.21,z+3.5*s,.15,.099,.143,strip)
     }
     for(let j=0;j<3;j++){
      block(x-3.93,y+.45,z+1.96*(j-1),2.1,.91,1.49,vent)
      block(x-3.93,y+.92,z+1.96*(j-1),2.22,.091,1.58,roof)
      for(let l=-4;l<=4;l++)block(x-3.93+l*.208,y+1,z+1.96*(j-1),.151,.086,1.36,trim)
     }
     block(x-2.47,y+.25,z,.46,.49,5.52,vent)
     block(x+1.58,y+.28,z+2.45,7.7,.53,.68,vent)
     for(let i=0;i<9;i++)block(x-1.75+i*.82,y+.315,z+2.45,.083,.58,.74,trim)
     if(x>0){
      for(let j=0;j<2;j++){
       const ox=x+.025+3.2*j
       block(ox,y+.458,z-.58,2.76,.912,4.15,trim)
       block(ox,y+.926,z-.58,2.42,.043,3.87,14)
       for(let k=-3;k<=3;k++)block(ox,y+1,z-.58+k*.525,2.58,.12,.078,roof)
       block(ox,y+1,z-.58,.102,.131,3.96,roof)
      }
     }else{
      block(x+1.62,y+.51,z-.52,6.29,1.02,4.41,vent)
      block(x+1.62,y+1.08,z-.52,6.44,.136,4.56,roof)
      for(let j=0;j<3;j++)block(x-.25+j*1.8,y+1.22,z-.52,1.45,.17,3.3,trim)
     }
    }else for(let j=0;j<3;j++){
     const px=x+w*(j-1)*.21,pz=z+(random()-.5)*d*.54-(z===marquee.towerZ?1.24:0)
     const h=.38+random()*.73
     block(px,y+h*.5,pz,w*.16,h,d*.19,vent)
     block(px,y+h,pz,w*.17,.08,d*.21,roof)
     block(px,y+h+.06,pz,w*.12,.055,d*.13,trim)
    }
   }
  }
  if(!near&&!hero&&Math.abs(z)<145){
   const px=x+width*.08,w=width*(.12+random()*.19)
   const h=.44+random()*1.81
   block(px,y+h/2,z,w,h,depth*.32,vent)
   block(px,y+h,z,w+.28,.116,depth*.32+.31,roof)
   block(x-width*.24,y+.33,z-depth*.16,width*.13,.68,depth*.18,trim)
   if(random()<.48)block(x,y-.15,z,width*(1-(tiers-1)*.21)+.18,.08,depth*(1-(tiers-1)*.21)+.18,strip)
  }
  if(z===marquee.towerZ){
   // Occupied terraces behind the display parapets, with perimeter
   // lighting, a stepped skylight and horizontal sun shades.
   const sx=x+Math.sign(x)*2.01,sz=z+2.26
   block(sx,y+.85,sz,6.42,1.69,2.78,.06)
   block(sx,y+1.75,sz,6.9,.18,3.31,trim)
   block(sx,y+1.634,sz,6.77,.061,3.18,strip)
   for(let j=-4;j<=4;j++)block(sx+j*.773,y+.85,sz,.066,1.72,2.9,roof)
   for(let k=-1;k<=1;k++)block(sx,y+1.88,sz+k*.662,5.71,.07,.56,14)
   for(const s of [-1,1]){
    block(x+s*(width/2-.31),y+.19,z,.052,.05,depth-.56,strip)
    block(x,y+.19,z+s*(depth/2-.28),width-.57,.05,.052,strip)
   }
  }
  if(z!==-34&&(hero||random()<.26)){
   const h=hero?6.56:.78+random()*2.6
   block(x,y+h*.18,z,.24,h*.36,.24,trim)
   block(x,y+h*.5,z,hero?.12:.059,h,hero?.12:.059,hero?strip:roof)
   block(x,y+h,z,.14,.17,.14,beacon)
  }
 }
 // A low, terraced foreground below the sightlines to the upper city.
 // Continue the block over the north subway cutting. The service roof
 // meets the skylights on the tunnel and steps back toward the avenue.
 const end=avenue-streetEnds.north
 const base=pavement+1.46
 block(0,(base-35)/2,end-13.6,12.5,-35-base,10.9,.59)
 block(0,-34.84,end-13.6,12.69,.32,11.07,trim)
 block(0,-34.63,end-13.6,12.77,.1,11.11,strip)
 block(0,-34.52,end-13.6,12.79,.12,11.14,roof)
 block(0,-33.89,end-14,10.96,1.38,8.7,.22)
 block(0,-33.1,end-14,11.37,.21,9.1,roof)
 for(const s of [-1,1]){
  for(let j=0;j<6;j++){
   block(s*(.74+j*.92),-45.3,end-8.07,.13,20.6,.18,trim)
   block(s*(.74+j*.92),-36.31,end-7.96,.065,2.1,.045,strip)
  }
  block(s*4.05,-32.65,end-14,1.49,.74,6.38,vent)
  block(s*4.05,-32.25,end-14,1.62,.12,6.57,trim)
 }
 block(0,-32.57,end-14,5.05,.93,7.23,trim)
 block(0,-32.07,end-14,4.8,.09,7.03,14)
 for(let i=-4;i<=4;i++)block(0,-32,end-14+i*.881,5.15,.13,.092,trim)
 block(0,-32,end-14,.12,.14,7.21,trim)

 // The marquees are fixed to the front walls one block past the junction.
 const {x:offset,y:level,towerZ,towerWidth,depth}=marquee
 for(const side of [-1,1]){
  tower(side*offset,towerZ,level+marquee.height/2+.86,towerWidth,depth,side>0?.67:.12)
  tower(side*12.5,-34,-25.56,12.43,8,.65)
  tower(side*12.5,-41.48,-27,12.36,6.96,.39)
  tower(side*10.35,-52.72,side>0?-24.1:-25.3,7.91,15.3,side>0?.22:.87,2)
  tower(side*10.75,-67.13,side>0?-24.8:-17.5,8.4,12.6,side>0?.93:.38,3)
  tower(side*22.83,-47.36,-27.4,12.39,6.8,.41)
  tower(side*24.4,-36.74,-26.74,10.69,13.14,side>0?.07:.53,2)
  tower(side*35.68,-48.35,side>0?-15.2:-14.3,8.8,10.1,side>0?.82:.15,2)
  tower(side*35.24,-35.7,side>0?-18:-13.72,10.1,11.52,.27,3)
  tower(side*46,-35.4,-19.35,9.52,9.7,.67,2)
  tower(side*25,-8,side<0?-6.52:-13.9,12,12.6,.62,3)
  tower(side*38,-7.2,side>0?-6:-20,13.15,13.5,.11)
  tower(side*53,-8,side>0?-15.6:-2,12,11,.79,2)
  tower(side*82,-22.3,side>0?-8.25:-19.8,10.3,12.4,.53,3)
 }
 // The Empire State spire and a much smaller cluster on the horizon
 // leave an open line down the avenue between the two sets of signs.
 tower(-8.8,-91,-3.8,9.68,9.63,.93,6,true)
 for(const side of [-1,1])tower(-8.8+side*5.69,-91,-15,2.47,8.5,.67,2)
 billionairesRow(block)
 masonry(block)
 // Reserve the ground plots of the individual landmarks, including wings.
 const plots=blocks.filter(b=>b.h>10)
 function occupied(x:number,z:number,w:number,d:number){
  return plots.some(b=>Math.abs(b.x-x)<(b.w+w)*.5+.5&&Math.abs(b.z-z)<(b.depth+d)*.5+.5)
 }
 // A street grid with long, uninterrupted views between the blocks.
 // Short brick buildings dominate, with occasional clusters of taller offices.
 for(let k=-5;k<=11;k++)for(let j=-18;j<=18;j++){
  const x=j*9.3+(random()-.5)*1.35,z=-62.2-k*11.6+(random()-.5)*1.55
  const r=Math.hypot(x,z+14)
  if(r>189||z>-58&&Math.abs(x)<30||z>-76&&Math.abs(x)<10)continue
  if(Math.abs(z+22)<9&&Math.abs(x)<76)continue
  const w=3.6+random()*4.43,d=5.1+random()*4.8
  if(occupied(x,z,w,d))continue
  const cluster=Math.sin(x*.136+z*.19)*.5+.5
  const top=-40+random()*15+cluster*7+random()**3*(r>76?18:10)
  const underOne57=z>-109&&x>0&&Math.abs(x/(14+z)+.464)<.107
  tower(x,z,Math.min(top,underOne57?-21:r>74?-7:-15),w,d,random(),1+Math.floor(random()**2*2.75))
 }
 // Clusters extend around the sides of the terrace. Sparse, smaller
 // footprints recede into haze and break up the horizon between spires.
 for(let i=0;i<15;i++){
  const distance=182+i*14,n=Math.floor(distance*.51)
  for(let j=0;j<n;j++){
   const a=(j+random()*.34)/n*4.46-2.23
   const radius=distance+random()*3
   const x=Math.sin(a)*radius,z=-14-Math.cos(a)*radius
   const downtown=Math.exp(-(((a-.063)*14)**2))
   const rise=10*Math.cos(a*9+i*.4)**4+10*random()**4
   const top=-46+random()*14+rise+downtown*random()*15
   const w=2.18+random()*5.47
   block(x,(pavement+top)/2,z,w,top-pavement,6+random()*5,random())
   if(top>-19)block(x,top+1.4,z,w*.73,2.8,w*.72,random())
  }
 }
 // A distant, tapering glass pinnacle beyond the stepped stone cluster.
 block(14.7,-26,-227,11.7,64,10,16,2.26,2.26,0,1.4)
 block(14.7,6.16,-227,7.2,.32,7.2,13)
 block(14.7,10.9,-227,.274,9.6,.274,18)
 block(14.7,15.74,-227,.28,.31,.28,beacon)
 // Continuous ground beneath the outer blocks. It sits below the
 // sloped road and underpasses to leave their traffic unobstructed.
 block(0,pavement-3.2,-113,490,1,428,22)
 // The gallery looks the other way. Build its streets with an independent
 // sequence so changing this elevation never moves balcony towers or traffic.
 let seed=118
 random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 block(0,pavement-3.2,154,490,1,105,22)
 tower(-28,87,-5.1,7.4,7,.9,6,true)
 tower(14,102,7.3,4.4,5.2,.68,3)
 tower(-55,104,4.7,4.8,5,.82,2)
 for(let row=0;row<20;row++){
  const z=40+row*12
  for(let col=-Math.min(19,4+row);col<=Math.min(19,4+row);col++){
   const x=-9+col*9+(random()-.5)*2
   if(Math.abs(x+28)<8&&Math.abs(z-87)<10||
      (Math.abs(x-14)<7||Math.abs(x+55)<7)&&Math.abs(z-103)<10)continue
   const top=row<2?-17+random()*13:row<11?-15+random()**1.8*19:-30+random()*29
   const w=3.3+4.6*random(),d=4+5*random()
   if(row<10)tower(x,z,top,w,d,random(),random()<.62?1:2)
   else block(x,(pavement+top)/2,z,w,top-pavement,d,random())
  }
 }
 const material=facades()
 const geometry=new T.BoxGeometry()
 const profiles=new Float32Array(blocks.length*4)
 const mesh=new T.InstancedMesh(geometry,material,blocks.length)
 const matrix=new T.Matrix4(),size=new T.Vector3()
 blocks.forEach(({x,y,z,w,h,depth,style,left,right,roll,hip},i)=>{
  profiles.set([style,left,right,hip],4*i)
  mesh.setMatrixAt(i,matrix.makeRotationZ(roll).scale(size.set(w,h,depth)).setPosition(x,y,z))
 })
 geometry.setAttribute('profile',new T.InstancedBufferAttribute(profiles,4))
 scene.add(mesh)
 return (time:number)=>{material.uniforms.time.value=time}
}
