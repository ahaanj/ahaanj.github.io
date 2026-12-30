import * as T from 'three'
import {basin} from './water'
import {carriage,slots,slotWidth,outlet,swapDuration,type WaterState} from './hydraulics'
import {refraction,refractionGLSL} from './refraction'

// Build strips in launch coordinates. Each row represents a parcel of
// water at a later point in its flight under gravity.
export function cascades(scene:T.Scene){
 const vertices:number[]=[],attributes:number[]=[],indices:number[]=[]
 const {halfWidth:w,back,front}=basin,mid=(back+front)/2
 // Origin, span and horizontal direction in the plane of the pool.
 function sheet(x:number,z:number,width:number,dx:number,dz:number,drain:boolean){
  const nx=Math.ceil(width*27),ny=33,base=vertices.length/3
  for(let i=0;i<=ny;i++)for(let j=0;j<=nx;j++){
   const u=j/nx,along=(u-.5)*width
   vertices.push(x+along*dz,i<=27?i/27:1+(i-27)/6,z-along*dx)
   attributes.push(dx,dz,u,Number(drain))
   const k=base+i*(nx+1)+j
   if(i*j)indices.push(k-nx-2,k-nx-1,k,k-nx-2,k,k-1)
  }
 }
 for(const offset of slots){
  sheet(offset,back+.09,slotWidth,0,1,false)
  for(const side of [-1,1])sheet(side*(w-.09),mid+offset,slotWidth,-side,0,false)
 }
 const {halfWidth:a,halfLength:b}=carriage
 for(const side of [-1,1]){
  sheet(side*a,mid,2*b,side,0,true)
  sheet(0,mid+side*b,2*a,0,side,true)
 }
 const geometry=new T.BufferGeometry().setIndex(indices)
 geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 geometry.setAttribute('channel',new T.Float32BufferAttribute(attributes,4))
 const frame=refraction()
 const uniforms={...frame.uniforms,clock:{value:0},level:{value:0},deck:{value:0},receiver:{value:0},
  inlet:{value:0},run:{value:0},reach:{value:0},film:{value:0},outlet:{value:outlet}}
 const material=new T.ShaderMaterial({
  uniforms,transparent:true,forceSinglePass:true,side:T.DoubleSide,depthWrite:false,
  vertexShader:`
   attribute vec4 channel;
   varying vec4 stream;
   varying vec3 point;
   varying vec3 face;
   varying vec2 intensity;
   uniform float clock,level,deck,receiver,inlet,run,reach,film,outlet;
   void main(){
    vec2 n=channel.xy;
    bool drain=channel.w>.5;
    float pressure=drain?run:inlet;
    float origin=drain?deck+.022+.152*film:outlet;
    float impact=drain?level:receiver;
    float height=max(0.,origin-impact);
    float v=min(1.,position.y),tail=max(0.,position.y-1.);
    float age=sqrt(2.*height/9.81)*v;
    float lane=dot(position.xz,vec2(n.y,-n.x))+n.y*3.8;
    float release=clock-age;
    float f=.51+.18*sin(lane*6.+release*3.5)+.14*sin(lane*17.-release*3.9)
     +.093*cos(lane*37.+release*5.2);
    // Water reaches the bottom about half a second after the valves
    // open. Vary the advancing edge with the flow through each slot.
    if(!drain){
     float launch=smoothstep(.525,.564,release/${swapDuration}+(f-.5)*.026);
     pressure=launch*max(inlet,1.-smoothstep(6.5,6.89,clock));
    }
    float lip=drain?-.017:-.023;
    float range=drain?min(.284,age*.46):reach*v;
    range+=lip*(1.-v)+(f-.46)*v*(.105+.052*v);
    float startEdge=min(channel.z,1.-channel.z);
    float gather=(.5-channel.z)*(drain?.007:.127)*v+.037*v*(f-.5);
    float kick=sin(3.14159*tail)*(.025+.084*f);
    float along=range+tail*(drain?.123:.48);
    vec2 xz=position.xz+n*along+vec2(n.y,-n.x)*gather;
    float y=origin-height*v*v+kick+.009+.017*(f-.5)-.026*tail;
    point=vec3(xz.x,y,xz.y);
    face=vec3(n.x,0.,n.y);
    stream=vec4(lane,release,v,tail);
    intensity=vec2(pressure*smoothstep(.015,.155,height)*smoothstep(0.,.034,startEdge),f);
    gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
   }`,
  fragmentShader:refractionGLSL+`
   varying vec4 stream;
   varying vec3 point;
   varying vec3 face;
   varying vec2 intensity;
   float hash(vec2 v){
    vec3 q=fract(v.xyx*.1031);
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
   }
   float noise(vec2 v){
    vec2 i=floor(v),f=fract(v);
    f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
   }
   void main(){
    float pressure=intensity.x;
    if(pressure<.002)discard;
    float x=stream.x,t=stream.y,v=stream.z,tail=stream.w;
    // Sample in the release time coordinate so the folds accelerate
    // down the sheet. Smaller threads separate towards the foot.
    float fold=noise(vec2(x*5.8,t*3.7));
    float strand=noise(vec2(x*20.+fold*2.,t*7.+fold));
    float grain=noise(vec2(x*57.+strand*1.4,t*21.));
    float broad=.45*fold+.27*intensity.y+.28*strand;
    float thread=mix(broad,grain,.25+.18*v);
    float lip=pow(1.-v,6.);
    float foam=smoothstep(.79,1.,v)*(1.-smoothstep(.02,.96,tail));
    float breakup=smoothstep(.095,.43,thread+.21*(1.-v)-.082*v);
    float veil=mix(breakup,1.,foam)*(1.-smoothstep(.1,1.,tail));
    veil*=mix(1.,smoothstep(.09,.32,thread),v);
    vec3 V=normalize(cameraPosition-point);
    vec3 N=normalize(face*(.07+v)+vec3(0.,.17*(1.-v)+tail+.31*(fold-.5),0.)
      +vec3(face.z,0.,-face.x)*(.43*(strand-.5)+.28*(grain-.5)));
    float fresnel=pow(1.-min(1.,abs(dot(N,V))),3.);
    float flash=pow(max(0.,1.-abs(strand-.45)),22.)*(.22+.78*grain);
    float white=foam*smoothstep(.19,.77,thread+.25*grain);
    vec2 offset=vec2((strand-.5)*.014+(fold-.5)*.017,(grain-.5)*.016+.004);
    vec3 base=captured?transmitted(offset):vec3(.024,.051,.062);
    vec3 color=base*vec3(.73,.87,.91)+vec3(.014,.048,.064)*(.45+thread);
    color+=vec3(.45,.71,.81)*(.24*fresnel+.13*flash+.094*lip+.13*thread*thread);
    color+=vec3(.35,.24,.125)*smoothstep(.66,.95,strand)*(.26+fold);
    color+=vec3(.69,.85,.87)*(.46*white+.135*smoothstep(.65,.91,grain)*v);
    gl_FragColor=vec4(color,pressure*veil*min(1.,.44+.47*thread+.26*white));
    #include <colorspace_fragment>
   }`
 })
 const mesh=new T.Mesh(geometry,material)
 mesh.frustumCulled=false;mesh.visible=false;mesh.renderOrder=6
 mesh.onBeforeRender=renderer=>frame.capture(renderer)
 scene.add(mesh)
 // A low, irregular spray along the same impact lines. Age and velocity
 // are independent so the particles do not rise or reset in unison.
 const seeds:number[]=[],origins:number[]=[]
 for(let i=0;i<2304;i++){
  const hash=(k:number)=>Math.abs(Math.sin(78.48*i+71*k)*43758.25)%1
  const side=i%3-1
  const offset=slots[Math.floor(i/3)%3]+(hash(4)-.5)*slotWidth
  origins.push(side?side*(w-.09):offset,side,side?mid+offset:back+.09)
  seeds.push(hash(1),hash(2),hash(3))
 }
 const mist=new T.BufferGeometry()
 mist.setAttribute('position',new T.Float32BufferAttribute(origins,3))
 mist.setAttribute('seed',new T.Float32BufferAttribute(seeds,3))
 const spray=new T.Points(mist,new T.ShaderMaterial({
  uniforms,transparent:true,depthWrite:false,
  vertexShader:`
   attribute vec3 seed;
   uniform float receiver,clock,reach,inlet,outlet;
   varying float alpha;
   void main(){
    float speed=(.58+seed.y*seed.y*1.74)*smoothstep(.0,.66,outlet-receiver);
    float duration=max(.07,speed*2./9.81);
    float phase=fract(seed.x+clock/duration);
    float age=duration*phase;
    float d=reach+age*(seed.z-.31)*1.67;
    vec3 p=vec3(position.x-position.y*d,receiver+.012+age*(speed-4.905*age),
     position.z+(1.-abs(position.y))*d);
    vec4 eye=modelViewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*eye;
    gl_PointSize=clamp((19.+seed.x*24.)/-eye.z,1.,4.);
    alpha=inlet*(.21+.57*seed.x)*sin(phase*3.14159);
   }`,
  fragmentShader:`
   varying float alpha;
   void main(){
    vec2 d=gl_PointCoord-.5;
    gl_FragColor=vec4(.72,.9,.96,alpha*(1.-smoothstep(.03,.25,dot(d,d))));
    #include <colorspace_fragment>
   }`
 }))
 spray.frustumCulled=false;spray.visible=false;spray.renderOrder=7
 scene.add(spray)
 return {dispose:frame.dispose,update(state:WaterState){
  mesh.visible=state.inlet+state.run>.001||state.progress>.51&&state.progress<.58
  spray.visible=state.inlet>.008
  if(!mesh.visible)return
  uniforms.clock.value=state.progress*swapDuration
  for(const key of ['level','deck','inlet','run','reach','receiver','film'] as const)
   uniforms[key].value=state[key]
 }}
}
