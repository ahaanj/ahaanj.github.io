// Offline asset preparation. See public/demos/garage/credits.txt for source and changes.
import {coachwork,polish,wheels,sealWindows} from './lp640.mjs'
import * as T from 'three'
import {axles} from '../../app/demos/car-fit.ts'
import {cutFascias,fairBody,tyre} from './coachwork.mjs'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {MeshoptSimplifier} from 'three/examples/jsm/libs/meshopt_simplifier.module.js'
import assert from 'node:assert/strict'
const bytes=readFileSync(process.argv[2]),end=20+bytes.readUInt32LE(12)
const file=JSON.parse(bytes.subarray(20,end))
assert(file.asset.extras.source.endsWith('ed038ccfb8044acdaa781aac7e5ce7ef'))
function read(n){
 const a=file.accessors[n],v=file.bufferViews[a.bufferView],Type=a.componentType===5125?Uint32Array:Float32Array
 return new Type(bytes.buffer,bytes.byteOffset+end+8+(v.byteOffset||0)+(a.byteOffset||0),a.count*(a.type==='SCALAR'?1:3))
}
const pieces=[]
function walk(index,parent){
 const node=file.nodes[index],matrix=parent.clone()
 if(node.matrix)matrix.multiply(new T.Matrix4().fromArray(node.matrix))
 if(node.mesh!=null){
  const p=file.meshes[node.mesh].primitives[0],g=new T.BufferGeometry()
  assert.equal(p.mode,4)
  g.setAttribute('position',new T.BufferAttribute(read(p.attributes.POSITION).slice(),3))
  g.setAttribute('normal',new T.BufferAttribute(read(p.attributes.NORMAL).slice(),3))
  g.setIndex(new T.BufferAttribute(read(p.indices),1))
  g.applyMatrix4(matrix)
  if(matrix.determinant()<0){
   for(let i=0,a=g.index.array;i<a.length;i+=3){const x=a[i];a[i]=a[i+1];a[i+1]=x}
  }
  pieces[node.mesh]=g
 }
 for(const c of node.children||[])walk(c,matrix)
}
walk(2,new T.Matrix4())
function components(g){
 const n=g.attributes.position.count,roots=new Int32Array(n).map((_,i)=>i),idx=g.index.array
 function root(i){while(roots[i]!==i)i=roots[i]=roots[roots[i]];return i}
 const groups=new Map()
 for(let i=0;i<idx.length;i+=3){
  const a=root(idx[i]);roots[root(idx[i+1])]=a;roots[root(idx[i+2])]=a
 }
 for(let i=0;i<n;i++){
  const id=root(i)
  if(!groups.has(id))groups.set(id,{box:new T.Box3(),verts:[],id})
  const group=groups.get(id)
  group.box.expandByPoint(new T.Vector3().fromBufferAttribute(g.attributes.position,i))
  group.verts.push(i)
 }
 for(let i=0;i<n;i++)root(i)
 return {groups:[...groups.values()].sort((a,b)=>b.verts.length-a.verts.length),roots}
}
// Weld across UV splits, discard duplicate faces and the collapsed detail at the origin.
function weld(list){
 const pos=[],norm=[],ids=[],lookup=new Map(),faces=new Set()
 for(const i of list){
  const g=pieces[i],p=g.attributes.position.array,n=g.attributes.normal.array
  const replace=new Uint32Array(p.length/3)
  for(let j=0;j<p.length;j+=3){
   const k=[p[j],p[j+1],p[j+2]].map(x=>Math.round(x*40000)).join()
   let h=lookup.get(k)
   if(h===undefined){
    h=pos.length/3;lookup.set(k,h)
    pos.push(p[j],p[j+1],p[j+2]);norm.push(n[j],n[j+1],n[j+2])
   }
   replace[j/3]=h
  }
  for(let j=0,a=g.index.array;j<a.length;j+=3){
   const x=replace[a[j]],y=replace[a[j+1]],z=replace[a[j+2]]
   if(x===y||y===z||x===z)continue
   const k=(x<y&&x<z?[x,y,z]:y<z?[y,z,x]:[z,x,y]).join()
   if(faces.has(k))continue
   faces.add(k);ids.push(x,y,z)
  }
 }
 const geo=new T.BufferGeometry().setIndex(ids)
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('normal',new T.Float32BufferAttribute(norm,3))
 return geo
}
const shell=weld([61,62]),joints=components(shell)
// The body spans two primitives. Recover the connected door skins from the welded shell.
function split(g,parts,pick){
 const ids=[]
 for(let i=0,a=g.index.array;i<a.length;i+=3){
  if(parts.has(pick.roots[a[i]]))ids.push(a[i],a[i+1],a[i+2])
 }
 return new T.BufferGeometry().setIndex(ids).setAttribute('position',g.attributes.position).setAttribute('normal',g.attributes.normal)
}
const trim=weld([63]),borders=components(trim)
const sections=[]
function add(name,g,count=Infinity,low=Infinity){
 sections.push({name,g:Array.isArray(g)?weld(g):g,count,low})
}
function panels(g,set,match,name,count,low){
 for(const side of [1,-1,0]){
  const selected=set.groups.filter(({box})=>match(box)===side).map(group=>group.id)
  assert(selected.length)
  add((side>0?'L_':side<0?'R_':'')+name,split(g,new Set(selected),set),count,low)
 }
}
// The original plate recess and exhaust housing are separate from the wings.
panels(shell,joints,b=>{
 if(b.min.z<-5.7&&b.max.y<1.8)return null
 return b.min.y<.8&&b.max.y>2.65&&b.max.z<3?Math.sign(b.max.x):0
},'paint',64100,13700)
// The small caps below the projectors share the source material of the
// window gaskets. Keep their curved surface but give them the body finish.
panels(trim,borders,b=>b.min.z>4?null:b.max.z>2&&b.min.z<0?Math.sign(b.max.x):0,'rubber',2200,560)
for(const section of sections)section.g=polish(section.name==='paint'?cutFascias(section.g):section.g)
const caps=new Set(borders.groups.filter(({box})=>box.min.z>4).map(part=>part.id))
add('paint',polish(split(trim,caps,borders)),1800,400)
add('glass',[3,35,41],6800,1100)
for(const i of [35,41])sealWindows(weld([i]),'black',add)
add('vanes',[4,10,11,12],1800,310)
add('badge',[6,9],2480,540)
add('shield',[5],380,160)

add('lens',[64],1600,390)
for(const [side,o,t] of [['L_',0,0],['R_',12,4]]){
 add(side+'glass',[t?1:0],1600,440)
 sealWindows(weld([t?1:0]),side+'black',add)
 add(side+'mirror',[t?23:2],2400,540)
 add('black',[16+o,22+o],630,230)
 add('indicator',[17+o],80,40)
 add('projector',[18+o,20+o],200,90)
 add('chrome',[19+o,21+o],840,240)
 add('tail',[t?36:24],1650,430)
}
for(const {name,g} of sections)fairBody(name,g)
coachwork(add)
wheels(add)
for(const i of [45,49,53,57]){
 add('tyre',tyre(polish(weld([i])),axles[i<53?0:1]),4800,1350)
}
await MeshoptSimplifier.ready
// Export portable binary glTF. Static sections of like finish share a draw call.
// The root scale restores source units after quantization. No decoder download is needed.
function exportCar(fine){
 const batches=new Map()
 for(const {name,g,count,low} of sections){
  const p=g.attributes.position.array,n=g.attributes.normal.array
  const door=name.includes('_paint')
  const limit=door?(fine?5900:1840):fine?count:low
  let indices=new Uint32Array(g.index.array)
  if(limit*3<indices.length){
   const [reduced]=MeshoptSimplifier.simplify(indices,p,3,limit*3,.025,['RegularizeLight'])
   indices=reduced
  }
  if(!batches.has(name))batches.set(name,{pos:[],normal:[],faces:[]})
  const {pos,normal,faces}=batches.get(name),remap=new Map()
  for(const i of indices){
   if(!remap.has(i)){
    remap.set(i,pos.length/4)
    for(let j=0;j<3;j++){
     pos.push(Math.round(5000*p[i*3+j]))
     normal.push(Math.round(T.MathUtils.clamp(n[i*3+j],-1,1)*32767))
    }
    pos.push(0);normal.push(0)
   }
   faces.push(remap.get(i))
  }
 }
 const doc={asset:{version:'2.0',extras:{...file.asset.extras,changes:'Cleaned, simplified, split for animation, original textures omitted. Jacob Tower adaptation.'}},
  extensionsUsed:['KHR_mesh_quantization'],extensionsRequired:['KHR_mesh_quantization'],
  scenes:[{nodes:[0]}],scene:0,nodes:[{name:'Murcielago',children:[],scale:[.0002,.0002,.0002]}],
  accessors:[],bufferViews:[],meshes:[],buffers:[]}
 const buffers=[]
 let bytes=0,total=0
 function attribute(data,componentType,count,stride=0,metadata={}){
  const view={buffer:0,byteOffset:bytes,byteLength:data.byteLength}
  if(stride)view.byteStride=stride
  doc.bufferViews.push(view)
  buffers.push(Buffer.from(data.buffer));bytes+=data.byteLength
  if(bytes%4){buffers.push(Buffer.alloc(2));bytes+=2}
  return doc.accessors.push({bufferView:doc.bufferViews.length-1,componentType,count,type:stride?'VEC3':'SCALAR',...metadata})-1
 }
 for(const [name,{pos,normal,faces}] of batches){
  const size=pos.length/4
  assert(size<65536&&size>0,name+' '+size)
  const box=new T.Box3().setFromBufferAttribute(new T.BufferAttribute(new Int16Array(pos),4))
  const POSITION=attribute(new Int16Array(pos),5122,size,8,{min:box.min.toArray(),max:box.max.toArray()})
  const NORMAL=attribute(new Int16Array(normal),5122,size,8,{normalized:true})
  const indices=attribute(new Uint16Array(faces),5123,faces.length)
  doc.nodes[0].children.push(doc.nodes.length)
  doc.nodes.push({name,mesh:doc.meshes.length})
  doc.meshes.push({primitives:[{attributes:{POSITION,NORMAL},indices}]})
  total+=faces.length/3
 }
 doc.buffers.push({byteLength:bytes})
 const json=Buffer.from(JSON.stringify(doc)),padded=Math.ceil(json.length/4)*4
 const head=Buffer.alloc(20+padded+8,32)
 head.write('glTF');head.writeUInt32LE(2,4);head.writeUInt32LE(head.length+bytes,8)
 head.writeUInt32LE(padded,12);head.write('JSON',16);json.copy(head,20)
 head.writeUInt32LE(bytes,20+padded);head.write('BIN\0',24+padded)
 const out=Buffer.concat([head,...buffers]),dest='public/demos/garage/'
 mkdirSync(dest,{recursive:true})
 console.log(fine?'detail':'walk',total,'triangles',out.length,'bytes')
 writeFileSync(dest+(fine?'detail':'walk')+'.glb',out)
}
exportCar(false)
exportCar(true)
