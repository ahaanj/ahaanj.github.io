// All positions are measured from the centre of a right-hand traffic T.
// Incoming lanes use a positive offset to the driver's right. Each has its
// own exit lane, so cars finish a turn without a merge or a lane change.
export const avenue=-22.33,laneWidth=1.68,stopLine=7.94,turnStart=7.52
export const laneCentre=(i:number)=>(i+.5)*laneWidth
export const streetEnds={east:66,west:66,north:43}
const stop=stopLine+1.58,cycle=21.6
type Arm=keyof typeof streetEnds
type Turn=-1|0|1
export const approaches:Arm[]=['west','east','north']
export const direction={west:[1,0],east:[-1,0],north:[0,1]} as const
function lane(arm:Arm,index:number,turn:Turn,start:number,end:number,volume:number){
 const [dx,dz]=direction[arm],offset=laneCentre(index)
 const radius=turnStart-turn*offset
 const arc=turn?radius*Math.PI/2:0
 const exit:Arm=arm==='north'?(turn>0?'west':'east'):turn?'north':arm==='east'?'west':'east'
 const arrive=stop-turnStart,depart=arrive+arc
 const begin=stop-streetEnds[arm]-12
 const finish=turn?depart+streetEnds[exit]-turnStart+12:stop+streetEnds[exit]+12
 return {arm,index,turn,dx,dz,offset,radius,arc,arrive,depart,begin,finish,start,end,volume}
}
export const lanes=[
 // A protected left turn runs before opposing traffic is released.
 lane('west',0,-1,9.6,12.68,3),
 lane('west',1,0,9.6,17.7,7),
 lane('west',2,0,9.6,17.7,6),
 lane('east',0,0,13.96,17.7,4),
 lane('east',1,1,13.96,17.7,3),
 lane('east',2,1,13.96,17.7,4),
 lane('north',0,-1,0,5.74,5),
 lane('north',1,1,0,5.74,5),
 lane('north',2,1,0,5.74,4)
]
type Lane=typeof lanes[number]
export type Pose={x:number,z:number,angle:number}
export function position(route:Lane,s:number,p:Pose){
 const {dx,dz,offset,radius,turn,arrive,depart}=route
 let forward=s-stop,right=offset,angle=0
 if(turn&&s>arrive){
  angle=Math.min(Math.PI/2,(s-arrive)/radius)
  forward=-turnStart+radius*Math.sin(angle)
  right=offset+turn*(radius*(1-Math.cos(angle))+Math.max(0,s-depart))
 }
 p.x=dx*forward-dz*right;p.z=avenue+dz*forward+dx*right
 p.angle=Math.atan2(-dz,dx)-turn*angle
}
export function signal(route:Lane,clock:number){
 return clock<route.start||clock>=route.end+1.15?'red':clock<route.end?'green':'amber'
}

type Vehicle={id:number,s:number,v:number,cruise:number,committed:boolean,braking:boolean}
export function junction(random:()=>number){
 let clock=0,serial=0
 const streams=lanes.map(route=>({route,cars:[] as Vehicle[],next:random()*3}))
 function step(dt:number){
  const previous=clock
  clock=(clock+dt)%cycle
  for(const stream of streams){
   const {route,cars}=stream
   const green=signal(route,clock)==='green'
   stream.next-=dt
   if(stream.next<=0&&(!cars.length||cars[cars.length-1].s>route.begin+5)){
    const cruise=5.6+random()*1.13
    cars.push({id:serial++,s:route.begin,v:cruise,cruise,committed:false,braking:false})
    stream.next=cycle/route.volume*(.92+random()*.19)
   }
   let leader:Vehicle|undefined
   for(const car of cars){
    const brake=5.4
    const gap=leader?leader.s-car.s-3.26:Infinity
    const leadSpeed=leader?.v||0
    // A driver already too close to brake on amber clears the intersection.
    if(!green&&previous<route.end&&clock>=route.end&&car.s<0&&car.v>1&&-car.s<car.v*car.v/(2*brake)+.08)car.committed=true
    const halt=car.s<0&&!green&&!car.committed
    const room=halt?Math.min(-car.s-.006,gap):gap
    const speed=route.turn&&car.s>-3&&car.s<route.depart?Math.min(car.cruise,5.18):car.cruise
    const safe=Math.sqrt(leadSpeed*leadSpeed+2*brake*Math.max(0,gap-car.v*.29))
    const desired=Math.min(speed,safe,halt?Math.sqrt(2*brake*Math.max(0,room)):Infinity)
    const next=Math.min(desired,car.v+dt*3.84)
    car.braking=next<.14||next<car.v-.035
    car.v=next;car.s+=Math.max(0,Math.min(room,dt*next))
    leader=car
   }
   // Both ends are under the tunnel roofs, well beyond the last sight line.
   if(cars.length&&cars[0].s>=route.finish)cars.shift()
  }
 }
 function advance(delta:number){
  const steps=Math.ceil(delta*30)
  for(let i=0;i<steps;i++)step(delta/steps)
 }
 // Warm up the flow before the viewer arrives at the rail.
 advance(2*cycle+17.8)
 return {streams,advance,get clock(){return clock}}
}
