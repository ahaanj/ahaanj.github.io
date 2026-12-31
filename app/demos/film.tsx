'use client'

import {useEffect,useRef,useState,type RefObject} from 'react'
import type {Film} from './catalog'

export const pad=(n:number)=>String(n).padStart(2,'0')

// Only mount in response to a play request or a direct watch link.
export default function FilmPlayer({film,autoplay=true,videoRef,start=0}:{
 film:Film,autoplay?:boolean,videoRef?:RefObject<HTMLVideoElement|null>,start?:number
}){
 const local=useRef<HTMLVideoElement>(null)
 const video=videoRef??local
 const [chapter,setChapter]=useState(0)
 const [error,setError]=useState(false)
 const url='/demos/'+film.file+'.mp4'
 useEffect(()=>{
  const player=video.current!
  if(start>0)player.currentTime=start
  if(autoplay)player.play().catch(()=>{/* Native play remains available if autoplay is blocked. */})
  return ()=>player.pause()
 },[autoplay,video,start])
 return <>
  <video ref={video} aria-label={film.name+' demo'} poster={'/demos/'+film.file+'.jpg'}
    src={url} controls playsInline preload="metadata" onError={()=>setError(true)}
    onTimeUpdate={e=>{
     const t=e.currentTarget.currentTime
     setChapter(film.chapters.filter(([,time])=>time<=t).length-1)
    }}/>
  {error&&<a href={url}>Open video file</a>}
  <div className="chapters" role="group" aria-label="Chapters">
   {film.chapters.map(([label,time],i)=><button key={label} aria-current={chapter===i?'step':undefined}
    onClick={()=>{
     const player=video.current!
     player.currentTime=time
     player.play().catch(()=>setError(true))
    }}><small>00:{pad(time)}</small>{label}</button>)}
  </div>
  <div className="film-caption">
   <p className="caption">{film.caption}</p>
   {film.source&&<a href={film.source} onClick={()=>video.current?.pause()} target="_blank" rel="noreferrer">GitHub ↗</a>}
  </div>
 </>
}
