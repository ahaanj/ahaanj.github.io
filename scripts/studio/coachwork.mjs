// LP 640 panel construction, in source model units. +Z is forward.
// Each loft interpolates the same stations on adjoining patches. Use separate
// patches either side of a fold, and a small rolled edge where the paint turns.
import * as T from 'three'
import {axles} from '../../app/demos/car-fit.ts'
const {lerp,smoothstep:step}=T.MathUtils
const mix=(a,b,t)=>a.map((v,i)=>lerp(v,b[i],t))
const move=(row,dx,dy,dz)=>row.map(([x,y,z])=>[x+dx,y+dy,z+dz])
const point=a=>new T.Vector3(...a)

function curve(pts,steps){
 if(steps===1)return pts
 const p=pts.map(point)
 const points=[pts[0]]
 for(let i=1;i<p.length;i++){
  const a=p[i-1],b=p[i],chord=b.distanceTo(a)
  // Chord-length tangents avoid overshoot at the tiny radii of the splitter.
  const tangent=(prev,k,next)=>{
   const l=p[k].clone().sub(p[prev]).normalize()
   const r=p[next].clone().sub(p[k]).normalize()
   return l.add(r).normalize().multiplyScalar(chord/3)
  }
  const u=tangent(Math.max(0,i-2),i-1,i)
  const v=tangent(i-1,i,Math.min(p.length-1,i+1))
  const cubic=new T.CubicBezierCurve3(a,a.clone().add(u),b.clone().sub(v),b)
  for(let j=1;j<=steps;j++)points.push(cubic.getPoint(j/steps).toArray())
 }
 return points
}
function loft(skin,side){
 return (name,rows,across=4,along=2)=>{
  const lines=rows.map(row=>curve(row,across))
  const columns=lines[0].map((_,i)=>curve(lines.map(line=>line[i]),along))
  skin(name,columns[0].map((_,i)=>columns.map(col=>col[i])),side)
 }
}

// Cut the two bumper skins at the wrap round to each wheel. Preserve the
// existing wheel tubs and the aperture below the engine lid.
export function cutFascias(g){
 const pos=Array.from(g.attributes.position.array),normal=Array.from(g.attributes.normal.array)
 const faces=[],crossings=new Map()
 function clip(poly,axis,at,sign){
  const result=[]
  let a=poly.at(-1)
  for(const b of poly){
   const u=pos[3*a+axis]-at,v=pos[3*b+axis]-at
   if(u*v<0){
    const key=axis+':'+at+':'+Math.min(a,b)+':'+Math.max(a,b)
    if(!crossings.has(key)){
     crossings.set(key,pos.length/3)
     for(const arr of [pos,normal])for(let j=0;j<3;j++)arr.push(lerp(arr[a*3+j],arr[b*3+j],u/(u-v)))
    }
    result.push(crossings.get(key))
   }
   if(sign*v>=0)result.push(b)
   a=b
  }
  return result
 }
 function keep(poly){for(let j=2;j<poly.length;j++)faces.push(poly[0],poly[j-1],poly[j])}
 for(let i=0,index=g.index.array;i<index.length;i+=3){
  const face=[index[i],index[i+1],index[i+2]]
  const front=pos[3*face[0]+2]>0
  const limit=front?4.19:-4.61,sign=front?1:-1,h=front?1.20:1.54
  if(face.every(k=>sign*(pos[3*k+2]-limit)<=0)||face.every(k=>pos[3*k+1]>=h))keep(face)
  else{
   keep(clip(face,2,limit,-sign))
   keep(clip(clip(face,2,limit,sign),1,h,1))
  }
 }
 // The older skirt has a solid plate behind the oil-cooler opening.
 for(let i=0;i<pos.length;i+=3){
  const x=Math.abs(pos[i]),y=pos[i+1],z=pos[i+2]
  if(x>2.28&&z<-.84&&z> -2.58&&y<1.01)
   pos[i]-=Math.sign(pos[i])*.29*step(z,-2.58,-2.514)*step(-z,.84,1.57)*(1-step(y,.875,1.01))
 }
 return new T.BufferGeometry().setIndex(faces).setAttribute('position',new T.Float32BufferAttribute(pos,3))
  .setAttribute('normal',new T.Float32BufferAttribute(normal,3))
}

export function tyre(g,axle){
 g.computeBoundingBox()
 const size=g.boundingBox.getSize(new T.Vector3()),c=g.boundingBox.getCenter(new T.Vector3())
 return g.translate(-c.x,-c.y,-c.z)
  .scale(axle.width/size.x,axle.radius*2/size.y,axle.radius*2/size.z)
  .translate(Math.sign(c.x)*axle.x,axle.y,axle.z)
}

// The nose turns down once, along a single shallow arc below both lamps.
// Viewed square on, the ducts widen to the floor while the middle of the
// splitter steps up. Its outer fin runs back into the arch, almost to a point.
function nose(patch){
 const seam=[[0,1.2,5.614],[.4,1.2,5.6],[.76,1.2,5.571],[1,1.2,5.536],
  [1.23,1.2,5.494],[1.46,1.2,5.449],[1.64,1.2,5.394],[1.83,1.2,5.293],
  [1.99,1.2,5.137],[2.14,1.2,4.902],[2.3,1.2,4.592],[2.39,1.2,4.36],[2.413,1.2,4.18]]
 const arc=[[0,.975,5.797],[.4,.978,5.785],[.756,.984,5.744],[.985,.989,5.696],
  [1.19,.994,5.646],[1.43,1.001,5.58],[1.645,1.009,5.513],[1.831,1.019,5.419],
  [2.028,1.055,5.196],[2.184,1.097,4.902],[2.311,1.126,4.611],[2.389,1.151,4.387],[2.414,1.158,4.18]]
 const rail=[[0,.935,5.793],[.399,.935,5.778],[.762,.919,5.735],[.995,.887,5.684],
  [1.207,.918,5.644],[1.438,.95,5.582],[1.652,.977,5.507],[1.838,.995,5.413],
  [2.034,1.031,5.193],[2.191,1.076,4.9],[2.316,1.104,4.609],[2.39,1.128,4.387],[2.416,1.14,4.18]]
 const turn=arc.map(([x,y,z],i)=>[x,y+.027,z-.011*(1-step(i,7,12))])
 const shoulder=seam.map((p,i)=>mix(p,turn[i],.37))
 for(const v of shoulder)v[2]+=.021*(1-step(v[0],1.32,2.05))
 patch('paint',[move(seam,0,.008,-.021),seam,shoulder,turn,arc],5,3)
 patch('paint',[arc,rail],5)
 const lower=[[0,.443,5.601],[.33,.443,5.59],[.629,.441,5.567],[.748,.43,5.553],
  [.97,.371,5.549],[1.29,.362,5.481],[1.726,.367,5.365],[2.057,.408,5.172],
  [2.215,.45,4.896],[2.327,.495,4.657],[2.386,.534,4.46],[2.413,.544,4.286],[2.42,.535,4.18]]
 const roll=[[0,.417,5.804],[.327,.417,5.798],[.633,.416,5.765],[.752,.403,5.747],
  [.92,.346,5.722],[1.287,.337,5.665],[1.744,.344,5.548],[2.064,.392,5.315],
  [2.224,.44,5.022],[2.337,.486,4.703],[2.389,.528,4.475],[2.415,.539,4.287],[2.421,.53,4.18]]
 const foot=[[0,.342,5.752],[.327,.342,5.74],[.634,.339,5.708],[.753,.332,5.69],
  [.919,.279,5.672],[1.286,.268,5.61],[1.724,.263,5.515],[2.031,.258,5.285],
  [2.196,.257,5.015],[2.319,.255,4.691],[2.383,.255,4.466],[2.415,.252,4.287],[2.422,.25,4.18]]
 patch('paint',[lower,roll],5)
 const bead=roll.map(([x,y,z])=>[x,y-.017,z-.002])
 patch('paint',[roll,bead,foot],5,3)
 patch('rubber',[foot,foot.map(([x,y])=>[.985*x,y-.008,4.15])],5,1)

 const recess=[[0,.839,5.712],[.373,.841,5.703],[.709,.838,5.668],[.96,.836,5.628]]
 const mid=[[0,.61,5.64],[.35,.61,5.634],[.65,.613,5.608],[.834,.607,5.572]]
 patch('paint',[curve(rail,5).slice(0,16),curve(recess,5),curve(mid,5),curve(lower,5).slice(0,16)],1,3)
 const cheek=[[1.924,.882,5.357],[2.096,.899,5.113],[2.243,.932,4.827],[2.343,.957,4.56],[2.399,.977,4.345],[2.422,.985,4.18]]
 const flank=[[2.025,.643,5.255],[2.167,.673,5.006],[2.29,.703,4.742],[2.365,.727,4.509],[2.407,.743,4.308],[2.424,.75,4.18]]
 patch('paint',[curve(rail,5).slice(35),curve(cheek,5),curve(flank,5),curve(lower,5).slice(35)],1,3)
 // The painted edge curls inside the duct, then a dull inner wall
 // continues to a mesh screen recessed from the outer surface.
 const top=curve(rail,5).slice(15,36)
 const outer=curve([rail[7],cheek[0],flank[0],lower[7]],3)
 const bottom=curve(lower,5).slice(15,36).reverse()
 const inner=curve([rail[3],recess[3],mid[3],lower[3]],3).reverse()
 const loop=[top,outer,bottom,inner].flatMap(l=>l.slice(0,-1))
 loop.push(loop[0])
 const inset=(s,d)=>loop.map(([x,y,z])=>[lerp(x,1.411,s),lerp(y,.666,s),z-d])
 const bezel=inset(.028,.026)
 patch('paint',[loop,inset(.013,.006),bezel],1)
 const deep=loop.map(([x,y])=>[lerp(x,1.416,.132),lerp(y,.676,.114),5.201-.42*(x-1.416)])
 patch('black',[bezel,deep],1,1)
 patch('grille',[deep,deep.map(()=>[1.416,.676,5.201])],1,1)
}

// Across the tail an almost horizontal ledge separates the grille from
// the diffuser. The outboard wedges roll into the rear quarters instead
// of stopping at the grille, with a triangular vent inset into each return.
function stern(patch){
 const shelf=[[0,1.607,-5.58],[.498,1.605,-5.557],[.848,1.602,-5.537],[1.147,1.598,-5.491]]
 patch('grille',[[[0,1.828,-5.455],[.478,1.827,-5.408],[.848,1.827,-5.388],[1.2,1.817,-5.352]],shelf],5)
 const low=[[0,1.07,-5.687],[.625,1.053,-5.681],[.777,1.056,-5.663],[1.047,1.056,-5.636]]
 const well=[[0,1.532,-5.467],[.53,1.533,-5.46],[.842,1.532,-5.449]]
 const flat=[[0,1.123,-5.608],[.522,1.123,-5.598],[.741,1.123,-5.591]]
 patch('black',[shelf.slice(0,3),well],5)
 patch('paint',[well,flat,low.slice(0,3)],5,2)
 const fold=[shelf[2],[.9,1.567,-5.55],[.807,1.1,-5.685],low[2]]
 const lip=curve(fold,2)
 const innerFace=curve([well[2],flat[2],low[2]],2)
 patch('paint',[lip,curve([shelf[3],[1.143,1.565,-5.509],[1.055,1.098,-5.663],low[3]],2)],1,1)
 patch('paint',[lip,[well[2],well[2],...innerFace]],1,1)
 const top=[[0,1.119,-5.638],[.277,1.116,-5.637],[.443,1.067,-5.682],[.547,1.056,-5.681],
  [1.047,1.056,-5.636],[1.431,1.061,-5.59],[1.859,1.066,-5.53],[2.223,1.075,-5.432]]
 const ridge=[[0,1.088,-5.741],[.277,1.088,-5.737],[.437,1.053,-5.715],[.544,1.04,-5.712],
  [1.047,1.042,-5.672],[1.431,1.047,-5.623],[1.859,1.052,-5.556],[2.223,1.062,-5.458]]
 const edge=[[0,1.051,-5.762],[.274,1.05,-5.758],[.379,1.014,-5.748],[.465,.879,-5.743],
  [1.046,.855,-5.681],[1.43,.862,-5.626],[1.856,.875,-5.553],[2.195,.901,-5.438]]
 // One continuous arris from the top of the exhaust to the corner.
 patch('paint',[top,ridge,edge],5,4)
 const netTop=[[1.114,1.698,-5.35],[1.458,1.704,-5.26],[1.891,1.672,-5.154],[2.268,1.66,-5.046]]
 const netMid=[[1.123,1.575,-5.456],[1.443,1.584,-5.382],[1.89,1.59,-5.286],[2.252,1.594,-5.137]]
 const netBase=curve(top,5).slice(20)
 patch('grille',[curve(netTop,5),curve(netMid,5),netBase],1,3)
 const outerTop=[[2.274,1.54,-5.187],[2.35,1.54,-5.19],[2.419,1.54,-4.969],[2.475,1.54,-4.779],[2.509,1.54,-4.68],[2.53,1.54,-4.598]]
 const crease=[[2.26,1.072,-5.459],[2.322,1.096,-5.352],[2.384,1.132,-5.164],[2.44,1.161,-4.909],[2.489,1.188,-4.729],[2.522,1.205,-4.594]]
 const wrap=[[2.065,.545,-5.359],[2.133,.487,-5.297],[2.249,.442,-5.118],[2.349,.429,-4.87],[2.405,.431,-4.706],[2.437,.467,-4.591]]
 const middle=[[2.192,.904,-5.443],[2.278,.916,-5.348],[2.357,.927,-5.127],[2.419,.937,-4.881],[2.474,.943,-4.719],[2.5,.954,-4.594]]
 const shoulder=outerTop.map((p,i)=>mix(p,crease[i],.29))
 shoulder.forEach(p=>p[0]+=.008)
 patch('paint',[move(outerTop,-.005,.018,.002),outerTop,shoulder,crease,middle,wrap],5,3)
 const joint=[outerTop.at(-1),shoulder.at(-1),crease.at(-1),middle.at(-1),wrap.at(-1)]
 patch('paint',[joint,move(joint,-.037,0,.047)],3,1)
 patch('paint',[[[2.256,1.691,-5.077],[2.303,1.688,-5.116]],
  [netMid[3],outerTop[0]],[top[7],crease[0]],[ridge[7],crease[0]],[edge[7],middle[0]]],1,2)
 patch('black',[wrap,wrap.map(([x,y,z])=>[x-.482,y-.063,z+.039])],5,1)

 const border=[[.419,.574,-5.696],[.522,.564,-5.693],[.59,.768,-5.687],[.836,.771,-5.657],
  [1.427,.782,-5.569],[1.801,.797,-5.483],[1.994,.57,-5.379],wrap[0]]
 const cross=[edge[3],[.497,.868,-5.741],[.583,.859,-5.732],[.836,.854,-5.705],edge[5],edge[6],[2.031,.886,-5.499],edge[7]]
 patch('paint',[cross,border],1,2)
 const inner=border.slice(0,7)
 patch('black',[inner,move(inner,0,-.032,.051),
  inner.map(([x,y])=>[x,.423+.255*y,-5.063]),inner.map(([x])=>[x,.307,-4.418])],1,3)
 // Shallow triangular outlets with a rolled rim, inset into the buttresses.
 const vent=[[1.911,.944,-5.569],[2.162,.956,-5.492],[2.093,.715,-5.433],[1.911,.944,-5.569]]
 const innerVent=vent.map(v=>mix(v,[2.049,.858,-5.47],.12))
 patch('paint',[move(vent,0,0,.072),vent,innerVent],1,2)
 patch('grille',[innerVent,innerVent.map(()=>[2.056,.861,-5.487])],1,1)
}

function exhaust(skin){
 // A wide upper radius flattens to a short horizontal floor. The actual
 // exhaust is smaller than the surrounding recess and sits inside the bevel.
 function outline(scale,z){
  const half=curve([[0,1.002],[.179,1.002],[.238,.992],[.294,.945],[.344,.863],
   [.35,.802],[.326,.668],[.294,.636],[.24,.63],[0,.63]],4)
  const both=half.concat(half.slice(0,-1).reverse().map(([x,y])=>[-x,y]))
  return both.map(([x,y])=>[x*scale,.816+(y-.816)*scale,z+.023*scale*(.816-y)])
 }
 skin('black',[outline(1.36,-5.701),outline(1.294,-5.755),outline(1.199,-5.764),outline(1.118,-5.684),outline(.839,-5.606)])
 skin('steel',[outline(1.022,-5.696),outline(1.02,-5.764),outline(1.012,-5.78),outline(.989,-5.791),
  outline(.958,-5.793),outline(.93,-5.787),outline(.92,-5.776),outline(.919,-5.74)])
 skin('black',[outline(.919,-5.74),outline(.914,-5.46),outline(0,-5.457)])
 for(const side of [-1,1]){
  const pipe=(r,z)=>Array.from({length:37},(_,i)=>[.15+r*Math.cos(i*Math.PI/18),.815+r*Math.sin(i*Math.PI/18),z])
  skin('rubber',[pipe(.137,-5.47),pipe(.137,-5.577),pipe(.126,-5.578),pipe(.124,-5.471)],side)
 }
}

// Wrap the rising lip of the sill back into the recessed door cove. Both
// sides have a pressed recess, but only the left has an open oil cooler.
function rocker(patch,side){
 const shoulders=[[2.413,.949,-.671],[2.478,.977,-1.078],[2.509,.99,-1.356],[2.535,1.003,-1.72],[2.554,1.02,-2.192],[2.562,1.04,-2.59]]
 const fold=[[2.449,.929,-.868],[2.504,.928,-1.204],[2.535,.937,-1.438],[2.556,.957,-1.819],[2.568,.988,-2.246],[2.576,1.018,-2.581]]
 const bar=[[2.469,.918,-.93],[2.521,.904,-1.235],[2.55,.878,-1.533],[2.565,.918,-1.876],[2.574,.965,-2.251],[2.578,1.012,-2.584]]
 const ankle=[[2.504,.283,-1.486],[2.539,.29,-1.663],[2.554,.3,-1.856],[2.566,.32,-2.054],[2.574,.338,-2.308],[2.577,.351,-2.581]]
 patch('paint',[move(shoulders,-.067,.036,0),shoulders],4,1)
 patch('paint',[shoulders,fold,bar],4,3)
 const lip=[[2.49,.88,-1.013],[2.548,.862,-1.306],[2.57,.832,-1.607]]
 const mid=[[2.514,.75,-1.195],[2.57,.726,-1.441],[2.584,.71,-1.657]]
 const foot=[[2.525,.543,-1.347],[2.572,.522,-1.567],[2.58,.491,-1.777]]
 const base=[[2.51,.36,-1.445],[2.548,.348,-1.643],[2.555,.366,-1.862]]
 patch('paint',[bar.slice(0,3),lip,mid,foot,base,ankle.slice(0,3)],4,3)
 const liner=[bar[0],lip[0],mid[0],foot[0],base[0],ankle[0]]
 const returnEdge=[[2.33,.9,-.985],[2.276,.831,-1.045],[2.198,.688,-1.18],[2.116,.526,-1.312],[2.026,.343,-1.4],[2.002,.281,-1.455]]
 patch('paint',[liner,liner.map(([x,y,z])=>[x-.027,y-.009,z-.003]),returnEdge,move(returnEdge,-.07,0,.017)],3,3)
 // Carry the recessed face into the inlet even at shallow viewing angles.
 patch('paint',[move(returnEdge,-.035,0,.24),returnEdge,move(returnEdge,0,0,-.29)],3,2)
 const ledge=[base[2],[2.566,.374,-2.058],[2.573,.385,-2.308],[2.577,.395,-2.581]]
 patch('paint',[ledge,ankle.slice(2)],4)
 const ring=[...curve(bar,4).slice(8),...curve(ledge,4).reverse(),
  ...curve([bar[2],lip[2],mid[2],foot[2],base[2]],3).reverse().slice(1)]
 const inset=(s,d)=>ring.map(([x,y,z])=>[x-d,lerp(y,.659,s),lerp(z,-2.113,s)])
 const rim=inset(.075,.019)
 patch('paint',[ring,inset(.035,.004),rim],1,2)
 const deep=inset(.184,side>0?.233:.068)
 patch(side>0?'black':'rubber',[rim,deep],1,1)
 patch(side>0?'black':'paint',[deep,deep.map(()=>[side>0?2.277:2.49,.63,-2.117])],1,1)
 const sill=[[2.43,.296,2.282],[2.456,.294,1.704],[2.463,.291,.758],[2.472,.284,-.194],[2.48,.282,-.917],...ankle]
 const toe=sill.map(([x,,z])=>[x,.231-.009*z,z])
 patch('paint',[sill.map(([,y,z])=>[1.97,y-.017,z]),sill],4)
 patch('paint',[sill,move(sill,.003,-.011,0),toe],4,2)
 patch('rubber',[toe,move(toe,-.28,0,0)],4,1)
}

export function bodywork(skin){
 exhaust(skin)
 for(const side of [1,-1]){
  const patch=loft(skin,side)
  nose(patch)
  stern(patch)
  rocker(patch,side)
 }
}

// Move mating parts together. In particular, the edge of the headlight,
// the fender, the hood and the shut lines must share one height function.
export function fairBody(name,g){
 const p=g.attributes.position,n=g.attributes.normal
 if(name.endsWith('mirror')){
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),u=step(Math.abs(x),2.074,2.681)
   p.setXYZ(i,x+Math.sign(x)*.133*u,p.getY(i)-.087*u,p.getZ(i)-.048*u)
  }
  g.computeVertexNormals()
  return
 }
 // One profile for the crown running down into the nose. Leave the windscreen
 // base and the sill fixed. Roll back the bump above each wheel opening.
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),u=Math.abs(x)
  // The aft deck flattens as it reaches the tops of the two tail lamps.
  // Keep the vent blades fixed and bring the badge up with the centre panel.
  if(z< -3.75&&y>1.806&&u<1.214){
   const limit=2.214+.083*Math.max(0,z+5.21)
   const lift=.15*step(-z,3.75,5.21)*Math.min(1,(y-1.806)/.244)*(1-step(u,1.185,1.214))
   if(name==='paint')p.setY(i,y+Math.min(lift,Math.max(0,limit-y)))
   if(name==='badge')p.setY(i,y+.078)
  }
  if(z>2.22&&z<5.55&&y>1.2){
   const t=step(z,2.22,3.387)*(1-step(z,4.219,5.55))
   const wing=step(u,1.46,2.39)
   const hood=step(z,3.294,4.314)
   const h=t*step(y,1.2,1.805)*(.018+.078*hood+.044*wing)
   p.setY(i,y-h)
  }
  // Pull the upper flank inward below the pronounced shoulder crease,
  // rounding over the sharp corner above the previously flat door skin.
  if(u>2.24&&z> -2.599&&z<2.946){
   const side=step(u,2.24,2.425)*step(z,-2.599,-1.203)*(1-step(z,1.8,2.946))
   const fall=step(y,.888,1.653)*(1-step(y,1.65,1.946))
   const tuck=1-step(y,.747,1.369)
   p.setX(i,x+Math.sign(x)*side*(.007*fall-.028*tuck))
  }
  // The radius over the front tyre follows a smaller section than at rear.
  // Blend back to the existing wheelhouse a little way above the aperture.
  const {z:axle}=axles[z>0?0:1]
  const d=Math.hypot(z-axle,y-.815)
  if(u>1.63&&d<1.19&&y>.25){
   const amount=step(u,1.63,2.309)*(1-step(d,.914,1.19))*step(y,.25,.886)
   p.setY(i,p.getY(i)-amount*(z>0?.058:.012))
  }
 }
 // Surface normals follow the deformed locations. A small amount of normal
 // diffusion removes isolated dimples without rounding across panel breaks.
 const src=Float32Array.from(n.array)
 g.computeVertexNormals()
 for(let i=0;i<p.count;i++){
  const k=3*i,x=src[k],y=src[k+1],z=src[k+2]
  const s=n.getX(i)*x+n.getY(i)*y+n.getZ(i)*z
  if(s<.881)n.setXYZ(i,x,y,z)
  else{
   const weight=p.getZ(i)>3?.44:.7
   n.setXYZ(i,lerp(n.getX(i),x,weight),lerp(n.getY(i),y,weight),lerp(n.getZ(i),z,weight))
  }
 }
 g.normalizeNormals()
 if(!name.endsWith('paint')&&name!=='glass'&&name!=='lens')return
 const sum=new Float32Array(n.array.length),index=g.index.array
 for(let pass=0;pass<5;pass++){
  for(let i=0;i<sum.length;i++)sum[i]=n.array[i]*4
  for(let j=0;j<index.length;j++){
   const a=index[j]*3,b=index[j%3===2?j-2:j+1]*3
   const v=n.array
   const dot=v[a]*v[b]+v[a+1]*v[b+1]+v[a+2]*v[b+2]
   const weight=step(dot,.93,.996)
   if(weight===0)continue
   for(let k=0;k<3;k++){
    sum[a+k]+=weight*v[b+k]
    sum[b+k]+=weight*v[a+k]
   }
  }
  n.array.set(sum)
  g.normalizeNormals()
 }
}
