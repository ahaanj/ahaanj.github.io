// Geometry in the source car's coordinates (+Z forward, +X left).
// Parts are baked into both GLBs. Nothing is tessellated during the camera move.
import * as T from 'three'
import {axles} from '../../app/demos/car-fit.ts'
import {bodywork} from './coachwork.mjs'
import assert from 'node:assert/strict'

// Separate normals across folds. A long sliver on an arch or at a window seal
// should contribute much less to the normal than the panel either side of it.
export function polish(g){
 const p=g.attributes.position,n=g.attributes.normal,idx=g.index.array
 const vertices=Array.from({length:p.count},()=>[]),a=new T.Vector3(),b=a.clone(),c=b.clone()
 const positions=[],normals=[],triangles=[]
 for(let i=0;i<idx.length;i+=3){
  a.fromBufferAttribute(p,idx[i]);b.fromBufferAttribute(p,idx[i+1]);c.fromBufferAttribute(p,idx[i+2])
  const face=b.sub(a).cross(c.sub(a)),area=face.length()
  if(area<1e-10)continue
  face.normalize()
  for(const j of [idx[i],idx[i+1],idx[i+2]]){
   const groups=vertices[j]
   let patch=groups.find(part=>part.axis.dot(face)>.72)
   if(!patch){
    patch={axis:face,normal:new T.Vector3(),id:positions.length/3}
    groups.push(patch)
    positions.push(p.getX(j),p.getY(j),p.getZ(j))
   }
   patch.normal.addScaledVector(face,Math.sqrt(area))
   triangles.push(patch.id)
  }
 }
 for(let j=0;j<vertices.length;j++){
  a.fromBufferAttribute(n,j).normalize()
  for(const {normal,id} of vertices[j]){
   normal.normalize()
   // Retain the artist's curvature on the broad panels and fair out tiny dents.
   if(a.dot(normal)>.972)normal.lerp(a,.78).normalize()
   normal.toArray(normals,id*3)
  }
 }
 return new T.BufferGeometry().setIndex(triangles)
  .setAttribute('position',new T.Float32BufferAttribute(positions,3))
  .setAttribute('normal',new T.Float32BufferAttribute(normals,3))
}

export function coachwork(add){
 // Adjacent stations are skinned with smooth quads. Build each return separately
 // so that the crease carries a highlight right down to the lower lip.
 function skin(name,rows,side=1){
  const vertices=[],indices=[],w=rows[0].length
  const lookup=new Map(),grid=[]
  function triangle(a,b,c){
   if(a!==b&&b!==c&&c!==a)indices.push(a,b,c)
  }
  for(const [i,row] of rows.entries()){
   assert.equal(row.length,w)
   for(const [j,[x,y,z]] of row.entries()){
    // Weld the seam of a closed ring and the fan at a recessed centre.
    const key=[x,y,z].map(v=>Math.round(v*5000)).join(',')
    if(!lookup.has(key)){
     lookup.set(key,vertices.length/3)
     vertices.push(side*x,y,z)
    }
    const k=i*w+j
    grid.push(lookup.get(key))
    if(i&&j){
     triangle(grid[k-w-1],grid[k-w],grid[k])
     triangle(grid[k-w-1],grid[k],grid[k-1])
    }
   }
  }
  const g=new T.BufferGeometry().setIndex(indices).setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  g.computeVertexNormals()
  // Each half meets its reflection with a common tangent at the centreline.
  const n=g.attributes.normal
  for(let i=0;i<n.count;i++)if(Math.abs(vertices[3*i])<.0001)n.setX(i,0)
  g.normalizeNormals()
  add(name,g,Infinity,Math.max(8,Math.floor(indices.length*.118)))
 }
 bodywork(skin)
 for(const side of [1,-1]){
  const strip=(material,...rows)=>skin(material,rows,side)
  // Dark recess between the rear glass and the variable intake lid.
  strip('black',[[1.508,2.563,-1.82],[1.641,2.502,-2.042],[1.845,2.361,-2.34],[2.09,2.174,-2.57],[2.212,2.108,-2.604]],
   [[1.566,2.489,-1.567],[1.736,2.371,-1.81],[1.914,2.256,-1.889],[2.09,2.126,-2.296],[2.199,2.076,-2.587]])
  if(side<0){
   const cap=(r,lift)=>Array.from({length:49},(_,i)=>{
    const y=.565*r*Math.sin(i*Math.PI/24),z=r*Math.cos(i*Math.PI/24)
    return [2.134-1.443*y-.088*z+lift,2.201+y,-2.098+z]
   })
   strip('rubber',cap(.147,.001),cap(.138,.024),cap(.118,.03))
   strip('paint',cap(.118,.03),cap(.111,.046),cap(0,.048))
   strip('chrome',cap(.121,.029),cap(.117,.033))
  }

 }
}

// The five large windows in the forged face alternate with five smaller,
// triangular pockets. Dishing the face leaves the caliper visible at an angle.
export function wheels(add){
 const wheel=new T.Shape()
 wheel.absarc(0,0,.628,0,2*Math.PI,false)
 const rotate=(a,x,y)=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)]
 for(let i=0;i<5;i++){
  const hole=new T.Path(),slot=new T.Path()
  const main=(x,y)=>rotate(i*Math.PI*.4+.24,x,y)
  const pocket=(x,y)=>rotate(i*Math.PI*.4+.24+Math.PI*.2,x,y)
  hole.moveTo(...main(0,.155))
  for(const d of [-1,1]){
   const pts=[[0,.155],[.063,.155],[.084,.179],[.14,.252],[.205,.339],[.236,.392],[.185,.485],[.14,.558],[.076,.585],[0,.585]]
   if(d>0)pts.reverse()
   for(let k=1;k<10;k+=3){
    const [a,b,c]=pts.slice(k,k+3).map(([x,y])=>main(x*d,y))
    hole.bezierCurveTo(...a,...b,...c)
   }
  }
  slot.moveTo(...pocket(0,.444))
  slot.bezierCurveTo(...pocket(-.024,.444),...pocket(-.106,.51),...pocket(-.087,.547))
  slot.bezierCurveTo(...pocket(-.076,.59),...pocket(.076,.59),...pocket(.087,.547))
  slot.bezierCurveTo(...pocket(.106,.51),...pocket(.024,.444),...pocket(0,.444))
  wheel.holes.push(hole,slot)
 }
 const alloy=new T.ExtrudeGeometry(wheel,{depth:.062,curveSegments:7,bevelEnabled:true,bevelSegments:3,bevelThickness:.015,bevelSize:.012})
 const p=alloy.attributes.position
 for(let i=0;i<p.count;i++){
  const r=Math.hypot(p.getX(i),p.getY(i))
  p.setZ(i,p.getZ(i)-.076-.054*(1-T.MathUtils.smoothstep(r,.124,.423))+.012*Math.sin(r*5))
 }
 // Weld the extruded bevels before normal calculation to remove radial facets.
 const verts=[],idx=[],lookup=new Map()
 for(let i=0;i<p.count;i++){
  const v=[p.getX(i),p.getY(i),p.getZ(i)],key=v.map(k=>Math.round(k*100000)).join()
  if(!lookup.has(key)){lookup.set(key,verts.length/3);verts.push(...v)}
  idx.push(lookup.get(key))
 }
 const face=new T.BufferGeometry().setIndex(idx).setAttribute('position',new T.Float32BufferAttribute(verts,3))
 face.computeVertexNormals()
 for(const {face:x,y,z} of axles)for(const side of [1,-1]){
  const rim=face.clone().scale(.95,.95,1).rotateY(side*Math.PI/2).translate(side*x,y,z)
  add('rim',rim,4150,1370)
 }
}

// Follow each open edge of the glass, including the fixed quarter windows.
// Group the seal with its pane so it remains attached at full door travel.
export function sealWindows(g,name,add){
 const edges=new Map(),index=g.index.array,p=g.attributes.position
 for(let i=0;i<index.length;i+=3)for(let j=0;j<3;j++){
  const a=index[i+j],b=index[i+(j+1)%3],key=Math.min(a,b)+':'+Math.max(a,b)
  if(!edges.delete(key))edges.set(key,[a,b])
 }
 const next=new Map(edges.values())
 while(next.size){
  const start=next.keys().next().value,points=[]
  let key=start
  do{
   const pt=new T.Vector3().fromBufferAttribute(p,key)
   if(!points.length||pt.distanceTo(points.at(-1))>.028)points.push(pt)
   const old=key
   key=next.get(key)
   next.delete(old)
  }while(next.has(key))
  if(key!==start||points.length<5)continue
  if(points[0].distanceTo(points.at(-1))<.012)points.pop()
  const curve=new T.CatmullRomCurve3(points,true)
  add(name,new T.TubeGeometry(curve,points.length*2,.022,6,true),1240,284)
 }
}
