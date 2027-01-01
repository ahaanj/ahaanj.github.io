'use client'
import {useCallback,useEffect,useRef,useState} from 'react'
import type {CarView,Switch} from './garage'
import type {createRoom} from './scene'
import {towerSound} from './sound'
import {prepareArrival} from './arrival'
import {displays as films,projectPath} from './catalog'
import FilmPlayer,{pad} from './film'
import {ProjectGitHub,ProjectOverview} from './overview'
import {suits} from './suits'
import {gear} from './gear'
import {contacts,contactMarks,monogram} from '../content'
import type {View} from './tour'
import dynamic from 'next/dynamic'
import {passage,type Journey,type Ride} from './passage'
import type {LoungeAction} from './lounge'
import type {Page} from './library'
import {Transit,Arcade} from './elevator'
import {entries} from './exhibits'
import {LoungeTV} from './lounge-tv'
import './expansion.css'
import './garage.css'

const Library=dynamic(()=>import('./library'),{loading:()=><p role="status">Opening archive…</p>})
const Pool=dynamic(()=>import('./pool'),{ssr:false,loading:()=><p role="status">Setting the table…</p>})

const labels=films.map(f=>f.name.replace('Rocket Flight Computer','Rocket Flight'))
const swapStatus=['','Draining pool…','Lowering platform…','Raising platform…','Refilling pool…']
type Stage='pool'|'rising'|'up'|'lowering'

export default function Player({initialProject=-1}:{initialProject?:number}){
 const canvas=useRef<HTMLCanvasElement>(null),room=useRef<ReturnType<typeof createRoom>|null>(null)
 const audio=useRef<ReturnType<typeof towerSound>|null>(null)
 const [muted,setMuted]=useState(false)
 function toggleSound(){
  if(audio.current)setMuted(audio.current.toggle())
 }
 const movie=useRef<HTMLVideoElement>(null),dialog=useRef<HTMLDialogElement>(null)
 const panel=useRef<HTMLDialogElement>(null)
 const [car,setCar]=useState<CarView|null>(null)
 const driving=!!car?.inspecting
 const [profile,setProfile]=useState(false)
 const [playing,play]=useState<{id:number,autoplay:boolean,start:number}|null>(null)
 const journey=useRef<Journey|null>(null),archive=useRef<HTMLDialogElement>(null)
 const [ride,setRide]=useState<Ride>(''),[away,setAway]=useState(false)
 const [activity,setActivity]=useState<LoungeAction|null>(null)
 const [page,setPage]=useState<Page|null>(null)
 const [raising,setRaising]=useState(false)
 const game=useRef<HTMLDialogElement>(null)
 const movingDesk=useRef(false)
 const [state,setState]=useState<'loading'|'ready'|'flat'>('loading')
 const [selected,pick]=useState(Math.max(0,initialProject))
 const [stage,setStage]=useState<Stage>(initialProject<0?'pool':'up')
 const [gallery,setGallery]=useState(false),[detail,setDetail]=useState(false)
 const [phase,setPhase]=useState(0)
 const [item,setItem]=useState(-1)
 const [view,setView]=useState<View>('room')
 const display=useRef(initialProject)
 const live=state==='ready'
 const here=!live||view==='room',outside=view==='balcony'
 const walking=outside||view==='walk'
 const wall=!here&&!walking
 const inspecting=item>=0&&live
 const selectGear=(id:number)=>room.current?.selectGear(id)
 const armour=gallery&&live
 const suit=suits[selected-films.length]
 const film=films[selected]||films[0]
 const screening=films[playing?.id??selected]||film
 const closed=stage==='pool',up=stage==='up'
 const walkProject=view==='walk'&&up&&!armour
 const switching=phase>0||stage==='lowering'
 const simple='/simple/'+(!closed&&!armour?'#'+film.slug:'')
 function visit(next:View){
  room.current?.visit(next)
 }
 function steer(e:React.PointerEvent<HTMLDivElement>){
  const pad=e.currentTarget
  if(e.type==='pointerdown')pad.setPointerCapture(e.pointerId)
  if(!pad.hasPointerCapture(e.pointerId))return
  const b=pad.getBoundingClientRect()
  const x=(e.clientX-b.left-b.width/2)/32,y=(e.clientY-b.top-b.height/2)/32
  const r=Math.max(1,Math.hypot(x,y))
  pad.style.setProperty('--dx',x/r*24+'px');pad.style.setProperty('--dy',y/r*24+'px')
  ;(journey.current?.lounge??room.current)?.stick(x/r,y/r)
 }

 function raise(id:number){
  if(live)room.current?.raise(id)
  else onLift(id,true)
 }
 function change(step:number){
  const id=armour?films.length+(selected-films.length+step+suits.length)%suits.length:
   (selected+step+films.length)%films.length
  raise(id)
 }
 function onLift(id:number,ready:boolean){
  setDetail(false)
  display.current=id
  // Only change a shared address when leaving its project. Ordinary visits stay at /.
  if(location.pathname.startsWith('/projects/')){
   const path=films[id]?projectPath(films[id]):'/'
   if(location.pathname!==path){
    history.replaceState(history.state,'',path)
    document.title=films[id]?films[id].name+' — Ahaan Jacob':'Ahaan Jacob — Software Engineer'
   }
  }
  if(id>=0){pick(id);setGallery(id>=films.length)}
  setStage(id>=0?ready?'up':'rising':ready?'pool':'lowering')
 }
 function showSuits(value:boolean){
  if(!phase)room.current?.gallery(value)
 }
 function onSwap(step:number,displaySuits:boolean){
  setGallery(displaySuits)
  setPhase(step)
 }
 function openPanel(isProfile:boolean){
  movie.current?.pause()
  room.current?.pause(true)
  journey.current?.lounge?.pause(true)
  setProfile(isProfile)
  panel.current?.showModal()
 }
 function moveDesk(open:boolean,done?:()=>void){
  if(!room.current){done?.();return}
  movingDesk.current=true
  setRaising(true)
  room.current.desk(open,()=>{
   movingDesk.current=false
   setRaising(false)
   done?.()
  })
 }
 function read(next:Page){
  panel.current?.close()
  setPage(next)
  function reveal(){
   room.current?.pause(true)
   archive.current?.showModal()
  }
  if(next.kind==='desk')moveDesk(true,reveal)
  else reveal()
 }
 function feature(target:'clock'|'desk'|number){
  if(target==='clock')void journey.current?.ride()
  else read(target==='desk'?{kind:'desk'}:{kind:'news',id:target})
 }
 const exitActivity=useCallback(()=>{
  journey.current?.lounge?.back()
  setActivity(null)
 },[])
 const bindTV=useCallback((el:HTMLVideoElement|null,toggle?:()=>void)=>{
  journey.current?.lounge?.bindTV(el,toggle)
 },[])
 useEffect(()=>{
  if(typeof activity==='string')game.current?.showModal()
 },[activity])
 function watch(id:number,autoplay=true,start=0){
  if(id>=films.length){
   if(room.current){
    room.current.inspect(!room.current.isInspecting())
    setDetail(room.current.isInspecting())
   }
   return
  }
  room.current?.pause(true)
  play({id,autoplay,start})
  if(!dialog.current?.open)dialog.current?.showModal()
 }
 function closeMovie(){
  movie.current?.pause()
  play(null)
  if(!archive.current?.open)room.current?.pause(false)
  const url=new URL(location.href)
  if(url.searchParams.has('watch')){
   url.searchParams.delete('watch')
   history.replaceState(history.state,'',url)
  }
 }
 useEffect(()=>{
  let mounted=true
  const sound=towerSound()
  audio.current=sound
  setMuted(sound.muted)
  const direct=films.findIndex(f=>f.file===new URLSearchParams(location.search).get('watch'))
  if(direct>=0){onLift(direct,true);watch(direct,false)}
  const arrival=display.current<0?prepareArrival(canvas.current!.parentElement!):undefined
  function fallback(){
   if(!mounted)return
   arrival?.dispose()
   movingDesk.current=false;setRaising(false)
   const current=room.current
   journey.current?.dispose();journey.current=null;setAway(false);setRide('');setActivity(null)
   room.current=null
   setCar(null);setState('flat');setGallery(false);setPhase(0);setItem(-1);setView('room')
   onLift(films[display.current]?display.current:-1,true)
   current?.destroy()
  }
  import('./scene').then(({createRoom})=>{
   if(!mounted)return
   const create=(pose?:Parameters<typeof createRoom>[12],renderer?:Parameters<typeof createRoom>[13])=>
    createRoom(canvas.current!,films.map(f=>f.file),watch,onLift,fallback,onSwap,setItem,setView,
     ()=>display.current,()=>{if(mounted)setState('ready')},pose?undefined:arrival,feature,pose,renderer,setCar,sound)
   room.current=create()
   journey.current=passage(canvas.current!,room,create,setRide,setAway,setActivity,fallback,sound)
   if(dialog.current?.open||panel.current?.open||archive.current?.open)room.current.pause(true)
  }).catch(fallback)
  const lower=(e:KeyboardEvent)=>{
   if(e.code==='KeyV'&&!e.repeat&&!e.altKey&&!e.metaKey&&!e.ctrlKey&&!document.querySelector('dialog[open]')&&
    !(e.target instanceof HTMLElement&&e.target.closest('input,textarea,[contenteditable]'))){
    toggleSound();return
   }
   if(e.key!=='Escape'||dialog.current?.open||panel.current?.open||archive.current?.open||
    movingDesk.current||journey.current?.lounge||canvas.current?.parentElement?.dataset.ride)return
   if(document.pointerLockElement===canvas.current)room.current?.releaseMouse()
   else if(room.current)room.current.raise(-1)
   else onLift(-1,true)
  }
  window.addEventListener('keydown',lower)
  return ()=>{
   window.removeEventListener('keydown',lower)
   mounted=false;journey.current?.dispose();journey.current=null
   arrival?.dispose();room.current?.destroy();room.current=null
   sound.dispose();audio.current=null
  }
 },[])
 const shortcuts=<div className="shortcuts">
  <button onClick={()=>openPanel(false)} aria-haspopup="dialog">Contact</button>
  <a href={simple} aria-label="Simple View" title="Browse experience and projects in Simple View">
   <svg className="page-icon" aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
    <rect x="4" y="2.5" width="16" height="19" rx="2.5"/><path d="M8 7h4m-4 5h8m-8 4h8"/>
   </svg>
   <span>Simple View<small>Experience &amp; projects</small></span>
   <svg className="simple-arrow" aria-hidden width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 13 13 3M3 3h10v10"/>
   </svg>
  </a>
 </div>
 return <main className="gotham" data-mode={state} data-car={driving} data-view={view} data-away={away} data-ride={ride&&ride.phase}
   data-raising={raising||page?.kind==='desk'}>
  <header>
   <h1><button className="nameplate" onClick={()=>openPanel(true)} aria-haspopup="dialog">
    <svg width="39" height="32" viewBox="0 0 50 40" fill="none" stroke="currentColor" strokeWidth="6" aria-hidden><path d={monogram}/></svg>
    <span>Ahaan Jacob<small>Software Engineer</small></span>
    <svg aria-hidden width="10" height="6" viewBox="0 0 10 6" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="m1 1 4 4 4-4"/></svg>
   </button></h1>
   <div className="tower-links">
    {shortcuts}
    {state!=='flat'&&<button className="sound-toggle" onClick={toggleSound} aria-keyshortcuts="V"
      title={(muted?'Unmute':'Mute')+' sound effects (V)'} aria-label={muted?'Unmute sound effects':'Mute sound effects'}>
     <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M3 9h4l5-4v14l-5-4H3Z"/>
      {muted?<path d="m16 10 5 5m0-5-5 5"/>:<path d="M16 8.5a5 5 0 0 1 0 7m3-10a9 9 0 0 1 0 13"/>}
     </svg>
    </button>}
   </div>
   {wall&&!inspecting&&<div className="collection" role="group" aria-label="Gadget walls">
    <button aria-pressed={view==='west'} onClick={()=>visit('west')}>West wall</button>
    <button aria-pressed={view==='east'} onClick={()=>visit('east')}>East wall</button>
   </div>}
   {live&&!driving&&!inspecting&&(walking||here&&(closed||up&&!detail))&&<div className="collection" role="group" aria-label="Display collection">
    <button disabled={switching} aria-pressed={!armour} aria-keyshortcuts={walking?'1':undefined} onClick={()=>showSuits(false)}>
     Projects
    </button>
    <button disabled={switching} aria-pressed={armour} aria-keyshortcuts={walking?'2':undefined} onClick={()=>showSuits(true)}>
     Batsuits
    </button>
    {view==='walk'&&<button aria-keyshortcuts="G" title="Face the car gallery (G)" onClick={()=>room.current?.faceGallery()}>Car gallery</button>}
    {here&&<>
     <button className="walk-entry" disabled={phase>0} aria-label="Walk around" title="Walk with W/S and steer with A/D" onClick={()=>visit('walk')}>
      <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
       <circle cx="14" cy="4" r="1.8"/><path d="M5 13l2-4 5-2 3 5 4 1M12 7l-2 8 5 2 2 5M10 15l-2 4-4 3"/>
      </svg>Walk
     </button>
    </>}
   </div>}
  </header>
  <noscript>
   <div className="no-scene">
    <a href={closed?'/simple/#projects':simple}>View {closed?'projects':film.name} in Simple View ↗</a>
    <a href={contacts[0][1]}>Contact</a>
   </div>
  </noscript>
  <picture className="pool-still" aria-hidden>
   <source media="(max-aspect-ratio: 3/5)" srcSet="/demos/tower-mobile.jpg"/>
   <source media="(max-aspect-ratio: 6/5)" srcSet="/demos/tower-tablet.jpg"/>
   <img fetchPriority="high" src="/demos/tower.jpg" alt=""/>
  </picture>
  <canvas ref={canvas} tabIndex={state==='ready'?0:-1} aria-label={driving?'Lamborghini Murciélago. Drag or use arrows to orbit. Pinch or use plus and minus to zoom. Home resets the view. Escape returns to the penthouse.':away?'Underground lounge. W and S to walk, A and D to steer. Arrows or drag to look, E or click to interact.':walking&&!inspecting?
   'Jacob Tower. W and S to walk, A and D to steer. M toggles mouse look. Drag or use arrows to look around. 1 for Projects, 2 for Batsuits. T looks back. G faces the car gallery. R faces the balcony doors. Click or press E to interact. L lowers the display. Escape releases the mouse or returns to the overview.':
   'Jacob Tower armoury. WASD to walk. Drag or use arrow keys to orbit or rotate a suit or gadget. Press Home to reset, B to toggle the Bat-Signal or Escape to return.'}/>
  <div className="shade"/>
  <div className="walk-hints" aria-hidden/>
  <span className="walk-prompt" aria-live="polite"/>
  {walking&&!driving&&!inspecting&&!away&&<>
   <div className="reticle" aria-hidden/>
   <div className="walk-pad" aria-hidden onPointerDown={steer} onPointerMove={steer}
    onLostPointerCapture={e=>{e.currentTarget.removeAttribute('style');room.current?.stick(0,0)}}/>
  </>}
  {[...films,...suits].map((f,i)=><button key={f.name} className={i>=films.length?'bay suitKey':'bay'} hidden={!here||inspecting||!!phase||!closed||(i>=films.length)!==armour}
    aria-label={'Raise '+f.name} onClick={()=>raise(i)}
    onFocus={()=>room.current?.highlight(i)} onBlur={()=>room.current?.highlight(-1)}
    onPointerEnter={()=>room.current?.highlight(i)} onPointerLeave={()=>room.current?.highlight(-1)}>
    {labels[i]||f.name}
    <svg aria-hidden width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M3 10 8 5l5 5"/></svg>
  </button>)}
  {(['west','east','balcony'] as const).map(stop=><button key={stop} className={'destination '+stop}
    hidden={!here||!closed||inspecting||!!phase||state!=='ready'} onClick={()=>visit(stop)}>
    {stop==='balcony'?'Enjoy the view':stop==='west'?'West wall':'East wall'}
    <svg aria-hidden width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M3 13 13 3M3 3h10v10"/></svg>
  </button>)}
  <nav className="city-links" aria-label="Billboards" hidden={!outside}>
   {[...contacts,['Home','/simple/']].map(([name,url])=><a className="city-link" href={url} key={name}
     target={url.startsWith('https:')?'_blank':undefined} rel="noreferrer">{name} ↗</a>)}
  </nav>
  {gear.map(([name],i)=><button key={name} className="gear-pin" aria-label={'Inspect '+name} hidden={inspecting||!!phase||state!=='ready'||walking||wall&&((i<10)!==(view==='west'))||!(closed||up&&!detail)}
    onClick={()=>selectGear(i)}><span>{name}</span></button>)}
  {!live&&!closed&&<div className="backup">
   <button onClick={()=>watch(selected)} aria-label={'Play '+film.name}><img src={'/demos/'+film.file+'.jpg'} alt=""/></button>
  </div>}
  {view==='walk'&&!away&&!inspecting&&car&&(car.load==='retry'||car.load==='failed')&&
   <div className="car-retry" role="status">{car.load==='retry'?'Detailed view unavailable':'Car unavailable'} <button onClick={()=>room.current?.car.retry()}>Retry</button></div>}
  {driving?<section className="car-hud" aria-label="Inspect Lamborghini">
   <div className="car-caption">
    <small>2006 &nbsp; / &nbsp; Lamborghini</small>
    <h2>Murciélago LP 640</h2>
    <a href="/demos/garage/credits.txt" target="_blank" rel="noreferrer">Model credits ↗</a>
   </div>
   <div className="car-panel">
    <span>{car.load==='waiting'?'Loading car…':car.load==='walk'?'Loading detail…':'Drag to orbit  ·  Scroll or pinch to zoom'}</span>
    <div role="group" aria-label="Vehicle controls">
     {([['left','Left door'],['right','Right door'],['headlights','Headlights'],['taillights','Taillights']] as [Switch,string][]).map(([key,label])=>
      <button key={key} aria-pressed={car[key]} onClick={()=>room.current?.car.flip(key)}>{label}</button>)}
    </div>
   </div>
   <div className="car-tools">
    <button aria-label="Zoom out" onClick={()=>room.current?.car.zoomBy(.12)}>−</button>
    <button aria-label="Zoom in" onClick={()=>room.current?.car.zoomBy(-.12)}>+</button>
    <button aria-label="Reset car view" onClick={()=>room.current?.car.reset()}>↺</button>
   </div>
   <button className="car-back" onClick={()=>{room.current?.car.close();canvas.current?.focus({preventScroll:true})}}>← Penthouse</button>
  </section>:inspecting?<div className="controls equipment">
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
    <small>{swapStatus[phase]||(walkProject?film.name:walking?'Gotham  ·  Jacob Tower':'Gadgets')}</small>
    <h2>{outside?'The balcony':walking?'The penthouse':view==='west'?'West wall':'East wall'}</h2>
   </div>
   <div className="tools">
    {walking?<span className="rotate instructions">
     <span className="desktop-walk"><span className="free-mouse">W/S walk · A/D steer · {outside?'R face entrance':!closed?'L lower':'T look back · G gallery'} · Drag to look</span><span className="held-mouse">WASD walk · E interact · V sound · Esc release mouse</span></span>
     <span className="touch-walk">Pad to walk · Swipe to look</span>
    </span>:<span className="rotate">Select a gadget to inspect</span>}
    {outside&&<button className="look-side" aria-label="Look toward LinkedIn and email" onClick={()=>room.current?.lookAtSigns(-1)}>←</button>}
    <button className="lower" onClick={()=>visit('room')}><span aria-hidden>← &nbsp;</span>{walking?'Overview':'Armoury'}</button>
    {walkProject&&<ProjectGitHub index={selected}/>}
    {walkProject&&<button className="lower" onClick={()=>read({kind:'detect',id:selected})}>Detective Mode</button>}
    {outside&&<button className="look-side" aria-label="Look toward GitHub and home" onClick={()=>room.current?.lookAtSigns(1)}>→</button>}
   </div>
   {walking?<div className="camera viewpoints">
    <button className="lower lock" aria-keyshortcuts="M" title="Switch to manual mouse look and sidestepping (M)" onClick={()=>room.current?.mouseLook()}>Mouse look</button>
    {outside?<><button className="lower" onClick={()=>room.current?.resetView(true)}>Street ↓</button>
     <button className="lower" onClick={()=>room.current?.resetView()}>Skyline ↑</button></>:<>
     {!closed?<button className="lower" onClick={()=>room.current?.lowerDisplay()}>Lower ↓</button>:
      <button className="lower" onClick={()=>room.current?.resetView()}>Face pool</button>}
     <button className="lower" aria-label="Face balcony doors" onClick={()=>room.current?.faceDoor()}>Doors ↗</button>
     <button className="lower" aria-keyshortcuts="T" onClick={()=>room.current?.faceLobby()}>Look back</button>
    </>}
   </div>:<div className="camera">
    <small>Zoom &amp; drag</small>
    <button aria-label="Zoom out" onClick={()=>room.current?.zoomWall(.12)}>−</button>
    <button aria-label="Zoom in" onClick={()=>room.current?.zoomWall(-.12)}>+</button>
    <button aria-label="Reset wall" onClick={()=>room.current?.resetView()}>↺</button>
   </div>}
  </div>:!closed&&!armour?
   <ProjectOverview key={film.slug} stage={stage} index={selected} watch={()=>watch(selected)}
     lower={()=>raise(-1)} change={change} detect={()=>read({kind:'detect',id:selected})}/>:
   <div className="controls">
   <div className="info" aria-live="polite">
    <small>{closed?'Gotham  ·  Penthouse':stage==='lowering'?'Lowering display':`Batsuit ${pad(selected-films.length+1)} / ${pad(suits.length)}`}</small>
    {closed?<h2>Jacob Tower</h2>:<button onClick={()=>up&&watch(selected)} disabled={!up}>{suit.name}</button>}
    {!closed&&<div className="spec">{suit.detail}</div>}
   </div>
   {closed&&<div className="guide" role="status">{swapStatus[phase]||(armour?'Select a suit to raise it from the pool':live?'Select a project to raise its display':'Select a project to explore')}</div>}
   {!closed&&<div className="tools">
    {up&&<span className="rotate">Drag to rotate</span>}
    <button aria-label="Previous suit" onClick={()=>change(-1)}>←</button>
    {state==='ready'&&<button className="lower" onClick={()=>room.current?.raise(-1)}>↓ &nbsp;Lower</button>}
    <button aria-label="Next suit" onClick={()=>change(1)}>→</button>
   </div>}
   {closed?live?<div className="camera">
    <small>Drag to orbit</small>
    <button aria-label="Zoom out" onClick={()=>room.current?.moveZoom(.12)}>−</button>
    <button aria-label="Zoom in" onClick={()=>room.current?.moveZoom(-.12)}>+</button>
    <button aria-label="Reset camera" onClick={()=>room.current?.reset()}>↺</button>
   </div>:<small className="pool-status" role="status">{state==='loading'?'Loading 3D…':'2D view'}</small>:<div className="demo-actions">
   <button className="open" disabled={!up} onClick={()=>watch(selected)}>
    {up?detail?'Full suit':'Inspect details':stage==='lowering'?'Submerging…':'Raising display…'}
   </button></div>}
  </div>}
  {away&&<div className="lounge-hud">
   {activity===null?<><div className="walk-pad" aria-hidden onPointerDown={steer} onPointerMove={steer}
     onLostPointerCapture={e=>{e.currentTarget.removeAttribute('style');journey.current?.lounge?.stick(0,0)}}/>
    <div className="club-title"><small>Jacob Tower · B1</small><h2>The lounge</h2>
     <span className="desktop-walk">W/S walk · A/D steer · Drag to look · Click to explore</span>
     <span className="touch-walk">Pad to walk · Swipe to look · Tap to explore</span></div>
    <nav aria-label="Lounge destinations">
     {([[0,'Pool'],[1,'Hoops'],[2,'Sprint'],[7,'TV'],[3,'Tower'],[4,'Batarang'],[5,'Bat-Signal'],[6,'Elevator ↑']] as const).map(([i,title])=>
       <button key={title} title={entries[i].name} onClick={()=>journey.current?.lounge?.start(i)}>{title}</button>)}
    </nav></>:activity===7?<LoungeTV bind={bindTV} exit={exitActivity}/>:typeof activity==='number'?<>
     <div className="club-title"><small>Private collection</small><h2>{entries[activity].name}</h2>
      <span>{entries[activity].note} · Drag to turn</span></div>
     <nav aria-label="Inspect">
      <button aria-label="Zoom out" onClick={()=>journey.current?.lounge?.zoomBy(1.12)}>−</button>
      <button onClick={exitActivity}>Back to lounge</button>
      <button aria-label="Zoom in" onClick={()=>journey.current?.lounge?.zoomBy(.88)}>+</button>
     </nav></>:<dialog ref={game} className="game-wrap" onCancel={exitActivity} aria-label={activity==='pool'?'Billiards':'Arcade game'}>
      {activity==='pool'?<Pool exit={exitActivity}/>:<Arcade game={activity} exit={exitActivity}/>}
     </dialog>}
  </div>}
  {ride&&<Transit ride={ride} retry={up=>void journey.current?.ride(up,true)}/>}
  <dialog ref={archive} className="archive" data-desk={page?.kind==='desk'} aria-label="Portfolio archive" onClose={()=>{
    if(page?.kind==='desk')moveDesk(false)
    else room.current?.pause(false)
    setPage(null)
   }} onClick={e=>{if(e.target===archive.current)archive.current.close()}}>
   {page&&<Library page={page} close={()=>archive.current?.close()} watch={(id,start)=>watch(id,true,start)}/>}
  </dialog>
  <dialog ref={dialog} className="cinema" aria-labelledby="film-title" onClose={closeMovie}
    onClick={e=>{if(e.target===dialog.current)dialog.current.close()}}>
   <div>
    <div className="bar">
     <h2 id="film-title">{screening.name}</h2>
     <a className="launch-project" target="_blank" rel="noreferrer" href={screening.url} onClick={()=>movie.current?.pause()}>{screening.action} ↗</a>
     {shortcuts}
     <button className="close-film" aria-label="Return to room" onClick={()=>dialog.current?.close()}>✕</button>
    </div>
    {playing&&<FilmPlayer key={playing.id} videoRef={movie} film={screening} autoplay={playing.autoplay} start={playing.start}/>}
   </div>
  </dialog>
  <dialog className="identity" aria-labelledby="panel-title" ref={panel}
    onClose={()=>{
     if(!movingDesk.current)room.current?.pause(!!dialog.current?.open||!!archive.current?.open)
     journey.current?.lounge?.pause(false)
    }}
    onClick={e=>{if(e.target===panel.current)panel.current.close()}}>
   <div>
    <button aria-label="Close panel" className="close-panel" onClick={()=>panel.current?.close()}>✕</button>
    <small>{profile?'Software Engineer · Toronto':'Ahaan Jacob'}</small>
    <h2 id="panel-title">{profile?'Ahaan Jacob':'Contact'}</h2>
    {profile&&<>
     <p>I study computer science at Waterloo and business at Laurier. I’m especially interested in machine learning and building AI tools.</p>
     <p className="seeking">Seeking a Summer 2027 internship</p>
    </>}
    <div className="contact-list">{contacts.map(([name,url])=>
     <a href={url} key={name} target={name==='Email'?undefined:'_blank'} rel="noreferrer">
      <svg aria-hidden width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path fillRule="evenodd" d={contactMarks[name]}/></svg>
      {name}<span>{name==='Email'?url.slice(7):name==='GitHub'?'@ahaanj':'Ahaan Jacob'}</span>↗
     </a>)}</div>
    {profile&&!away&&<div className="more-links"><button onClick={()=>read({kind:'desk'})}>Batcomputer</button>
     <button onClick={()=>read({kind:'news',id:0})}>Gotham Gazette</button>
     <a href="/simple/#experience">Full experience ↗</a></div>}
   </div>
  </dialog>
 </main>
}
