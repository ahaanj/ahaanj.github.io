import test from 'node:test'
import assert from 'node:assert/strict'
import {initial,settle,strike,tick,report,ball,restore,onEight,planShot,validSpot} from '../app/demos/billiards.ts'
import {distance,pathTo,walk,obstacles} from '../app/demos/lounge-layout.ts'

function drive(state,angle,power,batch=1,called=-1){
 const balls=strike(state,angle,power),log=report(called)
 for(let frame=0;frame<3000;frame++){
  for(let i=0;i<batch;i++)if(!tick(balls,log))return settle(state,balls,log)
 }
 assert.fail('Shot never settled')
}
test('The opening, bank and combination challenges are solvable across frame rates',()=>{
 for(let stage=0;stage<3;stage++){
  const s=initial('solo',1,stage),[a,b]=s.balls
  const aim=Math.atan2(b.y-a.y,b.x-a.x),win=drive(s,aim,55)
  assert.equal(win.winner,0)
  assert.deepEqual(drive(s,aim,55,6),win)
  assert.equal(drive(s,aim,1).winner,1)
 }
})
test('Bank challenge needs the object ball to reach a cushion',()=>{
 const s=initial('solo',1,1)
 assert.equal(settle(s,s.balls.slice(0,1),{...report(),pots:[2],rail:true}).winner,1)
})
test('The final challenge can be cleared within the shot allowance',()=>{
 let s=initial('solo',1,3)
 while(s.winner===-1){
  const p=planShot(s,()=>.5)
  s=drive(s,p.angle,p.power)
 }
 assert.equal(s.winner,0)
})
test('A straight break at the default power opens the rack legally',()=>{
 const next=drive(initial('local'),0,92)
 assert.equal(next.hand,false)
 assert.equal(next.solid,-1)
 assert.equal(next.breaking,false)
})
test('A complete rack follows the same saved turns after each reload',()=>{
 for(const mode of ['cpu','local']){
  let s=initial(mode,2)
  for(let n=0;n<80&&s.winner<0;n++){
   const plan=planShot(s,()=>.5),prior=JSON.stringify(s)
   const next=drive(s,plan.angle,plan.power,4,plan.called)
   assert.deepEqual(restore(prior,mode),s)
   assert.deepEqual(restore(JSON.stringify(next),mode),next)
   s=next
  }
  assert.ok(s.winner>=0);assert.match(s.message,/Called pocket/)
 }
})
test('Restoring a moving, malformed or incompatible rack is rejected',()=>{
 const s=initial('local')
 assert.equal(restore('{','local'),null)
 assert.equal(restore(JSON.stringify(s),'solo'),null)
 s.balls=strike(s,0,100)
 assert.equal(restore(JSON.stringify(s),'local'),null)
})
function outcome(s,first,pots=[],options={}){
 return settle(s,s.balls.filter(b=>!pots.includes(b.id)),{...report(),first,pots,...options})
}
test('Break, re-spot, open table and assignments',()=>{
 const start=initial('local')
 const short=outcome(start,1,[],{rail:true,rails:[1,2]})
 assert.ok(short.hand);assert.equal(short.turn,1)
 const open=outcome(start,1,[8,4])
 assert.equal(open.solid,-1);assert.ok(open.balls.some(b=>b.id===8))
 const assigned=outcome(open,10,[11])
 assert.equal(assigned.solid,1);assert.equal(assigned.turn,0)
 assert.equal(outcome(assigned,10,[],{rail:true}).turn,1)
 assert.ok(outcome(assigned,10).hand)
 assert.ok(outcome(assigned,3,[2]).hand)
 const scratch=outcome(assigned,10,[0,10])
 assert.ok(scratch.hand);assert.equal(scratch.turn,1)
 const cue=scratch.balls.find(b=>!b.id)
 assert.ok(validSpot(scratch.balls,cue.x,cue.y))
 assert.equal(validSpot(scratch.balls,0,0),false)
})
test('8-ball requires a legal first contact, a clean stroke and the called pocket',()=>{
 const s={...initial('cpu'),breaking:false,solid:0}
 assert.equal(outcome(s,8,[8],{eight:3,called:3}).winner,1)
 s.balls=[ball(0,210,200),ball(8,770,190),ball(13,490,225)]
 assert.ok(onEight(s))
 assert.equal(outcome(s,8,[8],{eight:3,called:3}).winner,0)
 assert.equal(outcome(s,8,[8],{eight:1,called:3}).winner,1)
 assert.equal(outcome(s,8,[0,8],{eight:3,called:3}).winner,1)
 assert.equal(outcome(s,13,[8],{eight:3,called:3}).winner,1)
})
test('Every lounge destination has a clear guided path around furniture',()=>{
 const destinations=[[0,4.78],[0,2.42],[-4.94,-3.57],[-3.2,-3.57],[3.4,-3.837],[4.53,-3.837],[5.66,-3.837],
  [0,-5.98],[-2.19,-5.45],[2.3,-6.48],[0,-8.69],[5.63,0]].map(([x,z])=>({x,z}))
 for(const from of destinations)for(const to of destinations){
  const path=pathTo(from,to)
  assert.ok(path.length)
  for(let i=1;i<path.length;i++){
   const p={...path[i-1]},end=path[i]
   walk(p,end.x-p.x,end.z-p.z)
   assert.ok(distance(p,end)<1e-5)
  }
 }
 const visitor={x:0,z:4.69}
 walk(visitor,0,-12);assert.ok(visitor.z>=obstacles[0][3])
 walk(visitor,3,0);walk(visitor,0,-15);assert.ok(visitor.z>=-5.12)
})
test('Walk around either end of the sectional without crossing seats, lamps or glass',()=>{
 for(const side of [-1,1]){
  const visitor={x:0,z:-1.3}
  walk(visitor,0,-5);assert.ok(visitor.z>=-4.28)
  walk(visitor,side*2.24,0);walk(visitor,0,-6)
  assert.ok(visitor.z>=-7.1&&visitor.z< -6.95)
  walk(visitor,-side*.7,0);walk(visitor,0,-6);assert.ok(visitor.z< -8.9&&visitor.z>=-9.04)
 }
 const car={x:4,z:0}
 walk(car,6,0);assert.ok(car.x<=5.88)
})
