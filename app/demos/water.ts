import * as T from 'three'
import {Reflector} from 'three/examples/jsm/objects/Reflector.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {carriage,cycle,slots,slotWidth,type WaterState,type Waterline} from './hydraulics'
import {refraction,refractionGLSL} from './refraction'
import {rippleField} from './ripples'
import {paint} from './art'
import {basin,carBay,overviewBack} from './floorplan'
export {basin}

export const bays=[[0,-2.86],[-3.05,-.46],[-1.97,2.19],[3.05,-.46],[1.97,2.19]]
export const suitBays=[[-3.43,-2.46],[0,-2.46],[3.43,-2.46],[-3.43,1.57],[0,1.57],[3.43,1.57]]
export const allBays=bays.concat(suitBays)
export const suitSize={x:.93,y:1.83,z:2.26}
export const suitScale=1.111
export const displayMetre=suitScale*suitSize.y
export const projectSize={x:1.23,y:1.23,z:1.23}
export const footprint=(armour:boolean)=>armour?suitSize:projectSize


// A shared planar reflection keeps the skyline, glass and polished flagstones
// aligned. Only the water samples it along the moving surface normals.
export function pool(stone:T.Texture,random:()=>number){
 const noise=paint(256,256,c=>{
  const pixels=c.createImageData(256,256)
  for(let j=0;j<pixels.data.length;j+=4){
   for(let i=0;i<3;i++)pixels.data[j+i]=255*random()
   pixels.data[j+3]=255
  }
  c.putImageData(pixels,0,0)
 })
 noise.colorSpace=T.NoColorSpace;noise.wrapS=noise.wrapT=T.RepeatWrapping
 const {halfWidth:w,front,back}=basin,mid=(back+front)/2
 const {halfWidth:a,halfLength:b}=carriage
 const frame=refraction()
 const ripples=rippleField(basin)
 const field=new T.DataTexture(ripples.data,ripples.width,ripples.height)
 field.minFilter=field.magFilter=T.LinearFilter
 field.needsUpdate=true
 // The centre can support a shallow layer of water above the well. Align
 // the grid vertices along all four edges so they rejoin without cracks.
 function plane(l:number,r:number,z:number,end:number,type:number,nx=1,ny=1){
  return new T.PlaneGeometry(r-l,end-z,nx,ny).translate((l+r)/2,-(z+end)/2,type)
 }
 const waterPlanes=[
  plane(-a,a,mid-b,mid+b,2,174,158),
  plane(-w,-a,mid-b,mid+b,0,8,158),plane(a,w,mid-b,mid+b,0,8,158),
  ...[[back,mid-b],[mid+b,front]].flatMap(([z,end])=>[
   plane(-w,-a,z,end,0,8,10),plane(-a,a,z,end,0,174,10),plane(a,w,z,end,0,8,10)
  ])
 ]
 const tileStart=waterPlanes.reduce((count,plane)=>count+plane.index!.count,0)
 const tiles=[
  plane(-14,-w,-8.36,13,1),plane(w,14,-8.36,13,1),
  plane(-w,w,-8.36,back,1),plane(-w,w,front,13,1)
 ]
 const tileEnd=tileStart+tiles.reduce((count,plane)=>count+plane.index!.count,0)
 const ground=mergeGeometries([
  ...waterPlanes,...tiles,
  // Continue the tile joints out to the overview walls. Omit these two
  // quads in first person, where the showroom has its own raised floor.
  plane(carBay.west-.1,-14,carBay.returnZ-.2,13,1),
  plane(carBay.west-.1,14,13,overviewBack,1)
 ])
 const common=`
  uniform float level,deck,film,surge,inlet,reach,run,progress,time,reference;
  uniform vec3 bounds;
  uniform vec2 tray;
  uniform sampler2D noiseMap,field;
  uniform vec4 wall;
  uniform float speed;
  varying vec4 mirror;
  varying vec2 p;
  varying float waterY,dry;
  float midZ(){return (bounds.y+bounds.z)*.5;}
  float glassEdge(vec2 pos){
   vec2 q=abs(pos-wall.xy)-wall.zw+.055;
   return length(max(q,0.))+min(0.,max(q.x,q.y))-.055;
  }
  vec4 disturbance(vec2 pos){
   vec2 size=vec2(${ripples.width}.,${ripples.height}.);
   vec2 uv=(pos-vec2(-bounds.x,bounds.y))/vec2(bounds.x*2.,bounds.z-bounds.y);
   vec4 wake=texture2D(field,(uv*(size-1.)+.5)/size);
   wake.xyz=(wake.xyz*255.-128.)/vec3(620.,110.,110.);
   // A collection change takes the water below the display bays.
   return wake*(1.-smoothstep(.04,.5,-level));
  }
  // Distances to the three banks of finite-width slot fountains.
  vec3 jets(vec2 pos){
   vec2 q=pos-vec2(0.,midZ());
   const float spacing=${slots[2]};
   vec2 slot=clamp(floor(q/spacing+.5),-1.,1.)*spacing;
   vec2 gap=max(vec2(0.),abs(q-slot)-${slotWidth/2});
   vec2 d=vec2(bounds.x-abs(pos.x),pos.y-bounds.y)-.09-reach;
   return vec3(length(vec2(d.x,gap.y)),length(vec2(d.y,gap.x)),min(d.x,d.y));
  }
 `
 const surface=new Reflector(ground,{
  textureWidth:1280,textureHeight:768,multisample:0,
  shader:{
   uniforms:{tDiffuse:{value:null},color:{value:null},textureMatrix:{value:null}},
   vertexShader:common+`
    uniform mat4 textureMatrix;
    void main(){
     p=vec2(position.x,-position.y);
     dry=position.z;
     waterY=0.;
     if(dry<.5||dry>1.5){
      vec2 q=p-vec2(0.,midZ());
      vec2 rim=tray-abs(q);
      float gutter=min(rim.x,rim.y);
      float bank=min(bounds.x-abs(p.x),min(p.y-bounds.y,bounds.z-p.y));
      vec3 jet=jets(p);
      float d=min(jet.x,jet.y);
      vec2 noise=texture2D(noiseMap,(p*1.68+time*vec2(.16,-.31))/256.).rg-.5;
      float waves=.039*sin(dot(q,vec2(1.34,2.71))-time*4.1+noise.x)
        +.026*sin(dot(q,vec2(-3.4,1.65))+time*3.6+noise.y)
        +.016*cos(q.y*6.7-time*5.6+2.*noise.x);
      float spray=inlet*exp(-1.43*d)*(.043*sin(d*13.-time*8.6+noise.y)+.059*noise.x+.042);
      float lip=run*exp(-abs(gutter+.22)*9.)*(.027+.046*noise.y);
      // The long wave floods across the carriage as its leading edge
      // sinks, then breaks over each raised lid at a different height.
      float crossing=1.-smoothstep(.05,.52,abs(level-deck-.084));
      float wash=crossing*(-.056*q.y+.061*sin(q.x*1.06+time*2.2)+noise.x*.072);
      float tide=level+(surge*(waves+wash)+spray+lip)*smoothstep(0.,.27,bank);
      tide=min(tide,mix(.0,-.005,smoothstep(.0,.1,-level)));
      waterY=tide;
      if(dry>1.5){
       // A film leaves the crown first. On refill independent wave
       // fronts travel from each spout, meet and level under gravity.
       float start=film+.103*noise.x+.069*sin(gutter*2.35+time*3.2)*surge;
       float filling=smoothstep(.46,.54,progress);
       float sweep=mix(.086*gutter,.139*d,filling);
       float flood=smoothstep(.0,.76,start-sweep+.25*smoothstep(.742,.922,progress));
       float splash=inlet*(1.-smoothstep(.06,.85,d+noise.y*.175));
       float wet=max(flood,splash);
       float layer=.009+wet*(.154+surge*(waves*.47+noise.x*.013))+spray;
       float ledge=deck+.012+layer;
       waterY=max(tide,ledge)+.009*pow(max(0.,1.-abs(tide-ledge)/.065),2.);
      }
      float wave=disturbance(p).x;
      if(speed>.0){
       float glass=glassEdge(p);
       float crest=exp(-abs(glass-.029)*14.);
       float ridge=sin(dot(p,vec2(12.7,16.4))+time*9.6+noise.y*4.);
       float chop=texture2D(noiseMap,(p*8.7+time*vec2(1.3,1.8))/256.).r-.5;
       wave+=speed*crest*(.104+.043*ridge+noise.x*.058+.137*chop);
      }
      waterY+=max(-.079,wave)*smoothstep(.0,.11,bank);
     }
     vec3 v=vec3(position.xy,waterY-reference);
     mirror=textureMatrix*vec4(v,1.);
     gl_Position=projectionMatrix*modelViewMatrix*vec4(v,1.);
    }`,
   fragmentShader:common+refractionGLSL+`
    uniform sampler2D tDiffuse,stone;
    uniform float choice,hovered,lift;
    uniform vec2 bays[6],scale;
    uniform int count;
    float box(vec2 q){
     vec2 a=abs(q)-vec2(1.51,.57)*scale;
     return length(max(a,0.))+min(0.,max(a.x,a.y));
    }
    float stripe(float d,float size){return 1.-smoothstep(size,size+max(.004,fwidth(d)),abs(d));}
    vec2 swell(vec2 dir,float freq,float phase){
     return dir*cos(dot(dir,p)*freq+phase);
    }
    void main(){
     vec2 uv=mirror.xy/mirror.w;
     vec2 edge=vec2(bounds.x-abs(p.x),min(p.y-bounds.y,bounds.z-p.y));
     float bank=min(edge.x,edge.y);
     vec3 mineral=texture2D(stone,p*.17).rgb;
     vec3 gold=vec3(1.,.58,.29);
     vec3 col;
     if(dry>.5&&dry<1.5){
      vec2 q=abs(fract(p/vec2(1.79,1.37)+.5)-.5)*vec2(1.79,1.37);
      vec3 reflection=texture2D(tDiffuse,uv+(mineral.r-.19)*.014).rgb;
      col=vec3(.009,.008,.008)+vec3(.078,.072,.069)*mineral.r+reflection*.085;
      col*=1.-.68*stripe(min(q.x,q.y),.003);
      col+=gold*(.012*exp(bank*6.)+.108*stripe(bank+.064,.006));
     }else{
      vec3 world=vec3(p.x,waterY,p.y);
      vec3 V=normalize(cameraPosition-world);
      vec3 geom=normalize(cross(dFdx(world),dFdy(world)));
      vec2 q=p-vec2(0.,midZ());
      vec2 margin=tray-abs(q);
      float gutter=min(margin.x,margin.y);
      vec2 coarse=texture2D(noiseMap,(p*1.17+time*vec2(.23,-.28))/256.).rg-.5;
      vec2 mid=texture2D(noiseMap,(p*4.86+coarse+time*vec2(-.34,.51))/256.).gb-.5;
      vec2 fine=texture2D(noiseMap,(p*18.4+mid*1.67+time*vec2(.82,-1.7))/256.).br-.5;
      vec2 micro=texture2D(noiseMap,(p*46.+fine*2.6-time*vec2(1.6,3.7))/256.).rg-.5;
      vec2 slope=.044*coarse+.047*mid+.027*fine+.013*micro;
      slope+=swell(vec2(.45,.89),4.4,time*1.51+coarse.x*2.)*.027
        +swell(vec2(-.72,.69),8.6,-time*2.62+1.6*coarse.y)*.017
        +swell(vec2(.1,.99),17.,-time*3.12+mid.x*2.)*.013;
      // Aeration and circular interference are tied to the impact
      // points. Their reach shortens as the deck approaches the lip.
      vec3 jet=jets(p);
      float dist=min(jet.x,jet.y);
      float foam=0.,halo=0.,trim=0.;
      vec2 axis=jet.x<jet.y?vec2(-sign(p.x),0.):vec2(0.,1.);
      float agitation=inlet*exp(-dist*2.1)+run*exp(-abs(gutter+.22)*7.);
      float noise=mid.y+.57*fine.y+.42*micro.x;
      float contact=speed*exp(-abs(glassEdge(p)+.031*noise-.031)*9.);
      agitation+=contact*(.54+noise*.44);
      vec4 fieldSample=disturbance(p+.072*mid+.026*fine);
      float bubbles=fieldSample.w;
      float breaker=min(1.,abs(fieldSample.x)*5.+length(fieldSample.yz)*1.5);
      agitation+=bubbles*.76+breaker*.13;
      float beat=sin(dist*20.-time*10.+noise*2.4+coarse.x*3.);
      vec2 wake=axis*(.118*beat+.087*mid.x)*inlet*exp(-dist*.78);
      wake+=surge*(swell(vec2(.67,.74),9.3,-time*3.8+mid.x)*.049
        +swell(vec2(-.57,.82),15.3,time*5.1+coarse.y*4.)*.033+.095*mid+.037*fine);
      wake+=agitation*(.37*mid+.24*fine+.18*micro);
      wake+=fieldSample.yz*.88+breaker*(.032*mid+.021*fine);
      float churn=agitation*(.68+noise*.6+beat*.17);
      foam+=smoothstep(.29,.93,churn)*(.33+.62*smoothstep(-.42,.56,fine.x+micro.y));
      foam+=bubbles*(.09+.71*smoothstep(-.18,.61,noise+micro.y*.71));
      foam+=contact*smoothstep(-.41,.55,fine.y+micro.x)*.39;
      foam+=smoothstep(.092,.2,fieldSample.x)*smoothstep(.14,.68,noise+.26)*.14;
      float depth=max(.0,waterY-deck-.012);
      vec2 bottom=p-V.xz*min(depth,.95)/max(.36,V.y);
      float lidMask=0.,movingLid=0.,inside=0.;
      for(int i=0;i<6;i++){
       if(i>=count)break;
       vec2 delta=p-bays[i];
       float d=box(delta);
       float matchBay=1.-step(.5,abs(choice-float(i)));
       float lit=max(matchBay,1.-step(.5,abs(hovered-float(i))));
       float rise=matchBay*lift;
       float seam=box(bottom+V.xz*min(.103+rise,depth)/max(.36,V.y)-bays[i]);
       float closed=1.-smoothstep(.064,.21,rise);
       float lid=(1.-smoothstep(-.052,.032,seam))*closed;
       lidMask+=lid;
       movingLid+=rise*lid;
       inside+=smoothstep(.14,.64,rise)*(1.-smoothstep(-.29,.02,d));
       trim+=stripe(seam,.009)*(.008+lit*.081)*closed;
       halo+=exp(-abs(d)*4.)*lit*.049;
      }
      // Match the exposed height of each raised slab. The light path
      // through water grows smoothly until the carriage disappears.
      depth=max(.0,depth-.103*lidMask-movingLid)+inside*.28;
      float path=depth/max(.43,V.y);
      float filmWeight=smoothstep(.0,.124,path);
      float shallow=1.-smoothstep(.02,.72,path);
      float wet=mix(.25,1.,filmWeight);
      vec2 gradient=(slope+wake)*max(wet,breaker*.85)+.38*geom.xz;
      vec3 N=normalize(vec3(gradient.x,1.,gradient.y));
      vec3 R=reflect(-V,N);
      float facing=clamp(dot(N,V),0.,1.);
      float fresnel=.093+.77*pow(1.-facing,3.6);
      vec2 distortion=vec2(gradient.x,gradient.y)*vec2(.066,.155);
      vec2 tap=clamp(uv+distortion,vec2(.003),vec2(.997));
      vec3 reflected=texture2D(tDiffuse,tap).rgb;
      // Spread out narrow light sources along each moving wave.
      vec2 blur=vec2(.00084,.0022)*(1.+agitation*3.);
      reflected=.51*reflected+.245*(texture2D(tDiffuse,tap-blur).rgb+texture2D(tDiffuse,tap+blur).rgb);
      vec2 toGlass=distortion*min(.95,path*1.36)*smoothstep(.0,.27,bank);
      vec3 floorLight=captured?transmitted(toGlass):.041*mineral;
      vec3 attenuation=exp(-vec3(3.27,1.57,1.29)*path)*(1.-smoothstep(.79,1.37,path));
      // Faint connected caustic ridges belong on shallow stone, away
      // from the deep water and from the reflections on the surface.
      vec2 ca=p*vec2(6.2,8.4)+coarse*4.1+mid*.82;
      ca+=sin(ca.yx*.65+time*.72+sin(ca*.42-time*.62));
      float lens=sin(ca.x+time*.91)+cos(ca.y-time*1.04)+.5*sin(ca.x+ca.y+.74*time);
      float caustic=exp(-5.8*abs(lens))*shallow*wet;
      float rim=exp(-bank*3.);
      vec3 scatter=vec3(.003,.040,.052)*(.86+.37*coarse.x+.22*surge);
      scatter+=vec3(.013,.106,.111)*rim*(.65+caustic);
      scatter+=vec3(.031,.183,.164)*agitation;
      col=mix(scatter,floorLight*(.86+caustic*.53),attenuation);
      col+=vec3(.011,.046,.048)*caustic*(.26+rim*.74+.24*surge);
      col+=vec3(.0,.019,.021)*filmWeight*(1.-.91*lidMask)*shallow;
      col=mix(col,reflected,clamp(fresnel*1.31,0.,.88)*(.64+.36*wet));
      // Long amber reflections of the recessed brass lights, and
      // broken cooler highlights from the windows above the pool.
      float glint=pow(max(0.,dot(vec3(abs(R.x),R.yz),normalize(vec3(.21,.6,-.77)))),394.);
      float strip=exp(-abs(abs(R.x)-.484)*93.);
      float sky=exp(-abs(R.y-.581)*84.)*(.65+.35*sin(17.*R.x));
      col+=vec3(.58,.8,1.)*(glint*(.021+.061*surge)+sky*.079)*wet;
      col+=gold*strip*(.052+.16*agitation)*(.21+.79*rim);
      col+=gold*(trim*shallow+halo+.034*rim*(.72+coarse.x));
      col*=.49+.51*smoothstep(.0,.095,bank);
      col+=vec3(.021,.098,.105)*rim*(.72+surge);
      // Narrow highlights on the leading face and a dark band on the
      // far side let a passing ripple read even over the black stone.
      float tilt=dot(fieldSample.yz,vec2(.62,.78));
      col*=1.-smoothstep(.0,.24,-tilt)*.39;
      col+=vec3(.28,.52,.63)*(breaker*(.055+.12*max(0.,R.y)+.48*sky)
        +.21*smoothstep(.014,.18,tilt)*(.76+.38*noise));
      float lace=exp(-abs(depth-.013+fine.y*.013+micro.y*.008)*89.);
      foam+=surge*lace*(.19+noise*.22)*smoothstep(.001,.009,depth)*(lidMask+.23*agitation);
      col=mix(col,vec3(.51,.71,.77),clamp(foam,0.,.84));
     }
     gl_FragColor=vec4(col,1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
    }`
  }
 })
 const mat=surface.material as T.ShaderMaterial
 // Render immediately after opaque geometry, before the glass and spray.
 mat.transparent=true;surface.renderOrder=-2
 const uniforms=mat.uniforms
 Object.assign(uniforms,frame.uniforms,{
  level:{value:0},deck:{value:0},film:{value:0},reference:{value:0},surge:{value:0},
  inlet:{value:0},reach:{value:0},run:{value:0},progress:{value:0},
  stone:{value:stone},noiseMap:{value:noise},field:{value:field},time:{value:0},lift:{value:0},
  wall:{value:new T.Vector4()},speed:{value:0},
  choice:{value:-1},hovered:{value:-1},bounds:{value:new T.Vector3(w,back,front)},tray:{value:new T.Vector2(a,b)},
  count:{value:bays.length},scale:{value:new T.Vector2(1,1)},
  bays:{value:suitBays.map(()=>new T.Vector2())}
 })
 surface.rotation.x=-Math.PI/2
 const refresh=surface.onBeforeRender
 const floorBounds=new T.Box3(new T.Vector3(-14,-2,-8.36),new T.Vector3(14,.4,13))
 const poolBounds=new T.Box3(new T.Vector3(-w,-2,back),new T.Vector3(w,.4,front))
 let dirty=true,mirrorPending=true,wet=true,now=0,lastMirror=-Infinity,moving=false
 function view(frustum:T.Frustum,time:number,walking:boolean,overview:boolean){
  now=time;moving=walking
  surface.visible=frustum.intersectsBox(floorBounds)
  if(!surface.visible){lastMirror=-Infinity;return}
  wet=frustum.intersectsBox(poolBounds)
  const start=wet?0:tileStart
  ground.setDrawRange(start,overview?Infinity:tileEnd-start)
 }
 surface.onBeforeRender=function(...args){
  // Mirror UVs use the last reflection's world projection, so it can be
  // reused briefly. Refraction uses screen pixels and must follow every step.
  // Even on a slower GPU leave at least one frame for the main view.
  const age=now-lastMirror
  if((dirty||mirrorPending)&&(!moving||age>=80||mirrorPending&&age>=40)){
   refresh.apply(this,args)
   lastMirror=now;mirrorPending=false
  }else if(dirty)mirrorPending=true
  if(wet)frame.capture(args[0],dirty)
  dirty=false
 }
 function layout(armour:boolean){
  const positions=armour?suitBays:bays
  uniforms.count.value=positions.length
  const size=footprint(armour)
  uniforms.scale.value.set(size.x,size.z)
  positions.forEach(([x,z],i)=>uniforms.bays.value[i].set(x,z))
  dirty=true
 }
 function level(state:WaterState){
  for(const k of ['level','deck','film','surge','inlet','reach','run','progress'] as const)
   uniforms[k].value=state[k]
  surface.position.y=uniforms.reference.value=Math.max(state.level,state.deck+.122)
  dirty=true
 }
 layout(false);level(cycle(1))
 return {surface,layout,level,ripples,noise,view,
  // Follow the lift camera without changing the raised display or its wake.
  track(time:number){
   surface.visible=wet=dirty=true;ground.setDrawRange(0,Infinity)
   moving=false;uniforms.time.value=time
  },
  update(time:number,id:number,hovered:number,lift:number,wall:Waterline,changed:boolean,dt:number){
  uniforms.time.value=time;uniforms.choice.value=id;uniforms.hovered.value=hovered
  uniforms.lift.value=lift
  uniforms.wall.value.set(wall.x,wall.z,wall.halfX,wall.halfZ)
  uniforms.speed.value=dt?wall.speed:0
  if(dt?ripples.advance(dt):ripples.reset())field.needsUpdate=true
  dirty=dirty||changed
 },dispose(){frame.dispose();field.dispose();noise.dispose();surface.dispose()}}
}
