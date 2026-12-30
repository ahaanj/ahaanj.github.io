'use client'
import {useEffect,useRef,useState} from 'react'
import type {createRoom} from './scene'
import {displays as films,projectPath} from './catalog'
import FilmPlayer,{pad} from './film'
import {ProjectOverview} from './overview'
import {suits} from './suits'
import {gear} from './gear'
import {contacts,contactMarks} from '../content'
import type {View} from './tour'

const labels=films.map(f=>f.name.replace('Rocket Flight Computer','Rocket Flight'))
type Stage='pool'|'rising'|'up'|'lowering'

export default function Player({initialProject=-1}:{initialProject?:number}){
 const canvas=useRef<HTMLCanvasElement>(null),room=useRef<ReturnType<typeof createRoom>|null>(null)
 const movie=useRef<HTMLVideoElement>(null),dialog=useRef<HTMLDialogElement>(null)
 const panel=useRef<HTMLDialogElement>(null)
 const [profile,setProfile]=useState(false)
 const [playing,play]=useState<{id:number,autoplay:boolean}|null>(null)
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
 const wall=!here&&!outside
 const inspecting=item>=0&&live
 const selectGear=(id:number)=>room.current?.selectGear(id)
 const armour=gallery&&live
 const suit=suits[selected-films.length]
 const film=films[selected]||films[0]
 const closed=stage==='pool',up=stage==='up'
 const simple='/simple/'+(!closed&&!armour?'#'+film.slug:'')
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
  setProfile(isProfile)
  panel.current?.showModal()
 }
 function watch(id:number,autoplay=true){
  if(id>=films.length){
   if(room.current){
    room.current.inspect(!room.current.isInspecting())
    setDetail(room.current.isInspecting())
   }
   return
  }
  room.current?.pause(true)
  play({id,autoplay})
  if(!dialog.current?.open)dialog.current?.showModal()
 }
 function closeMovie(){
  movie.current?.pause()
  play(null)
  room.current?.pause(false)
  const url=new URL(location.href)
  if(url.searchParams.has('watch')){
   url.searchParams.delete('watch')
   history.replaceState(history.state,'',url)
  }
 }
 useEffect(()=>{
  let mounted=true
  const direct=films.findIndex(f=>f.file===new URLSearchParams(location.search).get('watch'))
  if(direct>=0){onLift(direct,true);watch(direct,false)}
  function fallback(){
   if(!mounted)return
   const current=room.current
   room.current=null
   setState('flat');setGallery(false);setPhase(0);setItem(-1);setView('room')
   onLift(films[display.current]?display.current:-1,true)
   current?.destroy()
  }
  import('./scene').then(({createRoom})=>{
   if(!mounted)return
   room.current=createRoom(canvas.current!,films.map(f=>f.file),watch,onLift,fallback,onSwap,setItem,setView,
    ()=>display.current,()=>{if(mounted)setState('ready')})
   if(dialog.current?.open||panel.current?.open)room.current.pause(true)
  }).catch(fallback)
  const lower=(e:KeyboardEvent)=>{
   if(e.key!=='Escape'||dialog.current?.open||panel.current?.open)return
   if(document.pointerLockElement===canvas.current)room.current?.releaseMouse()
   else if(room.current)room.current.raise(-1)
   else onLift(-1,true)
  }
  window.addEventListener('keydown',lower)
  return ()=>{
   window.removeEventListener('keydown',lower)
   mounted=false;room.current?.destroy();room.current=null
  }
 },[])
 const shortcuts=<div className="shortcuts">
  <button onClick={()=>openPanel(false)} aria-haspopup="dialog">Contact</button>
  <a href={simple}>Simple View <span aria-hidden>↗</span></a>
 </div>
 return <main className="gotham" data-mode={state} data-view={view}>
  <header>
   <h1><button className="nameplate" onClick={()=>openPanel(true)} aria-haspopup="dialog">
    <svg width="39" height="32" viewBox="0 0 50 40" fill="none" stroke="currentColor" strokeWidth="6" aria-hidden><path d="M4 35 15 5h2l11 30M8 25h16M31 7h12v17q0 12-11 10"/></svg>
    <span>Ahaan Jacob<small>Software Engineer</small></span>
    <svg aria-hidden width="10" height="6" viewBox="0 0 10 6" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="m1 1 4 4 4-4"/></svg>
   </button></h1>
   {shortcuts}
   {wall&&!inspecting&&<div className="collection" role="group" aria-label="Gadget walls">
    <button aria-pressed={view==='west'} onClick={()=>visit('west')}>West wall</button>
    <button aria-pressed={view==='east'} onClick={()=>visit('east')}>East wall</button>
   </div>}
   {here&&!inspecting&&(closed||up&&!detail)&&live&&<div className="collection" role="group" aria-label="Display collection">
    <button disabled={phase>0} aria-pressed={!armour} onClick={()=>showSuits(false)}>Projects</button>
    <button disabled={phase>0} aria-pressed={armour} onClick={()=>showSuits(true)}>Batsuits</button>
    <button disabled={phase>0} onClick={()=>visit('west')}>Gadgets</button>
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
  <canvas ref={canvas} tabIndex={state==='ready'?0:-1} aria-label={outside?'Jacob Tower balcony. WASD to walk. M toggles mouse look. Drag or use arrows to look around. R faces the armoury. End looks down, Home looks up. Escape releases the mouse or returns inside.':'Jacob Tower armoury. Drag or use arrow keys to orbit or rotate a suit or gadget. Press Home to reset, S to toggle the Bat-Signal or Escape to return.'}/>
  <div className="shade"/>
  {outside&&<>
   <div className="reticle" aria-hidden/>
   <div className="walk-pad" aria-hidden onPointerDown={steer} onPointerMove={steer}
    onLostPointerCapture={e=>{e.currentTarget.removeAttribute('style');room.current?.stick(0,0)}}/>
  </>}
  {[...films,...suits].map((f,i)=><button key={f.name} className={i>=films.length?'bay suitKey':'bay'} hidden={!here||inspecting||!!phase||!closed||(i>=films.length)!==armour}
    aria-label={'Raise '+f.name} onClick={()=>raise(i)}
    onFocus={()=>room.current?.highlight(i)} onBlur={()=>room.current?.highlight(-1)}
    onPointerEnter={()=>room.current?.highlight(i)} onPointerLeave={()=>room.current?.highlight(-1)}>
    <span>{pad((i>=films.length?i-films.length:i)+1)}</span>{labels[i]||f.name}<i aria-hidden>↑</i>
  </button>)}
  {(['west','east','balcony'] as const).map(stop=><button key={stop} className={'destination '+stop}
    hidden={!here||!closed||inspecting||!!phase||state!=='ready'} onClick={()=>visit(stop)}>
    {stop==='balcony'?'Enjoy the view':stop==='west'?'West wall':'East wall'}
    <svg aria-hidden width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M3 13 13 3M3 3h10v10"/></svg>
  </button>)}
  <nav className="city-links" aria-label="Billboards" hidden={!outside}>
   {[...contacts,['Home','/simple/']].map(([name,url])=><a className="city-link" href={url} key={name}
     target={url.startsWith('https:')?'_blank':undefined} rel="noreferrer">{name} ↗</a>)}
  </nav>
  {gear.map(([name],i)=><button key={name} className="gear-pin" aria-label={'Inspect '+name} hidden={inspecting||!!phase||state!=='ready'||outside||wall&&((i<10)!==(view==='west'))||!(closed||up&&!detail)}
    onClick={()=>selectGear(i)}><span>{name}</span></button>)}
  {!live&&!closed&&<div className="backup">
   <button onClick={()=>watch(selected)} aria-label={'Play '+film.name}><img src={'/demos/'+film.file+'.jpg'} alt=""/></button>
  </div>}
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
  </div>:!closed&&!armour?
   <ProjectOverview key={film.slug} stage={stage} index={selected} watch={()=>watch(selected)}
     lower={()=>raise(-1)} change={change}/>:
   <div className="controls">
   <div className="info" aria-live="polite">
    <small>{closed?'Gotham  ·  Penthouse':stage==='lowering'?'Lowering display':`Batsuit ${pad(selected-films.length+1)} / ${pad(suits.length)}`}</small>
    {closed?<h2>Jacob Tower</h2>:<button onClick={()=>up&&watch(selected)} disabled={!up}>{suit.name}</button>}
    {!closed&&<div className="spec">{suit.detail}</div>}
   </div>
   {closed&&<div className="guide" role="status">{phase?['','Draining pool…','Lowering platform…','Raising platform…','Refilling pool…'][phase]:armour?'Select a suit to raise it from the pool':live?'Select a project to raise its display':'Select a project to explore'}</div>}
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
  <dialog ref={dialog} className="cinema" aria-labelledby="film-title" onClose={closeMovie}
    onClick={e=>{if(e.target===dialog.current)dialog.current.close()}}>
   <div>
    <div className="bar">
     <h2 id="film-title">{film.name}</h2>
     <a className="launch-project" target="_blank" rel="noreferrer" href={film.url} onClick={()=>movie.current?.pause()}>{film.action} ↗</a>
     {shortcuts}
     <button className="close-film" aria-label="Return to room" onClick={()=>dialog.current?.close()}>✕</button>
    </div>
    {playing&&<FilmPlayer key={playing.id} videoRef={movie} film={films[playing.id]} autoplay={playing.autoplay}/>}
   </div>
  </dialog>
  <dialog className="identity" aria-labelledby="panel-title" ref={panel}
    onClose={()=>room.current?.pause(!!dialog.current?.open)}
    onClick={e=>{if(e.target===panel.current)panel.current.close()}}>
   <div>
    <button aria-label="Close panel" className="close-panel" onClick={()=>panel.current?.close()}>✕</button>
    <small>{profile?'Software Engineer · Toronto':'Ahaan Jacob'}</small>
    <h2 id="panel-title">{profile?'Ahaan Jacob':'Contact'}</h2>
    {profile&&<>
     <p>I study computer science at Waterloo and business at Laurier. I’m especially interested in machine learning and building AI tools.</p>
     <p>At WinWin Marketing, I built an AI hub for 4,000+ RE/MAX agents across the GTA.</p>
     <p className="seeking">Seeking a Summer 2027 internship</p>
    </>}
    <div className="contact-list">{contacts.map(([name,url])=>
     <a href={url} key={name} target={name==='Email'?undefined:'_blank'} rel="noreferrer">
      <svg aria-hidden width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path fillRule="evenodd" d={contactMarks[name]}/></svg>
      {name}<span>{name==='Email'?url.slice(7):name==='GitHub'?'@ahaanj':'Ahaan Jacob'}</span>↗
     </a>)}</div>
    {profile&&<div className="more-links"><a href="/simple/#experience">Full experience ↗</a><a href="/gameroom/">Gameroom ↗</a></div>}
   </div>
  </dialog>
 </main>
}
