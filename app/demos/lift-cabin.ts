import * as T from 'three'
import {paint} from './art'
import {assemble,fitting} from './finishes'
import {landings,depth} from './lift-walk'

// Brushed bronze with the warm ceiling reflection baked in. This keeps
// the inside of the cab independent of the lights on either floor.
function bronzePanel(){
 const map=paint(512,1024,c=>{
  const sheen=c.createLinearGradient(0,0,512,0)
  for(const [i,color] of ['#0f0e10','#3c3027','#1b1919','#28221f','#383029','#2c2521','#1d1b1b','#131315','#302820'].entries())
   sheen.addColorStop(i/8,color)
  c.fillStyle=sheen;c.fillRect(0,0,512,1024)
  const light=c.createRadialGradient(335,0,5,335,0,710)
  light.addColorStop(0,'#ffcd8c66');light.addColorStop(.5,'#edbc781c');light.addColorStop(1,'#b7844e00')
  c.fillStyle=light;c.fillRect(0,0,512,1024)
  for(let x=0;x<512;x++){
   c.fillStyle='rgba(255,220,178,'+(.014+.014*Math.sin(233*x+Math.sin(x)))+')'
   c.fillRect(x,0,1,1024)
  }
  const shadow=c.createLinearGradient(0,0,0,1024)
  shadow.addColorStop(0,'#110b07c9');shadow.addColorStop(.093,'#00000000')
  shadow.addColorStop(.62,'#05060825');shadow.addColorStop(1,'#050609d9')
  c.fillStyle=shadow;c.fillRect(0,0,512,1024)
 })
 return new T.MeshBasicMaterial({map})
}

export function liftCabin(scene:T.Object3D,level:keyof typeof landings){
 const {wall,z,scale}=landings[level]
 const mount=new T.Group()
 mount.position.z=z;mount.rotation.y=Math.PI;mount.scale.setScalar(scale);scene.add(mount)
 const flat=(color:string)=>new T.MeshBasicMaterial({color})
 const bronze=bronzePanel(),dark=flat('#121012'),gold=flat('#ba8a50'),edge=flat('#ffdf9d')
 const burnished=flat('#5c412c'),warm=flat('#ffebc4')
 const rail=new T.MeshBasicMaterial({map:paint(256,32,c=>{
  const band=c.createLinearGradient(0,0,256,0)
  const colors=['#ffd995','#9c7046','#412717','#f9cd84','#c59c66','#654228','#301b12','#1a100d',
   '#28180e','#1a100d','#301b12','#654228','#c59c66','#f9cd84','#412717','#9c7046','#ffd995']
  colors.forEach((color,i)=>band.addColorStop(i/16,color))
  c.fillStyle=band;c.fillRect(0,0,256,32)
 })})
 const shell=new T.Group(),leaves=[new T.Group(),new T.Group()]
 mount.add(shell,...leaves)
 function box(parent:T.Group,m:T.Material,x:number,y:number,z:number,w:number,h:number,d:number){
  return fitting(parent,m,new T.BoxGeometry(w,h,d),x,y,z)
 }
 const half=1.17,mid=-depth/2
 // The inside faces of both pairs of doors are identical, including
 // the direction of the grain and the bevels on the brass inlay.
 for(const end of [0,1]){
  const jamb=new T.Group()
  jamb.rotation.y=end*Math.PI;jamb.position.z=-end*depth;shell.add(jamb)
  for(const [i,s] of [-1,1].entries()){
   const panel=end?jamb:leaves[i]
   box(panel,dark,s*half/2,1.52,-.037,half,3.04,.078)
   const face=fitting(panel,bronze,new T.PlaneGeometry(half-.011,3.01),s*half/2,1.52,-.078)
   face.rotation.y=Math.PI
   // Mirror the finish without reversing the winding in the merged mesh.
   const uv=face.geometry.attributes.uv
   if(s<0)for(let v=0;v<uv.count;v++)uv.setX(v,1-uv.getX(v))
   box(panel,gold,s*.018,1.52,-.083,.009,3.04,.01)
   box(panel,burnished,s*.035,1.52,-.082,.006,3.04,.009)
   for(let j=0;j<4;j++){
    const h=2.54-.177*j,x=s*(.864-.062*j)
    box(panel,dark,x,1.5,-.081,.023,3,.006)
    box(panel,burnished,x,h*.5,-.087,.015,h,.008)
    box(panel,gold,x,h*.5,-.092,.007,h,.004)
    box(panel,edge,x,h-.098,-.095,.005,.197,.002)
   }
   // A stepped return hides the pockets as the doors retract.
   box(jamb,dark,s*1.29,1.52,-.194,.36,3.08,.19)
   box(jamb,burnished,s*1.135,1.52,-.291,.042,3.04,.013)
   box(jamb,gold,s*1.12,1.52,-.3,.009,3.04,.012)
   box(jamb,warm,s*1.207,1.53,-.298,.018,2.74,.024)
   box(jamb,gold,s*1.248,1.52,-.291,.009,3.04,.014)
   box(jamb,burnished,s*1.355,1.52,-.293,.13,3.04,.024)
   box(jamb,dark,s*1.35,1.52,-.31,.083,3.04,.02)
  }
  box(jamb,dark,0,3.062,-.19,2.88,.193,.198)
  box(jamb,gold,0,2.975,-.293,2.26,.012,.013)
  box(jamb,warm,0,2.973,-.26,2.2,.026,.019)
  for(let j=0;j<5;j++)box(jamb,j%2?dark:burnished,0,.018,-.025-j*.045,2.36,.012,.022)
 }
 const floor=new T.MeshBasicMaterial({map:paint(512,640,c=>{
  const gradient=c.createLinearGradient(0,0,512,0)
  for(const [i,color] of ['#161316','#3c3026','#19181a','#212022','#19181a','#3c3026','#161316'].entries())
   gradient.addColorStop(i/6,color)
  c.fillStyle=gradient;c.fillRect(0,0,512,640)
  for(const x of [64,448]){
   const reflection=c.createLinearGradient(x-23,0,x+23,0)
   reflection.addColorStop(0,'#ffdda000');reflection.addColorStop(.5,'#ffdda045');reflection.addColorStop(1,'#ffdda000')
   c.fillStyle=reflection;c.fillRect(x-23,0,46,640)
  }
 })})
 box(shell,floor,0,-.036,mid,2.91,.1,depth+.48)
 box(shell,burnished,0,.014,.127,2.346,.004,.213)
 box(shell,dark,0,3.11,mid,2.9,.148,depth)
 for(const s of [-1,1]){
  box(shell,bronze,s*1.46,1.52,mid,.114,3.08,depth-.29)
  for(let i=-2;i<=2;i++){
   const z=mid+i*.579
   box(shell,dark,s*1.398,1.52,z,.013,3.04,.033)
   box(shell,gold,s*1.388,1.52,z,.009,3.04,.008)
   box(shell,burnished,s*1.343,.955,z,.13,.054,.038)
  }
  box(shell,dark,s*1.38,.099,mid,.08,.199,depth-.56)
  box(shell,gold,s*1.328,.184,mid,.025,.008,depth-.56)
  fitting(shell,rail,new T.CylinderGeometry(.034,.034,2.64,32).rotateX(-Math.PI/2),s*1.287,.974,mid)
  for(const end of [-1,1]){
   fitting(shell,burnished,new T.SphereGeometry(.034,16,12),s*1.287,.974,mid+end*1.319)
   fitting(shell,gold,new T.CylinderGeometry(.035,.035,.012,24).rotateX(Math.PI/2),s*1.287,.974,mid+end*1.294)
  }
  box(shell,warm,s*1.32,3.018,mid,.086,.042,2.99)
  for(const r of [0,.043]){
   box(shell,gold,s*(1.03-r),.015,mid,.008,.003,2.48-2*r)
   box(shell,gold,0,.015,mid+s*(1.24-r),2.06-2*r,.003,.008)
  }
 }
 for(let i=-1;i<=1;i++){
  box(shell,burnished,0,3.016,mid+i*.803,1.94,.046,.79)
  box(shell,warm,0,2.996,mid+i*.803,1.912,.018,.757)
 }
 assemble(shell)
 for(const leaf of leaves)assemble(leaf)
 // The landing finish on the outer face can differ between floors.
 return {leaves,wall,open(amount:number){
  leaves[0].position.x=-half*amount;leaves[1].position.x=half*amount
 },show(active:boolean){shell.visible=active}}
}
