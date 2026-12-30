import * as T from 'three'

type Add=(g:T.BufferGeometry,color:string,gloss:number)=>void
type Point=[number,number,number]
type Section=[height:number,halfWidth:number,halfDepth:number,z?:number,x?:number]
type Boundary=[angle:number,bottom:number,top:number]
export type Skin=(degrees:number,height:number,offset?:number)=>Point

// Section heights and radii are in cm. Use shape-preserving Hermite
// tangents so narrow joints stay inside the neighbouring measurements.
function spline(rows:(number|undefined)[][]){
 const delta=(a:number,b:number,k:number)=>((rows[b][k]??0)-(rows[a][k]??0))/(rows[b][0]!-rows[a][0]!)
 const slopes=rows.map((_,i)=>[1,2,3,4].map(k=>{
  if(!i)return delta(i,i+1,k)
  if(i===rows.length-1)return delta(i-1,i,k)
  const a=delta(i-1,i,k),b=delta(i,i+1,k)
  return a*b<=0?0:2*a*b/(a+b)
 }))
 return (x:number)=>{
  let i=0
  while(i<rows.length-2&&rows[i+1][0]!<x)i++
  const a=rows[i],b=rows[i+1],span=b[0]!-a[0]!
  const t=T.MathUtils.clamp((x-a[0]!)/span,0,1),v=1-t
  const get=(k:number)=>T.MathUtils.lerp(a[k]??0,b[k]??0,t*t*(3-2*t))
    +span*t*v*(slopes[i][k-1]*v-slopes[i+1][k-1]*t)
  return [get(1),get(2),get(3),get(4)]
 }
}

export function tailoring(add:Add){
 // Closed rings share normals across the rear seam. The tips and heels
 // have separate caps to keep the sole from pulling on the ankle normals.
 function grid(cols:number,rows:number,closed:boolean,point:(i:number,j:number)=>Point,color:string,gloss:number){
  const positions:number[]=[],indices:number[]=[]
  const count=closed?cols:cols+1
  for(let j=0;j<=rows;j++)for(let i=0;i<count;i++){
   positions.push(...point(i,j))
   if(!j||i===cols)continue
   const a=j*count+i,b=j*count+(i+1)%count
   indices.push(a-count,b-count,b,a-count,b,a)
  }
  if(closed)for(const end of [0,rows]){
   const start=end*count*3,offset=positions.length/3
   positions.push(...positions.slice(start,start+count*3))
   for(let i=1;i<count-1;i++){
    if(end)indices.push(offset,offset+i,offset+i+1)
    else indices.push(offset,offset+i+1,offset+i)
   }
  }
  const geometry=new T.BufferGeometry().setIndex(indices)
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.computeVertexNormals()
  add(geometry,color,gloss)
 }

 // Every panel on a body part samples the very same underlying surface.
 // 0 degrees is the front, 90 the lateral edge and 180 the back.
 function body(sections:Section[],color:string,gloss=.15,power=1,
   sculpt?:(angle:number,y:number)=>number,sides=32):Skin{
  const sample=spline(sections)
  const curve=(v:number)=>Math.sign(v)*Math.abs(v)**power
  const skin:Skin=(degrees,y,offset=0)=>{
   const [w,d,z,x]=sample(y),a=degrees*Math.PI/180
   const r=offset+(sculpt?sculpt(Math.atan2(Math.sin(a),Math.cos(a))*180/Math.PI,y):0)
   return [x+(w+r)*curve(Math.sin(a)),y,z+(d+r)*curve(Math.cos(a))]
  }
  const steps=sections.length>5?3:2
  if(color)grid(sides,(sections.length-1)*steps,true,(i,j)=>{
   const k=Math.min(Math.floor(j/steps),sections.length-2)
   const y=T.MathUtils.lerp(sections[k][0],sections[k+1][0],j/steps-k)
   return skin(i*360/sides,y)
  },color,gloss)
  return skin
 }

 // A rolled lip returns to the textile at each cut edge. Unequal top
 // and bottom contours let a plate follow a bending joint or a tendon.
 function wrap(skin:Skin,outline:Boundary[],color:string,gloss:number,depth:number,
   crown=.36,bevel=.42,relief?:(angle:number,y:number,u:number,v:number)=>number){
  const sample=spline(outline)
  const left=outline[0][0],span=outline[outline.length-1][0]-left
  const height=Math.max(...outline.map(([,a,b])=>b-a))
  const cols=Math.max(10,Math.ceil(span/6)+4),rows=Math.max(7,Math.ceil(height/1.7)+4)
  const edge=(i:number,n:number)=>.5-.5*Math.cos(Math.PI*i/n)
  grid(cols,rows,false,(i,j)=>{
   const u=edge(i,cols),v=edge(j,rows),a=left+span*u
   const [low,high]=sample(a)
   const y=T.MathUtils.lerp(low,high,v)
   const distance=Math.min(y-low,high-y,span*.182*Math.min(u,1-u))
   const lip=T.MathUtils.smoothstep(distance,0,bevel)
   const dome=Math.sin(Math.PI*u)*Math.sin(Math.PI*v)
   const r=depth+crown*dome+(relief?relief(a,y,u,v):0)
   return skin(a,y,r*lip-.075*(1-lip))
  },color,gloss)
 }
 return {body,wrap}
}
