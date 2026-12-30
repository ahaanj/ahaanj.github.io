import * as T from 'three'
import {contactMarks,contacts} from '../content'
import {paint,glow} from './art'
import type {Box} from './study'
import {marquee,pavement} from './landmarks'

type Sign=keyof typeof contactMarks|'Home'
function artwork(name:Sign,home?:HTMLImageElement){
 return paint(1440,900,c=>{
  const linkedin=name==='LinkedIn',github=name==='GitHub'
  if(name==='Home'){
   if(home)c.drawImage(home,0,0,1440,900)
   else{
    c.fillStyle='#30151e';c.fillRect(0,0,1440,900)
    c.fillStyle='#fff4df';c.font='bold 130px Arial';c.fillText('ahaanjacob.com',87,500)
   }
  }
  else{
   const g=c.createLinearGradient(0,0,1290,920)
   const colors=linkedin?['#0c469f','#066ee6','#40dafa']:
    github?['#0a0e25','#172b43','#257960']:['#9c2148','#f35b45','#ffad74']
   colors.forEach((color,i)=>g.addColorStop(i/2,color))
   c.fillStyle=g;c.fillRect(0,0,1440,900)
   if(github){
    c.save()
    c.translate(942,87);c.rotate(.32)
    for(let y=-8;y<25;y++)for(let x=0;x<18;x++){
     const f=Math.sin(71.1*x+13.52*y)*.5+.5
     c.fillStyle='rgba(117,255,183,'+((.08+.87*f**3)*Math.min(1,x*.24))+')'
     c.fillRect(x*58,y*58,48,48)
    }
    c.restore()
   }else{
    for(let i=0;i<42;i++){
     c.lineWidth=2.8;c.strokeStyle='#ffffff4a'
     c.beginPath()
     c.arc(linkedin?1330:1080,linkedin?932:-120,130+i*19,0,2*Math.PI)
     c.stroke()
    }
   }
   const text=(label:string,font:string,x:number,y:number)=>{
    c.font=font;c.fillStyle='#fffaf0';c.fillText(label,x,y,1280)
   }
   c.save()
   c.translate(85,77);c.scale(5.2,5.2)
   c.fillStyle='#fff';c.fill(new Path2D(contactMarks[name]),'evenodd')
   c.restore()
   text(name,'bold 78px Arial',243,167)
   if(linkedin){
    text('Ahaan','bold 246px Arial',67,500)
    text('Jacob','bold 246px Arial',67,729)
    text('linkedin.com/in/ahaan-jacob','60px Arial',83,841)
   }else if(github){
    text('@ahaanj','bold 236px Arial',58,566)
    text('Ahaan Jacob','72px Arial',84,790)
   }else{
    text('Get in touch','italic 212px Georgia',66,532)
    text(contacts[0][1].slice(7),'bold 93px Arial',83,764)
   }
   c.strokeStyle='#fff';c.lineWidth=15;c.beginPath()
   c.moveTo(1252,190);c.lineTo(1351,91);c.lineTo(1255,91)
   c.moveTo(1351,91);c.lineTo(1351,187);c.stroke()
  }
  c.fillStyle='#0c102624'
  for(let y=0;y<900;y+=5)c.fillRect(0,y,1440,1)
 })
}

// The doors open onto a slab beyond the sill. Only the outer edges have
// a cap, so the forward view is uninterrupted through the glass.
export function balcony(scene:T.Scene,box:Box,stone:T.Texture,dirty:()=>void){
 const edge=-15.68
 const bronze='#6f5c4b',frame='#1c242e'
 box(0,-.04,-12.01,18.2,.86,7.58,'#252d3a',false)
 const tiles=new T.InstancedMesh(new T.BoxGeometry(1.989,.123,1.454),
  new T.MeshPhongMaterial({map:stone,color:'#716b64',bumpMap:stone,bumpScale:.04}),45)
 for(let i=0;i<45;i++)tiles.setMatrixAt(i,new T.Matrix4().makeTranslation((i%9-4)*2,.439,-8.98-1.467*Math.floor(i/9)))
 scene.add(tiles)
 const material=new T.MeshBasicMaterial({color:'#83afd5',transparent:true,opacity:.062,depthWrite:false,side:T.DoubleSide})
 function glass(x:number,z:number,w:number,side=false){
  const pane=new T.Mesh(new T.PlaneGeometry(w,1.91),material)
  pane.position.set(x,1.51,z);if(side)pane.rotation.y=Math.PI/2;scene.add(pane)
 }
 glass(0,edge,17.93)
 for(const x of [-8.98,-5.94,-2.91,2.91,5.94,8.98]){
  box(x,1.51,edge,.056,1.98,.061,frame)
  box(x,1.51,edge+.036,.013,1.98,.01,'#938873',false)
  box(x,.64,edge,.108,.27,.125,bronze)
 }
 for(const side of [-1,1]){
  glass(8.98*side,-12.04,7.24,true)
  box(8.98*side,2.46,-12.04,.14,.09,7.32,frame)
  box(8.98*side,2.521,-12.04,.136,.026,7.32,bronze)
  box(8.98*side,.58,-12.04,.13,.14,7.32,frame)
  box(8.9*side,.6,-12.04,.011,.036,7.32,'#ffcc83',false)
 }
 box(0,.58,edge,18.1,.16,.156,frame)
 box(0,.593,edge+.081,18,.023,.012,'#fcd89c',false)
 box(0,2.477,edge,18.12,.056,.097,frame)
 box(0,2.513,edge,18.12,.029,.102,bronze)
 box(0,2.528,edge+.043,18.12,.005,.011,'#c9a271',false)
 box(0,2.45,edge+.051,18.12,.005,.009,'#889299',false)

 const screens:T.Mesh<T.PlaneGeometry,T.MeshBasicMaterial>[]=[]
 const flares:T.Mesh<T.PlaneGeometry,T.MeshBasicMaterial>[]=[]
 const panels=new Map<T.Object3D,number>()
 const halo=glow(),flat=new T.PlaneGeometry()
 let disposed=false
 const homepage=new Image()
 const {x:offset,y:level,z}=marquee
 const wall=z-1.24
 function sign(name:Sign,side:number,dx:number,dy:number,width:number,color:string){
  const x=side*offset+dx,y=level+dy,angle=-side*.174
  const w=width,h=w*.625
  const sin=Math.sin(angle),cos=Math.cos(angle)
  function part(a:number,b:number,d:number,l:number,t:number,depth:number,paint:string){
   box(x+a*cos+d*sin,y+b,z-a*sin+d*cos,l,t,depth,paint,false,angle)
  }
  part(0,0,-.136,w+.33,h+.31,.25,'#0c1019')
  part(0,0,-.022,w+.081,h+.081,.032,color)
  for(const v of [-1,1]){
   part(0,v*(h*.5+.17),-.14,w+.38,.066,.36,'#374053')
   part(v*(w*.5+.14),0,-.16,.098,h+.3,.31,'#242c39')
  }
  for(let k=-2;k<=2;k++){
   const u=k*w*.226,depth=z-u*sin-wall
   box(x+u*cos,y,wall+depth*.5-.12,.12,h-.26,depth,'#161d2a',false)
  }
  const panel=new T.Mesh(flat,new T.MeshBasicMaterial({map:artwork(name),toneMapped:false}))
  panel.position.set(x,y,z);panel.rotation.y=angle;panel.scale.set(w,h,1)
  panel.name=name;scene.add(panel);screens.push(panel)
  panels.set(panel,screens.length-1)
  if(name==='Home'){
   homepage.onload=()=>{
    if(disposed)return
    panel.material.map!.dispose();panel.material.map=artwork('Home',homepage);dirty()
   }
   homepage.src='/demos/home.jpg'
  }
  const flare=new T.Mesh(flat,new T.MeshBasicMaterial({map:halo,transparent:true,color,
   opacity:.22,blending:T.AdditiveBlending,depthWrite:false}))
  flare.position.set(x,y,z+.021);flare.rotation.y=angle;flare.scale.set(w*2.03,h*2.52,1)
  scene.add(flare);flares.push(flare)
 }
 // Same order as the accessible contact links.
 sign('Email',-1,.22,-6.4,9.27,'#ff7244')
 sign('GitHub',1,.22,1.485,10.39,'#57fed8')
 sign('LinkedIn',-1,-.04,.79,10.83,'#39aaff')
 sign('Home',1,.1,-6.63,11.27,'#ffb6ad')
 // Small reader boards beneath the displays give the address and keep
 // the homepage legible even when the capture is seen from across the street.
 const ticker=paint(2048,128,c=>{
  c.fillStyle='#15263d';c.fillRect(0,0,2048,128)
  c.fillStyle='#ffcf9d';c.font='bold 76px monospace';c.textAlign='center'
  c.fillText('AHAAN JACOB    •    SOFTWARE DEVELOPER    •',1024,91)
 })
 ticker.wrapS=T.RepeatWrapping;ticker.repeat.x=.55
 for(const side of [-1,1]){
  const strip=side<0?ticker:paint(1536,136,c=>{
   c.fillStyle='#edab91';c.fillRect(0,0,1536,136)
   c.fillStyle='#311721'
   c.font='bold 74px monospace';c.textAlign='center'
   c.fillText('AHAANJACOB.COM   ↗',768,92)
  })
  const band=new T.Mesh(flat,new T.MeshBasicMaterial({map:strip}))
  band.position.set(side*(offset+.03),level+(side>0?-10.994:-10.11),z)
  band.rotation.y=-side*.174;band.scale.set(side>0?11.27:9.27,.861,1)
  scene.add(band)
  screens.push(band);panels.set(band,side>0?3:0)
  for(const dx of [offset-5.94,offset+5.92]){
   // Extruded light boxes and the structure supporting each stack.
   box(side*dx,level-3.55,wall+.11,.205,16,.32,'#182333',false)
   box(side*dx,level-3.55,wall+.29,.044,15.8,.04,side>0?'#64b3ac':'#78bfff',false)
  }
  for(const h of [-10.98,-6.4,-2.65,1.85])
   box(side*offset,level+h,wall+.09,11.68,.214,.214,'#1b1d29',false)
  // Theatre-style canopy over the entrances far below.
  for(let j=0;j<3;j++){
   box(side*12.5,pavement+3.72+j*.21,-29.65,11.94,.16,.904,'#473734',false)
   box(side*12.5,pavement+3.75+j*.21,-29.18,11.81,.066,.036,side>0?'#ffbf83':'#78bfea',false)
  }
 }
 let hovered=-1
 return {
  hit(ray:T.Raycaster){
   const object=ray.intersectObjects(screens,false)[0]?.object
   return panels.get(object)??-1
  },
  highlight(index:number){hovered=index},
  update(z:number,time:number){
   ticker.offset.x=(time*.043)%1
   // Account for the tinted glass when seen from inside the penthouse.
   const intensity=.077+.923*T.MathUtils.smoothstep(-z,4.4,12.53)
   flares.forEach((m,i)=>m.material.opacity=intensity*(i===hovered?.52:.21))
   screens.forEach(m=>m.material.color.setScalar(intensity*(panels.get(m)===hovered?1.28:1)))
  },
  dispose(){disposed=true;homepage.onload=null}
 }
}
