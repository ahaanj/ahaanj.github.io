import test from 'node:test'
import assert from 'node:assert/strict'
import {contact,liftPose,parkedLid,waterline} from '../app/demos/hydraulics.ts'
import {rippleField} from '../app/demos/ripples.ts'

const basin={halfWidth:5.36,front:4.18,back:-5.86}
const cases=[{x:.93,y:1.83,z:2.26},{x:1.23,y:1.23,z:1.23}]

test('each marked lid travels underwater, clears the pool and returns to the same seat',()=>{
 for(const size of cases){
  const parked=liftPose(0,false,size),up=liftPose(1,true,size)
  assert.equal(parked.roof,parkedLid)
  assert.ok(parked.roof<-.09)
  assert.ok(Math.abs(up.base)<1e-9)
  for(const pose of [parked,up]){
   assert.equal(waterline(0,0,pose).speed,0)
   assert.equal(contact(pose,pose).energy,0)
  }
  const rising=liftPose(.38,true,size),falling=liftPose(.38,false,size)
  assert.equal(rising.roof,falling.roof)
  assert.ok(contact(parked,rising).pour>.5)
  assert.equal(contact(up,falling).pour,0)
  const wall=waterline(0,0,falling)
  assert.ok(wall.halfX<up.halfX&&wall.halfZ<up.halfZ&&wall.speed>0)
 }
})

test('a slow frame cannot miss the foot, rails or lid passing through water',()=>{
 for(const size of cases){
  for(const rising of [true,false]){
   const pose=t=>liftPose(rising?t:1-t,rising,size)
   const coarse=contact(pose(0),pose(1))
   let energy=0,push=0,nearSurface=0
   for(let i=1;i<=300;i++){
    const state=pose(i/300)
    const impact=contact(pose((i-1)/300),state)
    energy+=impact.energy
    push+=impact.push
    if(Math.abs(state.roof)<.08)nearSurface+=impact.energy
   }
   assert.ok(nearSurface>.7)
   assert.ok(Math.abs(energy-coarse.energy)<1e-8)
   assert.ok(Math.abs(push-coarse.push)<1e-8)
  }
 }
})

test('after contact, waves reach a neighbouring bay and decay independently of the display',()=>{
 const field=rippleField(basin)
 const start=field.data.slice()
 const center=Math.floor(field.width*field.height/2)
 const far=4*(center+42)
 field.disturb(0,-.84,.05,.85,.17)
 field.advance(.1)
 assert.equal(field.data[far],128)
 assert.ok(field.data[center*4+3]>0)
 field.advance(.8)
 assert.notEqual(field.data[far],128)
 field.advance(4.1)
 assert.deepEqual(field.data,start)
 assert.equal(field.advance(.04),false)
})

test('overlapping waves are stable across refresh rates and reset cleanly for reduced motion',()=>{
 function sample(fps){
  const field=rippleField(basin)
  for(const x of [-1.6,1.6])field.disturb(x,1.1,.035,1,.22)
  for(let i=0;i<fps;i++)field.advance(1/fps)
  return field
 }
 const slow=sample(24),fast=sample(120)
 assert.deepEqual(slow.data,fast.data)
 assert.ok(slow.reset())
 assert.deepEqual(slow.data,rippleField(basin).data)
})
