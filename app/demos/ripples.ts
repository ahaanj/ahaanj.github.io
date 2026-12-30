// A shallow wave field shared by all the cases. Velocity impulses enter
// at the contact line and at individual falling drops. The pool retains
// the wave after the lift has stopped or another case has been selected.
export function rippleField(bounds:{halfWidth:number,front:number,back:number}){
 const {halfWidth,front,back}=bounds
 const width=193,height=181,count=width*height
 const dx=2*halfWidth/(width-1),dz=(front-back)/(height-1)
 const step=1/90,speed=2.58
 const kx=(speed*step/dx)**2,kz=(speed*step/dz)**2
 const y=new Float32Array(count),v=new Float32Array(count),froth=new Float32Array(count)
 const drag=new Float32Array(count)
 // RGBA8 allows bilinear sampling, including on phones without linear
 // filtering for floating-point textures. Store height, two slopes, foam.
 const data=new Uint8ClampedArray(count*4)
 let remainder=0,tail=0
 for(let j=0;j<height;j++)for(let i=0;i<width;i++){
  const bank=Math.min(i,j,width-1-i,height-1-j)
  drag[j*width+i]=.986-.09*Math.max(0,1-bank/7)
 }
 function encode(){
  for(let j=0,k=0;j<height;j++)for(let i=0;i<width;i++,k++){
   data[k*4]=128+y[k]*620
   data[k*4+1]=128+110*(y[i?k-1:k]-y[i<width-1?k+1:k])/(2*dx)
   data[k*4+2]=128+110*(y[j?k-width:k]-y[j<height-1?k+width:k])/(2*dz)
   data[k*4+3]=255*froth[k]
  }
 }
 encode()
 function reset(){
  if(!tail)return false
  tail=remainder=0
  y.fill(0);v.fill(0);froth.fill(0);encode()
  return true
 }
 // Apply a soft disk instead of a single pixel to suppress grid artefacts.
 function disturb(x:number,z:number,kick:number,air:number,radius:number){
  const cx=(x+halfWidth)/dx,cz=(z-back)/dz
  const rx=radius/dx,rz=radius/dz
  const right=Math.min(width-1,cx+rx),end=Math.min(height-1,cz+rz)
  for(let j=Math.max(0,Math.ceil(cz-rz));j<=end;j++){
   for(let i=Math.max(0,Math.ceil(cx-rx));i<=right;i++){
    const a=1-((i-cx)/rx)**2-((j-cz)/rz)**2
    if(a<=0)continue
    const k=j*width+i
    v[k]+=kick*a*a
    froth[k]=Math.min(1,froth[k]+air*a*a)
   }
  }
  tail=4.8
 }
 function advance(dt:number){
  if(!tail)return false
  if(dt>=tail)return reset()
  tail-=dt;remainder+=dt
  // Fixed steps keep propagation independent of display refresh. At the
  // walls the missing neighbour equals the boundary cell, reflecting part
  // of the wave back through the incoming train.
  while(remainder>=step-1e-9){
   remainder-=step
   for(let j=0,k=0;j<height;j++)for(let i=0;i<width;i++,k++){
    const across=y[i?k-1:k]+y[i<width-1?k+1:k]-2*y[k]
    const along=y[j?k-width:k]+y[j<height-1?k+width:k]-2*y[k]
    v[k]=drag[k]*v[k]+kx*across+kz*along-.0011*y[k]
   }
   for(let k=0;k<count;k++){
    y[k]+=v[k]
    froth[k]*=.969
   }
  }
  encode()
  return true
 }
 return {disturb,advance,reset,width,height,data:new Uint8Array(data.buffer)}
}

export type RippleField=ReturnType<typeof rippleField>
