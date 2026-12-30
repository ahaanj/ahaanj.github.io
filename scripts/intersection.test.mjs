// Run with node --test scripts/intersection.test.mjs (Node 24).
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {avenue,junction,lanes,position,streetEnds} from '../app/demos/intersection.ts'

function covered(p){
 return p.x>streetEnds.east+6||-p.x>streetEnds.west+6||avenue-p.z>streetEnds.north+6
}

test('routes start and finish under cover and are tangent at each turn',()=>{
 for(const route of lanes){
  const a={},b={}
  for(const s of [route.begin,route.finish]){
   position(route,s,a)
   assert.ok(covered(a))
  }
  for(const s of [route.arrive,route.depart]){
   position(route,s-.001,a);position(route,s+.001,b)
   assert.ok(Math.hypot(a.x-b.x,a.z-b.z)<.00201)
   assert.ok(Math.abs(a.angle-b.angle)<.001)
  }
 }
})

// Separate the two oriented rectangles on either car's local axes.
// Allow for the largest body in the fleet, including mirrors.
function separate(a,b){
 for(const angle of [a.angle,a.angle+Math.PI/2,b.angle,b.angle+Math.PI/2]){
  const width=car=>1.30*Math.abs(Math.cos(angle-car.angle))+.555*Math.abs(Math.sin(angle-car.angle))
  const delta=(b.x-a.x)*Math.cos(angle)-(b.z-a.z)*Math.sin(angle)
  if(Math.abs(delta)>width(a)+width(b))return true
 }
 return false
}

test('queued vehicles stop, restart and clear all nine lanes without collisions',()=>{
 for(let seed=1;seed<=5;seed++){
  let n=seed
  const model=junction(()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296))
  const waiting=new Set(),cleared=new Set()
  for(let i=0;i<90*30;i++){
   model.advance(1/30)
   const crossing=[]
   for(const {cars,route} of model.streams){
    for(const car of cars){
     if(car.s<0&&car.v<.15)waiting.add(car.id)
     if(car.s>route.depart&&waiting.has(car.id))cleared.add(route)
     if(car.s<-6||car.s>23)continue
     const pose={}
     position(route,car.s,pose)
     for(const other of crossing){
      if(Math.hypot(pose.x-other.x,pose.z-other.z)<2.89)
       assert.ok(separate(pose,other),'Overlapping traffic at '+model.clock)
     }
     crossing.push(pose)
    }
   }
  }
  assert.equal(cleared.size,lanes.length)
 }
})
