import React from 'react'
import {AbsoluteFill,Img,staticFile} from 'remotion'
import timings from './timing.json'

export const clamp=x=>Math.max(0,Math.min(1,x))
export function ease(x){
 const v=clamp(x)
 return v*v*v*(10+v*(-15+6*v))
}
export function tween(t,keys){
 const i=keys.findLastIndex(k=>k[0]<=t)
 const a=keys[Math.max(i,0)], b=keys[i+1]
 if(!b||i<0)return a.slice(1)
 const u=ease((t-a[0])/(b[0]-a[0]))
 return a.slice(1).map((x,j)=>x+(b[j+1]-x)*u)
}
export function Shot({file,style}) {
 return <Img src={staticFile(file)} style={{position:'absolute',inset:0,width:'100%',display:'block',...style}}/>
}
export function Rig({name,t,camera,cursor,hide=1,children,background='#10161c',touch=false}){
 // Composition space is 1360 by 765, including the screen-space pointer.
 const [cx,cy,zoom]=tween(t,camera)
 const [x,y]=tween(t,cursor)
 const time=timings[name]
 const last=t-time.clicks.findLast(c=>c<=t)
 const phase=clamp((last||0)/.48)
 const click=last>=0&&last<.48
 const fade=1-ease((t-time.seconds+.48)/.48)
 const color=touch?'#fff':'#ebf6ff'
 return <AbsoluteFill style={{background:'#090e14'}}>
  <div style={{position:'absolute',width:1360,height:765,overflow:'hidden',background,opacity:fade,transformOrigin:'0 0',transform:'scale('+1920/1360+')'}}>
   <div style={{position:'absolute',width:1360,height:765,transformOrigin:'0 0',transform:'translate(680px,382.5px) scale('+zoom+') translate('+-cx+'px,'+-cy+'px)'}}>{children}</div>
   <div style={{position:'absolute',left:680+(x-cx)*zoom,top:382.5+(y-cy)*zoom,opacity:hide,transform:'scale('+(click?1-.19*Math.sin(Math.PI*clamp(phase*2.1)):1)+')'}}>
    {click&&<div style={{width:100,height:100,left:-50,top:-50,border:'2px solid '+color,borderRadius:'50%',position:'absolute',opacity:(1-phase)*.92,transform:'scale('+(.15+.88*(1-(1-phase)**2))+')'}}/>}
    {touch?<div style={{position:'absolute',width:38,height:38,left:-19,top:-19,borderRadius:'50%',border:'2px solid #fff',background:'#8897da77',boxShadow:'0 1px 9px #11163850'}}/>:
     <svg width="33" height="39" viewBox="0 0 33 39" style={{position:'absolute',left:-4,top:-3,filter:'drop-shadow(0 2px 3px #000b)'}}><path d="M4 3 L28 20 L17 21 L23 33 L17 36 L11 24 L4 31 Z" strokeLinejoin="round" fill="#fff" stroke="#13151c" strokeWidth="1.9"/></svg>}
   </div>
  </div>
 </AbsoluteFill>
}
