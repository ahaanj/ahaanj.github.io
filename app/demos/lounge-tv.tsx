'use client'

import {useEffect,useRef,useState} from 'react'
import {displays} from './catalog'
import {pad} from './film'

export function LoungeTV({bind,exit}:{bind:(element:HTMLVideoElement|null,toggle?:()=>void)=>void,exit:()=>void}){
 const movie=useRef<HTMLVideoElement>(null)
 const [index,select]=useState(0),[playing,setPlaying]=useState(false)
 const [time,setTime]=useState(0),[error,setError]=useState(false)
 const film=displays[index]
 const url='/demos/'+film.file+'.mp4'
 function toggle(){
  const player=movie.current
  if(!player)return
  if(!player.paused){player.pause();return}
  if(!player.hasAttribute('src'))player.src='/demos/'+displays[0].file+'.mp4'
  if(player.error)player.load()
  setError(false)
  void player.play().catch(e=>{if(e.name!=='AbortError')setError(true)})
 }
 useEffect(()=>{
  const player=movie.current!
  bind(player,toggle)
  return ()=>{
   bind(null);player.pause()
   player.removeAttribute('src');player.load()
  }
 },[bind])
 function step(by:number){
  const next=(index+by+displays.length)%displays.length
  select(next);setTime(0)
  const player=movie.current!
  player.pause()
  player.src='/demos/'+displays[next].file+'.mp4'
  toggle()
 }
 return <div className="lounge-tv">
  <video ref={movie} hidden playsInline preload="none" onError={()=>setError(true)}
   onPlaying={()=>setPlaying(true)} onPause={()=>setPlaying(false)} onEnded={()=>setPlaying(false)}
   onTimeUpdate={e=>setTime(e.currentTarget.currentTime)}/>
  <div className="tv-program" aria-live="polite"><small>Project demos · {pad(index+1)} / {pad(displays.length)}</small>
   <h2>{film.name}</h2>
  </div>
  <nav aria-label="TV controls">
   <button aria-label="Previous demo" onClick={()=>step(-1)}>‹</button>
   <button className="tv-play" onClick={toggle}>{playing?'Pause':'Play demo'}</button>
   <button aria-label="Next demo" onClick={()=>step(1)}>›</button>
   <button onClick={exit}>Back to lounge</button>
  </nav>
  {error?<a href={url} target="_blank" rel="noreferrer">Open video file ↗</a>:
   <input type="range" aria-label="Seek demo" min="0" max={film.duration} value={Math.min(time,film.duration)} step=".1"
    disabled={!time&&!playing} onChange={e=>{movie.current!.currentTime=e.currentTarget.valueAsNumber;setTime(e.currentTarget.valueAsNumber)}}/>}
 </div>
}
