import React,{useEffect,useState} from 'react'
import {columns,sample,parseLog} from './telemetry.mjs'

function SensorBoard(){
 // Diagram of the logging chain, not a PCB layout.
 return <svg viewBox="0 0 306 217" role="img" aria-label="Diagram of the two sensors and SD logger">
  <g fill="none" stroke="#668487" strokeWidth="1.25">
   {Array.from({length:8},(_,i)=><path key={i} d={'M'+(62+7*i)+' 78v'+(22+5*i)+'l24 24v32 M'+(254-7*i)+' 78v'+(22+5*i)+'l-24 24v32'}/>)}
  </g>
  {[29,180].map((u,i)=><g transform={'translate('+u+' 11)'} key={u}>
   <rect width="96" height="70" rx="6" stroke="#6e939d" fill="#20404a"/>
   {Array.from({length:10},(_,j)=><g key={j}><circle cx={8+j*8.9} cy="62" r="2.5" fill="#111a22" stroke="#ffc97e"/>
    <rect x={6+j*8.9} y="7" width="5" height="3" fill="#a6c2c5"/></g>)}
   <rect x={i?30:28} y={i?21:14} width={i?36:40} height={i?27:40} rx="2" fill={i?'#a5b7bd':'#0f181e'} stroke="#adc6c7"/>
   <circle cx={i?49:35} cy={i?34:21} r={i?3:1.5} fill={i?'#263e44':'#c6d5d6'}/>
   {[16,80].map(x=><g key={x}>{[16,25,34,43].map(y=><rect x={x-4} y={y} key={y} width="8" height="4" rx="1" fill="#aba08f" stroke="#ebddc4" strokeWidth=".6"/>)}</g>)}
  </g>)}
  <path d="M65 146H241V207H65Z" fill="#162933" stroke="#87949a"/>
  {Array.from({length:17},(_,i)=><rect x={74+i*9.55} y="151" width="5" height="5" fill="#cc9c5f" key={i}/>)}
  <path d="M123 164h61v48h-61Z" fill="#718083" stroke="#d7d7cd"/>
  <path d="M130 217v-32l10-10h36v42" fill="#0d171f" stroke="#cfbc99"/>
  <g fontSize="12" fontFamily="Consolas,monospace" fill="#ead8b6"><text x="5" y="106">BNO055</text><text x="255" y="106">BMP390</text><text x="146" y="201">SD</text></g>
 </svg>
}

function Plot({rows,index,metric}){
 const data=rows.map(r=>r[metric])
 const min=Math.min(...data),max=Math.max(...data)
 const x=i=>54+721*(rows[i][0]-rows[0][0])/(rows.at(-1)[0]-rows[0][0])
 const y=i=>250-218*(data[i]-min)/(max-min||1)
 const points=rows.map((_,i)=>x(i).toFixed(2)+','+y(i).toFixed(2))
 const ticks=Array.from({length:5},(_,i)=>i/4)
 return <svg viewBox="0 0 802 286" role="img" aria-label={metric===6?'Altitude chart':'Pressure chart'}>
  <defs><linearGradient id="area" x1="0" x2="0" y1="0" y2="1"><stop stopColor="#ffaf68" stopOpacity=".24"/><stop offset="1" stopColor="#ffaf68" stopOpacity="0"/></linearGradient></defs>
  {ticks.map(z=><g key={z} stroke="#2b3840" fill="#94a0aa" fontFamily="Consolas,monospace" fontSize="13">
   <path d={'M54 '+(250-218*z)+'h721M'+(54+721*z)+' 32V250'}/>
   <text x="42" y={254-218*z} textAnchor="end" stroke="none">{Math.round((min+(max-min)*z)/(metric===5?100:1))}</text>
   <text x={54+721*z} y="275" textAnchor="middle" stroke="none">{Math.round((rows.at(-1)[0]-rows[0][0])*z/1000)}s</text>
  </g>)}
  <polyline points={points.join(' ')} fill="none" stroke="#737c80" strokeDasharray="4 5" strokeWidth="1.8"/>
  <polygon points={['54,250',...points.slice(0,index+1),x(index)+',250'].join(' ')} fill="url(#area)"/>
  <polyline points={points.slice(0,index+1).join(' ')} fill="none" stroke="#ffaf68" strokeWidth="3.2" strokeLinejoin="round"/>
  <path d={'M'+x(index)+' 18V250'} stroke="#ffb278" opacity=".8" strokeDasharray="3 4"/>
  <circle cx={x(index)} cy={y(index)} r="15" fill="#ffae682b"/>
  <circle cx={x(index)} cy={y(index)} r="5" fill="#ffb472" stroke="#fff2ce" strokeWidth="2"/>
 </svg>
}
const init={index:0,metric:6,running:false,log:false}
export function Flight({model=null}){
 const [rows,setRows]=useState(sample)
 const [controls,set]=useState(init)
 const [error,warn]=useState('')
 const {index,metric,running,log}=model||controls
 const patch=fields=>set(prev=>({...prev,...fields}))
 const row=rows[index]
 const update=(data)=>{setRows(data);set(init);warn('')}
 const choose=async e=>{
  const file=e.target.files?.[0]
  if(!file)return
  e.target.value=''
  try{
   if(file.size>300000)throw Error('Choose a log smaller than 300 KB.')
   const data=parseLog(await file.text())
   if(data.length>4096)throw Error('Choose up to 4096 readings at once.')
   update(data)
  }catch(e){warn(e.message)}
 }
 useEffect(()=>{
  if(!running||model)return
  let current=controls.index
  const at=performance.now(),origin=rows[current][0]
  const interval=setInterval(()=>{
   const time=origin+4*(performance.now()-at)
   while(current+1<rows.length&&rows[current+1][0]<=time)current++
   patch({index:current,running:current<rows.length-1})
  },60)
  return ()=>clearInterval(interval)
 },[running,rows,model])
 const t=(row[0]-rows[0][0])/1000
 const end=rows.length-1
 const start=Math.max(0,Math.min(index-4,end-8))
 return <div className="lab-flight">
  <div className="flight-board">
   <div className="f-top"><div><div className="f-eyebrow"><i/> Rocket flight computer</div>
    <div className="f-title">Telemetry replay</div></div>
    <div className="f-source">{rows===sample?'Simulation  ·  1 Hz':'Local sensor log'}</div>
   </div>
   <div className="f-panel">
    <div className="f-readings">
     {[[row[6],'m','Altitude'],[row[5]/100,'hPa','Pressure'],[row[4],'°C','Temperature']].map(([v,u,n])=>
      <div key={n}><span>{n}</span><div>{v.toFixed(1)} <small>{u}</small></div></div>)}
    </div>
    <div className="f-body">
     <div className="f-left">
      <div className="f-nav">
       <button aria-pressed={!log&&metric===6} onClick={()=>patch({metric:6,log:false})}>Altitude</button>
       <button aria-pressed={!log&&metric===5} onClick={()=>patch({metric:5,log:false})}>Pressure</button>
       <button aria-pressed={log} onClick={()=>patch({log:true})}>SD log</button>
       <span>{log?'sensors_log.txt':metric===6?'m':'hPa'}</span>
      </div>
      {log?<div className="f-log"><table><thead><tr>{columns.map(k=><th key={k}>{k}</th>)}</tr></thead>
       <tbody>{rows.slice(start,start+9).map((r,i)=><tr key={r[0]} data-now={start+i===index}>{r.map((n,j)=><td key={j}>{j?n.toFixed(2):n}</td>)}</tr>)}</tbody></table></div>
       :<div className="f-chart"><Plot {...{rows,index,metric}}/></div>}
     </div>
     <div className="f-right">
      <div className="f-eyebrow">Sensor diagram</div>
      <SensorBoard/>
      <div className="f-axes">{['Heading','Roll','Pitch'].map((a,i)=><div key={a}>{a}<span>{row[i+1].toFixed(1)}°</span></div>)}</div>
     </div>
    </div>
    <div className="f-player">
     <button className="f-run" onClick={()=>patch({running:!running,index:index===end?0:index})}>{running?'Ⅱ  Pause':index===end?'↺  Replay':'▶  Play'}</button>
     <span>T + {t.toFixed(1).padStart(4,'0')}s</span>
     <input type="range" aria-label="Playback position" min="0" max={end} value={index} onChange={e=>patch({running:false,index:+e.target.value})}/>
     <span>4×</span>
    </div>
   </div>
   <div className="f-bottom"><span>{error||'Arduino  /  BNO055  +  BMP390'}</span>
    {rows!==sample&&<button onClick={()=>update(sample)}>Load sample</button>}
    <label>Open log <input aria-label="Open local sensor log" type="file" accept=".txt,.csv" onChange={choose}/></label>
   </div>
  </div>
 </div>
}
