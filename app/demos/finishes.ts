import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'

export function fitting<G extends T.BufferGeometry>(parent:T.Object3D,mat:T.Material,shape:G,x:number,y:number,z:number){
 const mesh=new T.Mesh(shape,mat)
 mesh.position.set(x,y,z);parent.add(mesh)
 return mesh
}

export function trim(parent:T.Object3D,mat:T.Material,x:number,y:number,z:number,w:number,h:number,d:number,r=.01){
 return fitting(parent,mat,new RoundedBoxGeometry(w,h,d,1,r),x,y,z)
}

// Merge fittings in the parent's coordinates. Moving parts keep independent
// transforms, and dozens of keycaps or chair seams cost one draw per finish.
export function assemble(root:T.Group){
 const batches=new Map<T.Material,T.BufferGeometry[]>()
 root.updateMatrixWorld(true)
 const inverse=root.matrixWorld.clone().invert()
 root.traverse(child=>{
  if(!(child instanceof T.Mesh))return
  const parts=batches.get(child.material)??[]
  const g=child.geometry.index?child.geometry.toNonIndexed():child.geometry
  g.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,child.matrixWorld))
  parts.push(g);batches.set(child.material,parts)
  if(child.geometry!==g)child.geometry.dispose()
 })
 root.clear()
 for(const [material,parts] of batches){
  const geometry=mergeGeometries(parts)
  root.add(new T.Mesh(geometry,material))
  for(const g of parts)g.dispose()
 }
}

// Keep the existing scene lights and normal maps. Add the broad reflection of
// the window and the two warm ceiling coves in world space, without another
// camera pass. A polished edge sees a much narrower strip than a satin face.
export function finish(material:T.MeshPhongMaterial,key:string,shade:string){
 material.customProgramCacheKey=()=>key
 material.onBeforeCompile=shader=>{
  const vars='varying vec3 roomPoint,partPoint;\n'
  shader.vertexShader=vars+shader.vertexShader.replace('#include <project_vertex>',`
   partPoint=position;
   roomPoint=(modelMatrix*vec4(transformed,1.)).xyz;
   #include <project_vertex>`)
  shader.fragmentShader=vars+shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 N=inverseTransformDirection(normal,viewMatrix);
   vec3 V=normalize(cameraPosition-roomPoint);
   vec3 R=reflect(-V,N);
   float rim=pow(1.-clamp(dot(N,V),0.,1.),3.);
   vec3 amber=vec3(1.,.655,.345),skyTint=vec3(.49,.68,1.);
   ${shade}
   #include <opaque_fragment>`)
 }
 return material
}

export function alloy(color:string,shine=58){
 return finish(new T.MeshPhongMaterial({color,shininess:shine,specular:'#846b51'}),'brushed-alloy',`
  float h=R.y+.1*R.x;
  float strip=abs(abs(R.x)-.66+.23*h);
  float sharp=clamp(shininess/90.,.2,1.);
  float band=.41*exp(-9.*abs(h-.45))+.62*exp(-32.*abs(h-.56))+.14*exp(-9.*abs(h+.26));
  float trim=exp(-strip*(10.+24.*sharp))+.44*exp(-9.*abs(abs(R.x)-.94));
  float windowLight=smoothstep(.04,.96,-R.z)*(.12+.46*smoothstep(-.29,.3,h));
  float wire=partPoint.y*430.;
  float brush=.975+.025*sin(wire)*exp(-fwidth(wire)*.39);
  vec3 reflectance=diffuseColor.rgb*(.58+sharp*.55)+vec3(.022);
  vec3 studio=skyTint*windowLight+amber*(.78*trim+band)+rim*.24;
  float trunk=smoothstep(9.56,10.,roomPoint.z)*(1.-smoothstep(.88,1.21,abs(roomPoint.x)));
  float glint=exp(-24.*abs(R.x-.25+.49*h));
  vec3 brassLight=vec3(1.,.86,.69)*glint*(.23+.39*sharp);
  float niche=smoothstep(10.56,10.95,roomPoint.z);
  float falloff=.45+.55*smoothstep(.13,4.48,roomPoint.y);
  outgoingLight=(outgoingLight*.57+reflectance*(studio*(1.-niche*.63)+brassLight*trunk+.025))*brush;
  outgoingLight*=mix(1.,falloff,niche);
 `)
}

// The same stone is used on the thresholds, pillars and cabinet. The
// secondary cut runs across the slabs rather than repeating on each tile.
export function honedStone(map:T.Texture,color:string){
 return finish(new T.MeshPhongMaterial({
  color,map,bumpMap:map,bumpScale:.016,specular:'#242222',shininess:56
 }),'honed-stone',`
  vec3 p=roomPoint;
  vec2 q=vec2(p.x+.74*p.z,p.y+.65*p.z-.22*p.x);
  float bed=texture2D(map,q*.089+.16).r;
  float mineral=texture2D(map,q*.391).r;
  float grain=texture2D(map,q*1.86).r;
  float vein=fract(.55*q.y+.24*q.x+.38*bed+.19*mineral+.019*grain)-.5;
  float feather=max(.0015,fwidth(vein)*.6);
  float strand=(1.-smoothstep(0.,feather+.003,abs(vein)))*(.0028/(.0028+feather));
  float fleck=smoothstep(.38,.64,mineral+.27*grain);
  float x=abs(p.x);
  float floorSide=smoothstep(.84,.99,N.y);
  float edge=abs(x-8.3);
  float lit=exp(-edge*5.)*smoothstep(-6.55,-5.45,p.z)*(1.-smoothstep(4.6,5.42,p.z));
  float halo=exp(-abs(x-5.7)*4.)*smoothstep(-6.48,-5.5,p.z)*(1.-smoothstep(4.,5.,p.z));
  float windowLight=pow(max(0.,-R.z),3.)*smoothstep(-.32,.38,R.y);
  vec3 polish=skyTint*windowLight*(.009+rim*.082)+amber*(.016*rim+.008*max(R.y,0.));
  float trimLight=exp(-abs(abs(R.x)-.59)*15.)*smoothstep(.15,.5,R.y);
  float seams=(strand*.87+.08*exp(-abs(vein)*23.))*(.26+fleck);
  outgoingLight=outgoingLight*(.72+.31*mineral+.31*bed)+polish*(.67+grain);
  outgoingLight+=mix(amber,skyTint,.57)*(.094*seams+.004*fleck);
  outgoingLight+=amber*(floorSide*(lit*.078+halo*.019)+trimLight*.012);
 `)
}
