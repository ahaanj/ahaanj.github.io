import React from 'react'
import {Rig,ease} from './rig'
import {UniMate} from '../../app/demos/play/UniMate'
import {Flight} from '../../app/demos/play/Flight'
import '../../app/demos/play/uni.css'
import '../../app/demos/play/flight.css'
import timing from './timing.json'

const phoneCam=[
 [0,680,382.5,1],[.38,680,382.5,1],[1.69,1018,491,2.12],[2.2,1018,491,2.12],
 [3.46,680,382.5,1],[5.8,680,382.5,1],[7.07,1018,475,2.23],[9.15,1018,441,2.32],
 [10.8,1018,436,1.92],[11.32,1018,478,2.1],[12.35,1018,319,1.94],
 [13.3,1018,319,1.94],[14.18,1018,471,2.12],[15.39,1018,375,2.03],
 [16.82,1018,445,2.39],[17.76,1018,385,1.84],[19.15,1018,429,2],
 [20.62,1018,484,2.37],[21.84,1018,484,2.37],[22.82,1018,287,1.76],
 [24.6,1018,449,1.69],[25.75,1018,450,1.69],[27.7,680,382.5,1]
]
const taps=timing.unimate.clicks.map((time,i)=>[time,1018,[541,569,569,513,536,591,635][i]])
export function PhoneFilm({t}){
 const step=t<1.8||t>=24.65?'idle':t<9.55?'note':t<16.93?'plan':t<21.72?'focus':'today'
 const opacity=Math.max(0,...taps.map(([at])=>ease((t-at+.39)/.3)-ease((t-at-.07)/.35)))
 const model={step,progress:(t-1.8)/5.28,short:t>=11.39&&t<14.24,elapsed:Math.max(0,Math.floor(Math.min(t,19.36)-16.93)),paused:t>=19.36,completed:step==='today'}
 const story=1-ease((t-.35)/.39)+ease((t-2.98)/.5)-ease((t-5.76)/.4)+ease((t-27.04)/.49)
 return <Rig name="unimate" t={t} camera={phoneCam} cursor={taps.flatMap(([time,x,y])=>[[time-.46,x,y],[time+.46,x,y]])} touch hide={opacity} background="#c1c4ee">
  <style>{'.u-story{opacity:'+story+'}.lab-uni{height:765px;width:1640px;margin-left:-140px}.lab-uni button{transition:none}'}</style>
  <UniMate model={model}/>
 </Rig>
}
const flightCam=[
 [0,680,382.5,1],[.39,680,382.5,1],[1.73,346,572,2.15],[1.97,346,572,2.15],
 [3.46,366,375,1.96],[4.96,373,295,1.88],[6.27,386,296,1.85],[7.3,501,389,1.42],
 [8.36,501,389,1.42],[9.37,438,337,1.68],[10.44,506,431,1.48],[11.94,928,414,1.59],
 [12.38,928,414,1.59],[13.53,390,313,1.81],[14.34,501,405,1.43],
 [15.75,501,405,1.43],[16.71,680,382.5,1],[17.72,680,382.5,1],[18.75,684,515,1.47],
 [20.25,684,515,1.47],[21.15,532,378,1.35],[23.7,680,382.5,1]
]
const flightPath=[[0,775,501],[1.73,171,645],[2,171,645],[4.42,305,389],[5,305,389],[6.27,249,276],[6.61,249,276],[7.95,432,441],[9.41,338,276],[9.68,338,276],[10.74,734,465],[12.24,1105,577],[13.51,156,276],[13.94,156,276],[15.31,728,531],[16.69,171,645],[16.95,171,645],[18.37,1146,645],[19.76,732,645],[20.34,521,645],[20.86,521,645],[22.58,335,403]]
export function FlightFilm({t}){
 const index=t<16.77?Math.max(0,Math.floor((t-1.8)*4)):t<20.36?59:12
 const model={index,running:t>=1.8&&t<16.77,metric:t>=6.33&&t<13.56?5:6,log:t>=9.48&&t<13.56}
 return <Rig name="flight" t={t} camera={flightCam} cursor={flightPath} hide={1-ease((t-22.3)/1.05)}>
  <style>{'.lab-flight{height:765px}.lab-flight input{margin:0}.lab-flight svg{display:block}'}</style>
  <Flight model={model}/>
 </Rig>
}
