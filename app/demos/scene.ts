import {garage,type CarSettings,type CarView} from './garage'
import {lookSpeed,sceneDisplay} from './display-size'
import {skyline} from './city'
import {balcony} from './balcony'
import {traffic} from './traffic'
import {tour,type View} from './tour'
import {roomLabels} from './labels'
import {rackX,aisleExtension,consoleLayout} from './floorplan'
import {gear} from './gear'
import {contacts} from '../content'
import {suits} from './suits'
import {displays} from './catalog'
import * as T from 'three'
import {spill} from './spill'
import {allBays,bays,pool,footprint} from './water'
import {platform} from './platform'
import {swapDuration,riseDuration,lowerDuration,liftPose,waterline} from './hydraulics'
import {armourMaterial,buildArmour} from './armour'
import {cabinet} from './lift'
import {bat,glow,paint} from './art'
import {eveningSky} from './sky'
import {furnish} from './study'
import {inspection} from './inspection'
import {liftWalk} from './lift-walk'
import {prepareArrival} from './arrival'
import {galleryObjects,issues} from './gallery'
import type {towerSound} from './sound'
import {wayfinding} from './wayfinding'

type ReturnPose={car:CarSettings,trip:ReturnType<ReturnType<typeof tour>['snapshot']>,yaw:number,pitch:number,zoom:number,armour:boolean,spin:number,lamp:boolean}

export function createRoom(canvas:HTMLCanvasElement,labels:string[],choose:(index:number)=>void,onLift:(index:number,ready:boolean)=>void,onLost:()=>void,onSwap:(phase:number,armour:boolean)=>void,onGear:(id:number)=>void,onView:(view:View)=>void,
 initialDisplay:()=>number,onFirstFrame:()=>void,arrival:ReturnType<typeof prepareArrival>|undefined,
 action:(target:'clock'|'desk'|number)=>void, saved?:ReturnPose, shared?:T.WebGLRenderer, onCar:(view:CarView)=>void=()=>{},
 sound?:ReturnType<typeof towerSound>){
 const renderer=shared??new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})
 // Asking the driver for every shader log can stall a first turn even
 // after linking has finished. Keep those diagnostics in development.
 renderer.debug.checkShaderErrors=process.env.NODE_ENV!=='production'
 const display=sceneDisplay(renderer)
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(46,1,.045,540)
 scene.background=new T.Color('#090e22')
 // Preserve the existing building and material layout independently of the sky.
 let seed=0x70df7bde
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

 const sky=eveningSky(scene)
 const beam=paint(512,1024,c=>{
  const g=c.createLinearGradient(0,0,0,1024)
  g.addColorStop(0,'#ffefd000');g.addColorStop(.13,'#ffefd080');g.addColorStop(.68,'#bad5ff30');g.addColorStop(1,'#88bbff03')
  // Feather the shaft towards the edge of the beam.
  c.fillStyle=g;c.globalAlpha=1/32
  for(let i=0;i<32;i++){
   const r=253-i*5.7
   c.beginPath();c.moveTo(256-r,0);c.lineTo(256+r,0)
   c.lineTo(260,1024);c.lineTo(252,1024);c.fill()
  }
 })
 // Keep the signal clear of the wider collection selector in the opening shot.
 const signalY=5.31
 const shaft=plate(beam,-12.28,signalY-8.31,-60.2,6.05,18);shaft.rotation.z=.39
 const signal=plate(paint(512,512,c=>{
  const g=c.createRadialGradient(256,256,1,256,256,254)
  g.addColorStop(0,'#f4eadd');g.addColorStop(.73,'#f3e6caca');g.addColorStop(1,'#ffeab000')
  c.fillStyle=g;c.fillRect(0,0,512,512);bat(c,256,255,422,'#1f2b3a')
 }),-15.71,signalY,-60,5.93,5.93)
 signal.rotation.z=.11
 const halo=light(-15.71,signalY,-60.3,16,16,'#fff1ad',.5)
 let lamp=true,brightness=1
 const windows=skyline(scene,rnd)
 let dirty=true
 const {wood,slate,objects,lobby,tables,preview}=furnish(scene,rnd,box,light,point,()=>{dirty=true})
 const features=galleryObjects(lobby,wood,slate,()=>{dirty=true})
 const car=garage(scene,canvas,wood,slate,()=>{dirty=true},onCar,prepare,saved?.car)
 const rack=inspection(scene,objects,canvas,onGear)
 const trip=tour(canvas,onView)
 const host=canvas.parentElement!
 const locked=()=>document.pointerLockElement===canvas
 function releaseMouse(){if(locked())document.exitPointerLock()}
 function mouseLook(){
  if(car.active||!trip.exploring||trip.exiting||rack.active)return
  canvas.focus({preventScroll:true})
  if(locked()){releaseMouse();return}
  try{canvas.requestPointerLock?.()?.catch(()=>{})}catch{/* Drag remains available in embedded browsers. */}
 }
 const links=Array.from(canvas.parentElement!.querySelectorAll<HTMLAnchorElement>('.city-link'))
 const drive=traffic(scene,box,rnd)
 const water=pool(slate,rnd);scene.add(water.surface)
 // The mirror uses linear colour and needs separate shader programs. Queue
 // both versions before drawing, including for the lazily loaded car.
 function prepare(group:T.Object3D){
  const target=renderer.getRenderTarget()
  try{
   renderer.setRenderTarget(water.surface.getRenderTarget())
   renderer.compile(group,cam,scene)
  }finally{renderer.setRenderTarget(target)}
  return renderer.compileAsync(group,cam,scene)
 }
 const boards=balcony(scene,box,water.noise,preview.map)
 for(const side of [-1,1])point(side*(7.72+aisleExtension),5.04,-2.44,'#ffdaab',2.43,4.69)
 for(const lit of [false,true]){
  const group=blocks.filter(b=>b.lit===lit)
  const mesh=new T.InstancedMesh(unit,lit?new T.MeshPhongMaterial({shininess:16}):new T.MeshBasicMaterial(),group.length)
  group.forEach((b,i)=>{mesh.setMatrixAt(i,b.matrix);mesh.setColorAt(i,new T.Color(b.color))})
  scene.add(mesh)
 }
 const loader=new T.TextureLoader()
 // Each monitor only needs its artwork when someone approaches or selects it.
 const covers:T.Texture[]=new Array(labels.length)
 function prepareCover(id:number){
  if(!labels[id]||covers[id])return
  const map=loader.load('/demos/'+labels[id]+'.jpg',()=>{dirty=true})
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  covers[id]=map
 }
 // Shared project links open with this monitor already raised.
 prepareCover(initialDisplay())
 const finish=armourMaterial()
 const deck=platform(scene,slate)
 const lift=cabinet(scene,slate,covers,id=>buildArmour(id,finish))
 const runoff=spill(scene,rnd,water.ripples,water.noise)
 scene.traverse(obj=>{if(obj instanceof T.Light)obj.layers.enable(1)})
 const signalId=allBays.length
 const westId=signalId+1,eastId=signalId+2,firstBoard=eastId+1
 const firstGear=firstBoard+links.length
 const simpleId=firstBoard+contacts.length
 const firstTable=firstGear+gear.length
 const clockId=firstTable+contacts.length+1
 const carId=clockId+1+issues.length
 const balconyId=carId+1
 const hints=wayfinding(host,{balcony:balconyId,car:carId,computer:firstTable+contacts.length,
  gear:firstGear,paper:clockId+1},rack.center,features.paperPositions)
 const prompt=host.querySelector<HTMLElement>('.walk-prompt')!
 const titles=[...displays,...suits].map(item=>item.name)
 let armour=false,turn=0,spin=0,detail=false,closeUp=0
 let transition=0,phase=0,pending:boolean|null=null
 function gallery(value:boolean){
  if(car.active||value===armour||phase||paused||rack.active||trip.exiting||trip.view!=='room'&&!trip.exploring)return
  // Park the case first, without pulling a walker back to the overview.
  if(active<0&&requested>=0)raise(-1,true)
  if(active>=0){
   pending=value
   raise(-1,true)
   return
  }
  highlight(-1);down=null
  armour=value;phase=1;transition=0
  onSwap(phase,armour);dirty=true
 }
 function inspect(value:boolean){detail=value;dirty=true}
 const pins=Array.from(canvas.parentElement.querySelectorAll<HTMLElement>('.bay'))
 const buttons=roomLabels(canvas,pins,allBays,()=>{dirty=true})
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const ray=new T.Raycaster(),pointer=new T.Vector2()
 const floor=new T.Plane(new T.Vector3(0,1,0),0)
 const panel=new T.Plane(new T.Vector3(0,0,1),3.24)
 const hit=new T.Vector3()
 const {clamp,lerp,smoothstep}=T.MathUtils
 const smooth=(x:number)=>x*x*(3-2*x)
 let down:{pointerId:number,x:number,y:number,startX:number,startY:number,angle:number,height:number,turn:number,skipTap:boolean}|null=null
 let frame=0,last=0,elapsed=0,yaw=0,pitch=0,zoom=1,hover=-1,paused=false
 let active=-1,requested=-1,progress=0,ready=false,firstFrame=true
 let workstation=0,deskOpen=false,seatedAt=0
 let deskComplete:(()=>void)|undefined
 if(saved){
  trip.restore(saved.trip)
  ;({yaw,pitch,zoom,armour,spin,lamp}=saved)
  brightness=Number(lamp);turn=spin
  water.layout(armour);deck.animate(1,armour)
 }
 const aim=new T.Vector3(),target=new T.Vector3(),goal=new T.Vector3()
 // Start just inside the balcony doors, looking past the signal towards
 // the skyline. The destination is always the live, aspect-fitted room pose.
 const windowEye=new T.Vector3(.77,3.6,-3.65)
 const windowAim=new T.Vector3(-1,3.95,-12.6)
 const deskEye=new T.Vector3(consoleLayout.seatX+.04,3.09,consoleLayout.z)
 const deskAim=new T.Vector3(consoleLayout.x+.52,2.88,consoleLayout.z)
 const approach=new T.Vector3(deskEye.x-1.33,3.95,deskEye.z)
 let arriving=!!arrival
 function highlight(id:number){
  if(hover===id)return
  prepareCover(id)
  if(hover>=firstBoard||id>=firstBoard)boards.highlight(trip.view==='balcony'&&id>=firstBoard&&id<firstGear?id-firstBoard:-1)
  preview.highlight(id===simpleId&&trip.view!=='balcony')
  tables.highlight(id>=firstTable&&id<clockId?id-firstTable:-1)
  prompt.classList.toggle('table-action',id>=firstTable&&id<=carId||id===simpleId&&trip.view!=='balcony')
  prompt.classList.toggle('contact-mark',id>=firstTable&&id<firstTable+contacts.length)
  hover=id;dirty=true
  prompt.textContent=id===balconyId?'Enjoy the view':id===carId?'Inspect Murciélago':id===clockId?'Grandfather clock':id>clockId?'Gotham Gazette · '+issues[id-clockId-1].title:id>=firstTable?tables.label(id-firstTable):
   id>=firstBoard&&id<firstGear?'Open '+(contacts[id-firstBoard]?.[0]??'Simple View'):
   trip.view!=='walk'||id<0?'':id>=firstGear?'Inspect '+gear[id-firstGear][0]:
   id===signalId?'Toggle the Bat-Signal':id===active?(armour?'Inspect ':'Watch ')+titles[id]:'Raise '+titles[id]
  lift.highlight(active>=0&&id===active)
  hints.highlight(id)
  canvas.style.cursor=id>=0?'pointer':'grab'
  pins.forEach((pin,i)=>pin.classList.toggle('marked',i===hover))
 }
 function visit(view:View){
  if(car.active||rack.active||paused||view!=='room'&&(phase||active!==requested||active>=0&&!ready))return
  down=null;highlight(-1);canvas.style.cursor='grab'
  if(view==='balcony'||view==='walk'){yaw=pitch=0;zoom=1}
  trip.visit(view);dirty=true
  canvas.focus({preventScroll:true})
 }
 function raise(id:number,fromWalk=false){
  if(car.active){if(id<0)car.close();return}
  if(rack.active){
   if(id===-1)selectGear(-1)
   return
  }
  if(trip.view!=='room'&&!(fromWalk&&trip.exploring)){
   if(id<0)visit('room')
   return
  }
  if(id===requested||phase)return
  prepareCover(id)
  inspect(false)
  requested=id;ready=false;dirty=true
  highlight(-1);onLift(id,id===-1&&active===-1)
 }
 function selectGear(id:number){
  if(trip.view==='balcony'||phase||paused||active!==requested||active>=0&&!ready)return
  if(trip.exploring){releaseMouse();trip.clearInput()}
  down=null;highlight(-1);rack.select(id);dirty=true
  if(id>=0||trip.exploring)canvas.focus({preventScroll:true})
 }
 function activate(id:number){
  if(car.active||rack.active||trip.moving||paused||deskOpen)return
  if(id===balconyId){
   clearMovement();trip.crossTo('balcony')
   return
  }
  if(id===carId){
   if(!phase&&active===requested&&(active<0||ready)){
    releaseMouse();clearMovement();car.open();canvas.focus({preventScroll:true})
   }
   return
  }
  if(id>=firstTable){
   releaseMouse();clearMovement();highlight(-1)
   if(id>=clockId){
    if(!phase&&active===requested&&(active<0||ready))action(id===clockId?'clock':id-clockId-1)
    return
   }
   const index=id-firstTable
   if(index===contacts.length)action('desk')
   else links[index].click()
   return
  }
  if(id>=firstGear){selectGear(id-firstGear);return}
  if(id>=firstBoard){releaseMouse();links[id-firstBoard]?.click();return}
  if(id===westId||id===eastId){visit(id===westId?'west':'east');return}
  if(id===signalId){lamp=!lamp;dirty=true}
  else if(id>=0&&ready&&id===active){
   if(trip.exploring&&armour)visit('room')
   choose(id)
  }
  else if(id>=0)raise(id,true)
 }
 let viewWidth=-1,viewHeight=-1
 function resize(){
  const width=canvas.clientWidth,height=canvas.clientHeight
  if(width===viewWidth&&height===viewHeight)return
  viewWidth=width;viewHeight=height
  cam.aspect=width/Math.max(1,height)
  display.resize(width,height)
  dirty=true
 }
 const observer=new ResizeObserver(resize)
 observer.observe(canvas);resize()
 const projection=new T.Matrix4(),previous=new T.Matrix4(),frustum=new T.Frustum()
 function tick(now:number){
  frame=requestAnimationFrame(tick)
  if((paused&&!firstFrame)||document.hidden)return
  if(firstFrame){
   // A visitor may already have picked a project in the still while the scene loaded.
   active=requested=initialDisplay()
   prepareCover(active)
   ready=active>=0
   progress=ready?1:0
   if(ready||paused)arrival?.dispose()
  }
  const entranceFrame=arriving
  const time=arriving&&arrival?arrival.progress(now):1
  arriving=time<1
  const animating=car.moving||entranceFrame||phase>0||active!==requested||active>=0&&!ready||rack.moving||trip.moving||deskOpen||workstation>0
  const moving=animating||trip.walking
  if(!dirty&&!moving&&(trip.exploring?now-last<(reduced.matches?40:16):reduced.matches||now-last<41))return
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
  const opening=clamp(49/Math.min(1,cam.aspect/1.46),49,79)
  // A short acceleration off the window, then a long glide into the pool view.
  const remaining=(1-time)**3*(1+3*time)
  cam.fov=lerp(opening-arc*(narrow?9:10),34,remaining)
  cam.updateProjectionMatrix()
  // Frame the outer corners of the consoles on wide screens. Keep the
  // portrait composition and the individual display cameras unchanged.
  const halfWidth=cam.aspect*Math.tan(T.MathUtils.degToRad(opening)/2)
  const extra=clamp(11/halfWidth+2.15-13.24,0,4)*T.MathUtils.smoothstep(cam.aspect,.85,1.05)
  const distance=(13.24+extra)*Math.max(1,.57/cam.aspect)
  const portrait=clamp((.69-cam.aspect)/.22,0,1)
  // Leave space for the fixed-height controls under the boots in landscape.
  const short=clamp((1110-viewHeight)/760,0,1)
  const suitFit=Math.max(.68,Math.min(1,cam.aspect),lerp(.346,.387,closeUp)/cam.aspect)
    *(1+short*short*lerp(.234,.054,closeUp))
  const finalDistance=suit?lerp(4.67,2.14,closeUp)*suitFit*size.y:
   (5.24+arc*1.05)*Math.max(1-.064*portrait,.462/cam.aspect)*size.y
  const r=lerp(distance*zoom*(1-sweep*.07),finalDistance*lerp(1,zoom,suit?.13:.27),dolly)
  const altitude=lerp((narrow?8.54:5.96+extra*.385)+sweep*3.66,(suit?1.73:2.36)*size.y,dolly)+(suit?.32:.27)*arc
  const side=x<=0?1:-1
  const angle=lerp(yaw,(suit?0:yaw*.45)+side*(.54-(suit?.49:.39)*arc),dolly)
  const suitAim=lerp(1.551-.067*Math.min(1,short*2),2.006,closeUp)
  const follow=lerp(.22,(suit?suitAim:1.52)*size.y,pose.h)
  target.set(x*pan,lerp((narrow?1.21:1.38+extra*.15)-sweep*1.32,follow,pan),z*pan)
  // Keep high portrait orbits and the platform change below the ceiling coves.
  const eyeHeight=clamp(altitude+pitch*(1-dolly*(suit?1:.57)),1,10.12)
  goal.set(target.x+Math.sin(angle)*r,eyeHeight,target.z+Math.cos(angle)*r)
  if(arriving){
   goal.lerp(windowEye,remaining)
   goal.x+=1.9*remaining*(1-remaining)
   target.lerp(windowAim,remaining)
  }
  if(trip.view!=='room')trip.aim(cam,target,goal,dt,reduced.matches)
  const atDesk=deskOpen||workstation>0
  if(!car.active)workstation=reduced.matches?Number(deskOpen):clamp(workstation+dt*(deskOpen?1/1.76:-1/1.09),0,1)
  if(rack.active)rack.aim(cam,target,goal,dt,reduced.matches,1-smoothstep(workstation,0,.28))
  if(workstation){
   // Arc around the chair at standing height. Lower the eye only after
   // clearing the backrest and finish looking straight at the nameplate.
   const t=smoothstep(workstation,0,1)
   const sit=smoothstep(workstation,.61,.98)
   const height=lerp(goal.y,approach.y,smoothstep(workstation,0,.65))
   goal.multiplyScalar((1-t)**2).addScaledVector(approach,2*t*(1-t)).addScaledVector(deskEye,t*t)
   goal.y=lerp(height,deskEye.y,sit)
   target.lerp(deskAim,smoothstep(workstation,0,.71))
   target.y+=.38*t*(1-sit)
   const deskFov=clamp(T.MathUtils.radToDeg(2*Math.atan(.54/cam.aspect)),78,102)
   cam.fov=lerp(cam.fov,deskFov,smoothstep(workstation,.28,.96))
   cam.updateProjectionMatrix()
  }
  car.animate(cam,target,goal,dt,reduced.matches,trip.exploring&&!trip.cut)
  const cameraMix=car.active||atDesk||entranceFrame||trip.cut||trip.free||!cam.position.lengthSq()?1:mix
  cam.position.lerp(goal,cameraMix);aim.lerp(target,cameraMix)
  const change=cam.position.distanceTo(goal)>.001||aim.distanceTo(target)>.001||Math.abs(turn-spin)>.001||Math.abs(closeUp-zoomTarget)>.001
  if(!change){cam.position.copy(goal);aim.copy(target)}
  const power=lamp?1:0
  if(arriving)brightness=power*T.MathUtils.smoothstep(time,.045,.34)
  else brightness+=(power-brightness)*mix
  if(Math.abs(power-brightness)<.002)brightness=power
  signal.material.opacity=arriving?brightness:.07+brightness*.93
  shaft.material.opacity=brightness
  halo.material.opacity=brightness*(hover===signalId?.85:.43)
  const waterDt=reduced.matches?0:dt
  deck.lift(active,pose.offset)
  lift.update(active,pose,turn)
  const wall=waterline(x,z,pose)
  runoff.update(active,pose,wall,waterDt)
  const offset=armour?bays.length:0
  cam.lookAt(aim);cam.updateMatrixWorld()
  projection.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
  const moved=!projection.equals(previous)
  previous.copy(projection)
  frustum.setFromProjectionMatrix(projection)
  const firstPerson=trip.free&&!car.active&&!rack.active&&!atDesk
  if(display.update(now,firstPerson,moved))dirty=true
  water.view(frustum,now,firstPerson&&moved,trip.view==='room'||trip.cut)
  water.update(reduced.matches?0:elapsed,active-offset,hover-offset,pose.offset,wall,dirty||moved||change||animating||brightness!==power,waterDt)
  const outside=trip.view==='balcony'
  sound?.balcony(outside&&trip.free&&!atDesk)
  lobby.visible=trip.exploring&&cam.position.z<10.34&&!trip.cut&&car.atGlass
  if(lobby.visible)features.update(reduced.matches?0:elapsed)
  if(trip.view==='walk'&&trip.free&&!trip.moving&&!atDesk&&!rack.active&&!car.active&&!phase&&!paused
   &&active===requested&&(active<0||ready)){
   if(dirty||moved||change){
    hints.place(cam,viewWidth,viewHeight,armour,active,lift.hit)
    hints.highlight(hover)
   }
  }else hints.hide()
  if(locked()&&trip.free){
   const id=pick()
   highlight(id)
   host.classList.toggle('targeted',id>=0)
  }
  drive(dt,outside&&cam.position.z<-7,frustum)
  sky.update(reduced.matches?0:elapsed)
  windows(reduced.matches?0:elapsed)
  boards.update(cam.position.z,reduced.matches?0:elapsed)
  if(!workstation&&(dirty||change||moving)){
   if(!rack.active&&!phase&&!trip.exploring)rack.placePins(cam)
   if(active<0&&trip.view==='room')buttons.place(cam)
  }
  const tableChanged=tables.update(dt,reduced.matches,smoothstep(workstation,.15,.86))
  rack.render(renderer,cam)
  // Start the short pause on the first fully seated frame. A busy GPU can
  // stretch the move, so the archive must wait for the rendered view.
  if(deskComplete&&workstation===Number(deskOpen)){
   if(!seatedAt)seatedAt=now
   if(!deskOpen||reduced.matches||now-seatedAt>=370){
    const complete=deskComplete
    deskComplete=undefined
    complete()
   }
  }
  if(firstFrame){
   firstFrame=false
   if(arriving){
    canvas.style.animation='none'
    arrival?.begin()
   }
   onFirstFrame()
  }
  dirty=change||brightness!==power||tableChanged

 }
 function cast(e?:PointerEvent){
  if(!e||locked())pointer.set(0,0)
  else{
   const rect=canvas.getBoundingClientRect()
   pointer.set((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2)
  }
  ray.setFromCamera(pointer,cam)
 }
 function pick(e?:PointerEvent){
  cast(e)
  if(car.active||rack.active||trip.moving)return -1
  if(trip.view==='balcony'){
   const board=boards.hit(ray)
   if(board>=0)return firstBoard+board
  }else if(trip.view!=='room'&&!trip.exploring)return -1
  if(active>=0&&ready&&lift.hit(ray.ray))return active
  if(trip.view==='walk'&&!phase){
   const marked=hints.hit(pointer)
   if(marked>=0)return marked
  }
  if(trip.view!=='balcony'){
   const feature=features.hit(ray)
   if(feature>=0)return clockId+feature
   const item=tables.hit(ray)
   if(item>=0)return firstTable+item
   if(preview.hit(ray))return simpleId
   if(trip.view==='walk'&&car.hit(ray.ray))return carId
  }
  if(phase)return -1
  if(trip.view==='room'&&active<0&&ray.ray.intersectPlane(panel,hit)
   &&Math.abs(Math.abs(hit.x)-rackX)<1.39&&hit.y>.77&&hit.y<5.34)return hit.x<0?westId:eastId
  if(trip.view==='walk'){
   const id=rack.hit(ray.ray)
   if(id>=0)return firstGear+id
  }
  const point=ray.intersectObject(signal)[0]
  if(point&&point.uv.distanceTo(new T.Vector2(.5,.5))<.5)return signalId
  // In first person the exposed lids stay selectable. Only activate() moves the lift.
  if(trip.view==='balcony'||active>=0&&!(trip.view==='walk'&&ready)||!ray.ray.intersectPlane(floor,hit))return -1
  const size=footprint(armour)
  return allBays.findIndex(([x,z],i)=>(i>=bays.length)===armour&&Math.abs(hit.x-x)<1.51*size.x&&Math.abs(hit.z-z)<.57*size.z)
 }
 function move(x:number,y:number,z:number){
  yaw=clamp(x,-.6,.6);pitch=clamp(y,-1.3,2.67);zoom=clamp(z,cam.aspect<1?.9:.8,1.22);dirty=true
 }
 const events=new AbortController(),opts={signal:events.signal}
 const movement=['KeyW','KeyA','KeyS','KeyD']
 function clearMovement(){down=null;trip.clearInput();highlight(-1);dirty=true}
 // Back/forward cache restores the existing canvas without mounting Player.
 // Replay only at the room overview so an open demo or tour keeps its place.
 window.addEventListener('pageshow',e=>{
  if(!e.persisted||firstFrame||paused||trip.view!=='room'||rack.active||deskOpen||
     active>=0||requested>=0||phase)return
  arrival?.dispose()
  arrival=prepareArrival(host)
  arriving=!!arrival
  arrival?.begin()
  dirty=true
 },opts)
 window.addEventListener('blur',clearMovement,opts)
 document.addEventListener('visibilitychange',clearMovement,opts)
 document.addEventListener('pointerlockchange',()=>{
  if(locked()&&(car.active||paused||!trip.exploring||trip.exiting||rack.active)){releaseMouse();return}
  host.classList.toggle('looking',locked())
  host.classList.remove('targeted')
  down=null;highlight(-1);dirty=true
  if(!locked())trip.clearInput()
 },opts)
 document.addEventListener('mousemove',e=>{
  if(car.active||paused||!locked()||!trip.free||rack.active)return
  const speed=lookSpeed('mouse')
  trip.pan(-e.movementX*speed,-e.movementY*speed);dirty=true
 },opts)
 window.addEventListener('keydown',e=>{
  if(paused||deskComplete||deskOpen||rack.active||trip.exiting||e.ctrlKey||e.metaKey||e.altKey||e.target instanceof HTMLInputElement)return
  if(car.active){
   if(e.target instanceof Element&&e.target.closest('.car-hud'))car.key(e)
   return
  }
  if(trip.view==='room'&&movement.includes(e.code)&&!e.repeat){
   visit('walk')
  }
  if(!trip.exploring)return
  if(movement.includes(e.code)){
   // Walking resumes camera control after using a panel or the lower button.
   if(document.activeElement!==canvas)canvas.focus({preventScroll:true})
   if(!locked())highlight(-1)
   trip.key(e.code,true);dirty=true;e.preventDefault()
  }else if((e.key==='1'||e.key==='2')&&!e.repeat){
   gallery(e.key==='2');e.preventDefault()
  }else if(e.code==='KeyM'&&!e.repeat){mouseLook();e.preventDefault()}
  else if(e.code==='KeyR'&&!e.repeat){trip.faceDoor();dirty=true;e.preventDefault()}
  else if(e.code==='KeyG'&&trip.view==='walk'&&!e.repeat){faceGallery();e.preventDefault()}
  else if(e.code==='KeyT'&&trip.view==='walk'&&!e.repeat){trip.faceLobby();dirty=true;e.preventDefault()}
  else if(e.code==='KeyL'&&trip.view==='walk'&&!e.repeat){raise(-1,true);e.preventDefault()}
  else if(e.code==='KeyE'&&!e.repeat&&locked()&&!e.defaultPrevented){activate(pick());e.preventDefault()}
 },opts)
 window.addEventListener('keyup',e=>{if(movement.includes(e.code))trip.key(e.code,false)},opts)
 canvas.addEventListener('pointerdown',e=>{
  if(car.active){car.press(e);return}
  if(down||(!e.isPrimary&&!trip.exploring)||e.button!==0)return
  if(locked())return
  canvas.setPointerCapture(e.pointerId)
  down={pointerId:e.pointerId,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,angle:yaw,height:pitch,turn:spin,skipTap:arriving}
 },opts)
 canvas.addEventListener('pointermove',e=>{
  if(car.active){car.drag(e);return}
  if(locked()||down&&down.pointerId!==e.pointerId)return
  if(!down){if(!arriving&&e.pointerType!=='touch')highlight(pick(e));return}
  highlight(-1);canvas.style.cursor='grabbing'
  if(rack.active){
   rack.rotate((e.clientX-down.x)*.013,(e.clientY-down.y)*.013)
   down.x=e.clientX;down.y=e.clientY;dirty=true;return
  }
  if(trip.view!=='room'){
   // Pan the camera with the pointer in first person. A wall is dragged like a map.
   const speed=trip.exploring?-lookSpeed(e.pointerType):1.94/Math.min(700,Math.max(330,viewHeight))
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
  if(car.active){cast(e);car.lift(e,ray);return}
  if(!down||down.pointerId!==e.pointerId)return
  const tap=!down.skipTap&&Math.hypot(e.clientX-down.startX,e.clientY-down.startY)<6
  down=null;canvas.style.cursor='grab'
  highlight(-1)
  if(tap)activate(pick(e))
 },opts)
 canvas.addEventListener('pointercancel',e=>{if(car.active)car.lift(e,ray);down=null;highlight(-1)},opts)
 canvas.addEventListener('pointerleave',()=>highlight(-1),opts)
 canvas.addEventListener('wheel',e=>{
  if(e.ctrlKey)return
  e.preventDefault()
  const step=clamp(e.deltaY*.001,-.16,.16)
  if(car.active){car.zoomBy(step);dirty=true}
  else if(rack.active){rack.zoomBy(step);dirty=true}
  else if(trip.view!=='room'){highlight(-1);trip.wheel(step);dirty=true}
  else move(yaw,pitch,zoom+step)
 },{...opts,passive:false})
 canvas.addEventListener('keydown',e=>{
  if(paused||deskComplete||deskOpen)return
  if(car.active){car.key(e);return}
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
    case 'Enter':case 'e':case 'E':if(trip.exploring)activate(pick());break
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
   case 'b':case 'B':if(!e.repeat)activate(signalId);break
   default:return
  }
  e.preventDefault()
 },opts)
 canvas.addEventListener('webglcontextlost',()=>{paused=true;onLost()},opts)
 // Keep the static project picker responsive while the driver links shaders.
 // Returning from the lounge uses the existing renderer and its program cache.
 function start(){
  if(!events.signal.aborted)frame=requestAnimationFrame(tick)
 }
 if(!shared&&renderer.extensions.has('KHR_parallel_shader_compile')){
  prepare(scene).then(start,start)
 }else start()
 function faceGallery(){
  if(car.active||trip.view!=='walk'||rack.active||paused)return
  clearMovement();car.approach();trip.crossTo('gallery');canvas.focus({preventScroll:true})
 }
 return {car,faceGallery,reset:()=>move(0,0,1),moveZoom:(step:number)=>move(yaw,pitch,zoom+step),raise,highlight,gallery,inspect,selectGear,
  renderer,
  faceLobby(){trip.faceLobby();dirty=true;canvas.focus({preventScroll:true})},
  liftWalk(boarding:boolean){
   return liftWalk(cam,'penthouse',boarding,(shot,doors,clock,seconds,finished)=>{
    lobby.visible=true
    features.doors(doors,!finished)
    features.update(elapsed+seconds,clock)
    sky.update(elapsed+seconds)
    water.track(elapsed+seconds)
    if(finished)elapsed+=seconds
    renderer.render(scene,shot)
   })
  },
  depart(){
   releaseMouse();clearMovement()
   return {car:car.settings,trip:trip.snapshot(),yaw,pitch,zoom,armour,spin,lamp}
  },
  desk(open:boolean,complete:()=>void){
   if(open&&car.active)car.close()
   deskOpen=open;deskComplete=complete;seatedAt=0
   paused=false;sound?.pause(false);releaseMouse();clearMovement()
  },
  lookAtSigns:(side:number)=>{trip.lookAtSigns(side);dirty=true;canvas.focus({preventScroll:true})},
  lowerDisplay:()=>raise(-1,true),
  faceDoor:()=>{trip.faceDoor();dirty=true;canvas.focus({preventScroll:true})},
  mouseLook,releaseMouse,stick:(dx:number,dy:number)=>{trip.stick(dx,dy);dirty=true},
  visit,resetView:(street=false)=>{trip.reset(street);dirty=true;canvas.focus({preventScroll:true})},
  zoomWall:(step:number)=>{trip.wheel(step);dirty=true},
  resetGear:()=>{rack.reset();dirty=true},
  zoomGear:(step:number)=>{rack.zoomBy(step);dirty=true},
  isInspecting:()=>detail,
  pause:(value:boolean)=>{
   paused=value;dirty=true;sound?.pause(value)
   if(value){clearMovement();releaseMouse();highlight(-1)}
  },
  destroy(retainRenderer=false){
   sound?.balcony(false);sound?.pause(true)
   arrival?.dispose()
   car.destroy();releaseMouse();observer.disconnect();events.abort();cancelAnimationFrame(frame)
   host.classList.remove('looking','targeted')
   hints.dispose();buttons.dispose();pins.forEach(pin=>pin.classList.remove('marked'))
   sky.dispose();water.dispose();deck.dispose();runoff.dispose();covers.forEach(c=>c.dispose())
   scene.traverse(m=>{
    if(m instanceof T.Mesh||m instanceof T.Points){
     m.geometry.dispose();m.material.map?.dispose();m.material.normalMap?.dispose()
     m.material.lightMap?.dispose();m.material.dispose()
     if(m instanceof T.InstancedMesh)m.dispose()
    }
   });renderer.renderLists.dispose()
   if(!retainRenderer)renderer.dispose()
  }}
}
