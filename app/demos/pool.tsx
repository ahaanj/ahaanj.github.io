import {useCallback,useEffect,useRef,useState} from 'react'
import {modes,levels,initial,onEight,saveKey,restore,settle,strike,report,tick,dt,validSpot,challenges,
 name,planShot,pocketNames,pockets,type Mode,type Match} from './billiards'
import {draw,point} from './felt'
import './pool.css'

// Keep an in-tab copy if storage is full or disabled. Never persist moving balls.
const memory=new Map<Mode,Match>()
function load(mode:Mode){
 if(memory.has(mode))return memory.get(mode)!
 try{return restore(localStorage.getItem(saveKey+mode),mode)}catch{return null}
}

export default function Pool({exit}:{exit:()=>void}){
 const [mode,choose]=useState<Mode>('solo'),[level,difficulty]=useState(1)
 const [match,set]=useState<Match|null>(null)
 const [limited,limit]=useState(false)
 const [confirm,ask]=useState(false)
 const saved=load(mode)
 useEffect(()=>{try{localStorage.getItem(saveKey+'solo')}catch{limit(true)}},[])
 function commit(s:Match){
  const finished=s.mode==='solo'?s.winner===0&&s.stage===challenges.length-1:s.winner!==-1
  if(finished)memory.delete(s.mode)
  else memory.set(s.mode,s)
  try{
   if(finished)localStorage.removeItem(saveKey+s.mode)
   else localStorage.setItem(saveKey+s.mode,JSON.stringify(s))
  }catch{limit(true)}
  set(s);ask(false)
 }
 return <div className="pool-play">
  <div className="pool-top">
   <button onClick={match?()=>set(null):exit}>← {match?'Game menu':'Lounge'}</button>
   <small>{limited?'Saved in this tab only':'Jacob Tower · Billiards'}</small>
   {match&&<button onClick={exit}>Exit game</button>}
  </div>
  {match?<Table match={match} commit={commit}/>:<div className="pool-setup">
   <small>Private lounge</small>
   <h2>Pool table</h2>
   <nav aria-label="Game mode">{(Object.keys(modes) as Mode[]).map(k=>
    <button key={k} aria-pressed={k===mode} onClick={()=>{choose(k);ask(false)}}>{modes[k]}</button>)}</nav>
   <p>{mode==='solo'?'Line up four challenges, from the first corner pocket to a bank shot and a clean sweep.':
    mode==='cpu'?'Play 8-ball against the computer. Choose its aim accuracy for a new rack.':'Play 8-ball together. Pass the controls after a miss or foul.'}</p>
   {mode==='cpu'&&<label>Difficulty <select value={level} onChange={e=>difficulty(Number(e.target.value))}>
    {levels.map((l,i)=><option key={l} value={i}>{l}</option>)}</select></label>}
   <p className="pool-hint">{limited?'Storage unavailable. Closing or refreshing this tab will clear your game.':
    'Each mode saves separately in this browser after every shot.'}</p>
   {saved&&(saved.winner<0||mode==='solo')&&<button className="strike" onClick={()=>set(saved)}>
    Resume · {mode==='solo'?challenges[saved.stage].title:(mode==='cpu'?levels[saved.level]+' · ':'')+name(saved)}</button>}
   <button onClick={()=>{if(!confirm&&saved&&(saved.winner<0||mode==='solo'))ask(true);else commit(initial(mode,level))}}>
    {confirm?'Replace saved game? Confirm':mode==='solo'?'Start challenges':'New match'}</button>
   {confirm&&<button onClick={()=>ask(false)}>Cancel</button>}
  </div>}
 </div>
}

function Table({match:s,commit}:{match:Match,commit:(m:Match)=>void}){
 const canvas=useRef<HTMLCanvasElement>(null)
 const [angle,aim]=useState(0),[power,adjust]=useState(s.breaking?92:52)
 const [called,call]=useState(-1),[rolling,roll]=useState(false)
 const [portrait,vertical]=useState(false),[invalid,warn]=useState(false)
 const anim=useRef(0)
 const computer=s.mode==='cpu'&&s.turn===1&&s.winner===-1
 const ready=!rolling&&!computer&&s.winner<0,eight=onEight(s)
 const solo=s.mode==='solo',stage=challenges[s.stage]
 const shoot=useCallback((a:number,p:number,hole:number)=>{
  if(anim.current||s.winner>=0)return
  const moving=strike(s,a,p),result=report(hole)
  let last=performance.now(),elapsed=0
  roll(true)
  function frame(now:number){
   elapsed+=Math.min(.1,(now-last)/1000);last=now
   while(elapsed>=dt){
    elapsed-=dt
    if(!tick(moving,result)){
     anim.current=0;roll(false);aim(0);call(-1);adjust(52);warn(false)
     commit(settle(s,moving,result));return
    }
   }
   if(canvas.current)draw(canvas.current,moving,a,p,false,hole,false)
   anim.current=requestAnimationFrame(frame)
  }
  anim.current=requestAnimationFrame(frame)
 },[s,commit])
 useEffect(()=>()=>cancelAnimationFrame(anim.current),[])
 useEffect(()=>{
  if(!computer||rolling)return
  const timer=setTimeout(()=>{
   const plan=planShot(s)
   shoot(plan.angle,plan.power,plan.called)
  },960)
  return ()=>clearTimeout(timer)
 },[s,computer,rolling,shoot])
 useEffect(()=>{
  const table=canvas.current!
  function paint(){
   vertical(table.clientHeight>table.clientWidth)
   if(!anim.current)draw(table,s.balls,angle,power,ready,called,s.hand)
  }
  const resize=new ResizeObserver(paint)
  resize.observe(table);paint()
  return ()=>resize.disconnect()
 },[s,angle,power,called,ready])
 function pointAt(e:React.PointerEvent<HTMLCanvasElement>){
  if(!ready)return
  const {x,y}=point(e.currentTarget.getBoundingClientRect(),e.clientX,e.clientY)
  const cue=s.balls.find(b=>!b.id)!
  if(s.hand){
   if(!validSpot(s.balls,x,y)){warn(true);return}
   warn(false)
   commit({...s,balls:s.balls.map(b=>b.id?b:{...b,x,y}),hand:false,message:'Cue ball placed.'})
  }else{
   const pocket=pockets.findIndex(([a,b])=>Math.hypot(a-x,b-y)<36)
   if(eight&&pocket>=0){call(pocket);return}
   if(Math.hypot(x-cue.x,y-cue.y)>5)aim(Math.atan2(y-cue.y,x-cue.x))
  }
 }
 const names=portrait?['Top right','Middle right','Bottom right','Top left','Middle left','Bottom left']:pocketNames
 const disabled=!ready||s.hand||eight&&called<0
 const fire=()=>{if(!disabled)shoot(angle,power,called)}
 return <div className="pool-match">
  <div className="pool-score" aria-live="polite">
   <h2>{solo?(s.stage+1)+' / '+challenges.length+' · '+stage.title:
    s.winner>=0?'Game over':name(s)+(s.solid<0?' · Open table':s.solid===s.turn?' · Solids':' · Stripes')}</h2>
   <p>{rolling?'Shot in play…':invalid?'Choose a clear spot on the cloth.':computer?'Computer lining up a shot…':s.message}</p>
  </div>
  <div className="pool-area">
   <canvas ref={canvas} tabIndex={0} aria-label="Pool table. Aim with the arrow keys. Press space to shoot."
    onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);pointAt(e)}}
    onPointerMove={e=>{if(!s.hand&&e.currentTarget.hasPointerCapture(e.pointerId))pointAt(e)}}
    onKeyDown={e=>{
     if(!ready)return
     if(e.key==='ArrowLeft'||e.key==='ArrowRight')aim(v=>v+(e.shiftKey?.002:.017)*(e.key==='ArrowLeft'?-1:1))
     else if(e.code==='Space'||e.key==='Enter')fire()
     else return
     e.preventDefault()
    }}/>
  </div>
  <div className="pool-options">
   {s.winner>=0?<button className="strike" onClick={()=>{
    aim(0);adjust(solo?52:92);call(-1)
    commit(initial(s.mode,s.level,solo?s.winner===1?s.stage:(s.stage+1)%challenges.length:0))
   }}>{solo?s.winner===1?'Retry challenge':s.stage===challenges.length-1?'Play again':'Next challenge':'New rack'}</button>:<>
    {ready&&s.hand?<button onClick={()=>{warn(false);commit({...s,hand:false,message:'Cue ball placed.'})}}>Keep cue position</button>:<>
     {eight&&ready&&<select aria-label="Call pocket" value={called} onChange={e=>call(+e.target.value)}>
      <option value={-1}>Call pocket</option>{names.map((n,i)=><option value={i} key={n}>{n}</option>)}</select>}
     <button disabled={!ready} aria-label="Aim left" onClick={()=>aim(a=>a-.003)}>↶</button>
     <button disabled={!ready} aria-label="Aim right" onClick={()=>aim(a=>a+.003)}>↷</button>
     <label>Power {power}%<input type="range" min="1" max="100" value={power} onChange={e=>adjust(+e.target.value)} disabled={!ready}/></label>
     <button className="strike" disabled={disabled} onClick={fire}>Shoot</button>
    </>}
    {solo&&<button disabled={rolling} onClick={()=>{aim(0);commit(initial('solo',s.level,s.stage))}}>Reset</button>}
   </>}
  </div>
  <div className="pool-foot">
   {solo?'Shots '+s.shots+' / '+stage.limit:s.mode==='cpu'?levels[s.level]+' CPU':'Local 8-ball'} · Drag to aim · ↶ ↷ to fine-tune
   {!solo&&<details><summary>House rules</summary><p>Sink a ball on the break or send four balls to the rails. An 8 on the break is spotted again. The first legal pot after the break sets groups. Make one of yours to keep shooting. Hit your group first, then sink a ball or reach a cushion. Scratches, short breaks and fouls give ball in hand. Clear your group before shooting the 8 into your called pocket. An early 8, a wrong pocket or a foul while sinking it loses the rack.</p></details>}
  </div>
 </div>
}
