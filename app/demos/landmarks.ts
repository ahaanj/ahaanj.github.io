// A common footprint for the skyline and the buildings that carry signs.
export const pavement=-58
const signWidth=15.2,wall=-51,depth=10.5
export const marquee={
 x:22.8,y:-7.45,z:wall+2.08,width:signWidth,angle:.206,
 height:signWidth*.625,pitch:signWidth*.625+.74,
 wall,towerZ:wall-depth/2,towerWidth:signWidth+1.2,depth
}

export type Block=(x:number,y:number,z:number,w:number,h:number,d:number,
 style:number,left?:number,right?:number,roll?:number,hip?:number)=>void

// The left and right insets of a tapered block describe the upper edge.
// The optional hip brings in the front and back. This lets braces meet glass
// on the angular towers without a separate mesh for each facade.
export function billionairesRow(block:Block){
 const roof=8,beacon=9,trim=10,strip=11,cool=13
 const stone=15,glazing=16,terracotta=17,steel=18,flutes=19,onyx=20,silver=21
 function shaft(x:number,z:number,w:number,d:number,bottom:number,top:number,
  style:number,left=0,right=0){
  block(x,(bottom+top)/2,z,w,top-bottom,d,style,left,right)
 }
 function brace(x1:number,y1:number,x2:number,y2:number,z:number,r:number,style:number){
  block((x1+x2)/2,(y1+y2)/2,z,r,Math.hypot(x2-x1,y2-y1),r,style,0,0,Math.atan2(x1-x2,y2-y1))
 }
 function light(x:number,y:number,z:number){
  block(x,y+.12,z,.15,.22,.15,beacon)
 }
 // 432 Park Avenue. Six square openings across each face. Full-height
 // columns continue across the two open service floors between stacks.
 {
  const x=-48,z=-79,w=5.4,top=12.64
  for(let t=top;t>pavement;t-=w*2.33){
   const foot=t-2*w
   shaft(x,z,w,w,foot,t,stone)
   shaft(x,z,w*.69,w*.69,foot-w*.33,foot,trim)
   for(const s of [-1,1]){
    for(let i=-3;i<=3;i++){
     const offset=i*(w-.135)/6
     block(x+offset,foot-w*.165,z+s*2.63,.135,w*.33,.135,steel)
     if(Math.abs(i)<3)block(x+s*2.63,foot-w*.165,z+offset,.135,w*.33,.135,steel)
    }
   }
   block(x,foot-w*.165,z,w,.143,w,roof)
   for(const y of [foot-.045,foot-w*.33+.045])block(x,y,z,w+.015,.09,w+.015,silver)
  }
  block(x,top+.06,z,w,.12,w,steel)
  light(x+2.54,top+.09,z-2.54)
 }
 // 53 West 53. The west and east faces meet at different inclines.
 // Trace the perimeter and span the resulting triangles with a diagrid.
 {
  const x=-50,z=-113,d=7.2,front=z+d/2+.03
  const points=[[pavement,-6.2,6.2],[-27,-4.8,5.4],[-9,-3.3,4.7],[4.6,-.05,4.2],[9,2.3,3.84]]
  for(let i=1;i<points.length;i++){
   const [a,l,r]=points[i-1],[b,ll,rr]=points[i]
   shaft(x+(l+r)/2,z,r-l,d,a,b,onyx,ll-l,r-rr)
   brace(x+l,a,x+ll,b,front,.145,steel)
   brace(x+r,a,x+rr,b,front,.16,steel)
   const count=i===1?3:i===4?1:2
   for(let j=0;j<count;j++){
    const u=j/count,v=(j+1)/count,ya=a+(b-a)*u,yb=a+(b-a)*v
    brace(x+l+(ll-l)*u,ya,x+r+(rr-r)*v,yb,front,.166,steel)
    brace(x+r+(rr-r)*u,ya,x+l+(ll-l)*v,yb,front,.166,steel)
   }
  }
  light(x+3,9,z)
 }
 // Steinway Tower. A narrow curtain wall between ribbed terra-cotta
 // cheeks, a receding sequence of setbacks and a laced metal lantern.
 {
  const x=13.32,z=-82,w=3.96
  shaft(x,z,w,5.2,pavement,1.6,glazing)
  for(const s of [-1,1]){
   shaft(x+s*1.93,z,.16,5.28,pavement,1.6,terracotta)
   for(let i=0;i<8;i++){
    block(x+s*2.05,-28,z-2.35+i*.642,.09,59.2,.15,steel)
   }
  }
  for(let i=0;i<6;i++)block(x,1.1-i*9.46,z,w+.07,.43,5.3,trim)
  for(let j=0;j<10;j++){
   const u=j/10,h=1.6+j*1.07
   const width=w-1.57*u
   block(x+.785*u,h+.535,z-.9*u,width,1.07,5.2-1.8*u,glazing)
   block(x+.785*u,h+.995,z-.9*u,width+.07,.13,5.28-1.8*u,steel)
   block(x-width/2+.785*u,h+.535,z-.9*u,.11,1.07,5.28-1.8*u,terracotta)
  }
  for(const side of [-1,1]){
   const face=z-1+side*1.75
   for(let i=0;i<6;i++)block(x-.38+i*.46,15.38,face,.071,6.16,.095,silver)
   for(let i=0;i<3;i++){
    const y=12.3+i*2.05
    block(x+.77,y,face,2.44,.12,.14,steel)
    brace(x-.38,y,x+1.92,y+2.05,face,.097,steel)
    brace(x+1.92,y,x-.38,y+2.05,face,.097,steel)
   }
   block(x+.77,18.45,face,2.4,.106,.128,silver)
  }
  light(x+1.92,18.5,z+.75)
 }
 // One57. Two overlapping glass volumes curl away at different levels.
 {
  function cascade(x:number,z:number,w:number,depth:number,top:number,r:number){
   const base=top-r
   shaft(x,z,w,depth,pavement,base,flutes)
   for(let i=0;i<16;i++){
    const theta=i*Math.PI/32,next=theta+Math.PI/32
    const inset=r*(1-Math.cos(theta))
    shaft(x+inset/2,z,w-inset,depth,base+r*Math.sin(theta),
     base+r*Math.sin(next),flutes,r*(Math.cos(theta)-Math.cos(next)))
   }
   block(x+r/2,top,z,w-r,.13,depth,steel)
  }
  cascade(42,-110,7.46,6.2,4.2,5.17)
  cascade(43.4,-106.07,5.57,2.32,.62,3.46)
  cascade(41.75,-103.93,8.87,2.05,-14,2.33)
  light(45,4.25,-108)
 }
 // Central Park Tower. The cantilever, inset eastern wall and tall
 // silver crown have separate depths, so the silhouette changes on foot.
 {
  const x=50,z=-81
  shaft(x-1.25,z,6.3,8,pavement,-33,glazing)
  shaft(x,z,8.8,8,-33,10.24,glazing)
  shaft(x+.72,z-.29,7.36,7.42,10.24,18.76,glazing)
  shaft(x+.72,z-.29,7.38,7.45,18.76,21.1,steel)
  shaft(x-2.14,z+3.98,4.5,.48,-33,10.24,flutes)
  shaft(x-1.45,z+3.68,3.02,.84,10.24,21.09,flutes)
  for(const y of [-32.85,-18.2,-3.3,10.13]){
   block(x,y,z,8.91,.77,8.51,trim)
   block(x,y+.44,z,8.94,.098,8.54,silver)
   block(x,y-.41,z,8.94,.059,8.54,steel)
  }
  for(let j=0;j<14;j++){
   const u=x-2.9+j*.545
   block(u,19.8,z-.23,.068,2.71,7.89,silver)
   if(j<6)block(u,15.71,z+4.14,.065,10.87,.078,steel)
  }
  for(let i=0;i<11;i++){
   block(x+.72,19.89,z-3.77+i*.654,7.49,2.48,.072,silver)
  }
  for(const a of [-4.38,.12,4.37])block(x+a,-11.5,z+4.26,.107,43.13,.096,steel)
  block(x+1,21.42,z-1,4.8,.64,4.3,trim)
  block(x+.72,21.19,z-.19,7.39,.09,7.94,cool)
  light(x+3.9,21.19,z)
 }
 // Sloped glass spires at the sides of the panorama.
 for(const side of [-1,1]){
  const x=side<0?-83:92,z=side<0?-91:-74
  const top=side<0?3.36:8.2
  shaft(x,z,11.3,8.4,pavement,top-8,onyx)
  shaft(x,z,11.3,8.4,top-8,top,onyx,side<0?0:10.6,side>0?0:10.6)
  brace(x-5.3*side,top-8,x+5.3*side,top,z+4.23,.115,silver)
  shaft(x-1.42*side,z+4.3,9.12,1.23,pavement,top-11,glazing)
  block(x+2.9*side,top+2,z,.145,11,.145,steel)
  block(x+2.9*side,top+7.6,z,.076,3.2,.076,strip)
  light(x+2.9*side,top+9.2,z)
 }
}

// Slender pre-war neighbours between the sheer curtain walls. The
// setbacks and hipped roofs are visible from the ends of the balcony.
export function masonry(block:Block){
 const roof=8,beacon=9,trim=10,strip=11,copper=23
 function lantern(x:number,z:number,top:number,w:number,capped:boolean){
  const h=top-pavement
  block(x,pavement+h/2,z,w,h,w,.79)
  for(let i=0;i<2;i++){
   const level=top+i*w*.27,width=w*(1-i*.21)
   block(x,level,z,width+.23,.23,width+.23,roof)
   block(x,level+.175,z,width+.26,.084,width+.26,strip)
   block(x,level+.24,z,width+.27,.065,width+.27,roof)
   block(x,level+w*.135,z,width*.75,w*.27,width*.75,.604)
   for(const side of [-1,1]){
    block(x+side*width*.45,level-.65,z,.34,1.46,width+.25,trim)
    block(x+side*width*.45,level-.65,z,.139,1.63,width+.28,strip)
   }
  }
  const y=top+.54*w
  block(x,y,z,w*.65,.19,w*.65,roof)
  if(capped){
   const hip=w*.25
   block(x,y+w*.256,z,w*.62,w*.512,w*.62,copper,hip,hip,0,hip)
   for(let j=0;j<3;j++)block(x,y+.52*w+.12*j,z,w*(.165-.027*j),.11,w*(.165-.027*j),strip)
   block(x,y+w*.614,z,.077,w*.22,.077,trim)
   block(x,y+w*.73,z,.142,.146,.142,beacon)
  }else{
   for(let i=-2;i<=2;i++){
    const h=w*(.34-.076*Math.abs(i))
    block(x+i*w*.095,y+h*.5,z,w*.089,h,w*.38,trim)
    block(x+i*w*.095,y+h*.5,z,w*.041,h,w*.4,strip)
   }
  }
 }
 lantern(-23,-95,-13.68,6.12,true)
 lantern(28.5,-103,-14.36,6.43,false)
 lantern(-61,-43,-7.02,8.21,false)
 lantern(67,-40,-8.28,8.76,true)
 lantern(109,-13,-4.25,10.9,false)
 lantern(-121,-9,-5.71,8.24,true)
}
