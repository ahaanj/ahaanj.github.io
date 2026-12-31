import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {paint} from './art'
import {finish} from './finishes'

// CC0, Jenelle van Heerden. https://polyhaven.com/a/smoked_walnut_veneer
export function walnutFinish(changed:()=>void){
 const loader=new T.ImageLoader()
 function texture(channel:'diff'|'nor_gl'){
  const colour=channel==='diff'
  // Give the first frame a matching tint and a flat normal while the maps decode.
  const map:T.Texture<HTMLCanvasElement|HTMLImageElement>=paint(1,1,c=>{
   c.fillStyle=colour?'#c69e7e':'#8080ff'
   c.fillRect(0,0,1,1)
  })
  map.colorSpace=colour?T.SRGBColorSpace:T.NoColorSpace
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.anisotropy=8
  loader.load('/demos/materials/smoked_walnut_veneer_'+channel+'_1k.jpg',image=>{
   // Release the one-pixel GPU allocation before uploading the full-size map.
   map.dispose()
   map.image=image;map.needsUpdate=true;changed()
  })
  return map
 }
 return finish(new T.MeshPhongMaterial({
  color:'#684f43',map:texture('diff'),normalMap:texture('nor_gl'),
  normalScale:new T.Vector2(.32,.32),specular:'#1a1512',shininess:34
 }),'oiled-walnut',`
  float x=abs(roomPoint.x),y=roomPoint.y,z=roomPoint.z;
  float lobby=smoothstep(9.,10.,z);
  float wall=1.-smoothstep(.4,.85,N.y);
  float alcove=exp(-abs(z-.49)*.41)*smoothstep(10.4,11.1,x);
  float downlight=exp(-abs(5.15-y)*.88)*alcove*step(y,5.31);
  float sideLight=exp(-abs(x-4.69)*1.84)+exp(-abs(x-10.894)*1.84);
  float wash=lobby*(.09+sideLight*1.54*exp(-abs(4.35-y)*.4)+exp(-abs(4.92-y)*1.54)*.87);
  float skirting=smoothstep(.06,.78,y);
  float shadow=1.-.48*exp(-abs(11.22-x)*3.7);
  shadow*=1.-.56*smoothstep(8.82,9.42,x)*(1.-smoothstep(1.65,2.35,abs(z-1.46)));
  float floorShade=mix(shadow,skirting,wall);
  // Deepen the returns of the vertical fins, particularly under the art
  // and around the hidden door. The battens still share a single draw.
  float jamb=smoothstep(10.94,11.06,z);
  float recess=1.-jamb*.83*(1.-smoothstep(.22,.96,-N.z));
  recess*=1.-.61*smoothstep(11.07,11.23,x)*(1.-smoothstep(.22,.96,abs(N.x)));
  float beneath=smoothstep(4.9,5.6,x)*(1.-smoothstep(10.33,10.77,x));
  recess*=1.-.81*jamb*beneath*exp(-max(0.,abs(y-3.24)-1.25)*3.75);
  recess*=1.-.86*lobby*step(10.54,z)*(1.-smoothstep(.69,1.7,x))*step(y,6.);
  vec3 lacquer=skyTint*(rim*.009+.007*pow(max(-R.z,0.),4.));
  outgoingLight=outgoingLight*(.8+.11*wall-.46*lobby)+diffuseColor.rgb*amber*(wash+downlight*1.42);
  outgoingLight+=lacquer+amber*(.012*downlight+.016*rim*max(R.y,0.));
  outgoingLight*=floorShade*recess;
 `)
}

// Use the dimensions of each face, with the grain along the board's length.
// The same sheet of veneer can be sampled at different offsets without stretching.
export function grain(box:T.BoxGeometry,offset:number){
 const {width:w,height:h,depth:d}=box.parameters
 const uv=box.attributes.uv
 for(let i=0;i<uv.count;i++){
  const axis=Math.floor(3*i/uv.count)
  const across=axis===0?d:w,up=axis===1?d:h
  const u=uv.getX(i)*across,v=uv.getY(i)*up
  const vertical=up>across||axis!==1&&h>4
  uv.setXY(i,(vertical?v:u)/6.2+offset,(vertical?-u:v)/3.15+offset*.718)
 }
 return box
}

// Batch the individually cut floorboards and wall slats on each side of the pool.
export function joinery(scene:T.Scene,wood:T.MeshPhongMaterial,side:number,floorX:number,wallX:number){
 const parts:T.BufferGeometry[]=[]
 function piece(x:number,y:number,z:number,w:number,h:number,d:number){
  const box=new RoundedBoxGeometry(w,h,d,1,h>4?.012:.004)
  grain(box,parts.length*.618+side*.22)
  parts.push(box.translate(x,y,z))
 }
 const width=4.144/10
 for(let i=0;i<10;i++){
  const x=floorX+side*(i-4.5)*width
  const first=1.34+(i*1.831%3.07)
  let start=-6.227
  for(const end of [start+first,start+first+5.27,4.963]){
   piece(x,.513,(start+end)/2,width-.005,.043,end-start-.005)
   start=end
  }
 }
 for(let j=0;j<(side<0?102:111);j++)piece(wallX,5.47,-8.02+j*.132,.1,10.94,.073)
 scene.add(new T.Mesh(mergeGeometries(parts),wood))
 parts.forEach(g=>g.dispose())
}
