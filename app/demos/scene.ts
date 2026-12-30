import {skyline} from './city'
import {balcony} from './balcony'
import {traffic} from './traffic'
import {tour,type View} from './tour'
import * as T from 'three'
import {spill} from './spill'
import {allBays,bays,pool,footprint} from './water'
import {platform} from './platform'
import {swapDuration,riseDuration,lowerDuration,liftPose,waterline} from './hydraulics'
import {armourMaterial,buildArmour} from './armour'
import {cabinet} from './lift'
import {bat,glow,paint,sky} from './art'
import {furnish} from './study'
import {inspection} from './inspection'

export function createRoom(canvas:HTMLCanvasElement,labels:string[],choose:(index:number)=>void,onLift:(index:number,ready:boolean)=>void,onLost:()=>void,onSwap:(phase:number,armour:boolean)=>void,onGear:(id:number)=>void,onView:(view:View)=>void,
 initialDisplay:()=>number,onFirstFrame:()=>void){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'low-power'})
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(46,1,.045,540)
 scene.background=new T.Color('#090e22')
 let seed=782
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const unit=new T.BoxGeometry(),flat=new T.PlaneGeometry()
 const blocks:{matrix:T.Matrix4,color:string,lit:boolean}[]=[]
 // Architectural details share two instanced draw calls.
 function box(x:number,y:number,z:number,w:number,h:number,d:number,color:string,lit=true,ry=0,rx=0){
  blocks.push({matrix:new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,0,'YXZ')),new T.Vector3(w,h,d)),color,lit})
 }
 function put(geometry:T.BufferGeometry,material:T.Material,x:number,y:number,z:number){
  const m=new T.Mesh(geometry,material);m.position.set(x,y,z);scene.add(m);return m
 }
 function plate(map:T.Texture,x:number,y:number,z:number,w:number,h:number){
  const m=put(flat,new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}),x,y,z)
  m.scale.set(w,h,1);return m
 }
 const haze=glow()
 function light(x:number,y:number,z:number,w:number,h:number,color:string,intensity:number){
  const m=plate(haze,x,y,z,w,h)
  const mat=m.material as T.MeshBasicMaterial
  mat.color.set(color);mat.opacity=intensity;mat.blending=T.AdditiveBlending
  return m
 }
 function point(x:number,y:number,z:number,color:string,intensity:number,distance:number){
  const p=new T.PointLight(color,intensity,distance)
  p.position.set(x,y,z);scene.add(p)
 }
 scene.add(new T.HemisphereLight(0xf6ebdf,0x645057,.66))
 const rim=new T.DirectionalLight(0x9ebee5,1.03);rim.position.set(-3,7,-7);scene.add(rim)
 point(0,5.6,3.6,'#ffdab1',12,10)

 // Matte sky, signal and the stepped, illuminated city beyond the windows.
 const backdrop=put(new T.SphereGeometry(475,60,38),new T.MeshBasicMaterial({map:sky(rnd),side:T.BackSide}),0,4,-14)
 backdrop.rotation.y=Math.PI/2
 const beam=paint(512,1024,c=>{
  const g=c.createLinearGradient(0,0,0,1024)
  g.addColorStop(0,'#ffefd000');g.addColorStop(.13,'#ffefd056');g.addColorStop(1,'#88bbff03')
  c.fillStyle=g;c.beginPath();c.moveTo(0,0);c.lineTo(512,0);c.lineTo(260,1024);c.lineTo(252,1024);c.fill()
 })
 const shaft=plate(beam,-12.28,.71,-60.2,6.05,18);shaft.rotation.z=.39
 const signal=plate(paint(512,512,c=>{
  const g=c.createRadialGradient(256,256,1,256,256,254)
  g.addColorStop(0,'#f4eadd');g.addColorStop(.73,'#f3e6caca');g.addColorStop(1,'#ffeab000')
  c.fillStyle=g;c.fillRect(0,0,512,512);bat(c,256,255,422,'#1f2b3a')
 }),-15.71,9.02,-60,5.93,5.93)
 signal.rotation.z=.11
 const halo=light(-15.71,9.02,-60.3,16,16,'#fff1ad',.5)
 let lamp=true,brightness=1
 const windows=skyline(scene,rnd)
 const {slate,objects,lobby}=furnish(scene,rnd,box,light,point)
 const rack=inspection(scene,objects,canvas,onGear)
 const trip=tour(canvas,onView)
 const host=canvas.parentElement!
 const locked=()=>document.pointerLockElement===canvas
 function releaseMouse(){if(locked())document.exitPointerLock()}
 function mouseLook(){
  if(trip.view!=='balcony'||trip.exiting)return
  canvas.focus({preventScroll:true})
  if(locked()){releaseMouse();return}
  try{canvas.requestPointerLock?.()?.catch(()=>{})}catch{/* Drag remains available in embedded browsers. */}
 }
 const links=Array.from(canvas.parentElement!.querySelectorAll<HTMLAnchorElement>('.city-link'))
 const boards=balcony(scene,box,slate,()=>{dirty=true})
 const drive=traffic(scene,box,rnd)
 for(const side of [-1,1])point(side*7.72,5.04,-2.44,'#ffdaab',2.43,4.69)
 for(const lit of [false,true]){
  const group=blocks.filter(b=>b.lit===lit)
  const mesh=new T.InstancedMesh(unit,lit?new T.MeshPhongMaterial({shininess:16}):new T.MeshBasicMaterial(),group.length)
  group.forEach((b,i)=>{mesh.setMatrixAt(i,b.matrix);mesh.setColorAt(i,new T.Color(b.color))})
  scene.add(mesh)
 }
 const water=pool(slate,rnd);scene.add(water.surface)
 const loader=new T.TextureLoader()
 let dirty=true
 const covers=labels.map(file=>{
  const map=loader.load('/demos/'+file+'.jpg',()=>{dirty=true})
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  return map
 })
 const finish=armourMaterial()
 const deck=platform(scene,slate)
 const lift=cabinet(scene,slate,covers,id=>buildArmour(id,finish))
 const runoff=spill(scene,rnd,water.ripples,water.noise)
 scene.traverse(obj=>{if(obj instanceof T.Light)obj.layers.enable(1)})
 const signalId=allBays.length
 const westId=signalId+1,eastId=signalId+2,firstBoard=eastId+1
 let armour=false,turn=0,spin=0,detail=false,closeUp=0
 let transition=0,phase=0,pending:boolean|null=null
 function gallery(value:boolean){
  if(value===armour||phase||rack.active||trip.view!=='room')return
  if(active>=0){
   pending=value
   raise(-1)
   return
  }
  highlight(-1);down=null
  armour=value;phase=1;transition=0
  onSwap(phase,armour);dirty=true
 }
 function inspect(value:boolean){detail=value;dirty=true}
 const pins=Array.from(canvas.parentElement.querySelectorAll<HTMLElement>('.bay'))
 const positions=allBays.map(([x,z])=>new T.Vector3(x,.03,z))
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const ray=new T.Raycaster(),pointer=new T.Vector2()
 const floor=new T.Plane(new T.Vector3(0,1,0),0)
 const panel=new T.Plane(new T.Vector3(0,0,1),3.24)
 const hit=new T.Vector3(),projected=new T.Vector3()
 const clamp=T.MathUtils.clamp,lerp=T.MathUtils.lerp
 const smooth=(x:number)=>x*x*(3-2*x)
 let down:{pointerId:number,x:number,y:number,startX:number,startY:number,angle:number,height:number,turn:number}|null=null
 let frame=0,last=0,elapsed=0,yaw=0,pitch=0,zoom=1,hover=-1,paused=false
 let active=-1,requested=-1,progress=0,ready=false,firstFrame=true
 const aim=new T.Vector3(),target=new T.Vector3(),goal=new T.Vector3()
 function highlight(id:number){
  if(hover===id)return
  if(hover>=firstBoard||id>=firstBoard)boards.highlight(id-firstBoard)
  hover=id;dirty=true
  lift.highlight(active>=0&&id===active)
  canvas.style.cursor=id>=0?'pointer':'grab'
  pins.forEach((pin,i)=>pin.classList.toggle('marked',i===hover))
 }
 function visit(view:View){
  if(rack.active||phase||paused||active!==requested||active>=0&&!ready)return
  down=null;highlight(-1);canvas.style.cursor='grab'
  if(view==='balcony'){yaw=pitch=0;zoom=1}
  trip.visit(view);dirty=true
  canvas.focus({preventScroll:true})
 }
 function raise(id:number){
  if(rack.active){
   if(id===-1)selectGear(-1)
   return
  }
  if(trip.view!=='room'){
   if(id<0)visit('room')
   return
  }
  if(id===requested||phase)return
  inspect(false)
  requested=id;ready=false;dirty=true
  highlight(-1);onLift(id,id===-1&&active===-1)
 }
 function selectGear(id:number){
  if(trip.view==='balcony'||phase||paused||active!==requested||active>=0&&!ready)return
  down=null;highlight(-1);rack.select(id);dirty=true
  if(id>=0)canvas.focus({preventScroll:true})
 }
 function activate(id:number){
  if(rack.active||trip.moving)return
  if(id>=firstBoard){releaseMouse();links[id-firstBoard]?.click();return}
  if(id===westId||id===eastId){visit(id===westId?'west':'east');return}
  if(id===signalId){lamp=!lamp;dirty=true}
  else if(id>=0&&ready&&id===active)choose(id)
  else if(id>=0)raise(id)
 }
 function resize(){
  cam.aspect=canvas.clientWidth/Math.max(1,canvas.clientHeight)
  const budget=Math.sqrt(2560000/Math.max(1,canvas.clientWidth*canvas.clientHeight))
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.55,budget))
  renderer.setSize(canvas.clientWidth,canvas.clientHeight,false)
  dirty=true
 }
 const observer=new ResizeObserver(resize)
 observer.observe(canvas);resize()
 function tick(now:number){
  frame=requestAnimationFrame(tick)
  if((paused&&!firstFrame)||document.hidden)return
  if(firstFrame){
   // A visitor may already have picked a project in the still while the scene loaded.
   active=requested=initialDisplay()
   ready=active>=0
   progress=ready?1:0
  }
  const moving=trip.walking||phase>0||active!==requested||active>=0&&!ready||rack.moving||trip.moving
  if(!dirty&&!moving&&(trip.view==='balcony'?now-last<(reduced.matches?40:16):reduced.matches||now-last<41))return
  const dt=Math.min(.145,(now-last)/1000)
  last=now;elapsed+=dt
  const mix=reduced.matches?1:1-Math.exp(-dt*(down?22:10))
  let sweep=0
  if(phase){
   transition=reduced.matches?1:Math.min(1,transition+dt/swapDuration)
   const state=deck.animate(transition,armour)
   const {step}=state
   water.level(state)
   sweep=T.MathUtils.smoothstep(transition,0,.28)*(1-T.MathUtils.smoothstep(transition,.762,1))
   if(step!==phase){
    if(step===3||step===0)water.layout(armour)
    phase=step;onSwap(step,armour)
   }
  }
  if(active!==requested){
   progress=reduced.matches?0:Math.max(0,progress-dt/lowerDuration)
   if(progress===0){
    active=requested
    spin=turn=0
    if(active<0){
     onLift(-1,true)
     if(pending!==null){gallery(pending);pending=null}
    }
   }
  }
  if(active>=0&&active===requested&&!ready){
   progress=reduced.matches?1:Math.min(1,progress+dt/riseDuration)
   if(progress===1){
    ready=true;onLift(active,true)
   }
  }
  const [x,z]=allBays[active]||[0,0]
  const suit=active>=bays.length
  const size=footprint(suit)
  const rising=active===requested&&active>=0
  const pose=liftPose(progress,rising,size)
  const zoomTarget=detail?1:0
  closeUp=lerp(closeUp,zoomTarget,mix)
  turn=lerp(turn,spin,mix)
  // Lead the lift with a low tracking shot, then arc past the corner
  // and lengthen the lens as the last drops run clear of the screen.
  const dolly=smooth(clamp(progress/.75,0,1))
  const arc=smooth(clamp((progress-.26)/.74,0,1))
  const pan=smooth(clamp(progress/.53,0,1))
  const narrow=cam.aspect<1
  const opening=clamp(49/Math.min(1,cam.aspect/1.24),49,79)
  cam.fov=opening-arc*(narrow?9:10)
  cam.updateProjectionMatrix()
  const distance=13.24*Math.max(1,.57/cam.aspect)
  const portrait=clamp((.69-cam.aspect)/.22,0,1)
  // Leave space for the fixed-height controls under the boots in landscape.
  const short=clamp((1110-canvas.clientHeight)/760,0,1)
  const suitFit=Math.max(.68,Math.min(1,cam.aspect),lerp(.346,.387,closeUp)/cam.aspect)
    *(1+short*short*lerp(.234,.054,closeUp))
  const finalDistance=suit?lerp(4.67,2.14,closeUp)*suitFit*size.y:
   (5.24+arc*1.05)*Math.max(1-.064*portrait,.462/cam.aspect)*size.y
  const r=lerp(distance*zoom*(1-sweep*.07),finalDistance*lerp(1,zoom,suit?.13:.27),dolly)
  const altitude=lerp((narrow?8.54:5.96)+sweep*3.66,(suit?1.73:2.36)*size.y,dolly)+(suit?.32:.27)*arc
  const side=x<=0?1:-1
  const angle=lerp(yaw,(suit?0:yaw*.45)+side*(.54-(suit?.49:.39)*arc),dolly)
  const suitAim=lerp(1.551-.067*Math.min(1,short*2),2.006,closeUp)
  const follow=lerp(.22,(suit?suitAim:1.52)*size.y,pose.h)
  target.set(x*pan,lerp((narrow?1.21:1.38)-sweep*1.32,follow,pan),z*pan)
  goal.set(target.x+Math.sin(angle)*r,Math.max(1,altitude+pitch*(1-dolly*(suit?1:.57))),target.z+Math.cos(angle)*r)
  if(trip.view!=='room')trip.aim(cam,target,goal,dt,reduced.matches)
  if(rack.active)rack.aim(cam,target,goal,dt,reduced.matches)
  const cameraMix=trip.cut||trip.free||!cam.position.lengthSq()?1:mix
  cam.position.lerp(goal,cameraMix);aim.lerp(target,cameraMix)
  const change=cam.position.distanceTo(goal)>.001||aim.distanceTo(target)>.001||Math.abs(turn-spin)>.001||Math.abs(closeUp-zoomTarget)>.001
  if(!change){cam.position.copy(goal);aim.copy(target)}
  const power=lamp?1:0
  brightness+=(power-brightness)*mix
  if(Math.abs(power-brightness)<.002)brightness=power
  signal.material.opacity=.07+brightness*.93;shaft.material.opacity=brightness
  halo.material.opacity=brightness*(hover===signalId?.85:.43)
  const waterDt=reduced.matches?0:dt
  deck.lift(active,pose.offset)
  lift.update(active,pose,turn)
  const wall=waterline(x,z,pose)
  runoff.update(active,pose,wall,waterDt)
  const offset=armour?bays.length:0
  water.update(reduced.matches?0:elapsed,(active>=0?active:hover)-offset,pose.offset,wall,dirty||change||moving||brightness!==power,waterDt)
  cam.lookAt(aim);cam.updateMatrixWorld()
  const outside=trip.view==='balcony'
  lobby.visible=outside&&cam.position.z<-3
  water.surface.visible=cam.position.z>-12.24||aim.z>cam.position.z-7
  if(locked()&&trip.free){
   const id=pick()
   highlight(id)
   host.classList.toggle('targeted',id>=0)
  }
  drive(dt,outside&&cam.position.z<-7)
  windows(reduced.matches?0:elapsed)
  boards.update(cam.position.z,reduced.matches?0:elapsed)
  if(!rack.active&&!phase&&!outside&&(dirty||change||moving))rack.placePins(cam)
  if(active<0&&trip.view==='room'&&(dirty||change||moving)){
   trip.placeDoors(cam)
   const w=canvas.clientWidth,h=canvas.clientHeight
   const coords=positions.slice(offset,armour?positions.length:bays.length).map(pos=>{
    projected.copy(pos).project(cam)
    return [(1+projected.x)*.5*w,(1-projected.y)*.5*h]
   })
   // Compress to numbered brass studs only when the full labels collide.
   const width=w<721?80:w<=915?125:165
   const compact=(Math.abs(yaw)>.055||zoom>1.08||armour&&h<530)&&coords.some(([x,y],i)=>coords.some(([a,b],j)=>
    i!==j&&Math.abs(a-x)<width&&Math.abs(b-y)<(w<=720?36:46)))
   coords.forEach(([x,y],index)=>{
    const i=index+offset
    pins[i].classList.toggle('compact',compact)
    pins[i].style.left=x+'px'
    pins[i].style.top=y+'px'
   })
  }
  rack.render(renderer,cam)
  if(firstFrame){firstFrame=false;onFirstFrame()}
  dirty=change||brightness!==power

 }
 frame=requestAnimationFrame(tick)
 function pick(e?:PointerEvent){
  if(!e||locked())pointer.set(0,0)
  else{
   const rect=canvas.getBoundingClientRect()
   pointer.set((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2)
  }
  ray.setFromCamera(pointer,cam)
  if(phase||rack.active||trip.moving)return -1
  if(trip.view==='balcony'){
   const board=boards.hit(ray)
   if(board>=0)return firstBoard+board
  }else if(trip.view!=='room')return -1
  if(trip.view==='room'&&active<0&&ray.ray.intersectPlane(panel,hit)
   &&Math.abs(Math.abs(hit.x)-7.584)<1.39&&hit.y>.77&&hit.y<5.34)return hit.x<0?westId:eastId
  if(active>=0&&ready&&lift.hit(ray.ray))return active
  const point=ray.intersectObject(signal)[0]
  if(point&&point.uv.distanceTo(new T.Vector2(.5,.5))<.5)return signalId
  if(trip.view!=='room'||active>=0||!ray.ray.intersectPlane(floor,hit))return -1
  const size=footprint(armour)
  return allBays.findIndex(([x,z],i)=>(i>=bays.length)===armour&&Math.abs(hit.x-x)<1.51*size.x&&Math.abs(hit.z-z)<.57*size.z)
 }
 function move(x:number,y:number,z:number){
  yaw=clamp(x,-.6,.6);pitch=clamp(y,-1.3,2.67);zoom=clamp(z,cam.aspect<1?.9:.8,1.22);dirty=true
 }
 const events=new AbortController(),opts={signal:events.signal}
 const movement=['KeyW','KeyA','KeyS','KeyD']
 function clearMovement(){down=null;trip.clearInput();dirty=true}
 window.addEventListener('blur',clearMovement,opts)
 document.addEventListener('visibilitychange',clearMovement,opts)
 document.addEventListener('pointerlockchange',()=>{
  if(locked()&&(paused||trip.view!=='balcony'||trip.exiting)){releaseMouse();return}
  host.classList.toggle('looking',locked())
  host.classList.remove('targeted')
  down=null;highlight(-1);dirty=true
  if(!locked())trip.clearInput()
 },opts)
 document.addEventListener('mousemove',e=>{
  if(paused||!locked()||!trip.free)return
  trip.pan(-e.movementX*.00245,-e.movementY*.00245);dirty=true
 },opts)
 window.addEventListener('keydown',e=>{
  if(paused||trip.view!=='balcony'||trip.exiting||e.ctrlKey||e.metaKey||e.altKey)return
  if(movement.includes(e.code)){
   trip.key(e.code,true);dirty=true;e.preventDefault()
  }else if(e.code==='KeyM'&&!e.repeat){mouseLook();e.preventDefault()}
  else if(e.code==='KeyR'&&!e.repeat){trip.faceDoor();dirty=true;e.preventDefault()}
  else if(e.code==='KeyE'&&!e.repeat&&locked()){activate(pick());e.preventDefault()}
 },opts)
 window.addEventListener('keyup',e=>{if(movement.includes(e.code))trip.key(e.code,false)},opts)
 canvas.addEventListener('pointerdown',e=>{
  if(down||(!e.isPrimary&&trip.view!=='balcony')||e.button!==0)return
  if(locked())return
  canvas.setPointerCapture(e.pointerId)
  down={pointerId:e.pointerId,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,angle:yaw,height:pitch,turn:spin}
 },opts)
 canvas.addEventListener('pointermove',e=>{
  if(locked()||down&&down.pointerId!==e.pointerId)return
  if(!down){highlight(pick(e));return}
  highlight(-1);canvas.style.cursor='grabbing'
  if(rack.active){
   rack.rotate((e.clientX-down.x)*.013,(e.clientY-down.y)*.013)
   down.x=e.clientX;down.y=e.clientY;dirty=true;return
  }
  if(trip.view!=='room'){
   const speed=1.94/Math.min(700,Math.max(330,canvas.clientHeight))
   trip.pan((e.clientX-down.x)*speed,(e.clientY-down.y)*speed)
   down.x=e.clientX;down.y=e.clientY;dirty=true;return
  }
  if(ready&&armour){spin=down.turn+(e.clientX-down.x)*.012;dirty=true;return}
  move(down.angle-(e.clientX-down.x)*.0038,down.height+(e.clientY-down.y)*.01,zoom)
 },opts)
 canvas.addEventListener('click',e=>{
  if(locked()&&e.button===0&&trip.free)activate(pick())
 },opts)
 canvas.addEventListener('pointerup',e=>{
  if(!down||down.pointerId!==e.pointerId)return
  const tap=Math.hypot(e.clientX-down.startX,e.clientY-down.startY)<6
  down=null;canvas.style.cursor='grab'
  highlight(-1)
  if(tap)activate(pick(e))
 },opts)
 canvas.addEventListener('pointercancel',()=>{down=null;highlight(-1)},opts)
 canvas.addEventListener('pointerleave',()=>highlight(-1),opts)
 canvas.addEventListener('wheel',e=>{
  if(e.ctrlKey)return
  e.preventDefault()
  const step=clamp(e.deltaY*.001,-.16,.16)
  if(rack.active){rack.zoomBy(step);dirty=true}
  else if(trip.view!=='room'){highlight(-1);trip.wheel(step);dirty=true}
  else move(yaw,pitch,zoom+step)
 },{...opts,passive:false})
 canvas.addEventListener('keydown',e=>{
  if(rack.active){
   switch(e.key){
    case 'ArrowLeft':rack.rotate(-.22,0);break
    case 'ArrowRight':rack.rotate(.22,0);break
    case 'ArrowUp':rack.rotate(0,-.19);break
    case 'ArrowDown':rack.rotate(0,.19);break
    case 'Home':rack.reset();break
    case '+':case '=':rack.zoomBy(-.12);break
    case '-':rack.zoomBy(.12);break
    default:return
   }
   dirty=true;e.preventDefault();return
  }
  if(trip.view!=='room'){
   switch(e.key){
    case 'ArrowLeft':trip.pan(.15,0);break
    case 'ArrowRight':trip.pan(-.15,0);break
    case 'ArrowUp':trip.pan(0,.13);break
    case 'ArrowDown':trip.pan(0,-.13);break
    case 'Home':trip.reset();break
    case 'End':trip.reset(true);break
    case '+':case '=':trip.wheel(-.12);break
    case '-':trip.wheel(.12);break
    default:return
   }
   highlight(-1);dirty=true;e.preventDefault();return
  }
  switch(e.key){
   case 'ArrowLeft':case 'ArrowRight':{
    const side=e.key==='ArrowLeft'?-1:1
    if(armour&&ready){spin+=side*.31;dirty=true}
    else move(yaw+side*.15,pitch,zoom)
    break
   }
   case 'ArrowUp':move(yaw,pitch+.5,zoom);break
   case 'ArrowDown':move(yaw,pitch-.5,zoom);break
   case 'Home':spin=0;move(0,0,1);break
   case 'Enter':activate(active<0?(armour?bays.length:0):active);break
   case 's':case 'S':if(!e.repeat)activate(signalId);break
   default:return
  }
  e.preventDefault()
 },opts)
 canvas.addEventListener('webglcontextlost',()=>{paused=true;onLost()},opts)
 return {reset:()=>move(0,0,1),moveZoom:(step:number)=>move(yaw,pitch,zoom+step),raise,highlight,gallery,inspect,selectGear,
  lookAtSigns:(side:number)=>{trip.lookAtSigns(side);dirty=true;canvas.focus({preventScroll:true})},
  mouseLook,releaseMouse,stick:(dx:number,dy:number)=>{trip.stick(dx,dy);dirty=true},
  visit,resetView:(street=false)=>{trip.reset(street);dirty=true;canvas.focus({preventScroll:true})},
  zoomWall:(step:number)=>{trip.wheel(step);dirty=true},
  resetGear:()=>{rack.reset();dirty=true},
  zoomGear:(step:number)=>{rack.zoomBy(step);dirty=true},
  isInspecting:()=>detail,
  pause:(value:boolean)=>{
   paused=value;dirty=true
   if(value){clearMovement();releaseMouse();highlight(-1)}
  },
  destroy(){
   releaseMouse();observer.disconnect();events.abort();cancelAnimationFrame(frame)
   host.classList.remove('looking','targeted')
   pins.forEach(pin=>pin.classList.remove('compact','marked'))
   boards.dispose();water.dispose();deck.dispose();runoff.dispose();covers.forEach(c=>c.dispose())
   scene.traverse(m=>{
    if(m instanceof T.Mesh||m instanceof T.Points){
     m.geometry.dispose();m.material.map?.dispose();m.material.dispose()
     if(m instanceof T.InstancedMesh)m.dispose()
    }
   });renderer.dispose()
  }}
}
