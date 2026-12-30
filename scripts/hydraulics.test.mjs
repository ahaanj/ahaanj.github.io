import test from 'node:test'
import assert from 'node:assert/strict'
import {cycle,restHeight,swapDuration} from '../app/demos/hydraulics.ts'

const frames=Math.round(120*swapDuration)
const states=Array.from({length:frames+1},(_,i)=>cycle(i/frames))
test('a swap starts and finishes at the same fully submerged rest position',()=>{
 for(const state of [states[0],states.at(-1)]){
  assert.ok(Math.abs(state.deck-restHeight)<1e-8)
  assert.ok(Math.abs(state.level)<1e-8)
  assert.ok(state.inlet+state.run+state.surge<1e-8)
 }
 assert.deepEqual([...new Set(states.map(s=>s.step))],[1,2,3,4,0])
})

test('both platforms travel through the waterline before the layout changes',()=>{
 const handoff=states.findIndex(s=>s.step===3)
 for(const state of states.slice(handoff-4,handoff+5)){
  // Include the tallest brass rim. Even a vertical ray at the shortest
  // path needs to be beyond the pool shader's extinction distance.
  assert.ok(state.level-state.deck-.122>1.37)
 }
 for(const stage of [2,3]){
  const passes=states.filter(s=>s.step===stage)
  const depth=passes.map(s=>s.level-s.deck-.122)
  assert.ok(Math.min(...depth)<-.4)
  assert.ok(depth.filter(x=>Math.abs(x)<.21).length>45)
 }
})

test('no jumps in the deck, free surface, or water pressure at a phase boundary',()=>{
 for(let i=1;i<states.length;i++){
  const a=states[i-1],b=states[i]
  for(const k of ['deck','level','receiver','inlet','run','film','surge']){
   const limit=['inlet','run','film','surge'].includes(k)?.08:.022
   assert.ok(Math.abs(a[k]-b[k])<limit,k+' at '+i)
  }
  assert.ok(b.receiver>=b.level)
  assert.ok(b.run>=0&&b.run<=1&&b.inlet>=0&&b.inlet<=1)
 }
})
