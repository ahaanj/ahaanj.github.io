import * as T from 'three'
import {glow,paint} from './art'
import {grain} from './walnut'
import {alloy,assemble,fitting,honedStone,trim} from './finishes'

import {carBay} from './floorplan'
import {liftCabin} from './lift-cabin'

export function entrance(lobby:T.Group,wood:T.MeshPhongMaterial,stone:T.Texture,papers:T.Texture[]){
 const cabin=liftCabin(lobby,'penthouse')
 const wall=new T.Group()
 wall.rotation.y=Math.PI;wall.position.z=cabin.wall;lobby.add(wall)
 const shell=new T.Group();wall.add(shell)
 const bronze=alloy('#99663b',54),brass=alloy('#d3a565',81),ebony=alloy('#221e1e',32)
 const onyx=honedStone(stone,'#665f58'),black=new T.MeshPhongMaterial({color:'#141316'})
 const cream=new T.MeshBasicMaterial({color:'#ffe2aa'})
 const haze=glow()
 function block(m:T.Material,x:number,y:number,z:number,w:number,h:number,d:number,r=.012){
  const b=trim(shell,m,x,y,z,w,h,d,r)
  if(m===wood)grain(b.geometry,.14*x+.22*y)
  return b
 }
 function plane(m:T.Material,x:number,y:number,z:number,w:number,h:number){
  return fitting(wall,m,new T.PlaneGeometry(w,h),x,y,z)
 }
 function wash(x:number,y:number,z:number,w:number,h:number,intensity:number,shadow=false){
  const m=new T.MeshBasicMaterial({map:haze,color:shadow?'#060405':'#ffb463',
   transparent:true,opacity:intensity,depthWrite:false,blending:shadow?T.NormalBlending:T.AdditiveBlending})
  return plane(m,x,y,z,w,h)
 }
 // Wall coordinates face back into the penthouse, so the west bay is positive X.
 const start=-carBay.x-carBay.width/2,end=start+carBay.width
 block(black,(-14.5-2.34)*.5,5.4,-.23,14.5-2.34,11,.46)
 block(black,(start+2.34)*.5,5.4,-.23,start-2.34,11,.46)
 block(black,0,8.46,-.23,4.69,4.91,.46)
 block(black,-carBay.x,(10.9+carBay.height)/2,-.23,carBay.width,10.9-carBay.height,.46)
 block(black,end+.56,5.4,-.23,1.12,11,.46)
 // Fluted walnut bays and a bookmatched stone portal with dark, stepped reveals.
 block(onyx,0,8.32,.29,6.46,4.04,.69,.045)
 block(ebony,0,6.109,.118,4.73,.164,.279)
 for(const [index,s] of [-1,1].entries()){
  for(let i=0;i<(s>0?84:49);i++){
   const x=4.03+i*.155,bottom=s>0&&x>=start-.05&&x<=end+.05?carBay.height+.02:0
   block(wood,s*x,(bottom+10.62)/2,.129,.107,10.62-bottom,.226,.013)
  }
  if(s<0){
  block(wood,s*11.28,5.37,2.71,.33,10.8,5.53)
  for(let i=0;i<5;i++)block(bronze,s*11.1,5.64,.05+i*1.22,.023,9.13,.034)
  block(ebony,s*11.06,.456,2.66,.153,.912,5.38)
  block(brass,s*10.97,.94,2.66,.025,.034,5.37)
  block(ebony,s*7.68,.395,.29,6.81,.79,.148)
  block(bronze,s*7.68,.81,.31,6.81,.049,.18)
  }
  block(onyx,s*2.881,3.16,.295,.705,6.32,.68,.026)
  // Closely spaced bronze reeds within the door recess catch the clock light.
  const panel=new T.Group()
  panel.scale.setScalar(.5);cabin.leaves[index].add(panel)
  const walnut=trim(panel,wood,s*1.17,3.03,.122,2.327,6.06,.228)
  grain(walnut.geometry,s*.17)
  for(let j=0;j<18;j++)trim(panel,ebony,s*(.11+j*.129),3.03,.262,.081,6.06,.063,.014)
  trim(panel,brass,s*.041,3.03,.285,.029,6.06,.022)
  trim(panel,ebony,s*1.17,.125,.284,2.328,.25,.19)
  trim(panel,bronze,s*1.17,.25,.367,2.33,.03,.032)
  assemble(panel)
  block(ebony,s*2.449,3.04,.108,.22,6.08,.22)
  block(ebony,s*2.443,3.146,.425,.18,6.29,.441)
  block(brass,s*2.52,3.18,.667,.042,6.36,.085)
  block(cream,s*2.337,3.07,.349,.028,6.14,.034)
  wash(s*2.33,3.16,.4,1.1,10.15,.35)
  for(let i=0;i<4;i++){
   const h=9.87-.65*i,x=s*(3.22+i*.183),z=.54-i*.086
   block(ebony,x,h*.5,z-.155,.182,h,.43)
   block(i===0?brass:bronze,x,h*.5,z+.072,.101,h,.049,.018)
   block(brass,x,h+.018,z,.155,.035,.188)
  }
  // Overlapping sources of indirect light leave the wood grain visible.
  for(const x of [s*4.57,s>0?16.49:-10.894]){
   block(ebony,x,4.28,.3,.56,6.15,.131,.04)
   block(bronze,x,4.28,.41,.18,5.55,.13,.04)
   const bar=(y:number,r:number,h:number,m:T.Material)=>fitting(shell,m,new T.CylinderGeometry(r,r,h,24),x,y,.556)
   bar(4.28,.068,3.53,cream)
   for(const end of [-1,1]){
    bar(4.28+end*1.923,.092,.338,bronze)
    bar(4.28+end*1.789,.098,.035,brass)
    bar(4.28+end*2.104,.071,.071,brass)
   }
   wash(x,4.27,.68,.94,6.19,.49)
   wash(x,4.27,.261,3.23,9.02,.225)
   wash(x,4.27,.26,1.41,6.05,.26)
  }
 }
 for(let i=0;i<3;i++)block(i===2?bronze:wood,2.91,10.599-i*.131,.473-i*.119,28.14,.131,1.23)
 block(cream,2.91,10.315,.378,27.76,.04,.13)
 block(ebony,0,6.245,.398,5.1,.197,.506)
 block(brass,0,6.339,.664,5.077,.04,.071)
 block(cream,0,6.145,.425,4.68,.024,.034)
 wash(0,6.02,.481,7.38,2.31,.49)
 const shadow=wash(0,2.86,.362,4.42,9.83,.95,true)
 // Fine gold lettering sits directly on the stone, picked out by a downlight.
 const plaque=paint(1536,336,c=>{
  c.textAlign='center';c.font='110px Georgia,serif'
  c.shadowColor='#000';c.shadowBlur=9;c.shadowOffsetY=6
  const gold=c.createLinearGradient(0,80,0,215)
  gold.addColorStop(0,'#b48041');gold.addColorStop(.44,'#ffedc5');gold.addColorStop(.95,'#ba8c50')
  c.fillStyle=gold;c.fillText('J A C O B   T O W E R',768,193)
  c.fillRect(550,247,188,2);c.fillRect(798,247,188,2)
  c.translate(768,248);c.rotate(Math.PI/4);c.fillRect(-8,-8,16,16)
 })
 const title=new T.MeshBasicMaterial({map:plaque,transparent:true,depthWrite:false})
 plane(title,0,7.72,.651,5.78,1.27)
 wash(0,7.89,.642,7.9,4.61,.19)
 const clockShade=wash(0,.007,1.29,5.06,3.79,.95,true)
 clockShade.rotation.x=-Math.PI/2
 function frame(x:number,width:number,print:T.Texture){
  const y=3.37
  block(ebony,x,y,.428,width+.32,2.52,.276,.03)
  block(brass,x,y,.571,width+.281,2.483,.05)
  block(black,x,y,.602,width+.204,2.405,.063)
  plane(new T.MeshBasicMaterial({map:print,color:'#e9dfce'}),x,y,.638,width,2.18)
  wash(x,y-.41,.259,width*1.92,5.4,.95,true)
 }
 {
  const x=-7.83
  papers.forEach((paper,i)=>frame(x+(i-1)*1.895,1.51,paper))
  for(let i=-1;i<=1;i++){
   const cx=x+i*1.895
   for(const offset of [-.42,.42]){
    block(ebony,cx+offset,4.899,.296,.099,.228,.154)
    block(bronze,cx+offset,4.97,.558,.046,.066,.59)
   }
   block(ebony,cx,4.971,.85,1.377,.119,.216,.037)
   block(brass,cx,5.021,.928,1.397,.024,.094)
   block(cream,cx,4.904,.856,1.26,.015,.127)
   wash(cx,4.79,.98,2.64,1.68,.24)
   wash(cx,4.66,.276,3.36,2.86,.47)
  }
 }
 assemble(shell)
 cabin.show(false)
 return {brass,bronze,ebony,clockShade,doors(amount:number,active:boolean){
  cabin.show(active);cabin.open(amount)
  ;(shadow.material as T.MeshBasicMaterial).opacity=.95*(1-T.MathUtils.smoothstep(amount,0,.16))
 }}
}
