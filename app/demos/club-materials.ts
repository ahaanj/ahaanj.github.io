import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {paint,glow,slate} from './art'
import {grain,walnutFinish} from './walnut'
import {alloy,finish,honedStone} from './finishes'

export type Workshop=ReturnType<typeof workshop>
export function seededNoise(seed:number){
 return ()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
}

export function workshop(scene:T.Scene,invalidate:()=>void){
 const unit=new T.BoxGeometry(),plane=new T.PlaneGeometry(),orb=new T.SphereGeometry(1,22,16)
 const wood=walnutFinish(invalidate)
 const paintMat=(color:string,shine=22)=>new T.MeshPhongMaterial({color,shininess:shine,specular:'#5a5045'})
 const flat=(color:string)=>new T.MeshBasicMaterial({color})
 const bronze=alloy('#94643b',75),steel=alloy('#868b91',86),black=paintMat('#18191c',31)
 const dark=paintMat('#302825',11),cream=flat('#ffe2ad'),rubber=paintMat('#0b0b0e',3)
 const stone=honedStone(slate(seededNoise(9321)),'#786f68')
 const targets:T.Mesh[]=[]
 function group(p:T.Object3D,x:number,y:number,z:number,angle=0){
  const a=new T.Group();a.position.set(x,y,z);a.rotation.y=angle;p.add(a);return a
 }
 function mesh(p:T.Object3D,g:T.BufferGeometry,m:T.Material,x:number,y:number,z:number){
  const o=new T.Mesh(g,m);o.position.set(x,y,z);p.add(o);return o
 }
 function box(p:T.Object3D,m:T.Material,x:number,y:number,z:number,w:number,h:number,d:number,r=0){
  let geo=unit
  if(m===wood||r){
   geo=new RoundedBoxGeometry(w,h,d,r>.035?2:1,r||.005)
   if(m===wood)grain(geo,x*.71+z*.21)
  }
  const b=mesh(p,geo,m,x,y,z)
  if(geo===unit)b.scale.set(w,h,d)
  return b
 }
 function ball(p:T.Object3D,m:T.Material,x:number,y:number,z:number,w:number,h=w,d=w){
  const s=mesh(p,orb,m,x,y,z);s.scale.set(w,h,d);return s
 }
 function cylinder(p:T.Object3D,m:T.Material,x:number,y:number,z:number,r:number,h:number,bottom=r){
  return mesh(p,new T.CylinderGeometry(r,bottom,h,36),m,x,y,z)
 }
 function sheet(p:T.Object3D,m:T.Material,x:number,y:number,z:number,w:number,h:number){
  const b=mesh(p,plane,m,x,y,z);b.scale.set(w,h,1);return b
 }
 function sign(p:T.Object3D,text:string,x:number,y:number,z:number,w:number,h:number,color='#f6d5a3',bg=''){
  const map=paint(768,128,c=>{
   if(bg){c.fillStyle=bg;c.fillRect(0,0,768,128)}
   c.fillStyle=color;c.font='bold 82px Georgia';c.textAlign='center'
   c.fillText(text,384,91,700)
  })
  return sheet(p,new T.MeshBasicMaterial({map,transparent:!bg,depthWrite:!!bg}),x,y,z,w,h)
 }
 function zone(id:number,p:T.Object3D,x:number,y:number,z:number,w:number,h:number,d:number){
  // Store invisible pick meshes outside the static geometry batches.
  const target=box(p,black,x,y,z,w,h,d)
  target.visible=false;target.userData.action=id;targets.push(target);scene.attach(target)
 }
 const lightMap=glow()
 function aura(p:T.Object3D,x:number,y:number,z:number,w:number,h:number,color='#ffb45d',opacity=.37){
  return sheet(p,new T.MeshBasicMaterial({map:lightMap,color,transparent:true,opacity,depthWrite:false,blending:T.AdditiveBlending}),x,y,z,w,h)
 }
 const pool=paint(256,256,c=>{
  c.filter='blur(19px)';c.fillStyle='#fff'
  c.beginPath();c.roundRect(41,41,174,174,44);c.fill()
 })
 const shade=new T.MeshBasicMaterial({map:pool,color:'#000000',transparent:true,opacity:.88,depthWrite:false})
 function shadow(p:T.Object3D,x:number,y:number,z:number,w:number,h:number){
  const item=sheet(p,shade,x,y,z,w,h);item.rotation.x=-Math.PI/2
  return item
 }
 function point(x:number,y:number,z:number,color:string,intensity:number,dist:number){
  const a=new T.PointLight(color,intensity,dist,1.65);a.position.set(x,y,z);scene.add(a)
 }

 function lathe(p:T.Object3D,m:T.Material,x:number,y:number,z:number,profile:number[][]){
  return mesh(p,new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),48),m,x,y,z)
 }
 // A textile weave in world units keeps the stitch scale continuous over
 // seams, curved piping and differently sized cushions.
 const nap=paint(256,256,c=>{
  const pixels=c.createImageData(256,256),rnd=seededNoise(115)
  for(let y=0;y<256;y++)for(let x=0;x<256;x++){
   const i=(y*256+x)*4
   pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=164+82*rnd()+9*Math.cos(Math.PI*y)+12*Math.sin(1.571*x+3.142*y)
   pixels.data[i+3]=255
  }
  c.putImageData(pixels,0,0)
 })
 nap.wrapS=nap.wrapT=T.RepeatWrapping;nap.anisotropy=8
 function fabric(color:string,seat=false){
  const cloth=finish(new T.MeshPhongMaterial({color,shininess:8,specular:'#0e0c0b'}),seat?'club-seat':'club-linen',`
    vec2 st=vec2(roomPoint.x+.71*roomPoint.z,roomPoint.y+.83*roomPoint.z);
    float fibre=texture2D(weave,st*2.4).r;
    float tuft=texture2D(weave,st*.21).r;
    float fleck=.72+.29*fibre+.14*tuft;
    float seam=1.-.4*smoothstep(.28,.85,-N.y);
    outgoingLight=outgoingLight*fleck*seam+diffuseColor.rgb*(.17*rim+.038*fibre);
    ${seat?`
     vec3 p=roomPoint+vec3(0.,0.,5.06);
     float fold=exp(-abs(p.y-.54)*31.)*(1.-smoothstep(-.24,.06,-p.z));
     float edge=exp(-abs(abs(p.x)-.52)*70.)+exp(-abs(abs(p.x)-1.56)*40.);
     float cushion=length(vec2((abs(p.x)-1.16)*2.42,(p.z+.23)*4.9));
     float contact=(1.-smoothstep(.23,1.47,cushion))*smoothstep(.32,.9,N.y);
     outgoingLight*=1.-.32*edge-.38*fold-.47*contact;
     outgoingLight*=.53+.47*smoothstep(.28,.53,p.y);
    `:''}
  `)
  const apply=cloth.onBeforeCompile
  cloth.onBeforeCompile=(shader,renderer)=>{
   apply.call(cloth,shader,renderer)
   shader.uniforms.weave={value:nap}
   shader.fragmentShader='uniform sampler2D weave;\n'+shader.fragmentShader
  }
  return cloth
 }
 function rug(p:T.Object3D,z:number,w:number,d:number,base:string,accent:string){
  const map=paint(1536,1024,c=>{
   const rnd=seededNoise(83)
   c.fillStyle=base;c.fillRect(0,0,1536,1024)
   c.strokeStyle=accent
   for(const [edge,line] of [[6,5],[20,2],[28,2],[66,6],[76,2]]){
    c.lineWidth=line;c.strokeRect(edge,edge,1536-2*edge,1024-2*edge)
   }
   for(let i=0;i<4;i++){
    c.save();c.translate(i===1||i===2?1536:0,i>=2?1024:0);c.rotate(i*Math.PI/2)
    for(let x=56;x<(i%2?960:1472);x+=32){
     c.beginPath();c.moveTo(x-16,46);c.lineTo(x,33);c.lineTo(x+16,46);c.lineTo(x,59);c.closePath();c.stroke()
    }
    c.restore()
   }
   for(let i=0;i<1024;i++){
    c.fillStyle=rnd()>.5?'#ffe0c810':'#0000001c'
    c.fillRect(0,i,1536,1)
   }
   for(let i=0;i<58000;i++){
    c.fillStyle=rnd()>.52?'#ffe4c824':'#07050936'
    c.fillRect(rnd()*1536,rnd()*1024,2+rnd()*7,1)
   }
  })
  map.anisotropy=8
  box(p,dark,0,.001,z,w,.018,d,.007)
  sheet(p,new T.MeshPhongMaterial({map,shininess:2,specular:0x070707}),0,.011,z,w,d).rotation.x=-Math.PI/2
 }
 return {group,box,mesh,ball,cylinder,sheet,sign,zone,point,aura,shadow,lathe,rug,fabric,paintMat,flat,
  bronze,black,steel,dark,cream,wood,rubber,stone,targets,dispose:()=>nap.dispose()}
}
