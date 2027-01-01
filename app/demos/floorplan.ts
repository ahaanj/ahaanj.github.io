// Scene units. The pool renderer and walking bounds use the same rim.
export const basin={halfWidth:5.36,front:4.18,back:-5.86}
export const aisleExtension=2.35
export const rackX=7.584+aisleExtension
export const pilasters=[-5.24,4.25]
export const doorwayZ=-8.36
export const insideStart=8.85
// Same coordinates for the lobby opening, glass pick surface and the walking limits.
export const carBay={x:-10.50,z:14.91,width:11.86,depth:7.56,height:5.68,front:11.13,west:-16.96,returnZ:5.58}
// Rear extent of the walls and paving seen from the pulled-back overview.
export const overviewBack=36
export const railView=-14.36
export const consoleLayout={x:10.175,z:1.36,seatX:8.84,seatZ:1.52,length:4.12,depth:1.90}

const radius=.46
const innerWall=8.94+aisleExtension-radius
const rimClearance=.60
const plateEdge=basin.halfWidth+rimClearance
const landingEdge=basin.back-rimClearance
type Barrier={left:number,right:number,back:number,front:number}
export type Position={x:number,z:number}
const solids:Barrier[]=[
 {left:-1.43,right:1.43,back:9.4,front:11},
 {left:-plateEdge,right:plateEdge,back:landingEdge,front:basin.front+rimClearance}
]

// Mirror the actual fixtures on both sides of the aisle. Include space for
// shoulders so the camera stays out of the drawer handles and tool mounts.
function returns(x:number,back:number,front:number){
 solids.push({left:x-radius,right:innerWall+1,back:back-radius,front:front+radius},
  {left:-innerWall-1,right:radius-x,back:back-radius,front:front+radius})
}
returns(8.90,-16,doorwayZ)
returns(3.14,-8.48,-8.08)
returns(6.78+aisleExtension,-8.45,-7.15)
returns(rackX-1.53,-4.67,-2.80)
// On the east side the swivel chair projects past the slab into the aisle.
const {x,z,depth,length,seatX,seatZ}=consoleLayout
solids.push(
 {left:-innerWall-1,right:radius-6.65-aisleExtension,back:-.34-radius,front:3.28+radius},
 {left:x-depth/2-radius,right:innerWall+1,back:z-length/2-radius,front:z+length/2+radius},
 {left:seatX-.68-radius,right:innerWall+1,back:seatZ-.7-radius,front:seatZ+.7+radius}
)
for(const z of pilasters)returns(8.05+aisleExtension,z-.78,z+.78)
solids.push({left:8.65+aisleExtension-radius,right:innerWall+1,back:5.92-radius,front:11},
 {left:carBay.west-1,right:-innerWall,back:-16,front:carBay.returnZ+radius})

const clamp=(x:number,a:number,b:number)=>Math.min(b,Math.max(a,x))

// Resolve each axis separately. A diagonal push along the pool or glass
// keeps its tangential component. Short steps protect the corners on slow frames.
export function advance(pos:Position,dx:number,dz:number){
 const steps=Math.ceil(Math.max(Math.abs(dx),Math.abs(dz))/.16)
 for(let i=0;i<steps;i++){
  let x=clamp(pos.x+dx/steps,carBay.west+radius,innerWall)
  for(const b of solids){
   if(pos.z>b.back&&pos.z<b.front&&x>b.left&&x<b.right)
    x=dx>0?b.left:b.right
  }
  let z=clamp(pos.z+dz/steps,-15.16,10.10)
  for(const b of solids){
   if(x>b.left&&x<b.right&&z>b.back&&z<b.front)
    z=dz>0?b.back:b.front
  }
  pos.x=x;pos.z=z
 }
}

// Follow the two low terrace steps and the sill without a head-height jump.
function ramp(s:number){
 const u=clamp(s,0,1)
 return u*u*(3-2*u)
}
export function floorHeight({x,z}:Position){
 const steps=ramp((6.65-z)/1.56)
 const terrace=ramp(1+(Math.abs(x)-plateEdge)/.82)*steps
 const landing=ramp(1+(landingEdge-z)/.8)
 const wood=ramp((Math.abs(x)-8.02)/.56)*steps*ramp((z+6.51)/.62)
 return .424*Math.max(terrace,landing)+.11*wood+.077*ramp((-z-7.78)/.62)
}
