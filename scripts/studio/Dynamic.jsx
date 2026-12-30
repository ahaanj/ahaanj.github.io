import React from 'react'
import {Rig,Shot,ease} from './rig'
import {Wallpaper} from '../../app/demos/play/Wallpaper'
const text='Hey, I’m Ahaan. I built Dynamic Bar so I can keep my notes just below the camera. Now I can look at you while I talk, even when I’m reading a script. And my timer is still running in the background.'
// Camera and pointer tracks are in the native 432 DIP overlay's coordinates.
const map=keys=>keys.map(([t,x,y,...values])=>[t,x+464,y+68,...values])
const camera=map([
 [0,216,101,2.36],[1.05,216,87,2.97],[1.29,216,87,2.97],[2.04,216,190,1.68],
 [3.18,190,218,2.78],[3.55,190,218,2.78],[4.57,295,223,2.73],[5.91,218,186,2.55],
 [7.57,216,134,2.02],[8.45,212,245,1.98],[9.65,195,296,2.61],
 [11.58,207,291,2.46],[12.27,173,181,2.82],[12.98,173,181,2.82],
 [13.62,318,104,2.52],[14.78,216,185,1.94],[15.7,213,214,2.36],
 [16.55,273,315,2.27],[17.51,216,218,2.67],[20.69,216,215,2.77],
 [22.29,237,170,1.81],[22.55,237,170,1.81],[23.42,216,83,2.91],[24,216,83,2.91]
])
const cursor=map([
 [0,373,158],[1.14,227,18],[1.41,227,18],[2.02,212,143],[3.17,133,247],[3.49,133,247],
 [4.57,361,245],[4.87,361,245],[5.8,273,202],[6.37,270,204],[7.58,214,76],[7.9,214,76],
 [8.65,134,352],[9.19,54,315],[9.77,298,312],[10.35,215,311],[10.99,54,388],[11.56,215,391],[11.77,215,391],
 [12.32,153,247],[12.88,153,247],[13.59,374,76],[13.8,374,76],[14.73,113,159],[15.49,133,166],
 [16.48,351,393],[16.79,351,393],[17.83,378,301],[20.65,383,301],[22.35,400,26],[22.65,400,26],[23.64,280,103]
])
function panel(t){
 if(t<3.25)return 'timer'
 if(t<4.65)return 'preset'
 if(t<7.67)return ['tick2500','tick2459','tick2458','tick2457'][Math.floor(t-4.65)]
 if(t<11.62)return 'calc'+[8.7,9.23,9.82,10.39,11.05].filter(u=>t>=u).length
 if(t<13.64)return 'result'
 return t<15.03?'blank':t<16.55?'editor':'reader'
}
export default function Dynamic({t}){
 const open=ease((t-1.19)/.46)-ease((t-22.44)/.41)
 const pill=t<2?'compact':['pill2442','pill2441','pill2440','pill2439'][Math.max(0,Math.floor(t-22.65))]
 const h=t<7.67?382:425
 return <Rig name="dynamic" {...{camera,cursor,t}}>
  <Wallpaper/>
  <div style={{position:'absolute',left:464,top:68,width:432,height:h}}>
   <div style={{position:'absolute',left:(1-open)*147,width:138+294*open,height:34+(h-34)*open,background:'#101213',borderRadius:20,boxShadow:'0 16px 38px #07112955,0 2px 10px #010c1d44',overflow:'hidden'}}>
    {open<1&&<Shot file={pill+'.png'} style={{width:138,left:147*open,opacity:1-open}}/>}
    {open>0&&<div style={{position:'absolute',width:432,left:-147*(1-open),top:0,opacity:open}}>
     <Shot file={panel(t)+'.png'}/>
     {t>=16.55&&<div style={{position:'absolute',left:37,top:124,width:355,height:168,overflow:'hidden',font:'28px / 1.33 Segoe UI',color:'#f4f5f2'}}>
      <div style={{transform:'translateY('+(4-36*Math.max(0,t-16.66))+'px)'}}>{text}</div>
     </div>}
    </div>}
   </div>
  </div>
 </Rig>
}
