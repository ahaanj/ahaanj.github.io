import * as T from 'three'
import {glow,paint} from './art'
import {pavement as ground} from './landmarks'
import type {Box} from './study'

import {approaches,avenue,direction,junction,lanes,laneCentre,laneWidth,position,signal,stopLine,streetEnds} from './intersection'
const length=176
const depth=78
const near=-10
const roadWidth=10.86
const asphalt='#222733'

function streetMap(random:()=>number){
 const scale=23
 return paint(length*scale,depth*scale,c=>{
  c.scale(scale,scale);c.translate(length/2,depth-near)
  const white='#c9cabf',yellow='#e7ac50'
  function rect(x:number,z:number,w:number,h:number,color:string){
   c.fillStyle=color;c.fillRect(x,z,w,h)
  }
  function light(x:number,z:number,sx:number,sz:number,tint:string){
   c.save();c.translate(x,z);c.scale(sx,sz)
   const g=c.createRadialGradient(0,0,.01,0,0,1)
   g.addColorStop(0,tint);g.addColorStop(1,'#ffffff00')
   c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
  }
  function arrow(x:number,y:number,turn:number){
   c.save();c.translate(x,y)
   c.strokeStyle=white;c.lineWidth=.148;c.beginPath();c.moveTo(1.065,0)
   if(turn){c.lineTo(-.11,0);c.lineTo(-.59,-turn*.4)}
   else c.lineTo(-.71,0)
   c.stroke()
   if(turn){c.translate(-.52,-turn*.326);c.rotate(turn*.85)}
   else c.translate(-.6,0)
   c.fillStyle=white;c.beginPath();c.moveTo(-.49,0);c.lineTo(.14,.284);c.lineTo(.14,-.284);c.fill()
   c.restore()
  }
  rect(-length/2,near-depth,length,depth,'#1a202b')
  rect(-length/2,avenue-roadWidth/2,length,roadWidth,asphalt)
  rect(-roadWidth/2,near-depth,roadWidth,avenue-roadWidth/2-(near-depth),asphalt)
  // Draw every arm in the same kerb-to-kerb coordinate frame. Negative
  // lateral offsets always carry incoming traffic toward the stop line.
  for(const arm of approaches){
   const [dx,dz]=direction[arm],end=streetEnds[arm],run=end+14
   c.save();c.translate(0,avenue);c.transform(-dx,-dz,dz,-dx,0,0)
   for(const s of [-1,1]){
    for(let k=0;k<3;k++)for(const side of [-1,1])
     rect(7.46,s*laneCentre(k)+side*.363,run-7.46,.26,'#080e1d35')
    for(let k=1;k<=2;k++){
     const edge=s*k*laneWidth-.032
     rect(stopLine,edge,6.83,.064,white)
     for(let x=16.25;x<run;x+=2.6)rect(x,edge,1.03,.064,white)
    }
    rect(7.52,s*5.112-.039,run-7.52,.078,white)
    rect(7.52,s*.094-.038,run-7.52,.076,yellow)
    for(let x=8;x<end;x+=9.5)light(x,s*4.73,5.6,6.8,'#ffbd6b57')
    rect(7.52,s*5.344-.072,run-7.52,.144,'#0d121972')
    for(let x=10;x<end;x+=6.4)rect(x,s*5.258-.047,.74,.094,'#0c121c')
   }
   for(let j=0;j<20;j++)rect(5.86,-5.05+j*.518,1.44,.247,white)
   rect(stopLine,-5.15,.157,5.15,white)
   for(const lane of lanes)if(lane.arm===arm){
    arrow(11.84,-lane.offset,lane.turn)
    arrow(28.74,-lane.offset,lane.turn)
   }
   for(let x=15.32;x<end-2;x+=12.88){
    c.strokeStyle='#141b26';c.lineWidth=.05;c.beginPath();c.arc(x,1.96,.187,0,Math.PI*2);c.stroke()
   }
   // The asphalt continues beneath the canopy, away from ambient light.
   const shade=c.createLinearGradient(end-7,0,end+2,0)
   shade.addColorStop(0,'#05091400');shade.addColorStop(1,'#020510f9')
   c.fillStyle=shade;c.fillRect(end-7,-5.5,run-end+7,11)
   for(const side of [-1,1])light(end-1,side*2.4,4,4,'#ffb16169')
   c.restore()
  }
  light(-11,-27.5,10,7,'#415ffc53');light(11,-27.5,12,7,'#ff647643')
  light(0,-33,10,16,'#3278b428')
  for(let i=0;i<25000;i++){
   const x=random()*144-72,z=-random()*61-15
   rect(x,z,.12+random()*.41,.046,random()<.5?'#bbc0cf16':'#03040b23')
  }
 })
}

// A shallow loft gives the windscreens and bonnet their own reflections.
function coachwork(){
 const positions:number[]=[],colors:number[]=[],uv:number[]=[]
 const color=new T.Color()
 type Point=[number,number,number]
 function panel(a:Point,b:Point,c:Point,d:Point,paint:string,body=false){
  color.set(paint)
  for(const p of [a,b,c,c,d,a]){
   positions.push(...p);colors.push(color.r,color.g,color.b);uv.push(body?1:0,0)
  }
 }
 function band(profiles:number[][],glass=false){
  const rings=profiles.map(([x,h,w,b])=>[[x,b,-w],[x,h-.066,-w],[x,h,-w+.091],
   [x,h,w-.091],[x,h-.066,w],[x,b,w]] as Point[])
  for(let j=1;j<rings.length;j++)for(let k=0;k<5;k++){
   const window=glass&&(j!==2||k!==2)
   const tint=window?(j===1?'#17203a':j===3?'#446485':'#132238'):['#6e7181','#dfeaff','#e3e3e3','#fff7d7','#767686'][k]
   panel(rings[j-1][k],rings[j][k],rings[j][k+1],rings[j-1][k+1],tint,!window)
  }
  for(const line of [rings[0],rings[rings.length-1]])panel(line[0],line[1],line[4],line[5],'#848992',true)
 }
 band([[-1.15,.46,.416,.105],[-.91,.535,.48,.11],[.66,.51,.48,.11],[1.15,.387,.421,.11]])
 band([[-.92,.524,.408,.49],[-.53,.785,.378,.49],[.212,.775,.365,.49],[.719,.512,.408,.475]],true)
 for(const s of [-1,1]){
  for(const end of [-1,1]){
   const x=end*1.139,h=end>0?.422:.48
   panel([x,h,s*.249],[x,h,s*.417],[x-end*.15,h+.029,s*.417],[x-end*.15,h+.029,s*.249],end>0?'#fff6d4':'#ff240b')
   const x0=end*.735
   panel([x0-.168,.05,s*.49],[x0+.168,.05,s*.49],[x0+.168,.284,s*.49],[x0-.168,.284,s*.49],'#0f1219')
  }
  panel([-.18,.705,s*.392],[-.11,.707,s*.392],[-.11,.511,s*.446],[-.18,.511,s*.446],'#242933')
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 return geometry
}

// Every approach descends into a covered cutting. Keep geometry and
// vehicle transforms on one grade, including the pools of light.
function grade(x:number,z:number){
 const distance=Math.max(x-streetEnds.east,-x-streetEnds.west,avenue-z-streetEnds.north)
 return -2.47*T.MathUtils.smoothstep(distance,-12,1)
}
function infrastructure(scene:T.Scene,box:Box){
 const lenses=new T.InstancedMesh(new T.BoxGeometry(.18,.122,.206),new T.MeshBasicMaterial(),lanes.length)
 const halos=new T.InstancedMesh(new T.PlaneGeometry(1.35,1.35).rotateX(-Math.PI/2),
  new T.MeshBasicMaterial({map:glow(),blending:T.AdditiveBlending,transparent:true,depthWrite:false,opacity:.83}),lanes.length)
 const matrix=new T.Matrix4()
 for(const arm of approaches){
  const [dx,dz]=direction[arm],end=streetEnds[arm]
  function add(u:number,v:number,y:number,w:number,d:number,h:number,color:string){
   box(-dx*u+dz*v,ground+y,avenue-dz*u-dx*v,dz?d:w,h,dz?w:d,color,false)
  }
  // Recessed portal, canopy beams, ceiling strips and pier caps.
  add(end+10.58,0,1.218,21.7,13.4,.47,'#273039')
  add(end-.299,0,1.22,.199,13.1,.51,'#454f5c')
  add(end-.467,0,1.364,.138,13.21,.081,'#858584')
  add(end-.446,0,1.113,.075,12.47,.102,'#191f28')
  add(end+9.43,0,-.7,18.86,.184,3.64,'#4a4951')
  for(const side of [-1,1]){
   add(end+9.95,side*5.58,-.68,21.06,.398,3.71,'#2d3540')
   add(end-.456,side*2.69,.963,.152,4.78,.086,'#ffbe72')
   for(let j=0;j<5;j++)add(end+2.72*j,side*2.6,.764,.155,4.62,.071,'#ffe0a0')
   for(let j=0;j<12;j++){
    const u=end-j-.46,h=grade(-u*dx,avenue-u*dz)
    add(u,5.454*side,h/2,1.005,.182,.39-h,'#636976')
    add(u,5.454*side,.234,1.01,.224,.064,'#949397')
    add(u,5.354*side,h+.26,.54,.038,.137,j%2?'#ffaa42':'#ece0b5')
   }
   // A service viaduct spans the mouth, with skylights down its centre.
   add(end+4.2,side*6.21,1.67,9.4,.114,.46,'#7c8087')
   for(let i=0;i<6;i++)add(end+1+i*1.35,side*3.12,1.486,1.13,4.95,.115,'#181f2a')
   for(let i=0;i<24;i++)add(end+.55+i*.334,side*3.12,1.58,.155,4.55,.095,i%6===0?'#cda567':'#405064')
   for(const x of [end-.32,end+7.75])add(x,side*5.93,1.81,.13,.129,.113,'#ff6545')
  }
  // One signal per lane on the same mast. Lenses are canted upward
  // just enough to be visible from the balcony.
  add(8.1,-5.74,1.147,.119,.119,2.294,'#5d5f66')
  add(8.1,-3.1,2.303,.103,5.36,.113,'#92928d')
  lanes.forEach((lane,i)=>{
   if(lane.arm!==arm)return
   add(8.1,-lane.offset,2.15,.261,.362,.451,'#110f17')
   matrix.makeTranslation(-dx*8.2-dz*lane.offset,ground+2.33,avenue-dz*8.2+dx*lane.offset)
   lenses.setMatrixAt(i,matrix)
   matrix.elements[13]+=.143;halos.setMatrixAt(i,matrix)
  })
 }
 scene.add(lenses,halos)
 const previous:string[]=[]
 const colors={red:new T.Color('#ff3523'),amber:new T.Color('#ffb82d'),green:new T.Color('#4bffab')}
 return (time:number)=>{
  lanes.forEach((lane,i)=>{
   const phase=signal(lane,time)
   if(previous[i]===phase)return
   previous[i]=phase
   for(const m of [lenses,halos]){
    m.setColorAt(i,colors[phase]);m.instanceColor!.needsUpdate=true
   }
  })
 }
}

// Pavement routes turn into recessed shop entrances at either end.
function footTraffic(parent:T.Group,random:()=>number){
 const walks=[
  [-12,12,-15.82,-13.2,13],
  [-17.5,-7.11,-28.72,-30.42,7],[7.11,17.5,-28.72,-30.42,7],
  [-36,-22.61,-28.72,-31.78,5],[22.61,36,-28.72,-31.78,5],
  [-28.1,-18.78,-15.67,-13.13,3],[18.78,28.1,-15.67,-13.13,3]
 ]
 const coats=['#987a52','#525d64','#29252a','#9b9386','#2c2f48','#854034','#343b48']
 const walkers=walks.flatMap(([a,b,z,door,count])=>Array.from({length:count},(_,i)=>{
  const dir=i%2?-1:1
  const depth=Math.abs(z-door)
  return {a,b,z:z+.19*dir,door,dir,depth,span:b-a+depth*2,
   speed:.56+random()*.24,phase:(i+random()*.6)/count,coat:coats[Math.floor(random()*coats.length)]}
 }))
 const crowd=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshBasicMaterial(),walkers.length*5)
 crowd.instanceMatrix.setUsage(T.DynamicDrawUsage);crowd.frustumCulled=false
 parent.add(crowd)
 walkers.forEach(({coat},i)=>{
  ;['#171924','#22202a','#22202a',coat,i%3?'#221c1b':'#574438'].forEach((hex,j)=>crowd.setColorAt(i*5+j,new T.Color(hex)))
 })
 const matrix=new T.Matrix4()
 let elapsed=0
 return (dt:number)=>{
  elapsed+=dt
  let n=0
  for(const {a,b,z,door,dir,depth,span,speed,phase} of walkers){
   const t=(phase+elapsed*speed/span)%1
   const d=(dir===1?t:1-t)*span
   const x=T.MathUtils.clamp(a+d-depth,a,b)
   const p=T.MathUtils.lerp(door,z,T.MathUtils.smoothstep(Math.min(d,span-d),0,depth))
   const stride=.104*Math.sin(t*span*9.8)
   crowd.setMatrixAt(n++,matrix.makeScale(.217,.013,.137).setPosition(x+.111,ground+.149,p))
   for(const side of [-1,1])crowd.setMatrixAt(n++,matrix.makeScale(.076,.191,.062).setPosition(x+stride*side,ground+.343,p+side*.061))
   crowd.setMatrixAt(n++,matrix.makeScale(.126,.231,.184).setPosition(x,ground+.682,p))
   crowd.setMatrixAt(n++,matrix.makeScale(.103,.116,.102).setPosition(x+dir*.04,ground+.958,p))
  }
  crowd.instanceMatrix.needsUpdate=true
 }
}

export function traffic(scene:T.Scene,box:Box,random:()=>number){
 const district=new T.Group()
 scene.add(district)
 const road=new T.PlaneGeometry(length,depth,length,depth)
 road.rotateX(-Math.PI/2);road.translate(0,ground,near-depth/2)
 const vertices=road.getAttribute('position')
 for(let i=0;i<vertices.count;i++)vertices.setY(i,ground+grade(vertices.getX(i),vertices.getZ(i)))
 const groundPlane=new T.Mesh(road,new T.MeshBasicMaterial({map:streetMap(random)}))
 district.add(groundPlane)
 const paving='#313443'
 // Curb stones, service entrances and regularly spaced pools of sodium light.
 for(const s of [-1,1]){
  for(let i=0;i<40;i++){
   const x=(5.43+(i+.5)*1.62)*s
   box(x,ground+.066,-28.87,1.591,.132,2.21,i%3?paving:'#333645',false)
   box(x,ground+.146,-27.795,1.6,.057,.072,'#958878',false)
   box((.5+i)*1.62*s,ground+.07,-15.29,1.6,.14,3.223,paving,false)
  }
  for(let i=1;i<31;i++){
   box(5.88*s,ground+.062,-29.05-i*1.7,.91,.124,1.68,paving,false)
  }
  for(const z of [-17,-27.65]){
   for(let j=0;j<7;j++){
    const x=(8+j*9.5)*s,f=z<-20?1:-1
    box(x,ground+1.71,z,.088,3.42,.088,'#262735',false)
    box(x,ground+3.41,z+f*.36,.078,.118,.86,'#7a746e',false)
    box(x,ground+3.42,z+f*.87,.172,.128,.39,'#ffe4ae',false)
    box(x,ground+3.405,z+f*.88,.213,.081,.57,'#ffc976',false)
   }
  }
  // Small clusters of signal heads, bollards and grilles divide the pavements.
  for(const z of [-16.35,-28.27]){
   const x=s*7.65,f=z<-20?1:-1

   for(let j=0;j<5;j++)box(x+s*(1.06+j*.68),ground+.375,z,.128,.471,.128,'#191e29',false)
   for(let j=0;j<8;j++){
    const px=(10+j*7.04)*s
    box(px,ground+.157,z-.74*f,1.35,.041,.53,'#1d212d',false)
    box(px-.147,ground+.157,z-.48*f,.894,.061,.066,'#715745',false)
   }
  }
  // Light wells and brass canopies wrap the base of Jacob Tower.
  const roof=-6,height=roof-ground
  box(9.12*s,ground+height/2,-9.92,18.24,height,7.4,'#1c2534',false)
  box(9.12*s,roof+.12,-9.92,18.24,.25,7.61,'#394357',false)
  for(let i=0;i<3;i++){
   const x=s*(10.41+2.98*i)
   box(x,-5.49,-10.97,2.58,.63,3.96,'#171e2b',false)
   box(x,-5.14,-10.97,2.32,.094,3.63,i===1?'#574f45':'#344459',false)
   for(let j=0;j<7;j++)box(x,-5.05,-12.52+j*.51,2.46,.085,.056,'#111926',false)
   box(x,-5.04,-10.97,.07,.115,3.82,'#161e28',false)
   box(x,-5.62,-13.56,2.89,.091,.088,'#af8d69',false)
  }
  for(let i=0;i<18;i++){
   box((i+.5)*s,ground+height/2,-13.65,.098,height,.177,'#4b5260',false)
   if(i%3===1)box((i+.5)*s,ground+height/2,-13.746,.045,height,.02,'#e1b980',false)
  }
  box(6.5*s,ground+2.93,-14.26,12.96,.22,1.49,'#27293b',false)
  box(6.5*s,ground+2.93,-15.02,12.96,.072,.05,'#edc58d',false)
  for(let j=0;j<11;j++){
   const x=s*(6.86+j*1.076)
   box(x,ground+1.01,-29.89,1.018,1.83,.23,j%4===2?'#524755':j%3?'#cca26e':'#638aa8',false)
   box(x,ground+2.18,-29.79,1.08,.133,.72,'#262333',false)
   box(x,ground+2.274,-29.43,1.08,.081,.043,j<5?'#ebbc86':'#a4d7ff',false)
  }
 }
 const lights=infrastructure(scene,box)
 const simulation=junction(random)
 const walk=footTraffic(district,random)
 // In the most congested case, one vehicle every 3.26 units per route.
 const count=lanes.reduce((n,route)=>n+1+Math.ceil((route.finish-route.begin)/3.26),0)
 const material=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true})
 material.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('#include <color_vertex>','#include <color_vertex>\nvColor.xyz=mix(color.xyz,vColor.xyz,uv.x);')
 }
 const fleet=new T.InstancedMesh(coachwork(),material,count)
 const shadow=paint(256,128,c=>{
  const g=c.createRadialGradient(124,64,2,124,64,61)
  g.addColorStop(0,'#05070bfc');g.addColorStop(.66,'#040915bf');g.addColorStop(1,'#06091900')
  c.save();c.translate(-74,16);c.scale(1.6,.75)
  c.fillStyle=g;c.fillRect(0,0,256,128);c.restore()
  for(const y of [50,78])for(const front of [true,false]){
   const x=front?182:72,r=front?71:43
   c.save();c.translate(x,y);c.scale(1,.35)
   const lamp=c.createRadialGradient(0,0,.5,0,0,r)
   lamp.addColorStop(0,front?'#ffebbc':'#fa3318')
   lamp.addColorStop(.26,front?'#ffd78265':'#ff190444')
   lamp.addColorStop(1,front?'#ffe7b500':'#ff240000')
   c.fillStyle=lamp;c.fillRect(-r,-r,r*2,2*r);c.restore()
  }
 })
 const beams=new T.InstancedMesh(new T.PlaneGeometry(5.6,2.8).rotateX(-Math.PI/2),
  new T.MeshBasicMaterial({map:shadow,transparent:true,depthWrite:false}),count)
 for(const m of [fleet,beams]){
  m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage);district.add(m)
 }
 const colors=['#deb351','#566779','#dcdede','#2a3346','#a64339','#919ea8','#ddd7bd','#eda929','#475870','#708897','#4c484b'].map(hex=>new T.Color(hex))
 const scale=new T.Vector3()
 const sizes=Array.from({length:count},()=>.87+random()*.26)
 const matrix=new T.Matrix4(),slope=new T.Matrix4(),pose={x:0,z:0,angle:0}
 const lamps=new T.InstancedMesh(new T.PlaneGeometry(.58,.4).rotateX(-Math.PI/2),
  new T.MeshBasicMaterial({map:glow(),transparent:true,color:'#ff3016',depthWrite:false,blending:T.AdditiveBlending}),count*2)
 lamps.frustumCulled=false;lamps.instanceMatrix.setUsage(T.DynamicDrawUsage)
 district.add(lamps)
 const brakeLight=new T.Matrix4(),offset=new T.Matrix4()
 const street=new T.Box3(new T.Vector3(-length/2,ground-3,near-depth),new T.Vector3(length/2,ground+3,near))
 function update(dt:number,visible:boolean,frustum?:T.Frustum){
  district.visible=visible&&(!frustum||frustum.intersectsBox(street))
  if(!visible)return
  simulation.advance(dt)
  if(!district.visible)return
  walk(dt)
  lights(simulation.clock)
  let i=0,b=0
  for(const {route,cars} of simulation.streams)for(const car of cars){
   position(route,car.s,pose)
   const {x,z,angle}=pose
   const size=sizes[car.id%count]
   const dx=Math.cos(angle),dz=-Math.sin(angle)
   const pitch=Math.atan((grade(x+dx,z+dz)-grade(x-dx,z-dz))*.5)
   matrix.makeRotationY(angle).multiply(slope.makeRotationZ(pitch)).scale(scale.setScalar(size))
   matrix.setPosition(x,ground+grade(x,z)+.053,z)
   fleet.setMatrixAt(i,matrix);beams.setMatrixAt(i,matrix)
   fleet.setColorAt(i,colors[car.id%colors.length])
   if(car.braking){
    for(const side of [-1,1]){
     brakeLight.multiplyMatrices(matrix,offset.makeTranslation(-1.094,.527,side*.337))
     lamps.setMatrixAt(b++,brakeLight)
    }
   }
   i++
  }
  fleet.count=beams.count=i;lamps.count=b
  fleet.instanceColor!.needsUpdate=true
  fleet.instanceMatrix.needsUpdate=beams.instanceMatrix.needsUpdate=lamps.instanceMatrix.needsUpdate=true
 }
 lights(simulation.clock)
 update(0,false)
 return update
}
