import {useEffect,useRef,useState} from 'react'
import {floorAt,floorName,penthouseFloor,travelMs} from './lift-floors'
import type {Ride} from './passage'

export function Transit({ride,retry}:{ride:Exclude<Ride,''>,retry:(up:boolean)=>void}){
 const {phase,up}=ride
 const [current,setCurrent]=useState(()=>floorAt(0,up))
 const destination=up?penthouseFloor:0
 const floor=phase==='arrived'||phase==='doors'?destination:current
 useEffect(()=>{
  if(phase!=='moving')return
  const start=performance.now()
  let frame=requestAnimationFrame(tick)
  function tick(now:number){
   const elapsed=now-start
   setCurrent(floorAt(elapsed,up))
   if(elapsed<travelMs)frame=requestAnimationFrame(tick)
  }
  return ()=>cancelAnimationFrame(frame)
 },[phase,up])
 return <div className="lift-ride" data-phase={phase} data-direction={up?'up':'down'} role="status">
  <canvas className="lift-hold" aria-hidden="true"/>
  <div className="shade" aria-hidden="true"/>
  {phase==='failed'?<div className="lift-message"><h2>The lift is on hold</h2><p>The lounge couldn’t load.</p>
   <button onClick={()=>retry(false)}>Try again</button><button onClick={()=>retry(true)}>Return upstairs</button>
  </div>:phase==='retry'?<div className="lift-message">Opening lift…</div>:
  <div className="lift-panel">
   <small>Jacob Tower</small>
   <div className="lift-display" aria-hidden="true">
    <svg viewBox="0 0 32 40" fill="none" stroke="currentColor" strokeWidth="3">
     <path d="M2 18 16 4 30 18"/><path d="M2 35 16 21 30 35"/>
    </svg>
    <b>{floorName(floor)}</b>
    <div className="lift-track"><i style={{bottom:100*floor/penthouseFloor+'%'}}/></div>
   </div>
   <span>{up?'Penthouse':'Private lounge'}<span className="sr-only">, floor {floorName(destination)}</span></span>
  </div>}
 </div>
}

// Run the original games in an isolated document so their controls and animation
// loops are removed on exit. Wait for the existing launch handler to be ready.
export function Arcade({game,exit}:{game:'hoops'|'sprint',exit:()=>void}){
 const ref=useRef<HTMLIFrameElement>(null)
 const [state,set]=useState<'loading'|'ready'|'error'>('loading')
 const [attempt,retry]=useState(0)
 useEffect(()=>{
  const frame=ref.current!,hoops=game==='hoops'
  let started=false
  const deadline=performance.now()+15000
  const tick=setInterval(()=>{
   const doc=frame.contentDocument
   const root=doc?.querySelector(hoops?'.landing':'.gameroom')
   const active=()=>root?.classList.contains(hoops?'shooting':'running')
   if(started){
    if(!active()){clearInterval(tick);exit()}
    return
   }
   if(!active())doc?.getElementById(hoops?'play-game':'play-parkour')?.click()
   if(active()){started=true;set('ready');frame.contentWindow?.focus()}
   else if(performance.now()>deadline){clearInterval(tick);set('error')}
  },100)
  return ()=>clearInterval(tick)
 },[game,attempt,exit])
 return <>
  <iframe key={attempt} ref={ref} src="/gameroom/" title={game==='hoops'?'Rooftop Hoops':'Skyline Sprint'} style={{opacity:state==='ready'?1:0}}/>
  {state!=='ready'&&<div role="status">{state==='loading'?'Starting game…':<button onClick={()=>{set('loading');retry(n=>n+1)}}>Try again</button>}
   <button onClick={exit}>Back to lounge</button></div>}
 </>
}
