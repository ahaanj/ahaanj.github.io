import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {TessellateModifier} from 'three/examples/jsm/modifiers/TessellateModifier.js'
import {suits} from './suits'
import {cowl} from './cowl'
import {tailoring,type Skin} from './tailoring'

// Baked local coordinates keep grain and fabric fixed to the displayed suit.
// The two virtual strip lights follow the viewer, like a museum inspection rig.
export function armourMaterial(){
 return new T.ShaderMaterial({
  side:T.DoubleSide,
  vertexShader:`
   attribute vec4 finish;
   varying vec4 surface;
   varying vec3 n,eye,local;
   void main(){
    surface=finish;
    local=position;
    n=normalMatrix*normal;
    vec4 pos=modelViewMatrix*vec4(position,1.);
    eye=-pos.xyz;
    gl_Position=projectionMatrix*pos;
   }`,
  fragmentShader:`
   varying vec4 surface;
   varying vec3 n,eye,local;
   float hash(vec3 p){
    p=fract(p*.1031);
    p+=dot(p,p.yxz+33.33);
    return fract((p.x+p.y)*p.z);
   }
   float patina(vec3 p){
    vec3 a=floor(p),f=fract(p);
    f=f*f*(3.-2.*f);
    vec3 dx=vec3(1.,0.,0.),dy=dx.zxy,dz=dx.yzx;
    return mix(mix(mix(hash(a),hash(a+dx),f.x),mix(hash(a+dy),hash(a+dx+dy),f.x),f.y),
      mix(mix(hash(a+dz),hash(a+dz+dx),f.x),mix(hash(a+dz+dy),hash(a+1.),f.x),f.y),f.z);
   }
   void main(){
    vec3 N=normalize(n),V=normalize(eye);
    if(!gl_FrontFacing)N=-N;
    float gloss=surface.a;
    float grain=hash(floor(local*397.));
    float wear=patina(local*39.)*.43+patina(local*91.)*.32+grain*.25;
    float stria=patina(local*vec3(13.,430.,11.))-.5;
    float cloth=step(gloss,.21);
    vec2 thread=vec2(local.y-local.x,local.y+local.x)*947.;
    float weave=sin(thread.x)*sin(thread.y)*(1.-smoothstep(1.3,4.9,length(fwidth(thread))));
    float rough=(grain-.5)*.029+cloth*weave*.067+(wear-.5)*.063+stria*.019;
    N=normalize(N+vec3(rough,-rough*.44,rough*.82));
    float rim=pow(1.-clamp(dot(N,V),0.,1.),3.);
    vec3 R=reflect(-V,N);
    float edgeFibre=1.-smoothstep(.22,.33,gloss);
    float facing=clamp(dot(N,V),0.,1.);
    float key=max(0.,dot(N,normalize(vec3(.48,.82,.56))));
    float fill=max(0.,dot(N,normalize(vec3(-.8,.25,.42))));
    float a=pow(max(0.,dot(R,normalize(vec3(.6,.94,.27)))),12.+44.*gloss);
    float b=pow(max(0.,dot(R,normalize(vec3(-1.,.32,-.21)))),12.);
    float strip=pow(max(0.,dot(normalize(R.xz),vec2(.965,-.262))),27.)*(1.-abs(R.y));
    vec3 warm=vec3(1.,.91,.83),cool=vec3(.51,.72,1.);
    vec3 diffuse=surface.rgb*(.118+key*warm*.86+fill*cool*.42)*(1.+rough*1.64);
    float occ=.44+.56*smoothstep(-.54,.28,N.y);
    vec3 metal=mix(vec3(1.),sqrt(surface.rgb)*1.52,.37);
    vec3 col=diffuse+metal*gloss*(warm*(a*.91+strip*.55)+cool*b*.68);
    // Long, narrow softboxes in the smoked glass, broken up by machining.
    float line=pow(max(0.,dot(normalize(R.xz),normalize(vec2(-.83,.56)))),52.);
    col+=metal*gloss*(cool*line*.38*(1.-abs(R.y))+warm*pow(max(0.,R.y),46.)*.53);
    col+=rim*(cool*.108+warm*.216*max(0.,N.x))*(.28+gloss);
    col+=pow(max(0.,R.y),7.)*warm*gloss*.35;
    col+=pow(max(0.,dot(R,normalize(vec3(.21,.77,.66)))),13.)*warm*gloss*.23;
    col+=pow(max(0.,dot(R,normalize(vec3(-.88,.57,.12)))),15.)*cool*gloss*.33;
    float contact=1.-.67*exp(-abs(local.y-1.395)*59.)*smoothstep(.08,.15,local.z);
    contact*=1.-.46*exp(-abs(local.y-1.049)*69.);
    contact*=1.-.48*exp(-abs(local.y-1.734)*60.);
    col*=occ*contact*(.79+wear*.38+cloth*weave*.155);
    col*=1.-cloth*.44;
    // A narrow edge light catches the rolled shoulders and shin ridges.
    col+=cool*pow(max(0.,dot(R,normalize(vec3(-.83,.49,-.53)))),21.)*gloss*.36;
    col*=.62+.38*smoothstep(.0,.155,abs(local.x)+.037)*smoothstep(-.06,.085,local.z+.094);
    // Grazing reflections from the case have a softer falloff on
    // aramid and leather than on the machined edges.
    float top=smoothstep(.83,1.71,local.y);
    float softbox=pow(max(0.,dot(R,normalize(vec3(-.28,.91,.24)))),11.);
    float fresnel=.032+.38*pow(1.-facing,4.);
    float fabric=1.-edgeFibre*.66;
    col+=cool*(softbox*.147+max(N.y,0.)*rim*.46)*(.52+top*.74)*fabric;
    col+=cool*fresnel*pow(max(0.,R.y),3.)*.62*fabric;
    col*=.813+.187*top;
    col*=1.+.41*(wear-.5)+.26*edgeFibre*weave;
    col*=.32+.68*smoothstep(0.,.08,local.y);
    if(gloss<0.)col=surface.rgb*(.41+.59*fill+.48*key);
    gl_FragColor=vec4(col,1.);
    #include <colorspace_fragment>
   }`
 })
}

type XY=[number,number]

// All dimensions in centimetres. Pack the individual plates, gauntlets and
// soft parts into a single indexed draw per suit, including the mirrored half.
export function buildArmour(id:number,material:T.ShaderMaterial){
 const {plate,trim,base,cape,belt}=suits[id]
 const heavy=id===0,knight=id===1,detective=id===2,zur=id===3,classic=id===4,red=id===5
 const dark='#101116',seam='#090a0d',joint='#222329',steel='#746f65'
 const gauntlet=heavy?plate:trim,mask=heavy?'#76695c':detective?'#222024':trim
 const positions:number[]=[],normals:number[]=[],finish:number[]=[],indices:number[]=[]
 const tint=new T.Color()
 let mirror=1
 function include(g:T.BufferGeometry,color:string,gloss=.55){
  const p=g.getAttribute('position'),n=g.getAttribute('normal'),idx=g.index,offset=positions.length/3
  tint.set(color)
  for(let i=0;i<p.count;i++){
   positions.push(mirror*p.getX(i),p.getY(i),p.getZ(i))
   normals.push(mirror*n.getX(i),n.getY(i),n.getZ(i))
   finish.push(tint.r,tint.g,tint.b,gloss)
  }
  for(let i=0;i<(idx?idx.count:p.count);i+=3)for(let k=0;k<3;k++){
   const j=i+(mirror<0?2-k:k)
   indices.push(offset+(idx?idx.getX(j):j))
  }
  g.dispose()
 }
 function pair(fn:()=>void){
  fn();mirror=-1;fn();mirror=1
 }
 function block(x:number,y:number,z:number,w:number,h:number,d:number,color:string,r=.38,angle=0,yaw=0,gloss=.51){
  const g=new RoundedBoxGeometry(w,h,d,1,r)
  g.rotateZ(angle);g.rotateY(yaw);g.translate(x,y,z);include(g,color,gloss)
 }
 function oval(x:number,y:number,z:number,w:number,h:number,d:number,color:string,gloss=.32,angle=0){
  const g=new T.SphereGeometry(1,14,10)
  g.scale(w,h,d);g.rotateZ(angle);g.translate(x,y,z);include(g,color,gloss)
 }
 // Bend a bevelled emblem or buckle to the surface it is attached to.
 function panel(outline:XY[],face:(x:number,y:number)=>number,depth:number,color:string,gloss:number,bevel=.13){
  const shape=new T.Shape(outline.map(([x,y])=>new T.Vector2(x,y)))
  const raw=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSize:bevel,bevelThickness:bevel,bevelSegments:2})
  const g=new TessellateModifier(1.55,10).modify(raw)
  const p=g.getAttribute('position'),n=g.getAttribute('normal')
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i)
   p.setZ(i,p.getZ(i)+face(x,y)-depth)
   const dx=(face(x+.05,y)-face(x-.05,y))*10
   const dy=(face(x,y+.05)-face(x,y-.05))*10
   n.setXYZ(i,n.getX(i)-n.getZ(i)*dx,n.getY(i)-n.getZ(i)*dy,n.getZ(i))
  }
  g.normalizeNormals();include(g,color,gloss)
  raw.dispose()
 }
 function cord(points:number[][],radius:number,color:string,gloss=.48){
  const path=new T.CatmullRomCurve3(points.map(([x,y,z])=>new T.Vector3(x,y,z)))
  include(new T.TubeGeometry(path,points.length*3,radius,6),color,gloss)
 }
 const {body,wrap}=tailoring(include)
 const bell=(v:number)=>Math.exp(-v*v)
 const satin=heavy?.5:zur?.19:classic?.29:.34
 const rib=(skin:Skin,y:number,a:number,b:number,r:number,color:string,lift=.1,slope=0)=>{
  const path=Array.from({length:15},(_,j)=>skin(T.MathUtils.lerp(a,b,j/14),y+slope*j/14,lift))
  cord(path,r,color,.26)
 }
 // A single undersuit follows the back, natural waist, ribcage and
 // trapezius. Forward offsets place the sternum in front of the pelvis.
 const torso=body([
  [89.8,4.9,6.7,.8],[92,11.2,9.5,-.8],[96,16.6,12.2,-1.7],[100.6,18.85,13.2,-1.96],
  [105,18.23,12.44,-1.56],[112,16.73,11.72,-.53],[118,16.1,11.35,.23],
  [124,16.68,11.53,.48],[129,17.56,11.94,.56],[134,19.54,12.58,.41],
  [141,21.25,13.41,.1],[147,22.25,14.38,.06],[151,22.59,14.33,-.31],
  [157,22.7,13.15,-.84],[161,22.42,12.06,-1.14],[163,21.3,11.06,-1.2],
  [165,18.32,10.39,-1.27],[167.6,12.18,9.37,-1.11],[170.8,8.48,8.04,-.19]
 ],base,.132,.907,(a,y)=>{
  const chest=bell((Math.abs(a)-28)/24)*bell((y-149)/8.1)
  const lats=bell((Math.abs(a)-117)/19)*bell((y-144)/15)
  return .86*chest+1.08*lats-.41*bell(a/6)*bell((y-149)/9)
 },54)
 // The collar is open above the larynx. Its diagonal ribs run out
 // into the clavicle rather than ending at a horizontal neck joint.
 const neckStart=positions.length
 const throat=body([[160,13.43,10,-1.36],[164,11.34,10.12,-.73],[167,9.8,9.52,-.58],
  [170.6,8.48,8.65,-.67],[173,7.92,7.68,-.74],[175.03,7.47,6.37,-.97]],dark,.108)
 // The upper lining of the collar is inside the cowl, in full shade.
 // Do not reflect the overhead light out through the empty face opening.
 for(let i=neckStart;i<positions.length;i+=3){
  if(positions[i+1]>175 && normals[i+1]>.99){
   const k=i/3*4
   finish[k]=.0006;finish[k+1]=.0008;finish[k+2]=.002;finish[k+3]=-1
  }
 }
 pair(()=>{
  wrap(throat,[[2,163,166],[18,164,170.12],[41,165,172.13],[69,168,174.21],[123,170,175],[178,168,175]],mask,.224,.49,.23,.35)
  wrap(torso,[[.8,154,162.66],[12,157.42,166.32],[27,159.18,168],[51,158.3,166.9],[78,156.32,163],[112,158.7,163]],trim,.3,.66,.29)
  for(let i=0;i<4;i++)rib(throat,166.83+i*1.36,0,51,.197,joint,.46,1.71)
  cord([[.46,161.6,10.36],[1.27,165.28,10.14],[4.76,168.95,7.41],[7.43,172.51,4.21]],.383,mask,.25)
 })
 // Dip the open front edge behind the lower lip of the mask. A taller
 // rear neck protects the nape without showing inside the jaw aperture.
 for(let i=neckStart;i<positions.length;i+=3){
  const f=T.MathUtils.smoothstep(positions[i+1],168,175)
  positions[i+1]+=f*(1.43-3.93*T.MathUtils.smoothstep(positions[i+2],-1.89,3.68))
  positions[i+2]+=f*1.37
 }
 cowl(include,mask,heavy)
 const ear=heavy?204:zur?211:detective?208:classic?210:red?205.5:207.6
 pair(()=>{
  body([[189.16,1.48,2.63,1.21,7.92],[192.44,2.39,3.97,1.06,7.41],
   [195.34,2.37,3.61,.82,7.35],[198.53,1.71,2.76,.24,7.88],
   [ear-1.67,.425,1.07,-.78,8.73],[ear,.052,.066,-1.02,8.97]],mask,.32,heavy?.54:.88,undefined,18)
  if(heavy||red){
   const temple=heavy?10.27:9.01
   block(temple,185.22,1.15,1.53,7.41,6.43,mask,.6,-.04)
   for(let j=0;j<3;j++)block(temple+.83,183.17+j*1.44,1.42,.1,.44,4.37,seam,.04)
  }
 })
 if(detective||zur||heavy){
  const collar=body([[161,16,11,-2.41],[168,11.52,10.32,-1.63],[176,13.21,10.72,-2.37],[179,13.71,10.31,-2.81]],'',.21)
  wrap(collar,[[38,162,164],[65,163,174],[102,165,178.5],[180,164,179],
   [258,165,178.5],[295,163,174],[322,162,164]],trim,.27,.57,.24)
 }
 // Separate left and right breastplates ride above a dark floating
 // gasket. The lower edge curves up and away from the arm socket.
 const cuirass=heavy?1.98:detective?1.48:1.07
 const chestColor=zur?'#a81930':plate
 pair(()=>{
  wrap(torso,[[.64,140.56,157.62],[7,139.44,160.26],[28,137.96,162.26],[49,138.75,161.13],
   [68,142.47,158.11],[79,146,152.71]],dark,.22,.54,.31,.55)
  wrap(torso,[[.64,141.68,156.12],[5.11,141.12,158.91],[22,139.74,161.82],
   [35,139.38,161.12],[48,140.63,159.43],[62,145.21,157.14],[71,150.74,154.12]],
    chestColor,satin,cuirass,.38,.73,(_a,_y,u,v)=>.5*bell((v-.27)/.32)*Math.sin(u*3.14))
  if(!classic&&!zur){
   wrap(torso,[[3,157.41,159.72],[14,158.46,162.64],[35,158.54,163.45],[57,155.67,162.12],[70,155.06,159.1]],
    detective?plate:trim,.35,cuirass+.23,.18,.38)
  }
  if(knight||detective||heavy){
   // Recessed channels and a separately fitted outer chest leaf.
   // Leave clearance around the lower corners of the bat crest.
   const toe=heavy?2.58:1.51
   const border=[torso(5,142.1,toe),torso(22,140.42,toe+.1),torso(37,140.67,toe-.22),
    torso(49,142.48,toe+.21),torso(60,146.7,toe+.2),torso(64,152.8,toe)]
   cord(border,heavy?.268:.174,heavy?trim:seam,.24)
   if(knight)wrap(torso,[[6,144.02,146.86],[11,142.6,149.4],[23,141.87,151.43],[35,141.71,151.46],
    [49,143.86,149.66],[59,147.41,151.17]],'#30343a',.204,1.75,.39,.61)
   if(heavy||detective){
    cord([torso(11,160.44,toe),torso(27,161.23,toe+.31),torso(46,159.7,toe+.42),torso(56,157.65,toe+.44)],.211,trim,.42)
    for(const [a,y] of [[24,159.64],[53,157.79],[51,143.68]])oval(...torso(a,y,toe+.18),.27,.27,.27,steel,.51)
   }
  }
  if(knight||classic){
   cord([torso(3,140.5,1.16),torso(22,138.88,.99),torso(43,138.76,1.02),torso(58,140.91,1),torso(71,146.7,.93)],.236,trim,.34)
  }
  // Overlapping lames taper into the obliques. Leave the ribbed
  // stretch panels exposed at both sides of the waist.
  for(let i=0;i<3;i++){
   const y=114.3+i*7.72
   wrap(torso,[[38,y+1,y+4.38],[49,y+1.79,y+8.36],[63,y+4.12,y+10.32],
    [82,y+7.23,y+11.76],[106,y+7.84,y+10.48]],heavy?trim:knight?joint:base,.244,.84,.36,.62)
  }
  wrap(torso,[[.8,111.22,121.82],[13,111.32,121.86],[28,111.77,119.48],[43,111.89,116.25],[55,112.65,114.53]],trim,.26,.91,.31,.52)
  for(let i=0;i<3;i++){
   const y=122.54+i*6.37,width=34+i*2.71,slant=knight?5.57+i*.56:2.47+i*.37
   if(heavy||detective){
    const h=6.98
    wrap(torso,[[.42,y,y+h],[18,y-1.23,y+h-1.23],[43,y-4.14,y+h-4.18],
     [61,y-3.22,y+h-3.31],[72,y-.17,y+h-2]],chestColor,satin,1.76,.21,.48,(_a,_y,_u,v)=>.66*(1-v))
   }else{
    wrap(torso,[[.74,y,y+6.14],[5,y-.27,y+6.01],[width*.75,y-slant*.65,y+6.03-slant*.6],
     [width,y-slant+.02,y+5.74-slant],[width+4,y-slant+.81,y+3.83-slant]],
     knight?trim:chestColor,knight?.313:satin,.89,classic||zur?.49:.34,.43)
   }
  }
  wrap(torso,[[61,113,121],[80,114,123.5],[120,115,128],[158,115,126.5],[177,115,120]],base,.18,.38,.39)
 })

 // Conform the insignia to the curve of the sternum and tuck the
 // outer wing tips into the upper chest rather than a flat badge.
 const badge=(x:number,y:number)=>16.34+cuirass-.0141*x*x-.027*(y-149.55)**2+.14*bell(x/4)
 if(classic||zur){
  const oval:XY[]=Array.from({length:52},(_,i)=>{
   const a=i*Math.PI/26
   return [Math.sin(a)*(classic?10.96:10.07),152.86+Math.cos(a)*5.07]
  })
  panel(oval,badge,1.94,'#cf9f47',.47)
 }
 const wing:XY[]=heavy?[[0,5],[1.7,6],[3.1,4],[20,3.6],[17,0],[16,-3],[5,-2],[0,-7]]:
  red?[[0,3.31],[2,5.1],[2.4,3.51],[15,3],[20,-1.07],[14,.58],[7,-1.4],[2.3,-3],[0,-10]]:
  detective?[[0,1.1],[3,3.1],[13,6.5],[19.1,5.88],[17.81,3.4],[6.4,0],[1.3,-3.8],[0,-6.4]]:
  [[0,2.22],[1.18,4.53],[1.43,1.82],[5.13,1.83],[6.84,3.47],[18.81,3.89],[15.54,2.22],[13.76,.64],[13.14,-.81],[13.53,-2.07],[9.8,-1.95],[7.24,-2.34],[4.12,-3.36],[2.22,-4.84],[0,-8.21]]
 const insignia=classic?.485:zur?.854:knight?1.01:.959
 const crest=wing.concat(wing.slice(1,-1).reverse().map(([x,y])=>[-x,y] as XY))
 panel(crest.map(([x,y])=>[x*insignia,153.24+y*insignia]),(x,y)=>badge(x,y)+(classic||zur?.43:.21),
  2.63,red?trim:knight?'#10141a':seam,knight?.27:.365,.119)
 if(heavy){
  // Leather harness follows the breastplate back underneath the mantle.
  const line=new T.CatmullRomCurve3([
   [-15.96,121,-4],[-18.88,122,3.68],[-17.41,124.51,9.85],[-13.07,128,14.33],
   [-9.56,131,15.46],[-4,138,16.69],[2,145,18.57],[7.58,152.51,18.51],
   [12.42,158,15.49],[16.47,162,10.92],[18.71,165.76,4.84],[19,165.32,-2.15],[20.8,158.1,-8.68]
  ].map(([x,y,z])=>new T.Vector3(x,y,z)))
  const leather=new T.PlaneGeometry(4.73,1,10,60),p=leather.getAttribute('position')
  for(let j=0;j<=60;j++){
   const center=line.getPoint(j/60),dir=line.getTangent(j/60)
   // Rotate the width of the strap over the shoulder and around the side.
   const normal=new T.Vector3(center.x/25,T.MathUtils.smoothstep(center.y,155,166),center.z/16).normalize()
   const side=dir.cross(normal).normalize()
   for(let i=0;i<=10;i++){
    const point=center.clone().addScaledVector(side,(i-5)*.456)
    point.addScaledVector(normal,-Math.pow((i-5)/5,6)*.43)
    p.setXYZ(j*11+i,point.x,point.y,point.z)
   }
  }
  leather.computeVertexNormals()
  include(leather,'#483426',.25)
  for(const s of [-1,1]){
   const thread=[]
   for(let j=0;j<=60;j++){
    const k=j*11+(s===1?9:1)
    thread.push([p.getX(k),p.getY(k),p.getZ(k)+.15])
   }
   cord(thread,.118,'#996e46',.31)
  }
  block(7.5,152.41,18.77,5.56,5.72,1.13,steel,.37,-.76)
  block(7.5,152.41,19.37,3.61,3.36,.19,trim,.16,-.76)
 }
 // The strap sits just above the hip bones and dips into the clasp.
 // Grouped pouches follow the side of the waist with an exposed webbing
 // interval either side of the buckle.
 const beltStart=positions.length
 const utility=body([[105.6,17.66,13.06,-.36],[106.25,18.94,13.36,-.38],
   [112.95,18.18,12.95,-.33],[113.52,17.54,12.42,-.29]],dark,.17,.88)
 pair(()=>{
  wrap(utility,[[1,106.12,112.72],[34,106.48,112.98],[84,106.9,113.26],[179,106.5,113.3]],belt,.32,.26,.11,.18)
  const modules=heavy||detective?[29,48,68,89,111,134,154]:[30,47,64,88,109,128,147,165]
  modules.forEach((angle,i)=>{
   const a=angle*Math.PI/180
   const [x,,z]=utility(angle,109.68,.72)
   const h=heavy||detective?8.32:i===3?7.64:5.88
   const w=heavy||detective?4.73:4.02
   const y=109.22+.93*Math.sin(a)-(h-6)*.21
   const place=(y:number,depth:number,width:number,height:number,d:number,color:string,r:number)=>
    block(x+depth*Math.sin(a),y,z+depth*Math.cos(a),width,height,d,color,r,0,a,.41)
   place(y,.08,w,h,2.78,belt,.31)
   if(i<6){
    place(y+h*.246,1.49,w-.18,h*.413,.52,belt,.19)
    place(y+h*.042,1.77,1.46,.32,.19,trim,.06)
    place(y-h*.405,1.4,w-.32,.145,.11,heavy?trim:joint,.02)
    for(const s of [-1,1])oval(x+1.72*Math.sin(a)+s*1.47*Math.cos(a),y+h*.354,z+1.72*Math.cos(a)-s*1.47*Math.sin(a),.144,.144,.144,steel,.41)
   }
  })
  const [x,,z]=utility(19.3,109.57,1.14)
  block(x,109.26,z,1.38,6.36,1.2,belt,.29,0,.32,.54)
 })
 const clasp=(x:number)=>14.86-.048*x*x
 panel([[-6.54,111.85],[-4.28,112.5],[4.28,112.5],[6.54,111.85],[4.47,106.6],[2.93,105.41],[-2.93,105.41],[-4.47,106.6]],clasp,1.86,belt,.52,.23)
 oval(0,109,14.86,3.26,3.06,.51,dark,.27)
 oval(0,109,15.02,2.65,2.63,.59,belt,.57)
 oval(0,109,15.45,2.1,2.11,.46,trim,.28)
 oval(0,109,15.74,1.56,1.56,.22,dark,.23)
 for(const s of [-1,1]){
  panel([[s*3.24,111.43],[s*5.68,111.43],[s*4.73,107.61],[s*3.47,106.66]],x=>clasp(x)+.11,.24,heavy?trim:belt,.36,.06)
  oval(s*4.72,110.67,clasp(4.72)+.25,.19,.19,.19,trim,.41)
 }
 for(let i=beltStart;i<positions.length;i+=3){
  const side=Math.abs(positions[i])/21
  positions[i+1]+=side*side*1.4-.78
 }
 pair(()=>{
  wrap(torso,[[1.2,91.74,104.6],[17,94,104.87],[36,99.18,105.23],[59,101.7,105.28],[77,100.68,105.5]],
    zur?cape:base,.165,.53,.3,.59)
  wrap(torso,[[38,99.5,101.2],[58,99.24,104.96],[74,98.06,104.92],[97,96.91,104.7],[122,99.23,104.36]],
   heavy||detective?trim:base,.179,.47,.17,.41)
 })
 // The upper arm hangs back from the shoulder. The forearm comes
 // forward and the little finger turns inward at the bottom of the cuff.
 pair(()=>{
  const sleeveStart=positions.length
  const fabric=zur?'#b88939':base
  const broad=heavy?1.51:detective?.5:0
  const elbow=29.04+broad
  const wrist=elbow+(heavy?2.23:knight?1.83:.97)+(mirror<0?.77:0)
  const arm=body([
   [90.6,3.36,4.35,6.43,wrist],[94.24,3.52,4.19,5.63,wrist+.12],
   [100,4.26,4.97,3.66,wrist+.38],[108,5.64,6.21,1.37,wrist+.03],
   [113.4,5.86,6.71,-.62,elbow+.99],[117.3,5.71,6.28,-1.95,elbow+.72],
   [121.47,5.19,5.47,-3.04,elbow],[124.7,5.25,5.66,-3.16,elbow-.44],
   [130.6,5.81,6.95,-2.95,elbow-1.31],[136.51,6.4,7.92,-2.14,elbow-2.72],
   [142.3,6.24,7.81,-1.68,elbow-4.04],[147.1,6.99,8.31,-1.16,elbow-5.07],
   [152,7.94,9.33,-.94,elbow-6.17],[156.26,7.48,8.84,-1.15,elbow-6.76],
   [161.25,6.06,7.92,-1.39,elbow-7.99],[164.39,4.18,5.81,-1.41,elbow-9.97],
   [165.73,2.61,3.5,-1.4,elbow-11.64]
  ],fabric,.15,.986,(a,y)=>.71*bell((a+8)/35)*bell((y-136)/7)
   +.77*bell((a-136)/44)*bell((y-139)/9)+.56*bell((a-41)/25)*bell((y-115)/7.62))
  if(!zur){
   const pad=heavy?2.31:detective?1.64:1.18
   const shoulder=red?joint:plate
   // The cap crosses the deltoid on a diagonal. A free lower lame
   // protects the outside of the arm without closing the armpit.
   wrap(arm,[[-25,148,151],[0,145.4,158],[28,141.9,158.8],[68,140.85,155.1],
    [103,141.45,155.23],[148,144.12,154.7],[186,147.91,153.31]],trim,.267,pad*.78,.38,.58)
   wrap(arm,[[-31,151.8,155],[-7,150.69,161.42],[13,147.74,164.61],[42,144.98,165.1],
    [79,144.74,165.25],[129,147.32,164.95],[166,149.39,161.52],[191,150.61,155.2]],
     shoulder,satin,pad,.32,.9)
   if(knight||classic){
    wrap(arm,[[-8,153.48,154.41],[21,149.36,157.91],[54,146.9,161.26],
     [91,147.12,160.29],[137,149.17,154.33],[151,150.14,151.02]],
     knight?trim:plate,.327,pad+.38,.32,.39)
    cord([arm(-3,152.5,pad+.42),arm(19,149,pad+.39),arm(57,146.41,pad+.26),arm(91,146.91,pad+.04),arm(139,149.52,pad+.1)],.157,seam,.21)
   }
   if(heavy||detective||red){
    for(let i=0;i<3;i++){
     const y=140.06+3.87*i
     wrap(arm,[[3,y+2,y+3.73],[35,y-.22,y+3.65],[83,y-1.34,y+2.47],[146,y,y+3.92],[175,y+2.5,y+4.06]],
      shoulder,satin,pad+.18,.08,.35,(_a,_y,_u,v)=>.46*(1-v))
    }
    for(const a of [24,108])oval(...arm(a,149,pad+.64),.314,.314,.314,steel,.67)
   }
   if(!classic){
    wrap(arm,[[-36,134.18,138.46],[-12,131,146.39],[17,128.86,144.73],[46,130.23,140.51],[63,134.62,139.76]],
     trim,.249,.49,.38,.55)
    wrap(arm,[[64,128.79,134.15],[89,126.17,140.03],[123,129.13,143.08],[159,134.94,143.44],[190,139.6,142.13]],joint,.265,.45,.27)
   }
  }
  for(let i=0;i<5;i++)rib(arm,119.1+i*1.15,-85,91,.228,base,.065,1.22)
  wrap(arm,[[44,119,121.2],[73,117.73,125.1],[116,115.4,127.3],[168,115.04,128.81],[214,118.23,125.3]],trim,.259,.75,.69)
  // The flared vambrace follows the radius and stops above the flexion crease.
  wrap(arm,[[-96,93,115.45],[-64,92.3,115.69],[-18,91.45,118.62],[36,91.34,119.21],
   [85,92.26,117.63],[156,94.87,116.9],[205,94.62,116.44],[260,93.3,115.26]],gauntlet,.29,.94,.28,.47)
  for(const y of [93.27,95.36])rib(arm,y,-80,239,.28,joint,1.04,2.12)
  if(knight||red){
   for(let j=0;j<3;j++){
    const y=97.5+j*5.34
    wrap(arm,[[2,y+1,y+2.84],[26,y-.46,y+3.38],[55,y-1.31,y+3.22],[84,y+.06,y+4.18],[115,y+2.16,y+5.18]],
     gauntlet,.304,1.94,.09,.26)
   }
  }
  if(!detective){
   wrap(arm,[[-39,101.02,111.17],[-17,96.34,115.88],[9,93.12,117.78],[45,95.31,118.8],[76,100.84,115.25],[98,105.12,113.55]],
    gauntlet,satin,1.46,.43,.48,(_a,_y,u)=>.33*bell((u-.46)/.11))
  }else{
   for(let j=-2;j<=3;j++){
    const a=j*13
    cord([arm(a,95,1.12),arm(a+1,100,1.53),arm(a+2,109,1.57),arm(a+3,117.41,1.08)],.41,steel,.39)
   }
  }
  for(let j=0;j<3;j++){
   const y=98.62+j*5.82
   if(heavy){
    wrap(arm,[[-76,y+1,y+4],[0,y,y+5.41],[52,y-.12,y+5.62],[119,y+1.01,y+6.24],[179,y+1,y+5.66]],
     plate,satin,1.77,.15,.35)
   }else{
    const [x,,z]=arm(94,y,.24)
    panel([[x-.32,y-1.53],[x+2.19,y-.56],[x+5.54+j*.67,y+5.14],
     [x+4.31,y+.27],[x+2.27,y-2.27],[x-.25,y-3.11]],(px,py)=>z-.39*(px-x)-.217*(py-y),1.24,gauntlet,.362)
   }
  }

  // Glove backs face outward, thumbs forward. The proximal knuckles
  // follow an arc and the three finger joints progressively curl inward.
  const palm=wrist-.61
  const glove=body([[82.26,2.21,3.86,8.23,palm-.19],[84.28,2.92,4.87,8.46,palm],
   [87.27,3.2,5.13,8.22,palm+.02],[91.35,3.42,4.21,6.84,wrist-.11],
   [94,3.57,4.15,5.76,wrist]],dark,.169,.89)
  wrap(glove,[[3,86.81,90],[38,84.67,91.51],[97,83.73,92.63],[136,84.19,92.51],[174,86.01,91.77]],
   gauntlet,.31,.62,.28,.45)
  for(let j=0;j<4;j++){
   const z=5.17+j*2.23,knuckle=[84.48,83.95,83.51,84.01][j]
   const x=palm+.19+(j-1.5)*.46,tip=knuckle-[6.36,7.81,8.79,8.18][j]
   const curl=mirror===1?1:.76
   body([[tip,.41,.42,z+1.05,x-3.95*curl],[tip+.56,.93,.94,z+1.11,x-3.54*curl],
    [tip+1.84,.99,1.05,z+.83,x-2.14*curl],[knuckle-3.61,1.09,1.11,z+.65,x-.43*curl],
    [knuckle,1.26,1.18,z,x+.37],[knuckle+2.47,1.24,1.23,z-.17,x+.61]],dark,.191,.92,undefined,12)
   oval(x+1.86,knuckle+.81,z,.93,1.61,1.02,gauntlet,.33,-.16)
   oval(x+.59,knuckle-3.04,z+.62,.41,1.17,.88,mask,.264,-.21)
  }
  body([[80.7,.49,.57,13.07,palm-4.37],[81.64,1.19,1.29,13.71,palm-4.14],
   [84.35,1.46,1.57,13.92,palm-3.53],[86.42,1.75,1.91,13.06,palm-2.41],
   [89.77,1.66,2.34,10.78,palm-1.69],[91.47,1.24,1.3,10.37,palm-.88]],dark,.19,.98,undefined,18)
  // The two gloves settle at slightly different angles on the stand.
  for(let i=sleeveStart;i<positions.length;i+=3){
   const y=positions[i+1]
   const relax=1-T.MathUtils.smoothstep(y,83,122)
   positions[i]+=mirror*relax*(mirror<0?-.54:.31)
   positions[i+2]+=mirror*(1.66*relax+.42*bell((y-123)/11))
  }
 })
 // The quads taper into the patella. Both feet rest outside the hip line.
 // A higher lateral calf, lower medial calf and slim Achilles give a
 // different silhouette from the front, side and rear.
 const legsStart=positions.length
 pair(()=>{
  const boot=heavy?plate:red?joint:trim
  const fabric=zur?plate:base
  const ankle=17.1,foot=ankle+.12
  const leg=body([
   [6,4.69,5.49,-1.89,ankle],[11,4.76,5.81,-1.95,ankle],[15,4.38,5.58,-2.08,16.92],
   [21,4.69,5.98,-2.44,16.53],[29,5.83,7.48,-2.62,15.84],[35,6.5,8.15,-2.73,15.31],
   [39.4,6.86,8.29,-2.33,14.86],[44,6.26,7.44,-1.07,14.33],[48.6,5.68,6.48,.66,13.83],
   [53.4,6.12,6.98,1.39,13.24],[57.2,6.27,7.22,1.51,12.93],
   [62.8,6.99,8.18,1.09,12.44],[71,8.39,9.47,.1,11.87],[78.4,9.46,10.74,-.51,11.32],
   [86.18,10.04,11.73,-1.32,10.51],[93,10.21,12.03,-1.78,9.45],
   [98.71,9.78,11.92,-1.82,8.93],[103.38,8.48,10.96,-1.56,8.78]
  ],fabric,.148,.972,(a,y)=>{
   const quads=bell((y-74.8)/13.1)*bell((a-16)/27)+.93*bell((y-62.65)/5.74)*bell((a+39)/26)
   const calf=.87*bell((y-34)/6)*bell((a+122)/32)+.74*bell((y-40)/5.3)*bell((a-119)/41)
   return quads+calf+.57*bell((y-53)/4.2)*bell(a/24)
  },40)
  if(!zur){
   const cuisse=heavy||red||detective?plate:classic?base:trim
   // Long diagonal seams avoid a hard circular break at the hips.
   wrap(leg,[[-14,80.61,88.4],[-3,70.04,91.21],[17,63.37,94.57],[37,64.78,96.59],[64,72.65,98.31],
    [84,81.85,98.43],[98,89.5,97.1]],cuisse,heavy?.41:.234,heavy?1.43:.62,.29,.69)
   wrap(leg,[[-59,66.12,74.66],[-42,61.37,80.32],[-22,62.58,85.44],[-9,67.36,75.84],[1,69.09,72.37]],
    heavy?plate:base,.195,.48,.17,.47)
   wrap(leg,[[42,61.86,64.73],[62,60.04,69.73],[87,62.64,82.54],[111,68.27,89.91],[129,78.16,90.25]],trim,.214,.48,.19)
   if(heavy||detective||red){
    for(const y of [71.6,85.41])wrap(leg,[[-47,y,y+1.52],[0,y-1.48,y+.39],[76,y-.16,y+1.45],
     [184,y+1.35,y+3.19],[229,y,y+1.52]],heavy?trim:joint,.23,heavy?1.84:1.02,.07,.31)
    const [x]=leg(90,80.43,2.04)
    block(x,80,-.26,3.17,15.16,9.38,trim,.68,.012,0,.27)
    block(x+1.46,84.73,.23,.73,4.08,8.46,boot,.32,.012,0,.23)
   }
  }
  for(let j=0;j<4;j++)rib(leg,49.72+j*1.72,97,253,.248,base,.025)
  // Patella, flanking tendons and the ridge running down the tibia.
  wrap(leg,[[-86,52,55],[-62,49.34,58.4],[-29,46.95,60.54],[14,46.31,61.86],[46,48.63,60.34],
   [82,51.34,58],[102,52.87,55.24]],joint,.189,.76,.17,.51)
  wrap(leg,[[-63,52.1,56.42],[-43,50.18,58.36],[-17,48.28,59.21],[14,48.09,59.5],
   [33,49.34,59.31],[57,51.54,58.01],[74,53.57,55.42]],boot,.316,1.23,.42,.34,(a,y)=>.47*bell((a-7)/26)*bell((y-53.5)/4.1))
  if(detective||heavy)rib(leg,56.74,-49,55,.31,trim,1.94,.93)
  wrap(leg,[[-93,9,43.5],[-44,9.15,46.37],[4,8,45.6],[63,9.06,48.08],[127,9,46.42],
   [176,9,43.43],[219,9,43.71],[267,9,43.51]],boot,.24,.64,.17,.39)
  wrap(leg,[[-52,33.71,44.65],[-37,23.44,48.71],[-12,15.34,46.24],[14,13.72,46.91],
   [32,20.6,48.43],[58,31.33,49.31],[76,37.82,46.55]],red?plate:boot,.329,1.04,.4,.48,
    (a,y)=>.77*bell((a-.41*(y-25))/11))
  if(!zur){
   cord([leg(24,19,1.04),leg(42,28,1.36),leg(53,35,1.22),leg(58,43,1.24),leg(66,47,1.11)],.185,trim,.32)
   wrap(leg,[[-53,48.13,50.23],[-24,46.53,49.12],[4,45.91,47.6],[46,47.53,49.1],[77,49.35,51.04]],trim,.27,1.2,.13,.38)
  }
  if(heavy)for(let j=0;j<3;j++)rib(leg,22+j*6.72,-58,175,.46,trim,1.47,2.06)
  for(let j=0;j<3;j++)rib(leg,13.92+j*1.36,-76,148,.26,boot,1.1,-.64)
  // Outsole, toe box, vamp and heel cup follow the same arch.
  const shoe=body([[1.63,5.89,14.58,4.89,foot],[3.45,6.06,14.67,4.89,foot],
   [5.24,5.92,14.03,4.28,foot],[6.98,5.59,11.97,2.73,foot],
   [9.51,5.28,8.65,.05,foot],[12.11,5.08,6.93,-1.16,ankle],
   [15.29,4.71,6.01,-1.84,ankle]],boot,.256,.753)
  body([[0,5.91,14.64,4.94,foot],[.64,6.27,14.97,4.86,foot],
   [1.85,6.34,15.04,4.79,foot],[2.35,6.15,14.86,4.81,foot]],red?trim:seam,.189,.58)
  wrap(shoe,[[-74,2.41,4.19],[-41,2.42,6.11],[0,2.47,6.32],[51,2.37,5.87],[82,2.37,3.33]],boot,.32,.37,.14,.3)
  for(let j=0;j<4;j++)rib(shoe,7.21+j*1.34,-44,52,.178,trim,.14)
 })
 // Turn the toes out around the ankles, without rotating the cape.
 for(let i=legsStart;i<positions.length;i+=3){
  const side=Math.sign(positions[i]),y=positions[i+1]
  const angle=side*(side>0?.183:.144)*(1-T.MathUtils.smoothstep(y,9,28))
  if(!angle)continue
  const c=Math.cos(angle),s=Math.sin(angle),pivot=side*17.1
  const x=positions[i]-pivot,z=positions[i+2]+2
  positions[i]=pivot+c*x+s*z
  positions[i+2]=c*z-s*x-2+side*1.54*(1-T.MathUtils.smoothstep(y,9,28))
  const nx=normals[i],nz=normals[i+2]
  normals[i]=nx*c+nz*s;normals[i+2]=nz*c-nx*s
 }
 // A single yoke runs from clasp to clasp across the nape. Tuck the
 // first row of cloth into that seam before letting the pleats open.
 wrap(torso,[[16,164.55,166],[36,161.56,167.46],[59,159.98,167.93],[91,160.69,168.33],
  [124,158.4,169.2],[157,160.2,169.4],[180,161,169.7],[203,160.2,169.4],
  [236,158.4,169.2],[269,160.69,168.33],[301,159.98,167.93],[324,161.56,167.46],[344,164.55,166]],
  cape,.196,1.43,.86,.71)
 pair(()=>{
  for(let k=0;k<3;k++)cord([[7.84,166.11+k*.68,7.69-k*2.07],[13.58,164.63+k*.81,8.47-k*1.51],
   [18.5,163.17+k*.65,5.1-k*1.51],[19.2,161,1.8-k*1.06]],.55,cape,.21)
 })
 const verts:number[]=[],faces:number[]=[]
 const rows=68,cols=100,spread=zur?47:classic?43:red?36:heavy?32:detective?26:25
 const ease=T.MathUtils.smoothstep
 for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
  const u=i/cols*2-1,v=j/rows,edge=Math.abs(u)
  const phase=u*Math.PI*7+.68*Math.sin(13*u+2.41*v)+.27*Math.sin(27*u-1.9*v)
  const fold=Math.cos(phase)+.27*Math.cos(2*phase)
  const hem=(red?29:5)+(1-Math.cos(u*Math.PI*6))*(zur?6.57:classic?4.3:1.89)+edge**3*5.12
  const top=165.93-3.57*edge**1.7
  const y=T.MathUtils.lerp(top,hem,v)
  const [sx,,sz]=torso(180-54*u,top,.52)
  const fall=top-y,fan=ease(fall,0,29)
  const width=Math.min(28,spread)+(spread-Math.min(28,spread))*v**1.27
    -(knight||detective?5.21:heavy?3.17:0)*bell((v-.33)/.28)
  const x=T.MathUtils.lerp(sx,u*width,fan)+.92*Math.sin(phase+1.2)*v+1.66*v*Math.sin(v*3.3)
  // First clear the pauldrons, then spread laterally. The inward peaks
  // of the folds must clear the elbows and the belt as well as the back.
  const back=-17.89-6.25*v+edge**2*3.11+.56*Math.sin(v*3.71+u*11)
  const z=T.MathUtils.lerp(sz,back,1-Math.exp(-fall*(.071+.094*ease(fall,3,13))))
    +fold*(1.02+v*1.78)*ease(fall,4,24)
  verts.push(x,y,z)
  const k=j*(cols+1)+i
  if(j*i)faces.push(k-cols-2,k-1,k,k-cols-2,k,k-cols-1)
 }
 const drape=new T.BufferGeometry().setIndex(faces)
 drape.setAttribute('position',new T.Float32BufferAttribute(verts,3));drape.computeVertexNormals()
 include(drape,cape,.128)
 // More clearance beneath rigid plating around the ribs and waist, less
 // under the lighter field suit. Taper back to the same boots and cowl.
 if(heavy||detective||red){
  for(let i=0;i<positions.length;i+=3){
   const y=positions[i+1],strength=ease(y,16,83)*(1-ease(y,156,176))
   const extra=heavy?.058+.046*bell((y-116)/18):detective?-.028:.026
   const width=1+extra*strength,depth=1+.84*extra*strength
   positions[i]*=width;positions[i+2]*=depth
   normals[i]/=width;normals[i+2]/=depth
  }
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
 geometry.setAttribute('finish',new T.Float32BufferAttribute(finish,4))
 geometry.setIndex(indices)
 geometry.scale(.01,.01,.01)
 const mesh=new T.Mesh(geometry,material)
 mesh.name=suits[id].name
 return mesh
}
