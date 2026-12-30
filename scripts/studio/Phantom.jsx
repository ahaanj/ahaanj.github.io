import React from 'react'
import {Rig,Shot,ease,tween} from './rig'

const camera=[
 [0,680,382.5,1],[.48,680,382.5,1],[2.28,400,470,2.18],[2.55,400,470,2.18],
 [3.62,475,399,1.51],[4.2,475,399,1.51],[5.65,1058,234,2.26],
 [6.42,1058,234,2.26],[7.31,1058,407,2.26],[8.26,1058,318,2.27],[9.05,1058,318,2.27],
 [10.2,460,559,1.91],[10.85,460,559,1.91],[12.45,493,446,1.21],[14.46,490,461,1.28],
 [15.73,1064,392,2.32],[16.87,1064,392,2.32],[17.8,1048,536,2.21],
 [19.37,1048,565,2.21],[19.87,1048,565,2.21],[20.7,680,382.5,1],[21.4,680,382.5,1],
 [22.75,680,245,1.58],[24.98,680,389,1.55]
]
const cursor=[[0,821,612],[.82,548,344],[2.29,376,479],[2.8,376,479],[4.34,654,410],[5.16,1063,142],[6.19,1146,324],[6.5,1146,324],[7.67,1288,453],[8.7,1215,347],[9,1215,347],[10.11,375,725],
 ...Array.from({length:7},(_,i)=>[10.37+i*.69,405+i*29.85,725]),[14.85,584,725],[15.97,1108,458],[17,1108,458],[18.6,1228,471],[19.38,1146,610],[19.97,1146,610],[21,825,374]]

function MapFilm({t}){
 const pic=(name,style)=><Shot file={name+'.jpg'} style={style}/>
 if(t<3.25) {
  const a=ease((t-2.51)/.72)
  return <>{pic('overview',{transformOrigin:'376px 479px',transform:'scale('+(1+a*1.2)+')'})}
   {a>0&&pic('project',{opacity:a,transform:'scale('+(.8+a*.2)+')'})}</>
 }
 if(t<7.85)return pic(t<6.3?'project':t<6.88?'matching':'ranking')
 if(t<14.85) {
  const f=Math.max(0,(t-10.4)/.69+1),y=Math.min(2023,2016+Math.floor(f))
  const a=ease((f%1)*3.4)
  return <>{y>2016&&a<1&&pic('y'+(y-1))}{pic('y'+y,{opacity:y===2016?1:a})}</>
 }
 if(t<17)return pic('y2023')
 if(t>=18.96)return pic(t>=19.79?'saved':'report')
 const [scroll]=tween(t,[[17,0],[17.98,410],[18.94,735]])
 return <>
  {pic('y2023')}
  <div style={{position:'absolute',overflow:'hidden',left:947,top:211,width:398,height:539}}>
   {[['y2023',0,410],['middle',410,325],['report',735,539]].map(([id,y,h])=>
    <div key={id} style={{position:'absolute',top:y-scroll,left:0,width:398,height:h+1,overflow:'hidden'}}>
     {pic(id,{top:-211,left:-947,width:1360})}
    </div>)}
  </div>
 </>
}
export default function Phantom({t}){
 const a=ease((t-20.17)/.74)
 return <Rig name="phantom" {...{camera,cursor,t}} hide={1-ease((t-19.75)/.47)}>
  {a<1&&<MapFilm t={t}/>}
  {a>0&&<div style={{position:'absolute',inset:0,opacity:a,background:'radial-gradient(ellipse at top,#30434b,#090f13)'}}>
   {[1,0].map(i=><Shot key={i} file={'page'+i+'.png'} style={{width:506,left:427+i*18,top:25+190*(1-a),boxShadow:'0 12px 49px #0008', transform:'rotate('+(i?5.5:0)+'deg)'}}/>)}
  </div>}
 </Rig>
}
