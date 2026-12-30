import * as T from 'three'

type Add=(geometry:T.BufferGeometry,color:string,gloss:number)=>void

// Continuous moulded shell. The eye and jaw outlines are edges of the
// surface itself. Turn the edges into the lining to expose the wall thickness.
export function cowl(add:Add,color:string,heavy:boolean){
 const cols=180,eyes=[3,heavy?20:23],mouth=heavy?18:22
 const outside:number[]=[],inside:number[]=[],faces:number[]=[]
 const edging:number[]=[],linings:number[]=[]
 const ease=T.MathUtils.smoothstep
 const bell=(v:number)=>Math.exp(-v*v)
 const section=[
  // elevation, half width, front, back
  [172,5.4,8.5,4.6],[173,6.02,10.25,5.66],[175,7.58,10.83,7.19],
  [178,8.36,10.9,8.37],[182,8.94,10.67,9.18],[185,9.44,10.85,9.87],
  [188,9.61,10.76,10.32],[192,9.5,10.53,10.44],[195,8.97,9.88,9.94],
  [198,7.41,8,8.26],[200,5.33,5.8,5.87],[201.35,2.55,2.71,2.83],[201.7,.01,.01,.01]
 ]
 function sample(y:number,attr:number){
  let j=1
  while(j<section.length-1&&section[j][0]<y)j++
  const a=section[j-1],b=section[j]
  return T.MathUtils.lerp(a[attr],b[attr],(y-a[0])/(b[0]-a[0]))
 }
 const mouthBand=3,eyeBand=9
 let rows=0
 for(let j=0;j<cols;j++){
  const v=Math.min(j,cols-j),theta=2*Math.PI*j/cols
  const s=Math.min(1,v/mouth),u=T.MathUtils.clamp((v-eyes[0])/(eyes[1]-eyes[0]),0,1)
  const corner=Math.pow(Math.sin(u*Math.PI),heavy?.27:.56)
  const low=heavy?174.61+.37*s**2+1.61*s**10:173.47+2.28*s**2+1.03*s**11
  const high=heavy?181.51+.53*s-.75*s**11:182.16+.37*Math.min(1,s*3)-.34*s*s-1.24*s**12
  const eye=186.49+(heavy?.82:1.68)*u
  const lower=eye-.37-(heavy?.77:1.23)*corner,upper=eye+.222+(heavy?.75:1.18)*corner
  const levels=[172.28,172.83,low-.39,low,high,high+.31,high+.8,(high+lower)/2,lower-.32,lower,
   upper,upper+.34,upper+.94,upper+1.74,191.56,192.6,193.9,195,196.39,197.26,198,199,200,200.76,201.35,201.7]
  rows=levels.length
  for(const y of levels){
   const sin=Math.sin(theta),cos=Math.cos(theta)
   const power=heavy?.57:.96
   const x=sample(y,1)*Math.sign(sin)*Math.abs(sin)**power
   let z=cos<0?-sample(y,3)*Math.abs(cos)**power:sample(y,2)*cos**(power*.82)
   if(cos>0){
    const a=Math.abs(x)
    const bridge=(1-ease(y,182.44,190.12))*Math.max(0,1-a/Math.max(.5,2.61-.167*(y-182.6)))
    const orbit=bell((a-4.22)/2.9)
    const brow=bell((y-upper-.6)/1.98)*bell((a-3.72)/4.51)
    const cheek=bell((y-184.15)/1.36)*bell((a-5.34)/2.26)
    const temple=bell((y-182.4)/3.63)*bell((a-8.14)/.91)
    z+=(heavy?2.45:3.32)*bridge*ease(y,180.2,182.56)+1.29*brow+.76*cheek-.51*temple
    z-=orbit*1.49*bell((y-eye)/1.67)
    z+=.54*bell((a-1.06)/.75)*bell((y-190.53-a*.62)/3.45)
    if(heavy){
     // The hard shell has a separate brow, angular cheek breaks and
     // a deeper returned edge below the mouth than the flexible cowls.
     const edge=188.73+.23*a
     z+=.71*bell((y-edge)/1.46)-.36*bell((y-edge-1.28)/.39)
     z-=.48*bell((y-181.79-.34*a)/.38)*ease(a,4,6)
     z+=1.28*(1-ease(y,174.15,176.2))
    }
   }
   // The mandible turns up into the ear. Carry the cut edges and
   // lining through the same transform so the sockets stay hollow.
   const jaw=1-ease(y,173,184)
   const h=171.98+(y-172.28)*.881+1.89*jaw*(1-cos)-.077*z
   const depth=2.36+.58*jaw+.06*(y-186)
   const width=x*(heavy?1.095+.081*jaw:1.019+.021*jaw)
   outside.push(width,h,z+depth)
   inside.push(width*(cos>0?.91:.73),h-.13,z*(y<183?.74:.84)+depth)
  }
 }
 // Each open interval is left empty. Collect a loop around each aperture,
 // then bevel the loop back into a second, dark interior skin.
 const idx=(j:number,r:number)=>((j+cols)%cols)*rows+r
 for(let j=0;j<cols;j++){
  const v=Math.min(j,cols-1-j)
  for(let r=0;r<rows-1;r++){
   if((r===mouthBand&&v<mouth)||(r===eyeBand&&v>=eyes[0]&&v<eyes[1]))continue
   const a=idx(j,r),b=idx(j+1,r)
   faces.push(a,b,a+1,b,b+1,a+1)
  }
 }
 function geometry(pos:number[],triangles:number[]){
  const g=new T.BufferGeometry().setIndex(triangles)
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.computeVertexNormals()
  return g
 }
 add(geometry(outside,faces),color,heavy?.5:.34)
 add(geometry(inside,faces),'#020309',-1)
 function lip(l:number,r:number,band:number){
  const ring:number[]=[]
  for(let j=l;j<=r;j++)ring.push(idx(j,band))
  for(let j=r;j>=l;j--)ring.push(idx(j,band+1))
  for(let i=0;i<ring.length;i++){
   const a=ring[i],b=ring[(i+1)%ring.length]
   for(const [verts,start,end] of [[edging,0,.24],[linings,.24,1]] as const){
    for(const [k,t] of [[a,start],[b,start],[a,end],[b,start],[b,end],[a,end]]){
     for(let n=k*3;n<k*3+3;n++)verts.push(T.MathUtils.lerp(outside[n],inside[n],t))
    }
   }
  }
 }
 lip(-mouth,mouth,mouthBand)
 lip(eyes[0],eyes[1],eyeBand)
 lip(-eyes[1],-eyes[0],eyeBand)
 for(const [v,mat,shine] of [[edging,color,.21],[linings,'#222733',-.36]] as const){
  const g=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(v,3))
  g.computeVertexNormals()
  add(g,mat,shine)
 }
}
