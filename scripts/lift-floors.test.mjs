import test from 'node:test'
import assert from 'node:assert/strict'
import {floorAt,floorName,penthouseFloor,travelMs} from '../app/demos/lift-floors.ts'

test('a round trip visits each numbered floor once and goes straight between B1 and 1',()=>{
 const floors=['B1',...Array.from({length:penthouseFloor},(_,i)=>String(i+1))]
 for(const fps of [24,30,60,120]){
  for(const up of [true,false]){
   const shown=[]
   for(let i=-1;i<=Math.ceil(fps*travelMs/1000)+1;i++){
    const label=floorName(floorAt(i*1000/fps,up))
    if(label!==shown.at(-1))shown.push(label)
   }
   assert.deepEqual(shown,up?floors:floors.slice().reverse())
  }
 }
})

test('the elevator eases away from each stop and brakes before arrival',()=>{
 for(const up of [true,false]){
  const at=t=>floorAt(t*travelMs,up)
  const cruising=Math.abs(at(.5)-at(.4))
  assert.ok(Math.abs(at(.1)-at(0))<cruising)
  assert.ok(Math.abs(at(1)-at(.9))<cruising)
  assert.equal(at(-1),at(0))
  assert.equal(at(2),at(1))
  assert.equal(at(1),floorAt(0,!up))
 }
})
