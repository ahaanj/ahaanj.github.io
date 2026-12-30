import React,{useState,useEffect,useRef} from 'react'
import {Wallpaper} from './Wallpaper'
import {calculate} from './calculator.mjs'

const script='Hey, I’m Ahaan. I built Dynamic Bar so I can keep my notes just below the camera. Now I can look at you while I talk, even when I’m reading a script. And my timer is still running in the background.'
const two=n=>String(n).padStart(2,'0')
const clock=s=>[...(s>=3600?[Math.floor(s/3600)]:[]),Math.floor(s/60)%60,Math.floor(s%60)].map(two).join(':')
function Pulse(){
 return <svg width="20" height="16" viewBox="0 0 21 16"><path d="M0 8h3l2-5 3 10 3-12 3 9 2-3h4" fill="none" stroke="#aae6c7" strokeWidth="1.8" strokeLinejoin="round"/></svg>
}
function Calc(){
 const [expression,write]=useState(''),[result,show]=useState('0')
 const update=x=>{write(x.slice(0,128));show(x?'…':'0')}
 return <><div className="db-card">
  <label>Expression<input value={expression} maxLength={128} onChange={e=>update(e.target.value)}
   onKeyDown={e=>{if(e.key==='Enter')show(calculate(expression))}}/></label>
  <output>{result}</output>
 </div>
 <div className="db-keys">{['7','8','9','÷','(','4','5','6','×',')','1','2','3','−','Clear','0','.','=','+','⌫'].map(k=>
  <button key={k} className={k==='='?'db-primary':''} onClick={()=>k==='='?show(calculate(expression)):update(k==='Clear'?'':k==='⌫'?expression.slice(0,-1):expression+k)}>{k}</button>)}
 </div></>
}
function Prompt({active}){
 const [words,write]=useState(script),[speed,tune]=useState(36),[size,resize]=useState(28)
 const [edit,setEdit]=useState(true),[run,play]=useState(false)
 const reader=useRef(null)
 useEffect(()=>{
  if(!run||!active)return
  let last=performance.now(), raf, offset=reader.current.scrollTop
  function frame(now){
   const el=reader.current
   offset+=Math.min(100,now-last)*speed/1000
   el.scrollTop=offset
   last=now
   if(el.scrollTop+el.clientHeight>=el.scrollHeight-1)play(false)
   else raf=requestAnimationFrame(frame)
  }
  raf=requestAnimationFrame(frame)
  return ()=>cancelAnimationFrame(raf)
 },[run,speed,active])
 function toggle(){
  if(edit)setEdit(false)
  const el=reader.current
  if(el&&el.scrollTop+el.clientHeight>=el.scrollHeight-1)el.scrollTop=0
  play(!run)
 }
 return <>
  <div className="db-card">
   {edit?<textarea placeholder="Paste or type your script…" aria-label="Teleprompter script" value={words} onChange={e=>write(e.target.value)}/>:
    <div className="db-script" ref={reader} style={{fontSize:size}}>{words}</div>}
  </div>
  <div className="db-sliders">
   <label>Speed <span>{speed} px/s</span><input type="range" min="10" max="150" value={speed} onChange={e=>tune(+e.target.value)}/></label>
   <label>Type size <span>{size} px</span><input type="range" min="16" max="52" value={size} onChange={e=>resize(+e.target.value)}/></label>
  </div>
  <div className="db-actions"><button onClick={()=>{play(false);setEdit(true)}} disabled={edit}>Edit script</button>
   <button onClick={()=>{if(reader.current)reader.current.scrollTop=0}}>Restart</button>
   <button className="db-primary" disabled={!words.trim()} onClick={toggle}>{edit?'Start scrolling':run?'Pause':'Resume'}</button></div>
 </>
}
const weather={Toronto:['18','Clear','23° / 12°'],Waterloo:['16','Cloudy','18° / 11°'],Vancouver:['14','Light rain','17° / 10°']}
function Weather(){
 const [city,change]=useState('Toronto')
 return <div className="db-card">
  <div className="db-forecast"><div>{city}<div className="db-sub">{weather[city][1]} · {weather[city][2]}</div></div><output>{weather[city][0]}°C</output></div>
  <label>Sample weather <select value={city} onChange={e=>change(e.target.value)}>{Object.keys(weather).map(k=><option key={k}>{k}</option>)}</select></label>
 </div>
}

const tabs=['Timer','Music','Calc','Weather','Prompt']
export function DynamicBar(){
 const [tool,select]=useState(0),[open,expand]=useState(true)
 const [duration,write]=useState('05:00'),[seconds,setSeconds]=useState(null),[until,setUntil]=useState(0)
 const [start,setStart]=useState(0),[elapsed,setElapsed]=useState(0)
 const [problem,warn]=useState('')
 const reset=()=>{setUntil(0);setSeconds(null);warn('')}
 useEffect(()=>{
  if(!until&&!start)return
  function update(){
   const now=Date.now()
   if(until){
    setSeconds(Math.max(0,Math.ceil((until-now)/1000)))
    if(now>=until)setUntil(0)
   }
   if(start)setElapsed((now-start)/1000)
  }
  update()
  const handle=setInterval(update,start?100:250)
  return ()=>clearInterval(handle)
 },[until,start])
 useEffect(()=>{
  const key=e=>{if(e.key==='Escape')expand(false)}
  window.addEventListener('keydown',key)
  return ()=>window.removeEventListener('keydown',key)
 },[])
 function toggle(){
  if(until){setUntil(0);return}
  if(seconds===0){reset();return}
  const valid=/^(?:\d{1,2}:)?(?:[0-5]?\d:)?[0-5]?\d$|^\d{1,5}$/.test(duration)
  const length=seconds??duration.split(':').reduce((s,p)=>s*60+Number(p),0)
  if(!valid||!length||length>359999||duration.split(':').slice(1).some(p=>Number(p)>=60)){warn('Use seconds, mm:ss or hh:mm:ss.');return}
  warn('');setSeconds(length);setUntil(Date.now()+length*1000)
 }
 return <div className="lab-dynamic">
  <Wallpaper/>
  <div className="db-desktop">
   {!open&&<button className="db-pill" aria-label="Open Dynamic Bar" onClick={()=>expand(true)}>
    <Pulse/>{seconds===null?'Dynamic Bar':seconds===0?'Timer finished':clock(seconds)}
   </button>}
   <div className="db-shell" hidden={!open}>
    <div className="db-head"><Pulse/>Dynamic Bar<button aria-label="Collapse Dynamic Bar" onClick={()=>expand(false)}>⌃</button></div>
    <div className="db-tabs">{tabs.map((name,i)=><button key={name} aria-pressed={tool===i} onClick={()=>select(i)}>
     <span aria-hidden>{['◷','♫','±','☼','▤'][i]}</span>{name}
    </button>)}</div>
    <div hidden={tool!==0}>
     <div className="db-card">
      <div className="db-between">Countdown<span>{seconds===null?'Ready':until?'Running':seconds===0?'Finished':'Paused'}</span></div>
      {seconds===null?<input aria-label="Countdown duration" className="db-digits" value={duration} maxLength={8} onChange={e=>write(e.target.value)} onKeyDown={e=>{if(e.key==='Enter')toggle()}}/>:<div className="db-digits">{clock(seconds)}</div>}
      {problem&&<div role="alert">{problem}</div>}
      <div className="db-actions">{seconds===null&&[5,15,25].map(n=><button key={n} onClick={()=>{write(clock(n*60));warn('')}}>{n}m</button>)}
       <button className="db-reset" disabled={seconds===null} onClick={reset}>Reset</button>
       <button className="db-primary" onClick={toggle}>{until?'Pause':seconds===null?'Start':seconds?'Resume':'Dismiss'}</button>
      </div>
     </div>
     <div className="db-card db-actions">
      <div><div className="db-sub">Stopwatch</div><div className="db-watch">{clock(elapsed)}.{Math.floor(elapsed*10)%10}</div></div>
      <button className="db-reset" onClick={()=>{setStart(0);setElapsed(0)}} disabled={!elapsed&&!start}>Reset</button>
      <button className="db-run" onClick={()=>setStart(start?0:Date.now()-elapsed*1000)}>{start?'Pause':elapsed?'Resume':'Start'}</button>
     </div>
    </div>
    <div hidden={tool!==1}><div className="db-card"><div className="db-sub">Demo soundtrack</div>
     <div className="db-song">Dynamic Bar</div>
     <audio controls preload="none" src="/demos/score.m4a" aria-label="Dynamic Bar soundtrack"/></div></div>
    <div hidden={tool!==2}><Calc/></div>
    <div hidden={tool!==3}><Weather/></div>
    <div hidden={tool!==4}><Prompt active={tool===4&&open}/></div>
   </div>
  </div>
 </div>
}
