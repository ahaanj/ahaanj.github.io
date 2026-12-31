import * as T from 'three'
import {axles,pivotPoint,doorPose,parkedScale} from './car-fit'
import {glow} from './art'
import {cockpit,bodyDetails} from './cockpit'
import {galleryProbe} from './reflection'

function finish(probe:T.Texture,color:string,shine:number,opacity=1,detail?:string){
 const mat=new T.ShaderMaterial({
  uniforms:{probe:{value:probe},pigment:{value:new T.Color(color)},shine:{value:shine},alpha:{value:opacity},lit:{value:0}},
  defines:detail?{[detail]:1}:{},side:T.DoubleSide,transparent:opacity<1,depthWrite:opacity===1,
  vertexShader:`
   varying vec3 N,P,bodyPt,local;
   varying mat3 axes;
   void main(){
    N=normalMatrix*normal;N=N*mat3(viewMatrix);bodyPt=position*.0002;
    // The car and doors are uniformly scaled. Carry their individual
    // orientations into the reflection calculation, without their scale.
    axes=mat3(modelMatrix)/length(modelMatrix[0].xyz);
    P=(modelMatrix*vec4(position,1.)).xyz;
    // Express occlusion and probe offsets at the same scale on either floor.
    local=axes*bodyPt*${parkedScale};
    gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
   }`,
  fragmentShader:`
   varying vec3 N,P,bodyPt,local;
   varying mat3 axes;
   uniform vec3 pigment;
   uniform sampler2D probe;
   uniform float shine, alpha, lit;
   float band(float x,float r,float blur){return 1.-smoothstep(r,r+blur,abs(x));}
   // Keep very fine shut lines legible when viewed across the room.
   float seam(float distance,float width){
    float aa=max(.001,fwidth(distance)*.6);
    return (1.-smoothstep(max(0.,width-aa),width+aa,abs(distance)))*min(1.,1.62*width/aa);
   }
   void main(){
    vec3 V=normalize(cameraPosition-P);
    vec3 n=normalize(N);
    if(dot(n,V)<0.)n=-n;
    vec3 q=vec3(abs(bodyPt.x),bodyPt.yz);
    #ifdef COAT
     // Continuous highlight across the crown of the bonnet. Preserve the
     // creases at the wings and the turn at the tip of the bumper.
     float hoodWidth=.964+.26*(q.z-3.44);
     float hood=1.-smoothstep(hoodWidth-.082,hoodWidth-.016,q.x);
     hood*=smoothstep(3.43,3.712,q.z)*(1.-smoothstep(5.26,5.436,q.z+.056*q.x*q.x));
     hood*=smoothstep(1.21,1.26,q.y)*smoothstep(.65,.94,abs(n.y));
     vec3 crown=axes*normalize(vec3(bodyPt.x*(.024+.018*smoothstep(4.,5.33,q.z)),1.,
                       .254+.222*smoothstep(3.67,5.503,q.z)));
     if(dot(crown,V)>0.)n=normalize(mix(n,crown,hood*.87));
     // Roll the leading edge down to the brow above the radiator openings.
     float nose=smoothstep(5.36,5.49,q.z+.077*q.x*q.x)*(1.-smoothstep(1.48,1.96,q.x));
     nose*=smoothstep(.993,1.038,q.y)*(1.-smoothstep(1.283,1.34,q.y));
     vec3 brow=axes*normalize(vec3(bodyPt.x*(.132+.084*q.x*q.x),1.98-1.55*smoothstep(.009,.319,1.29-q.y),1.));
     if(dot(brow,V)>0.)n=normalize(mix(n,brow,nose*.94));
     // The broad door panel carries a single uninterrupted line of light.
     float flank=smoothstep(2.32,2.43,q.x)*smoothstep(.84,1.05,q.y)
         *(1.-smoothstep(1.493-.056*q.z,1.72-.057*q.z,q.y))
         *(1.-smoothstep(1.835,2.522,abs(q.z)))*smoothstep(.74,.95,abs(dot(n,axes[0])));
     vec3 door=axes*normalize(vec3(sign(bodyPt.x),(q.y-1.552+.043*q.z)*.22,.024-.037*q.z));
     if(dot(door,V)>0.)n=normalize(mix(n,door,flank*.66));
    #endif
    #ifdef WINDOW
     float windshield=smoothstep(.9,1.416,q.z)*smoothstep(1.93,2.036,q.y)
      *(1.-smoothstep(1.267,1.926,q.x))*(1.-smoothstep(2.59,2.654,q.y));
     vec3 screen=axes*normalize(vec3(bodyPt.x*.051,1.,.214+.087*smoothstep(.54,3.5,q.z)));
     if(dot(screen,V)>0.)n=normalize(mix(n,screen,windshield*.64));
    #endif
    vec3 R=reflect(-V,n);
    float edge=pow(1.-clamp(dot(n,V),0.,1.),5.);
    // Intersect the reflected view with the gallery walls. Offsetting the
    // sample by the surface position gives even shallow creases parallax.
    vec3 D=normalize(R+vec3(local.x,local.y-1.2,local.z)*.063);
    vec2 tex=vec2(.5+atan(D.x,D.z)*.159155,.5+asin(clamp(D.y,-1.,1.))*.31831);
    float mip=1.66+2.3*(1.-smoothstep(.003,.09,shine));
    #ifdef COAT
     mip+=.67+.57*(1.-abs(n.y));
    #endif
    vec3 env=textureLod(probe,tex,mip).rgb;
    float bounce=smoothstep(-.68,.24,n.y);
    vec3 warm=vec3(1.,.835,.647),cool=vec3(.63,.784,1.);
    float h=R.y+.07*R.x;
    vec3 studio=env*(1.67+2.68*smoothstep(.61,.98,env.g));
    // Long softboxes in the bay reveal the changing curvature in motion.
    studio+=mix(cool,warm,.46)*band(h-.39,.086,.236)*(.49+.46*abs(R.z));
    studio+=cool*.424*band(h-.58,.008,.028)*smoothstep(.18,.92,abs(R.z));
    studio+=warm*.26*band(h+.153,.005,.043);
    studio+=mix(cool,warm,.5)*(.53*band(R.x+.14,.15,.21)+.16)*smoothstep(.67,.99,R.y);
    float ndl=max(dot(n,normalize(vec3(.43,.89,-.32))),0.);
    vec3 light=.23*warm+.51*cool*bounce+ndl*vec3(.71,.697,.695)+cool*.23*max(n.z,0.);
    float occlusion=.44+.56*smoothstep(.08,.98,local.y);
    vec3 reflected=studio*(shine+edge*min(shine*6.,.48))*(.38+.62*bounce);
    vec3 outLight=(pigment*light+reflected)*occlusion+pigment*lit;
    #ifdef WINDOW
     // The steeply raked windshield and the side panes have different tints.
     float front=smoothstep(1.66,2.54,q.z)*(1.-smoothstep(1.44,2.01,q.x));
     float frit=1.-smoothstep(.018,.076,q.y-2.+.042*q.x*q.x);
     outLight*=vec3(.486,.565,.66)*(.72+.28*front);
     outLight*=1.-.78*frit*front;
    #endif
    #ifdef COAT
     float line=0.;
     if(q.z>3.36 && q.z<5.5 && q.y>1.212){
      float hood=.964+.26*(q.z-3.44);
      if(q.z<5.357)line=seam(q.x-hood,.0095);
      if(q.x<1.461)line=max(line,seam(q.z-5.436+.056*q.x*q.x,.0085));
     }
     if(q.x>2.241&&q.y<1.98){
      float trailing=-.631-.181*(q.y-1.)+.46*max(q.y-1.672,0.);
      float leading=2.112+.75*pow(max(q.y-.863,0.),2.);
      if(q.y>.945)line=max(line,seam(q.z-trailing,.0105));
      if(q.y>.749)line=max(line,seam(q.z-leading,.01));
      if(q.z>trailing&&q.z<leading)line=max(line,seam(q.y-.905+.075*q.z,.009));
      if(q.z< -4.32)line=max(line,seam(q.y-1.142-.264*(q.z+5.01),.006));
      if(q.z>4.02)line=max(line,seam(q.y-1.201-.124*(q.z-4.19),.006));
     }
     if(q.z< -1.5 && q.y>2.04){
      line=max(line,seam(q.x-1.188,.011));
      if(q.y>2.115&&q.z> -3.81){
       float duct=q.z+1.94+(2.61-q.y)*1.825;
       float port=smoothstep(1.531,1.681,q.x)*smoothstep(2.116,2.132,q.y);
       float width=.325-abs(q.y-2.235)*.897;
       float opening=smoothstep(-.012,.006,duct)*(1.-smoothstep(width,width+.021,duct));
       outLight=mix(outLight,vec3(.004,.005,.008)+.041*reflected,port*opening);
       line=max(line,seam(duct,.011)*port);
      }
     }
     outLight*=1.-line*.91;
     // The lacquer rolls off into the wheel wells and the rear sill return.
     vec3 wheel=q.z>0.?vec3(${axles[0].z},${axles[0].y},${axles[0].radius})
                       :vec3(${axles[1].z},${axles[1].y},${axles[1].radius});
     float well=length(vec2(q.z-wheel.x,max(0.,q.y-wheel.y)))-wheel.z;
     float recess=1.-smoothstep(.065,.138,well);
     float inside=smoothstep(.03,.112,(q.z>0.?2.44:2.576)-q.x);
     outLight*=1.-mix(.47,.974,inside)*recess;
     if(q.z>-.679&&q.z<2.124&&q.x>1.83&&q.x<2.32&&q.y<.99&&n.y>.54){
      outLight*=1.-.83*smoothstep(.48,.72,q.y);
     }
     // Shade the foot of the doors and the intake on the rear quarter.
     if(q.x>2.018&&q.z> -2.541&&q.z<2.294){
      float cove=smoothstep(.21,.42,q.y)*(1.-smoothstep(.68,1.02,q.y));
      outLight*=1.-.51*cove*(1.-smoothstep(2.37,2.471,q.x));
     }
    #endif
    #ifdef TIRE
     vec3 wheel=q.z>0.?vec3(${axles[0].z},${axles[0].y},${axles[0].radius})
                       :vec3(${axles[1].z},${axles[1].y},${axles[1].radius});
     vec2 p=(q.zy-wheel.xy)*(.85/wheel.z);
     float d=length(p);
     float rings=band(d-.675,.003,.003)+band(d-.794,.002,.004);
     float ridges=smoothstep(.84,.853,d)*sin(atan(p.x,p.y)*110.);
     float angle=atan(p.x,p.y);
     float knurl=(.5+.5*sin(angle*184.+d*37.))*band(d-.807,.019,.011);
     float rib=(.5+.5*cos(d*534.))*band(d-.745,.036,.01);
     outLight*=.81+.29*rings+.12*ridges+.14*knurl+.084*rib;
     outLight*=1.-.68*smoothstep(1.21,1.6,bodyPt.y);
    #endif
    #ifdef MIRROR
     float bezel=abs(q.z-(2.165-.33*(q.x-2.31)-.174*(q.y-2.04)));
     float panel=1.-smoothstep(.009,.026,bezel);
     panel*=smoothstep(2.31,2.368,q.x)*(1.-smoothstep(2.704,2.775,q.x));
     panel*=band(q.y-2.046-.016*(q.x-2.42),.044,.016);
     outLight=mix(outLight,vec3(.084,.111,.141)+studio*.34,panel);
    #endif
    #ifdef NET
     vec2 p=bodyPt.xy*vec2(32.,32.);
     vec2 cell=vec2(1.,1.73205);
     vec2 a=mod(p,cell)-.5*cell,b=mod(p-.5*cell,cell)-.5*cell;
     vec2 hexCell=abs(dot(a,a)<dot(b,b)?a:b);
     float hex=max(hexCell.x,dot(hexCell,vec2(.5,.866)));
     float size=max(length(dFdx(p)),length(dFdy(p)));
     float wire=mix(smoothstep(.382,.479,hex),.21,smoothstep(.22,.91,size));
     outLight=vec3(.0016,.0018,.0023)+vec3(.017,.019,.024)*wire*(.67+.33*max(n.y,0.));
    #endif
    #ifdef INLAY
     if(bodyPt.z>5.1){
      vec2 uv=vec2((bodyPt.x+.001)*14.2,(bodyPt.z-5.182)*14.3);
      float border=max(abs(uv.x)+.67*pow(max(0.,uv.y+.24),2.),-uv.y+.18*uv.x*uv.x);
      float relief=band(length(uv*vec2(1.,1.43))-.33,.07,.05);
      outLight+=vec3(.81,.51,.132)*max(relief,smoothstep(.75,.84,border));
     }
    #endif
    #ifdef REAR
     vec2 uv=vec2(abs(bodyPt.x),bodyPt.y+.071*(abs(bodyPt.x)-1.65));
     float lamp=band(uv.y-1.765,.039,.009);
     vec2 cell=fract(vec2((uv.x-1.151)*10.4,(uv.y-1.691)*11.7))-.5;
     float led=1.-smoothstep(.26,.49,length(cell));
     vec2 reflector=vec2((uv.x-1.21)*3.122, (uv.y-1.964)*3.66);
     reflector.x=fract(reflector.x)-.5;
     float r=length(reflector);
     float angle=atan(reflector.x,reflector.y);
     float facets=.5+.5*cos(3.*angle);
     float ring=.275-.067*facets;
     float prism=.5+.5*cos(15.*angle+7.*r);
     float lens=band(r-ring,.019,.071)*(.23+.8*prism);
     lens+=band(r-.105,.012,.055)*.52+band(r,.03,.042)*.86;
     float flutes=.5+.5*sin(332.*uv.y)*cos(181.*uv.x);
     float frame=smoothstep(1.634,1.662,uv.y)*smoothstep(1.17,1.207,uv.x);
     float strip=band(uv.y-2.114,.016,.021)*smoothstep(1.23,1.31,uv.x);
     vec3 red=vec3(.536,.002,.006)*(.33+flutes*.24+lens*.44+lit*(.088+.497*lens+.32*strip));
     red+=vec3(.181,.022,.003)*lit*lens*lens;
     vec3 clear=vec3(.91,.582,.305)*(.152+.468*led+.089*flutes);
     // The inner face of each housing is visible across the engine deck
     // at grazing angles. Only the lens facing the road should illuminate.
     vec3 face=normalize(cross(dFdx(bodyPt),dFdy(bodyPt)));
     float housing=max(smoothstep(-5.031,-4.952,q.z),1.-smoothstep(.13,.48,abs(face.z)));
     outLight=mix(.72*reflected+mix(red,clear,lamp)*(.19+.81*frame),
                  vec3(.004,.0045,.006)+reflected*.11,housing);
    #endif
    gl_FragColor=vec4(outLight,min(1.,alpha+edge*.44+min(.36,length(studio)*.124)));
    #include <colorspace_fragment>
   }`
 })
 mat.forceSinglePass=true
 return mat
}
export function vehicle(model:T.Group,fine:boolean,room:'penthouse'|'lounge'='penthouse'){
 const root=new T.Group()
 const probe=galleryProbe(fine,room)
 const lacquer=(color:string,shine:number,opacity=1,part?:string)=>finish(probe,color,shine,opacity,part)
 const paint=room==='lounge'?lacquer('#41464b',.094,1,'COAT'):lacquer('#4b5057',.082,1,'COAT')
 const black=lacquer('#0b0b0e',.002)
 paint.addEventListener('dispose',()=>probe.dispose())
 const palette:Record<string,ReturnType<typeof lacquer>>={
  paint,black,shield:lacquer('#09090a',.008,1,'INLAY'),glass:lacquer('#0a1017',.07,.48,'WINDOW'),lens:lacquer('#222939',.094,.245),
  rubber:lacquer('#111217',.002),mirror:lacquer('#090a0d',.041,1,'MIRROR'),vanes:lacquer('#080e15',.031,.84,'WINDOW'),
  rim:lacquer('#0c0d10',.072),steel:lacquer('#826a51',.23),chrome:lacquer('#696c71',.42),tyre:lacquer('#202128',.006,1,'TIRE'),
  badge:lacquer('#d7c8aa',.32),grille:lacquer('#090a0c',.005,1,'NET'),
  indicator:lacquer('#a44915',.096),tail:lacquer('#890a13',.055,1,'REAR'),projector:lacquer('#51698b',.25)
 }
 const hinges=[new T.Group(),new T.Group()]
 const pivot=new T.Vector3(...pivotPoint)
 for(const h of hinges){h.position.copy(pivot);root.add(h)}
 const meshes:T.Mesh[]=[]
 model.traverse(o=>{if(o instanceof T.Mesh)meshes.push(o)})
 for(const mesh of meshes){
  const [prefix,part]=mesh.name.split('_')
  mesh.material=palette[part||prefix]
  mesh.scale.setScalar(.0002)
  if(part){
   mesh.position.copy(pivot).negate()
   hinges[Number(prefix==='R')].add(mesh)
  }else root.add(mesh)
 }
 cockpit(root,hinges,pivot,fine)
 bodyDetails(root,fine)
 const centerLamp=new T.MeshBasicMaterial({color:'#7e080b'})
 const stop=new T.Mesh(new T.BoxGeometry(1.078,.052,.032),centerLamp)
 stop.position.set(0,2.65,-1.54);stop.name='tail'
 root.add(stop)
 // Two optical elements under each clear cover. Bloom fades at a grazing angle.
 const bloom=new T.MeshBasicMaterial({map:glow(),transparent:true,depthWrite:false,
  color:'#cee5ff',blending:T.AdditiveBlending})
 for(const sign of [-1,1]){
  for(const [x,y,z,r] of [[1.774,1.437,4.656,.53],[1.565,1.382,4.833,.78]]){
   const glow=new T.Mesh(new T.PlaneGeometry(r,r),bloom)
   glow.position.set(sign*x,y,z+.04)
   glow.rotation.x=-.39
   glow.name='projector';glow.renderOrder=4
   root.add(glow)
  }
 }
 function set(left:number,right:number,front:number,rear:number){
  doorPose(hinges[0],false,left)
  doorPose(hinges[1],true,right)
  bloom.opacity=front*.91;bloom.visible=front>0
  palette.projector.uniforms.lit.value=front*8
  palette.tail.uniforms.lit.value=rear*2.8
  centerLamp.color.setRGB(.174+rear*.826,.001+rear*.026,.004+rear*.011)
 }
 return {root,set,hinges}
}

export async function fromBuffer(buffer:ArrayBuffer,fine:boolean,room:'penthouse'|'lounge'='penthouse'){
 const {GLTFLoader}=await import('three/examples/jsm/loaders/GLTFLoader.js')
 const model=await new GLTFLoader().parseAsync(buffer,'')
 return vehicle(model.scene,fine,room)
}
