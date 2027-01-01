import test from 'node:test'
import assert from 'node:assert/strict'
import {walkingGuide} from '../app/demos/steering.ts'

test('short lateral taps sidestep and releasing the key stops the turn',()=>{
 const guide=walkingGuide()
 assert.deepEqual(guide.step(.5,-1,0,.06),{yaw:.5,heading:.5})
 const {yaw}=guide.step(.5,-1,0,.1)
 assert(yaw<.5&&yaw>.3)
 assert.deepEqual(guide.step(yaw,0,1,.1),{yaw,heading:yaw})
 assert.equal(guide.step(yaw,1,0,.05).yaw,yaw)
})

test('held A and D look along a straight path without circling or overshooting',()=>{
 for(const hz of [15,60,144])for(const side of [-1,1])for(const forward of [0,1]){
  const guide=walkingGuide(),start=3.1
  const target=start+side*Math.PI/(forward?4:2)
  let yaw=start
  for(let i=0;i<hz*3;i++){
   const pose=guide.step(yaw,side,forward,1/hz)
   assert(Math.abs(pose.heading-start)<1e-10)
   assert((pose.yaw-yaw)*side>=0&&(target-pose.yaw)*side>=0)
   if(i===hz)assert(Math.abs(pose.yaw-target)<.11)
   yaw=pose.yaw
  }
  assert(Math.abs(yaw-target)<.001)
  assert.deepEqual(guide.step(yaw,0,1,.05),{yaw,heading:yaw})
 }
})

test('pressing W during a turn cannot pull the view backwards',()=>{
 const guide=walkingGuide()
 let yaw=0
 for(let i=0;i<8;i++)yaw=guide.step(yaw,1,0,.1).yaw
 assert(yaw>Math.PI/4)
 const diagonal=guide.step(yaw,1,1,.05)
 assert.equal(diagonal.yaw,yaw)
 assert.equal(diagonal.heading+Math.PI/4,yaw)
})

test('manual look, reverse and touch keep control of the view',()=>{
 const guide=walkingGuide()
 for(const [side,forward,free] of [[1,0,true],[.7,.1,true],[-1,-1,false],[0,-1,false]]){
  for(let i=0;i<10;i++)assert.deepEqual(guide.step(.7,side,forward,.1,free),{yaw:.7,heading:.7})
  guide.reset()
 }
 let yaw=0
 for(let i=0;i<6;i++)yaw=guide.step(yaw,1,0,.1).yaw
 guide.override()
 for(let i=0;i<10;i++){
  const manual=guide.step(yaw+.08,1,0,.1)
  assert.equal(manual.yaw,yaw+.08)
  assert(Math.abs(manual.heading-.08)<1e-10)
 }
 guide.reset()
 assert(guide.step(-1,1,0,.1).yaw>-1)
})
