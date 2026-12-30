import * as T from 'three'
import {contact,type LiftPose,type Waterline} from './hydraulics'
import {refraction,refractionGLSL} from './refraction'
import type {RippleField} from './ripples'

const rows=72,interval=1/44
const clamp=T.MathUtils.clamp

// Water already in flight keeps its launch speed, even if Lower is
// pressed mid-lift. All four edges share the same short launch history.
function discharge(){
 const samples:{time:number,y:number,speed:number,flow:number}[]=[]
 const data=new Float32Array(4*rows)
 const texture=new T.DataTexture(data,rows,1,T.RGBAFormat,T.FloatType)
 function record(time:number,pose:LiftPose,flow:number){
  if(!samples.length&&!flow)return false
  samples.push({time,y:pose.roof,speed:Math.max(0,pose.velocity),flow})
  const oldest=time-(rows-1)*interval
  while(samples.length>1&&samples[1].time<oldest)samples.shift()
  let visible=false,k=samples.length-1
  for(let i=0;i<rows;i++){
   const age=i*interval,t=time-age
   while(k>0&&samples[k].time>t)k--
   const a=samples[k],b=samples[k+1]||a
   const f=clamp((t-a.time)/Math.max(.0001,b.time-a.time),0,1)
   const pressure=t<a.time?0:T.MathUtils.lerp(a.flow,b.flow,f)
   const speed=T.MathUtils.lerp(a.speed,b.speed,f)
   const y=T.MathUtils.lerp(a.y,b.y,f)+age*(speed-4.905*age)
   data[4*i]=Math.max(-.26,y)
   data[4*i+1]=pressure
   data[4*i+2]=age
   if(pressure>.001&&y>-.12)visible=true
  }
  if(!visible)samples.length=0
  texture.needsUpdate=true
  return visible
 }
 return {texture,record,clear:()=>samples.length=0}
}

// One refractive pass for the moving film on the lid, the four falling
// sheets and the much thinner rivulets which cling to the glass itself.
function runoffGeometry(){
 const vertices:number[]=[],channels:number[]=[],indices:number[]=[]
 function grid(nx:number,ny:number,dx:number,dz:number,kind:number){
  const base=vertices.length/3
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
   vertices.push(2*i/nx-1,j/ny,kind)
   channels.push(dx,dz)
   const k=base+j*(nx+1)+i
   if(i*j)indices.push(k-nx-2,k-nx-1,k,k-nx-2,k,k-1)
  }
 }
 grid(42,28,0,0,0)
 for(const side of [-1,1]){
  grid(1,1,side,0,1);grid(1,1,0,side,1)
  grid(78,rows-1,side,0,2);grid(122,rows-1,0,side,2)
 }
 const geometry=new T.BufferGeometry().setIndex(indices)
 geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 geometry.setAttribute('axis',new T.Float32BufferAttribute(channels,2))
 return geometry
}

export function spill(scene:T.Scene,random:()=>number,waves:RippleField,noise:T.Texture){
 const frame=refraction(),trail=discharge()
 const uniforms={...frame.uniforms,clock:{value:0},rim:{value:new T.Vector2()},
  trail:{value:trail.texture},noiseMap:{value:noise},film:{value:0},roof:{value:0},wet:{value:0}}
 const material=new T.ShaderMaterial({
  uniforms,transparent:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true,
  vertexShader:`
   attribute vec2 axis;
   uniform vec2 rim;
   uniform float roof,clock,film;
   uniform sampler2D trail;
   varying vec3 world;
   varying vec2 normalXZ;
   varying vec4 stream;
   void main(){
    float u=position.x,v=position.y,kind=position.z;
    vec2 tangent=vec2(axis.y,-axis.x);
    vec2 coord=rim*(axis+u*tangent);
    float lane=dot(coord,tangent)+dot(axis,vec2(7.67,17.41));
    float age=0.,pressure=film,y=roof;
    if(kind<.5){
     coord=vec2(u,v*2.-1.)*rim;
     float bank=min(rim.x-abs(coord.x),rim.y-abs(coord.y));
     y+=.009+film*(.039+.048*smoothstep(0.,.36,bank)+.009*sin(bank*15.+clock*7.));
    }else if(kind<1.5){
     coord*=vec2(.941,.89);
     y=mix(-.11,roof,v);
    }else{
     vec3 state=texture2D(trail,vec2((v*${rows-1}.+.5)/${rows}.,.5)).rgb;
     age=state.z;pressure=state.y;
     float t=clock-age;
     float fold=.48+.21*sin(lane*6.7-t*3.6)+.14*sin(lane*16.+t*5.1)+.093*cos(lane*34.-t*3.3);
     // Draw the lip outward, then stretch the folds as gravity takes
     // over. The last narrow streams fall closer to the panes.
     float speed=.028+(.08+.79*fold)*pressure;
     float curl=1.-exp(-age*21.);
     float outward=age*speed+.012*curl+.014*sin(41.*lane+t*9.)*curl;
     coord+=axis*outward+tangent*(.18*age*(fold-.5)-.064*u*age);
     y=state.x+(.009+.039*pressure)*(1.-curl)+age*.058*(fold-.5);
    }
    vec4 pos=modelMatrix*vec4(coord.x,y,coord.y,1.);
    world=pos.xyz;normalXZ=kind<.5?coord/rim:axis;
    stream=vec4(lane,age,pressure,kind);
    gl_Position=projectionMatrix*viewMatrix*pos;
   }`,
  fragmentShader:refractionGLSL+`
   uniform float roof,clock,wet;
   uniform sampler2D noiseMap;
   varying vec3 world;
   varying vec2 normalXZ;
   varying vec4 stream;
   vec3 noiseAt(vec2 pos){return texture2D(noiseMap,pos/256.).rgb;}
   void main(){
    if(world.y<-.095)discard;
    float lane=stream.x,age=stream.y,flow=stream.z,kind=stream.w;
    bool top=kind<.5,pane=kind>.5&&kind<1.5;
    float t=clock-age;
    // Folds travel in release time, so their texture accelerates with
    // the water instead of sliding uniformly down the face of the case.
    vec2 uv=vec2(lane,t);
    if(pane)uv.y=clock-(roof-world.y)*.39;
    // Stretch the cap film away from the centre as it drains. The
    // shallow centre clears first and leaves isolated wet edges.
    if(top)uv=world.xz*1.45-normalXZ*clock*.4;
    vec3 sweep=noiseAt(uv*vec2(3.7,3.2));
    vec3 fold=noiseAt(uv*vec2(12.,6.8)+sweep.rg*1.7);
    vec3 line=noiseAt(uv*vec2(42.,16.)+fold.rg*1.52+sweep.gb*2.1);
    vec3 bead=noiseAt(uv*vec2(117.,41.)+line.rg*1.62);
    float pattern=dot(vec4(sweep.r,fold.g,line.r,bead.b),vec4(.36,.34,.23,.07));
    float lip=exp(-age*19.);
    float edge=0.,alpha=0.;
    vec3 face=vec3(normalXZ.x,0.,normalXZ.y);
    vec3 tangent=vec3(normalXZ.y,0.,-normalXZ.x);
    vec3 N;
    if(top){
     float radius=length(normalXZ);
     float wash=sin(radius*19.-clock*11.+4.*sweep.g+1.33*fold.b);
     float cover=flow+.32*radius+.46*(pattern-.5);
     alpha=smoothstep(.17,.59,cover)*smoothstep(.0,.16,flow)*(.45+.42*flow);
     vec2 slope=.26*(sweep.xy-.5)+.13*(fold.zx-.5)+.12*normalXZ*wash;
     N=normalize(vec3(slope.x,1.,slope.y));
    }else if(pane){
     float run=wet*(.52*pattern+.48*line.b)+.11*(bead.r-.5);
     alpha=smoothstep(.39,.68,run)*.63*smoothstep(.015,.3,roof-world.y);
     N=normalize(face+tangent*(line.z-.5)+vec3(0.,.32*(fold.g-.5),0.));
    }else{
     float thin=smoothstep(.06,.94,age);
     // When the lift reverses, unsupported sheets tear into the
     // ballistic drops. Don't leave a suspended outline of the case.
     float loose=smoothstep(.0,.63,world.y-roof-.045);
     float body=flow*.73-.23-thin*.33+(pattern-.5)*1.61+(line.b-.5)*(.23+.45*thin)-loose*.67;
     float veil=smoothstep(-.047,.132,body)*smoothstep(.01,.17,flow);
     edge=(1.-smoothstep(.04,.23,body))*veil;
     alpha=veil*(.48+.33*flow+.18*edge)*(.87+.13*bead.z)*(1.-loose);
     N=normalize(face*(1.-.92*lip)+vec3(0.,lip+.37*(sweep.g-.5)+.17*(bead.r-.5),0.)
       +tangent*(.78*(fold.r-.5)+.51*(line.g-.5)+.22*(bead.b-.5)));
    }
    if(alpha<.005)discard;
    vec3 V=normalize(cameraPosition-world);
    float fresnel=pow(1.-min(1.,abs(dot(N,V))),3.);
    vec3 R=reflect(-V,N);
    float gleam=exp(-abs(R.y-.55)*36.)+.63*exp(-abs(R.x+.42)*65.);
    float strand=pow(max(0.,1.-abs(line.r-.45)),21.)*(.2+.8*bead.g);
    vec2 offset=(fold.gb-.5)*.014+(line.rg-.5)*.009+N.xy*.002;
    vec3 bg=captured?transmitted(offset*(pane?.44:1.)):vec3(.028,.065,.081);
    vec3 color=bg*vec3(.77,.88,.95)+vec3(.01,.029,.046)*(.53+pattern);
    color+=vec3(.57,.76,.91)*(.25*fresnel+.34*gleam+.19*edge+(top?.045:.205)*strand);
    if(top)color+=vec3(.07,.14,.19)*flow*(.51+sweep.z*.39+R.y*.33);
    color+=vec3(.53,.36,.18)*exp(-abs(abs(R.x)-.65)*58.)*(.35+fold.y);
    if(!pane&&!top){
     float splash=1.-smoothstep(.0,.09+.19*line.r,world.y);
     color+=vec3(.67,.82,.9)*(.24*lip+.27*splash*smoothstep(.27,.78,pattern+bead.r*.28));
    }
    gl_FragColor=vec4(color,alpha);
    #include <colorspace_fragment>
   }`
 })
 const sheets=new T.Mesh(runoffGeometry(),material)
 sheets.frustumCulled=false;sheets.renderOrder=8
 sheets.onBeforeRender=renderer=>frame.capture(renderer)
 scene.add(sheets)
 const spray=createSpray(scene,random,waves)
 let last:LiftPose|undefined,selected=-1,time=0,wet=0
 return {
  update(id:number,pose:LiftPose,wall:Waterline,dt:number){
   sheets.visible=false
   if(id!==selected||!dt){
    trail.clear();wet=time=0;last=undefined;selected=id
   }
   if(!dt){spray.clear();return}
   spray.advance(dt)
   if(id<0)return
   const {x,z}=wall
   time+=dt
   const {pour,energy,push,entering}=contact(last||pose,pose)
   last=pose
   wet=Math.max(pour,wet-dt*.51)
   const airborne=trail.record(time,pose,pour)
   if(airborne||wet>.02){
    sheets.visible=true
    sheets.position.set(x,0,z)
    uniforms.rim.value.set(pose.halfX,pose.halfZ)
    uniforms.roof.value=pose.roof
    uniforms.clock.value=time;uniforms.film.value=pour;uniforms.wet.value=wet
   }
   if(!energy&&!pour)return
   // Place the contact line on the glass, expanding to the larger
   // footprint where the base and the stone cap pass through the pool.
   const w=pose.halfX,d=pose.halfZ
   for(let edge=0;edge<4;edge++){
    const side=edge<2?1:-1
    const nx=edge%2?side:0,nz=edge%2?0:side
    const span=nx?d:w
    const count=Math.ceil(2*span/.127)
    for(let i=0;i<count;i++){
     const u=(2*i+1)/count-1
     const rx=w*(nx+u*nz),rz=d*(nz-u*nx)
     const cx=x+wall.halfX*(nx+u*nz),cz=z+wall.halfZ*(nz-u*nx)
     const scatter=.54+.94*random()
     const offset=.018+.102*random()
     const ax=cx+nx*offset,az=cz+nz*offset
     if(energy){
      const agitation=energy*scatter
      // Water displaced outwards leaves a trough immediately behind.
      // Opposite impulses also prevent a persistent rise in pool level.
      const pressure=push*(.65+scatter*.35)
      waves.disturb(ax,az,-pressure+agitation*.023*(random()-.5),agitation*.66,.154)
      waves.disturb(ax+.221*nx,az+.221*nz,pressure,.13*agitation,.154)
      // A bow wave in front of the descending rim, then a second
      // inward surge over the cap as its centre goes under.
      if(entering&&push<0){
       waves.disturb(cx-.17*nx,cz-.17*nz,-push*scatter*.46,agitation*.35,.177)
      }
      const speed=entering?1.38:1.03
      for(let p=agitation*5;p>random();p--)
       spray.kick(ax,az,nx,nz,speed,entering&&pose.roof<.22)
     }
     if(pose.roof>0&&random()<dt*pour*10.8)
      spray.drop(x+rx,pose.roof,z+rz,nx,nz,pose.velocity,pour)
    }
   }
  },
  dispose(){frame.dispose();trail.texture.dispose()}
 }
}

// Primary drops fall from the lip. Only when they reach the surface
// do they transfer momentum to the pool and throw up a smaller spray.
function createSpray(scene:T.Scene,random:()=>number,waves:RippleField){
 const limit=1900
 const drops=Array.from({length:limit},()=>({x:0,y:0,z:0,vx:0,vy:0,vz:0,size:0,fall:false}))
 const pos=new T.BufferAttribute(new Float32Array(limit*3),3).setUsage(T.DynamicDrawUsage)
 const scale=new T.BufferAttribute(new Float32Array(limit*2),2).setUsage(T.DynamicDrawUsage)
 const geometry=new T.BufferGeometry().setAttribute('position',pos).setAttribute('scale',scale)
 const particles=new T.Points(geometry,new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  vertexShader:`
   attribute vec2 scale;
   varying vec2 drop;
   void main(){
    vec4 eye=modelViewMatrix*vec4(position,1.);
    gl_Position=projectionMatrix*eye;
    gl_PointSize=clamp(scale.x/-eye.z,1.,6.);
    drop=scale;
   }`,
  fragmentShader:`
   varying vec2 drop;
   void main(){
    vec2 p=gl_PointCoord-.5;
    p.x*=1.+drop.y;
    float alpha=(1.-smoothstep(.012,.25,dot(p,p)))*.81;
    gl_FragColor=vec4(.69,.88,.95,alpha);
    #include <colorspace_fragment>
   }`
 }))
 particles.frustumCulled=false;particles.renderOrder=9;particles.visible=false;scene.add(particles)
 let count=0
 function add(x:number,y:number,z:number,vx:number,vy:number,vz:number,fall:boolean){
  if(count===limit)return
  const p=drops[count++]
  p.x=x;p.y=y;p.z=z;p.vx=vx;p.vy=vy;p.vz=vz;p.fall=fall
  p.size=(fall?17:11)+random()*21
 }
 function kick(x:number,z:number,nx:number,nz:number,speed:number,inward=false){
  const outward=(random()*(inward?2.5:1.44)-(inward?1.62:.24))*speed
  const up=(.41+random()**2*1.64)*speed
  add(x,.024,z,nx*outward+random()-.5,up,nz*outward+random()-.5,false)
 }
 function drop(x:number,y:number,z:number,nx:number,nz:number,vy:number,flow:number){
  const speed=.09+(.12+.66*random())*flow
  add(x,y+.027,z,nx*speed+.18*(random()-.5),vy+random()*.25,nz*speed+.18*(random()-.5),true)
 }
 function advance(dt:number){
  for(let i=count-1;i>=0;i--){
   const p=drops[i]
   const life=(p.vy+Math.sqrt(p.vy*p.vy+19.62*p.y))/9.81
   const t=Math.min(dt,life)
   p.x+=p.vx*t;p.z+=p.vz*t;p.y+=t*(p.vy-4.905*t);p.vy-=9.81*t
   if(life<=dt){
    drops[i]=drops[--count];drops[count]=p
    if(p.fall){
     const energy=clamp(-p.vy*.14,.28,1.2)
     const {x,z,vx,vz}=p
     waves.disturb(x,z,-.014*energy,.68*energy,.155)
     waves.disturb(x+.26*vx,z+.26*vz,.014*energy,.095*energy,.155)
     kick(x,z,vx,vz,energy)
     if(random()<.69)kick(x,z,vx,vz,energy)
    }
   }
  }
  particles.visible=count>0
  if(!count)return
  for(let i=0;i<count;i++){
   const p=drops[i]
   pos.setXYZ(i,p.x,p.y,p.z)
   scale.setXY(i,p.size,p.fall?Math.abs(p.vy)*.19:0)
  }
  geometry.setDrawRange(0,count)
  pos.needsUpdate=scale.needsUpdate=true
 }
 return {advance,kick,drop,clear(){count=0;particles.visible=false}}
}
