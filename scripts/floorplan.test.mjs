import test from 'node:test'
import assert from 'node:assert/strict'
import {advance,basin,carBay,consoleLayout,doorwayZ,floorHeight,insideStart,railView} from '../app/demos/floorplan.ts'

const near=(a,b)=>assert(Math.abs(a-b)<.00001,`expected ${a} to be near ${b}`)
function moveTo(p,x,z){
 advance(p,x-p.x,z-p.z)
 near(p.x,x)
 near(p.z,z)
}

test('long frames cannot carry a walker through any edge of the water',()=>{
 const front={x:0,z:insideStart},back={x:0,z:railView}
 advance(front,0,-60)
 advance(back,0,60)
 assert(front.z>basin.front&&front.z<basin.front+1)
 assert(back.z<basin.back&&back.z>basin.back-1)
 for(const side of [-1,1]){
  const p={x:7*side,z:0}
  advance(p,-side*60,0)
  assert(p.x*side>basin.halfWidth&&p.x*side<basin.halfWidth+1)
 }
})

test('both aisles connect the entrance, rear landing and balcony in one circuit',()=>{
 for(const side of [-1,1]){
  const p={x:0,z:insideStart}
  moveTo(p,7*side,insideStart)
  moveTo(p,7*side,-7)
  moveTo(p,0,-7)
  moveTo(p,0,railView)
  moveTo(p,0,-7)
  moveTo(p,-7*side,-7)
  moveTo(p,-7*side,insideStart)
  moveTo(p,0,insideStart)
 }
})

test('diagonal input slides along the rim and clears its corners',()=>{
 const p={x:0,z:insideStart}
 advance(p,0,-12)
 const edge=p.z
 advance(p,5,-5)
 near(p.x,5)
 near(p.z,edge)
 advance(p,2,-2)
 near(p.x,7)
 assert(p.z<edge)
 const aisle={...p}
 advance(p,-2,-4)
 assert(p.x<aisle.x&&p.x>basin.halfWidth)
 near(p.z,aisle.z-4)
 near(floorHeight(p),.424)
})

test('glass, rails, cabinets and racks constrain movement on both sides',()=>{
 for(const side of [-1,1]){
  const p={x:7*side,z:-7}
  advance(p,0,-20)
  assert(p.z>doorwayZ)
  moveTo(p,7*side,1)
  advance(p,20*side,0)
  if(side===1)near(p.x,consoleLayout.seatX-.68-.46)
  else assert(-p.x<9&&-p.x>8)
  moveTo(p,p.x,-1.7)
  advance(p,20*side,0)
  advance(p,0,-12)
  assert(p.z>-2.8)
  const outside={x:0,z:railView}
  advance(outside,20*side,-20)
  assert(outside.x*side<9&&outside.z>-16)
  advance(outside,0,10)
  assert(outside.z<doorwayZ)
  advance(outside,-outside.x,0)
  moveTo(outside,0,-7)
 }
})

test('the Batcomputer chair leaves room to pass and the slab blocks either end',()=>{
 const {x,z,depth,length,seatZ}=consoleLayout
 const p={x:7,z:seatZ}
 advance(p,12,0)
 assert(p.x>7.5&&p.x<x-depth/2)
 for(const end of [1,-1]){
  const q={x:7,z:z+end*(length/2-.3)}
  advance(q,12,0)
  near(q.x,x-depth/2-.46)
  advance(q,0,-end*5)
  near(q.z,seatZ+end*(.7+.46))
  moveTo(q,7,q.z)
  moveTo(q,7,seatZ)
 }
})

test('the glass frontage connects to the contact aisle, with a solid return wall',()=>{
 const p={x:-7.76,z:1.26}
 moveTo(p,-7.76,6.21)
 moveTo(p,-9.46,6.21)
 moveTo(p,carBay.x-carBay.width/2,6.21)
 advance(p,0,-50)
 assert(p.z>carBay.returnZ)
 advance(p,-30,0)
 assert(p.x>carBay.west&&p.x<carBay.west+1)
 advance(p,0,50)
 assert(p.z<carBay.front&&p.z>carBay.front-1.2)
 moveTo(p,carBay.x+carBay.width/2,p.z)
 moveTo(p,-7,insideStart)
 moveTo(p,0,insideStart)
 advance(p,0,60)
 assert(p.z<10,'keep the clock clear')
})
