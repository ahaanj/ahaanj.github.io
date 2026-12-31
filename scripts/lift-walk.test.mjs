import assert from 'node:assert/strict'
import test from 'node:test'
import {PerspectiveCamera,Vector3} from 'three'
import {liftWalk,landings,depth} from '../app/demos/lift-walk.ts'

function camera(level,boarding,aspect){
 const cam=new PerspectiveCamera(70,aspect)
 if(level==='penthouse')cam.position.set(0,3.36,4.92)
 else cam.position.set(0,1.66,boarding?3.52:4.69)
 cam.rotation.set(level==='lounge'&&!boarding?-.136:-.05,level==='penthouse'||boarding?Math.PI:0,0,'YXZ')
 return cam
}

for(const level of ['penthouse','lounge'])test(level+' walk crosses the open sill, with no camera jump or manual input',()=>{
 for(const boarding of [true,false]){
  const cam=camera(level,boarding,1.6),original=cam.clone()
  const {z,scale}=landings[level]
  let previous,crossed=false
  const path=liftWalk(cam,level,boarding,(shot,doors,clock,seconds)=>{
   const p=shot.position
   if(previous)assert.ok(previous.distanceTo(p)/scale<.08)
   if(Math.abs(p.z-z)/scale<.16){
    crossed=true
    assert.equal(doors,1)
    assert.ok(Math.abs(p.x)<.2*scale)
   }
   if(level==='penthouse'&&p.z>9.6&&p.z<10.85&&Math.abs(p.x)<1)assert.equal(clock,1)
   if(seconds===0||seconds===path.duration){
    assert.equal(doors,0)
    if(boarding===(seconds===0)){
     if(level==='penthouse')assert.equal(clock,0)
     assert.ok(p.distanceTo(cam.position)<1e-6)
     assert.ok(shot.quaternion.angleTo(cam.quaternion)<1e-6)
    }
   }
   previous=p.clone()
  })
  for(let i=0;i<path.duration*60;i++)path.draw(i/60)
  path.draw(path.duration)
  assert.ok(crossed)
  assert.deepEqual(cam.position,original.position)
  assert.ok(cam.quaternion.equals(original.quaternion))
 }
})

test('opposite doors match in frame at the scene change in both directions',()=>{
 for(const aspect of [390/844,1280/780])for(const up of [true,false]){
  const frames=[]
  for(const boarding of [true,false]){
   const level=boarding===up?'lounge':'penthouse'
   const {z,scale}=landings[level]
   const path=liftWalk(camera(level,boarding,aspect),level,boarding,shot=>{
    shot.updateMatrixWorld()
    for(const sign of [-1,1]){
     const corner=new Vector3(sign*(boarding?-1:1)*scale,3*scale,z+(boarding?depth:0)*scale)
     const p=corner.project(shot)
     frames.push([p.x,p.y])
    }
   })
   path.draw(boarding?path.duration:0)
  }
  for(let i=0;i<2;i++)for(let j=0;j<2;j++)assert.ok(Math.abs(frames[i][j]-frames[i+2][j])<1e-6)
 }
})

test('a side aisle approach stays on dry land and returns to the saved spot',()=>{
 for(const x of [-7,7])for(const boarding of [true,false]){
  const cam=camera('penthouse',boarding,1.6)
  cam.position.set(x,3.78,-3.1)
  const path=liftWalk(cam,'penthouse',boarding,shot=>{
   const p=shot.position
   assert.ok(Math.abs(p.x)>5.36||p.z>4.18)
  })
  for(let i=0;i<path.duration*60;i++)path.draw(i/60)
 }
})
