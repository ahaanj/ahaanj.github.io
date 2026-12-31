import * as T from 'three'
import {SVGLoader} from 'three/examples/jsm/loaders/SVGLoader.js'
import {contactMarks,contacts} from '../content'
import {toCreasedNormals} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {paint} from './art'
import {finish} from './finishes'
import {workstation} from './workstation'

// Separate the envelope flap with real negative space, like the cut-outs in the two brand marks.
const envelope='M.5 5Q1 3.3 3 3.3H21Q23 3.3 23.5 5L12 12.8Z M0 7.3 12 15.5 24 7.3V18Q24 21 21 21H3Q0 21 0 18Z'
const inks={LinkedIn:'#0a66c2',Email:'#ffbf6b',GitHub:'#e9edff'}
const logoHeight=.39,tilt=1.03

// Cast the actual silhouette onto the counter. Intersect the reflected
// viewing ray with the leaning mark, then soften it in the polished stone.
function counterImage(path:string,ink:string){
 const stamp=paint(384,384,c=>{
  c.translate(12,12);c.scale(15,15)
  c.fillStyle='white';c.fill(new Path2D(path),'evenodd')
 })
 const height={value:logoHeight}
 const mat=new T.MeshBasicMaterial({map:stamp,color:ink,transparent:true,depthWrite:false})
 mat.onBeforeCompile=shader=>{
  shader.uniforms.markY=height
  shader.vertexShader='varying vec3 toEye;\n'+shader.vertexShader.replace('#include <project_vertex>',`
   toEye=cameraPosition-(modelMatrix*vec4(position,1.)).xyz;
   #include <project_vertex>`)
  shader.fragmentShader='varying vec3 toEye; uniform float markY;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
   vec3 p=vec3((vMapUv.x-.5)*1.44,0.,(.5-vMapUv.y)*1.98);
   vec3 r=normalize(vec3(toEye.z,toEye.y,-toEye.x));
   vec3 n=vec3(0.,cos(${tilt}),sin(${tilt}));
   float d=dot(r,n);
   float t=(markY*n.y-p.z*n.z)/(abs(d)<.001?.001:d);
   vec3 q=p+t*r-vec3(0.,markY,0.);
   vec2 uv=vec2(q.x,dot(q.yz,vec2(n.z,-n.y)))/.768+.5;
   // Near grazing angles the reflected ray runs almost parallel to the
   // mark. Clamp its footprint so a coarse mip can't smear across the slab.
   float edge=max(abs(p.x)/.72,abs(p.z)/.99);
   float fade=1.-smoothstep(.57,.99,edge);
   float mask=1.-smoothstep(.4,.5,max(abs(uv.x-.5),abs(uv.y-.5)));
   float mark=textureLod(map,uv,2.7+1.9*abs(p.z)).a*step(.0,t)*mask*smoothstep(.02,.19,abs(d));
   vec2 local=vec2(p.x,p.z-.148);
   float shadow=exp(-dot(local*vec2(6.,32.),local));
   float contact=exp(-dot(local*vec2(14.,210.),local));
   float light=exp(-dot(local*vec2(8.,9.),local));
   float alpha=.5*shadow+.39*contact+light*.09+mark*.21;
   diffuseColor=vec4(diffuse*(.057*light+mark*.22)/max(.001,alpha),min(1.,alpha)*fade);
  `)
 }
 const mesh=new T.Mesh(new T.PlaneGeometry(1.44,1.98),mat)
 mesh.rotation.x=-Math.PI/2;mesh.position.y=.005
 return {mesh,height}
}

// Curved polished edge, darker cut sides and enamel face. The specular
// bands track the viewer so each logo reads clearly from the doorway too.
function enamel(ink:string){
 return finish(new T.MeshPhongMaterial({
  color:ink,emissive:ink,emissiveIntensity:0,specular:'#28282c',shininess:78
 }),'enamel',`
  float face=smoothstep(.6,1.,abs(dot(N,vec3(.8573,.5148,0.))));
  float sweep=partPoint.y+.34*partPoint.x+.14*R.y+.07*R.z;
  float top=smoothstep(-.36,.38,sweep);
  float sheen=.24*exp(-7.*abs(sweep-.31))+.1*exp(-23.*abs(sweep+.15));
  float strip=exp(-20.*abs(R.y-.62))+.8*exp(-14.*abs(abs(R.z)-.72));
  vec3 base=diffuseColor.rgb;
  vec3 coating=base*(.35+.48*top)+mix(skyTint,base,.76)*sheen;
  vec3 edge=base*(.12+.25*max(0.,N.y))+mix(vec3(.82),base,.67)*(.045+.66*strip+.36*rim);
  outgoingLight=mix(edge,coating,face)+outgoingLight*.11+totalEmissiveRadiance*.89;
 `)
}

export function tabletops(scene:T.Scene,x:number,top:number,z:number){
 const zones:T.Mesh[]=[]
 const dark=new T.MeshPhongMaterial({color:'#211f20',specular:'#908173',shininess:46})
 // Keep the targets aligned with each mark at rest. A tall bounding box
 // would catch a neighbour's clicks from the oblique entrance camera.
 function zone(parent:T.Group,id:number,w:number,h:number,y:number,tilt=0){
  const box=new T.Mesh(new T.BoxGeometry(w,h,.03),dark)
  box.position.y=y;box.rotation.x=-Math.PI/2+tilt;box.visible=false
  parent.add(box);zones[id]=box
 }
 const west=new T.Group()
 west.position.set(-x,top,z);west.rotation.y=Math.PI/2;scene.add(west)
 const loader=new SVGLoader()
 const marks=contacts.map(([name],i)=>{
  const socket=new T.Group()
  socket.position.x=name==='LinkedIn'?-1:name==='GitHub'?1:0
  west.add(socket)
  const path=name==='Email'?envelope:contactMarks[name]
  const svg=loader.parse(`<svg xmlns="http://www.w3.org/2000/svg"><path fill-rule="evenodd" d="${path}"/></svg>`)
  const geometry=new T.ExtrudeGeometry(svg.paths[0].toShapes(),{
   depth:2.14,bevelThickness:.34,bevelSize:name==='GitHub'?.165:.26,bevelSegments:5,curveSegments:22
  })
  geometry.translate(-12,-12,-1.07).rotateX(Math.PI).scale(.03,.03,.03)
  const ink=inks[name],logo=new T.Mesh(toCreasedNormals(geometry,.66),enamel(ink))
  logo.rotation.x=-Math.PI/2+tilt;logo.position.y=logoHeight;socket.add(logo)
  const reflection=counterImage(path,ink)
  socket.add(reflection.mesh)
  zone(socket,i,.97,.96,logoHeight,tilt)
  return {logo,reflection}
 })
 const desk=workstation(scene),profile=contacts.length
 let selected=-1
 const progress=[...zones.map(()=>0),0]
 return {
  hit(ray:T.Raycaster){
   const hit=ray.intersectObjects(zones,false)[0]
   return hit?zones.indexOf(hit.object as T.Mesh):desk.hit(ray)?profile:-1
  },
  label(id:number){
   return id===profile?'Open Batcomputer':contacts[id][0]==='Email'?'Email Ahaan':'Open '+contacts[id][0]
  },
  highlight(id:number){selected=id},
  update(dt:number,reduced:boolean,rise:number){
   let moving=false
   for(let i=0;i<progress.length;i++){
    const target=Number(i===selected)
    if(progress[i]===target)continue
    const t=progress[i]=T.MathUtils.lerp(progress[i],target,reduced?1:Math.min(1,dt*14))
    if(i!==profile){
     const {logo,reflection}=marks[i]
     logo.position.y=logoHeight+(reduced?0:.085*t)
     logo.material.emissiveIntensity=.24*t
     reflection.height.value=logo.position.y
    }
    if(Math.abs(t-target)<.002)progress[i]=target
    moving=true
   }
   desk.update(rise,progress[profile])
   return moving
  }
 }
}
