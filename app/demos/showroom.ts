import * as T from 'three'
import {axles,displayRatio,parkedAngle,parkedScale,platformTop} from './car-fit'
import {carBay as bay,overviewBack} from './floorplan'
import {alloy,assemble,fitting,honedStone,trim} from './finishes'
import {grain} from './walnut'
import {glow,paint} from './art'

// One axle-aligned shadow in vehicle coordinates for both glass bays.
// Parent yaw follows the car. The two rooms use different display scales.
export function contactShadow(surface:T.Group,scale:number,height:number){
 const width=5.26*displayRatio,length=10.72*displayRatio
 const shadow=paint(512,1024,c=>{
  c.fillStyle='#020106ec'
  c.filter='blur(28px)'
  c.beginPath();c.roundRect(58,53,396,926,122);c.fill()
  c.filter='blur(10px)'
  c.beginPath();c.roundRect(83,76,346,887,106);c.fill()
  // Convert the axle positions through the same parked scale as the mesh.
  for(const side of [-1,1])for(const axle of axles){
   const px=256+side*axle.x*parkedScale*512/width,py=512+axle.z*parkedScale*1024/length
   const footprint=axle.width*parkedScale*512/width
   c.filter='blur(11px)';c.fillRect(px-footprint*.63,py-52,footprint*1.26,104)
   c.filter='blur(3px)';c.fillRect(px-footprint*.5,py-24,footprint,48)
  }
 })
 const grounded=fitting(surface,new T.MeshBasicMaterial({map:shadow,transparent:true,depthWrite:false}),new T.PlaneGeometry(width,length),0,height,0)
 grounded.rotation.x=-Math.PI/2
 grounded.scale.setScalar(scale/parkedScale)
}

export function showroom(scene:T.Scene,wood:T.MeshPhongMaterial,stone:T.Texture){
 const {x,z,width:w,height:h,front,depth}=bay
 const root=new T.Group(),frame=new T.Group(),sides=new T.Group(),plinth=new T.Group()
 scene.add(root);root.add(frame,sides,plinth)
 const bronze=alloy('#ab7843'),ebony=alloy('#241d1a'),slate=honedStone(stone,'#817972')
 const back=front+depth
 const warm=new T.MeshBasicMaterial({color:'#ffe1a9'}),dark=new T.MeshBasicMaterial({color:'#140f0e'})
 const halo=glow()
 function timber(parent:T.Group,px:number,y:number,pz:number,a:number,b:number,d:number){
  const board=trim(parent,wood,px,y,pz,a,b,d)
  grain(board.geometry,.721*px+.491*pz)
 }
 // The overview can see around the contact wall even with the car bay hidden.
 const aisle=new T.Group()
 scene.add(aisle)
 trim(aisle,slate,-14.1,-.127,8.33,6.12,.246,5.74)
 trim(aisle,ebony,-14.21,5.39,5.38,5.95,10.82,.33)
 trim(aisle,ebony,bay.west-.16,5.45,8.34,.32,10.96,5.96)
 for(let i=0;i<40;i++){
  timber(aisle,-11.29-i*.149,5.37,5.563,.105,10.71,.11)
  timber(aisle,bay.west,5.36,5.52+i*.142,.12,10.73,.097)
 }
 for(const y of [.09,9.74]){
  trim(aisle,bronze,-14.17,y,5.65,5.68,.05,.053)
  trim(aisle,bronze,bay.west+.09,y,8.42,.047,.05,5.64)
 }
 assemble(aisle)
 // The pulled-back camera sits behind the lobby. On panoramic screens its
 // outside rays can also see past the ends of the aisle and the opposite wall.
 // Close that space with a single batch, leaving the glass bay clear on foot.
 const backdrop=new T.Group()
 scene.add(backdrop)
 const west=bay.west-.02,east=13.94
 const ceiling=new T.PlaneGeometry(east-west,overviewBack-11.47)
 fitting(backdrop,ebony,ceiling,(west+east)/2,10.78,(overviewBack+11.47)/2).rotation.x=Math.PI/2
 for(const [edge,start,sign] of [[west,front,-1],[east,14.8,1]]){
  const wall=new T.PlaneGeometry(overviewBack-start,10.9)
  fitting(backdrop,ebony,wall,edge,5.45,(overviewBack+start)/2).rotation.y=-sign*Math.PI/2
 }
 assemble(backdrop)
 const lamp=new T.MeshBasicMaterial({map:halo,opacity:.25,transparent:true,depthWrite:false,
  blending:T.AdditiveBlending,color:'#ffc68b'})
 const amber=lamp.clone();amber.opacity=.145
 const window=new T.Group()
 // The camera can cross the front and sides during the orbit. Keep an
 // uninterrupted band of glass, with a deeper reveal over the camera path.
 root.add(window)
 const span=13,high=10.84,rear=z+10.7
 for(const side of [-1,1]){
  const u=x+span*side
  trim(window,ebony,u,.236,z,.29,.46,21.6)
  trim(window,bronze,u,.467,z,.31,.031,21.6)
  trim(window,warm,u-side*.153,.23,z,.021,.018,21.6)
  for(let j=0;j<=3;j++){
   const p=rear-7.18*j
   trim(window,ebony,u,high/2,p,.235,high,.19)
   trim(window,bronze,u-side*.122,high/2,p,.025,high,.076)
  }
 }
 for(const i of [-1,0,1]){
  const u=x+span*i/2
  trim(window,ebony,u,high/2,rear,.162,high,.22)
  trim(window,bronze,u,high/2,rear-.115,.041,high,.032)
 }
 trim(window,ebony,x,.231,rear,span*2,.462,.28)
 trim(window,bronze,x,.47,rear,span*2,.04,.32)
 trim(window,warm,x,.226,rear-.156,span*2,.019,.018)
 trim(window,ebony,-17.41,5.38,5.34,12.34,10.8,.51)
 for(let j=0;j<12;j++){
  const u=-11.85-j*1.02
  timber(window,u,5.4,5.617,.994,10.8,.13)
  if(j%4===0){
   trim(window,bronze,u+.477,5.39,5.701,.067,10.6,.06)
   trim(window,warm,u+.472,5.43,5.739,.019,9.7,.024)
   fitting(window,amber,new T.PlaneGeometry(1.97,13),u+.472,5.43,5.755)
  }
 }
 assemble(window)
 // One clear front pane with two thin recessed bronze reveals.
 for(const sign of [-1,1]){
  const u=x+sign*w/2
  trim(frame,ebony,u,h/2,front,.18,h+.16,.31)
  trim(frame,bronze,u-sign*.061,h/2,front-.174,.047,h+.1,.032)
  trim(frame,bronze,u-sign*.113,h/2,front+.017,.022,h,.064)
  trim(frame,ebony,x,sign>0?h:.046,front,w,.121,.286)
  trim(frame,bronze,x,sign>0?h-.06:.09,front-.156,w,.061,.046)
  trim(frame,warm,x,sign>0?h-.097:.115,front-.122,w,.011,.043)
  trim(sides,slate,u+sign*.074,h/2,z,.18,h,depth)
  for(const dz of [-3,3]){
   trim(sides,bronze,u-sign*.052,h/2,z+dz,.072,h,.084)
   trim(sides,warm,u-sign*.091,h/2,z+dz,.017,h-.51,.024)
   fitting(sides,amber,new T.PlaneGeometry(1.75,h*1.6),u-sign*.111,h/2,z+dz).rotation.y=-sign*Math.PI/2
  }
  trim(sides,ebony,u-sign*.056,h/2,back-.093,.14,h,.206)
  trim(sides,bronze,u-sign*.134,h/2,back-.191,.038,h,.017)
  trim(sides,bronze,u-sign*.031,h/2,front+.43,.041,h,.061)
  trim(sides,ebony,u-sign*.037,.116,z,.086,.189,depth)
  trim(sides,warm,u-sign*.083,.209,z,.018,.019,depth)
 }
 trim(sides,slate,x,h+.11,z,w,.221,depth)
 trim(sides,ebony,x,.121,back,w,.147,.15)
 trim(sides,bronze,x,.207,back,w,.026,.153)
 for(const sign of [-1,1]){
  for(const t of [-4.4,-2.21,0,2.21,4.4]){
   const pz=z+sign*2.786
   fitting(sides,ebony,new T.CylinderGeometry(.18,.185,.045,24),x+t,h-.019,pz)
   fitting(sides,warm,new T.CylinderGeometry(.114,.106,.037,24),x+t,h-.045,pz)
   fitting(sides,lamp,new T.PlaneGeometry(2.61,2.61),x+t,h-.05,pz).rotation.x=Math.PI/2
  }
 }
 assemble(frame)
 const glass=new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{fade:{value:1}},
  vertexShader:`varying vec3 pos;
   void main(){pos=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);}`,
  fragmentShader:`varying vec3 pos;uniform float fade;
   void main(){
    vec3 v=normalize(cameraPosition-pos);
    float u=pos.x+10.5-5.*v.x;
    float graze=pow(1.-abs(v.z),2.);
    float line=exp(-23.*abs(abs(u)-4.65));
    float cut=smoothstep(1.1,1.18,u-pos.y*.25)*(1.-smoothstep(3.,3.9,u-.25*pos.y));
    gl_FragColor=vec4(mix(vec3(.44,.58,.73),vec3(1.,.73,.43),line),fade*(.024+graze*.21+.09*line+.027*cut));
   }`
 })
 const pane=fitting(frame,glass,new T.PlaneGeometry(w-.18,h-.21),x,h*.5,front+.067)
 pane.rotation.y=Math.PI;pane.renderOrder=9
 // A honed platform with a baked gradient under the chassis, and four contact
 // shadows. The floor wash is separate so the lamps can fade independently.
 // A close near plane hides room fittings between the lens and the car.
 // Extend the floor to that lens, keeping fragments in front of the near cut
 // on steep downward shots and tall phone screens.
 const paving=honedStone(stone,'#817972')
 const finish=paving.onBeforeCompile
 paving.customProgramCacheKey=()=>'gallery-paving'
 paving.onBeforeCompile=(shader,renderer)=>{
  finish.call(paving,shader,renderer)
  shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',`
   #include <project_vertex>
   gl_Position.z=max(gl_Position.z,-.9999*gl_Position.w);`)
 }
 const floor=fitting(plinth,paving,new T.PlaneGeometry(w+.38,depth+.1,64,64),x,platformTop,z)
 floor.rotation.x=-Math.PI/2
 // Beyond the threshold the inset floor gives way to the penthouse tiles.
 const apron=fitting(plinth,paving,new T.PlaneGeometry(26,21.42,60,60),x,-.065,z)
 // Portrait frames need a more distant camera. Extend only the apron on the
 // viewer's side so the floor still ends at the windows across the bay.
 function coverForeground(eye:T.Vector3,travel:number){
  const dx=eye.x-x,dz=eye.z-z
  const reach=Math.hypot(dx,dz)
  const k=travel*Math.max(0,reach-10)/Math.max(1,reach)
  apron.position.set(x+dx*k,-.065,z+dz*k)
 }
 apron.rotation.x=-Math.PI/2
 const surface=new T.Group();surface.position.set(x,platformTop+.003,z);surface.rotation.y=parkedAngle
 root.add(surface)
 contactShadow(surface,parkedScale,.005)
 const lamps=new T.Group()
 lamps.scale.setScalar(displayRatio);surface.add(lamps)
 const beam=new T.MeshBasicMaterial({map:halo,color:'#daedff',transparent:true,blending:T.AdditiveBlending,depthWrite:false})
 const red=new T.MeshBasicMaterial({map:halo,color:'#ff2715',transparent:true,blending:T.AdditiveBlending,depthWrite:false})
 for(const side of [-1,1]){
  fitting(lamps,beam,new T.PlaneGeometry(2.63,2.65),side*1.36,.012,4.64).rotation.x=-Math.PI/2
  fitting(lamps,red,new T.PlaneGeometry(2.27,2.41),side*1.34,.012,-4.39).rotation.x=-Math.PI/2
 }
 assemble(sides)
 const surround=new T.Group()
 root.add(surround);surround.add(sides)
 surround.position.set(x,0,z);sides.position.set(-x,0,-z)
 const frontHit=new T.Plane(new T.Vector3(0,0,-1),front)
 const point=new T.Vector3()
 function hit(ray:T.Ray){
  return ray.direction.z>.015&&ray.intersectPlane(frontHit,point)&&Math.abs(point.x-x)<w*.5&&point.y>.07&&point.y<h
 }
 function update(visible:boolean,travel:number,head:number,tail:number){
  aisle.visible=travel<.39
  backdrop.visible=!visible
  root.visible=visible
  if(!visible)return
  glass.uniforms.fade.value=1-T.MathUtils.smoothstep(travel,0,.36)
  frame.visible=travel<.39
  const open=T.MathUtils.smoothstep(travel,.14,.87)
  // Pull the stone reveals out of shot while the camera passes the glazing.
  // The car, pool and city keep the same world coordinates throughout.
  surround.scale.set(1+1.55*open,1+.91*open,1+1.87*open)
  window.visible=open>.001
  apron.visible=travel>.025
  floor.scale.set(1+1.32*open,1+1.77*open,1)
  floor.position.z=z+.037*open
  beam.opacity=.48*head;red.opacity=.29*tail
 }
 return {root,hit,update,coverForeground}
}
