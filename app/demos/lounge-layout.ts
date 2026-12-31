// World metres. The same clearance is used by the joystick and cinematic paths.
export type Point={x:number,z:number}
export const screeningSeat={x:0,z:-5.98}
export const obstacles=[
 [-1.96,1.96,-.81,1.71], // table
 [-6.6,-2.44,-6,-3.68], [2.66,6.6,-6,-4.53], // cabinets and collection
 [-6.6,-5.41,-2.1,2.47],[-1.8,1.8,5.1,6],
 [-6.6,-2.58,-10,-5.15],[2.58,6.6,-10,-5.15], // screening room returns
 [-2.04,2.04,-5.81,-4.28],[.13,2.04,-6.64,-5.53], // sectional and chaise
 [-1.21,.7,-8.22,-6.32], // low table
 [-3,-1.99,-8.21,-7.1],[1.99,3,-8.21,-7.1] // lamps
]
const bounds=[-5.95,5.88,-9.04,5.32]
const blocked=(x:number,z:number)=>x<bounds[0]||x>bounds[1]||z<bounds[2]||z>bounds[3]||
 obstacles.some(([l,r,b,f])=>x>l&&x<r&&z>b&&z<f)
export function walk(p:Point,dx:number,dz:number){
 const count=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.08))
 for(let i=0;i<count;i++){
  if(!blocked(p.x+dx/count,p.z))p.x+=dx/count
  if(!blocked(p.x,p.z+dz/count))p.z+=dz/count
 }
}
export const distance=(a:Point,b:Point)=>Math.hypot(b.x-a.x,b.z-a.z)
function clear(a:Point,b:Point){
 return !obstacles.some(([l,r,n,s])=>{
  let lo=0,hi=1
  for(const [v,d,min,max] of [[a.x,b.x-a.x,l,r],[a.z,b.z-a.z,n,s]]){
   if(!d){if(v<=min||v>=max)return false;continue}
   const u=(min-v)/d,w=(max-v)/d
   lo=Math.max(lo,Math.min(u,w));hi=Math.min(hi,Math.max(u,w))
  }
  return lo<hi
 })
}
const corners=obstacles.flatMap(([l,r,n,s])=>[l-.07,r+.07].flatMap(x=>[n-.07,s+.07].map(z=>({x,z})))).filter(p=>!blocked(p.x,p.z))
// Walk around the table even when selecting a cabinet on the opposite side.
export function pathTo(from:Point,to:Point){
 const pts=[{...from},to,...corners],cost=pts.map(()=>Infinity),prev=pts.map(()=>-1),used=new Set<number>()
 cost[0]=0
 while(true){
  let k=-1
  for(let i=0;i<pts.length;i++)if(!used.has(i)&&cost[i]<(k<0?Infinity:cost[k]))k=i
  if(k<0)return []
  if(k===1)break
  used.add(k)
  for(let i=0;i<pts.length;i++){
   const c=cost[k]+distance(pts[k],pts[i])
   if(c<cost[i]&&clear(pts[k],pts[i])){cost[i]=c;prev[i]=k}
  }
 }
 const path:Point[]=[]
 for(let k=1;k>=0;k=prev[k])path.unshift(pts[k])
 return path
}
