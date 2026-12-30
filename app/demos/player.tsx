'use client'
import {useEffect,useRef,useState} from 'react'
import type {createRoom} from './scene'
import {films} from './catalog'
import {suits} from './suits'
import {gear} from './gear'
import {contacts} from '../content'
import type {View} from './tour'

const labels=films.map(f=>f.name.replace('Rocket Flight Computer','Rocket Flight'))
const pad=(n:number)=>String(n).padStart(2,'0')

export default function Player(){
 const canvas=useRef<HTMLCanvasElement>(null),room=useRef<ReturnType<typeof createRoom>>(null)
 const movie=useRef<HTMLVideoElement>(null),dialog=useRef<HTMLDialogElement>(null)
 const [state,setState]=useState<'loading'|'ready'|'flat'>('loading')
 const [chapter,setChapter]=useState(0)
 const [selected,pick]=useState(0),[error,setError]=useState(false)
 const [stage,setStage]=useState<'pool'|'rising'|'up'|'lowering'>('pool')
 const [gallery,setGallery]=useState(true),[detail,setDetail]=useState(false)
 const [phase,setPhase]=useState(0)
 const [item,setItem]=useState(-1)
 const [view,setView]=useState<View>('room')
 const here=state!=='ready'||view==='room',outside=view==='balcony'
 const wall=!here&&!outside
 function visit(next:View){
  room.current?.visit(next)
  if(next==='balcony'&&matchMedia('(pointer:fine)').matches)room.current?.mouseLook()
 }
 function steer(e:React.PointerEvent<HTMLDivElement>){
  const pad=e.currentTarget
  if(e.type==='pointerdown')pad.setPointerCapture(e.pointerId)
  if(!pad.hasPointerCapture(e.pointerId))return
  const b=pad.getBoundingClientRect()
  const x=(e.clientX-b.left-b.width/2)/32,y=(e.clientY-b.top-b.height/2)/32
  const r=Math.max(1,Math.hypot(x,y))
  pad.style.setProperty('--dx',x/r*24+'px');pad.style.setProperty('--dy',y/r*24+'px')
  room.current?.stick(x/r,y/r)
 }
 const inspecting=item>=0&&state==='ready'
 const selectGear=(id:number)=>room.current?.selectGear(id)
 const armour=gallery&&state==='ready'
 const suit=suits[selected-films.length]
 const film=films[selected]||films[0]
 const closed=stage==='pool'&&state!=='flat'
 const up=stage==='up'||state==='flat'
 function change(step:number){
  const id=armour?films.length+(selected-films.length+step+suits.length)%suits.length:
   (selected+step+films.length)%films.length
  if(state==='flat')pick(id)
  else room.current?.raise(id)
 }
 function onLift(id:number,ready:boolean){
  setDetail(false)
  if(id>=0){pick(id);setGallery(id>=films.length)}
  setStage(id>=0?ready?'up':'rising':ready?'pool':'lowering')
 }
 function showSuits(value:boolean){
  if(phase)return
  room.current?.gallery(value)
 }
 function onSwap(step:number,displaySuits:boolean){
  setGallery(displaySuits)
  setPhase(step)
 }
 function watch(id:number,autoplay=true){
  if(id>=films.length&&room.current){
   room.current.inspect(!room.current.isInspecting())
   setDetail(room.current.isInspecting());return
  }
  const player=movie.current
  if(!player)return
  room.current?.focus(id)
  pick(id);setChapter(0);setError(false)
  const src='/demos/'+films[id].file+'.mp4'
  if(player.getAttribute('src')!==src)player.src=src
  else player.currentTime=0
  if(!dialog.current.open)dialog.current.showModal()
  if(autoplay)player.play().catch(e=>{if(e.name!=='AbortError')setError(true)})
 }
 function closeMovie(){
  movie.current?.pause()
  room.current?.focus(-1)
  const url=new URL(location.href)
  if(url.searchParams.has('watch')){
   url.searchParams.delete('watch')
   history.replaceState(history.state,'',url)
  }
 }
 useEffect(()=>{
  let live=true
  const direct=films.findIndex(f=>f.file===new URLSearchParams(location.search).get('watch'))
  const fallback=()=>{
   if(!live)return
   pick(0);setGallery(false);setState('flat')
   if(direct>=0)watch(direct,false)
  }
  import('./scene').then(({createRoom})=>{
   if(!live)return
   room.current=createRoom(canvas.current!,films.map(f=>f.file),watch,onLift,fallback,onSwap,setItem,setView)
   setState('ready')
   if(direct>=0)watch(direct,false)
  }).catch(fallback)
  const lower=(e:KeyboardEvent)=>{
   if(e.key!=='Escape'||dialog.current?.open)return
   if(document.pointerLockElement===canvas.current)room.current?.releaseMouse()
   else room.current?.raise(-1)
  }
  window.addEventListener('keydown',lower)
  return ()=>{window.removeEventListener('keydown',lower);live=false;room.current?.destroy();room.current=null}
 },[])
 return <main className="gotham" data-mode={state} data-view={view}>
  <canvas ref={canvas} tabIndex={state==='ready'?0:-1} aria-label={outside?'Jacob Tower balcony. WASD to walk. M toggles mouse look. Drag or use arrows to look around. R faces the armoury. End looks down, Home looks up. Escape releases the mouse or returns inside.':'Jacob Tower armoury. Drag or use arrow keys to orbit or rotate a suit or gadget. Press Home to reset, S to toggle the Bat-Signal or Escape to return.'}/>
  <div className="shade"/>
  {outside&&<>
   <div className="reticle" aria-hidden/>
   <div className="walk-pad" aria-hidden onPointerDown={steer} onPointerMove={steer}
    onLostPointerCapture={e=>{e.currentTarget.removeAttribute('style');room.current?.stick(0,0)}}/>
  </>}
  {(['west','east','balcony'] as const).map(stop=><button key={stop} className={'destination '+stop}
    hidden={!here||!closed||inspecting||!!phase||state!=='ready'} onClick={()=>visit(stop)}>
    {stop==='balcony'?'Enjoy the view':stop==='west'?'West wall':'East wall'}
    <svg aria-hidden width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M3 13 13 3M3 3h10v10"/></svg>
  </button>)}
  <nav className="city-links" aria-label="Billboards" hidden={!outside}>
   {[...contacts,['Home','/']].map(([name,url])=><a className="city-link" href={url} key={name}
     target={url.startsWith('https:')?'_blank':undefined} rel="noreferrer">{name} ↗</a>)}
  </nav>
  {gear.map(([name],i)=><button key={name} className="gear-pin" aria-label={'Inspect '+name} hidden={inspecting||!!phase||state!=='ready'||outside||wall&&((i<10)!==(view==='west'))||!(closed||up&&!detail)}
    onClick={()=>selectGear(i)}><span>{name}</span></button>)}
  {[...films,...suits].map((f,i)=><button key={f.name} className={i>=films.length?'bay suitKey':'bay'} hidden={!here||inspecting||!!phase||!closed||state!=='ready'||(i>=films.length)!==armour}
    aria-label={'Raise '+f.name} onClick={()=>room.current?.raise(i)}
    onFocus={()=>room.current?.highlight(i)} onBlur={()=>room.current?.highlight(-1)}
    onPointerEnter={()=>room.current?.highlight(i)} onPointerLeave={()=>room.current?.highlight(-1)}>
    <span>{pad((i>=films.length?i-films.length:i)+1)}</span>{labels[i]||f.name}<i aria-hidden>↑</i>
  </button>)}
  <header>
   <a href="/" aria-label="Ahaan Jacob home"><svg width="39" height="32" viewBox="0 0 50 40" fill="none" stroke="currentColor" strokeWidth="6" aria-hidden><path d="M4 35 15 5h2l11 30M8 25h16M31 7h12v17q0 12-11 10"/></svg></a>
   <h1>{outside?'Balcony':'Armoury'}</h1>
   {wall&&!inspecting&&<div className="collection" role="group" aria-label="Gadget walls">
    <button aria-pressed={view==='west'} onClick={()=>visit('west')}>West wall</button>
    <button aria-pressed={view==='east'} onClick={()=>visit('east')}>East wall</button>
   </div>}
   {here&&!inspecting&&(closed||up&&!detail)&&state==='ready'&&<div className="collection" role="group" aria-label="Display collection">
    <button disabled={phase>0} aria-pressed={armour} onClick={()=>showSuits(true)}>Batsuits</button>
    <button disabled={phase>0} aria-pressed={!armour} onClick={()=>showSuits(false)}>Projects</button>
    <button disabled={phase>0} onClick={()=>visit('west')}>Gadgets</button>
   </div>}
   <a href="/#projects">← Portfolio</a>
  </header>
  {state!=='ready'&&<div className="backup">{state==='loading'?'Opening the penthouse…':<button onClick={()=>watch(selected)} aria-label={'Play '+film.name}><img src={'/demos/'+film.file+'.jpg'} alt=""/></button>}</div>}
  {inspecting?<div className="controls equipment">
   <div className="info" aria-live="polite">
    <small>Gadget {pad(item+1)} / {pad(gear.length)}</small>
    <h2>{gear[item][0]}</h2>
    <div className="spec">{gear[item][1]}</div>
   </div>
   <div className="tools">
    <span className="rotate">Drag to rotate</span>
    <button aria-label="Previous gadget" onClick={()=>selectGear((item+gear.length-1)%gear.length)}>←</button>
    <button className="lower" aria-label="Return from gadget" onClick={()=>selectGear(-1)}>Back</button>
    <button aria-label="Next gadget" onClick={()=>selectGear((item+1)%gear.length)}>→</button>
   </div>
   <div className="camera">
    <button aria-label="Zoom out" onClick={()=>room.current?.zoomGear(.12)}>−</button>
    <button aria-label="Zoom in" onClick={()=>room.current?.zoomGear(-.12)}>+</button>
    <button aria-label="Reset gadget" onClick={()=>room.current?.resetGear()}>↺</button>
   </div>
  </div>:!here?<div className="controls touring">
   <div className="info" aria-live="polite">
    <small>{outside?'Gotham  ·  Jacob Tower':'Gadgets'}</small>
    <h2>{outside?'The balcony':view==='west'?'West wall':'East wall'}</h2>
   </div>
   <div className="tools">
    {outside?<span className="rotate instructions">
     <span className="desktop-walk">WASD walk · R face entrance · <span className="free-mouse">Drag to look</span><span className="held-mouse">Click signs · Esc release mouse</span></span>
     <span className="touch-walk">Pad to walk · Swipe to look</span>
    </span>:<span className="rotate">Select a gadget to inspect</span>}
    {outside&&<button className="look-side" aria-label="Look toward LinkedIn and email" onClick={()=>room.current?.lookAtSigns(-1)}>←</button>}
    <button className="lower" onClick={()=>visit('room')}><span aria-hidden>← &nbsp;</span>Armoury</button>
    {outside&&<button className="look-side" aria-label="Look toward GitHub and home" onClick={()=>room.current?.lookAtSigns(1)}>→</button>}
   </div>
   {outside?<div className="camera viewpoints">
    <button className="lower lock" onClick={()=>room.current?.mouseLook()}>Mouse look</button>
    <button className="lower" onClick={()=>room.current?.resetView(true)}>Street ↓</button>
    <button className="lower" onClick={()=>room.current?.resetView()}>Skyline ↑</button>
   </div>:<div className="camera">
    <small>Zoom &amp; drag</small>
    <button aria-label="Zoom out" onClick={()=>room.current?.zoomWall(.12)}>−</button>
    <button aria-label="Zoom in" onClick={()=>room.current?.zoomWall(-.12)}>+</button>
    <button aria-label="Reset wall" onClick={()=>room.current?.resetView()}>↺</button>
   </div>}
  </div>:<div className="controls">
   <div className="info" aria-live="polite">
    <small>{closed?'Gotham  ·  Penthouse':stage==='lowering'?'Lowering display':armour?`Batsuit ${pad(selected-films.length+1)} / ${pad(suits.length)}`:`Project ${pad(selected+1)} / ${pad(films.length)}  ·  00:${pad(film.duration)}`}</small>
    {closed?<h2>Jacob Tower</h2>:<button onClick={()=>up&&watch(selected)} disabled={!up}>{armour?suit.name:film.name}</button>}
    {!closed&&armour&&<div className="spec">{suit.detail}</div>}
   </div>
   {closed&&<div className="guide" role="status">{phase?['','Draining pool…','Lowering platform…','Raising platform…','Refilling pool…'][phase]:armour?'Select a suit to raise it from the pool':'Select a project to raise its display'}</div>}
   {!closed&&<div className="tools">
    {up&&armour&&<span className="rotate">Drag to rotate</span>}
    <button aria-label={armour?'Previous suit':'Previous project'} onClick={()=>change(-1)}>←</button>
    {state==='ready'&&<button className="lower" onClick={()=>room.current?.raise(-1)}>↓ &nbsp;Lower</button>}
    <button aria-label={armour?'Next suit':'Next project'} onClick={()=>change(1)}>→</button>
   </div>}
   {closed?<div className="camera">
    <small>Drag to orbit</small>
    <button aria-label="Zoom out" onClick={()=>room.current?.moveZoom(.12)}>−</button>
    <button aria-label="Zoom in" onClick={()=>room.current?.moveZoom(-.12)}>+</button>
    <button aria-label="Reset camera" onClick={()=>room.current?.reset()}>↺</button>
   </div>:<div className="demo-actions">
   {up&&!armour&&<a href={film.url} target="_blank" rel="noreferrer">{film.action} ↗</a>}
   <button className="open" disabled={!up} onClick={()=>watch(selected)}>
    {up?armour?detail?'Full suit':'Inspect details':<><span>▶</span>Watch demo</>:stage==='lowering'?'Submerging…':'Raising display…'}
   </button></div>}
  </div>}
  <dialog ref={dialog} className="cinema" aria-labelledby="film-title" onClose={closeMovie}
    onClick={e=>{if(e.target===dialog.current)dialog.current.close()}}>
   <div>
    <div className="bar"><h2 id="film-title">{film.name}</h2>
    <a className="launch-project" target="_blank" rel="noreferrer" href={film.url} onClick={()=>movie.current?.pause()}>{film.action} ↗</a>
    <button aria-label="Return to room" onClick={()=>dialog.current.close()}>✕</button></div>
    <video ref={movie} aria-label={film.name+' demo'} poster={'/demos/'+film.file+'.jpg'} controls playsInline preload="metadata"
     onTimeUpdate={e=>{const t=e.currentTarget.currentTime;setChapter(film.chapters.filter(c=>t>=c[1]).length-1)}}/>
    {error&&<a href={'/demos/'+film.file+'.mp4'}>Open video file</a>}
    <div className="chapters">{film.chapters.map(([label,time],i)=><button key={label} aria-current={chapter===i?'step':undefined} onClick={()=>{movie.current.currentTime=time;movie.current.play().catch(()=>setError(true))}}><small>00:{pad(time)}</small>{label}</button>)}</div>
    <div className="film-caption"><p className="caption">{film.summary}</p>
     {film.source&&<a href={film.source} onClick={()=>movie.current?.pause()} target="_blank" rel="noreferrer">GitHub ↗</a>}
    </div>
   </div>
  </dialog>
 </main>
}


