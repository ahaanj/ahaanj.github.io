import * as T from 'three'
import {paint} from './art'
import {alloy,trim} from './finishes'
import {aisleExtension,pilasters} from './floorplan'

// The billboard and the framed display share one screenshot and GPU texture.
function homepage(changed:()=>void){
 const map=paint(1440,900,c=>{
  c.fillStyle='#30151e';c.fillRect(0,0,1440,900)
  c.fillStyle='#fff4df';c.font='bold 130px Arial';c.fillText('ahaanjacob.com',87,500)
 })
 const image=new Image()
 image.onload=()=>{
  const c:CanvasRenderingContext2D=map.image.getContext('2d')
  c.drawImage(image,0,0,1440,900)
  c.fillStyle='#0c102624'
  for(let y=0;y<900;y+=5)c.fillRect(0,y,1440,1)
  map.needsUpdate=true
  changed()
 }
 map.addEventListener('dispose',()=>{image.onload=null})
 image.src='/demos/home.jpg'
 return map
}

export function quickView(scene:T.Scene,z:number,changed:()=>void){
 const frame=new T.Group()
 // Centre the display between the column and the rack, above the contact marks.
 frame.position.set(-8.91-aisleExtension,3.91,z-.56)
 frame.scale.setScalar(.90)
 frame.rotation.y=Math.PI/2
 scene.add(frame)
 trim(frame,alloy('#b58c5c'),0,0,0,3.38,2.61,.12,.032)
 trim(frame,alloy('#211f20'),0,0,.063,3.34,2.57,.052,.023)
 const map=homepage(changed)
 const label=paint(1280,180,c=>{
  c.fillStyle='#151618';c.fillRect(0,0,1280,180)
  c.fillStyle='#f8dbab';c.font='92px Georgia';c.fillText('Quick overview',70,118)
  c.strokeStyle='#f8dbab';c.lineWidth=9;c.lineCap='round';c.lineJoin='round'
  c.beginPath();c.moveTo(1130,121);c.lineTo(1196,55);c.lineTo(1130,55)
  c.moveTo(1196,55);c.lineTo(1196,121);c.stroke()
 })
 function panel(texture:T.Texture,h:number,y:number){
  const m=new T.Mesh(new T.PlaneGeometry(3.2,h),new T.MeshBasicMaterial({map:texture,toneMapped:false}))
  m.position.set(0,y,.092);frame.add(m)
  return m
 }
 const page=panel(map,2,.225),caption=panel(label,.45,-1)
 // Do not catch clicks through the stone column when approaching from the lobby.
 const column=new T.Box3(new T.Vector3(-9.11-aisleExtension,0,pilasters[1]-.78),
  new T.Vector3(-8.13-aisleExtension,10.9,pilasters[1]+.78))
 return {
  map,
  hit(ray:T.Raycaster){
   return !ray.ray.intersectsBox(column)&&ray.intersectObject(frame,true).length>0
  },
  highlight(on:boolean){
   page.material.color.setScalar(on?1.27:1)
   caption.material.color.setScalar(on?1.5:1)
  }
 }
}
