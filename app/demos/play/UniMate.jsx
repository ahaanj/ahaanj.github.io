import React,{useEffect,useState} from 'react'

// Adapted from Pip's SwiftUI PenguinView and the capture_voice and rerank_25
// offline examples. The sample never asks for microphone or calendar access.
export const transcript="I have a 2 PM lab. I need to return headphones by 5 PM or lose the refund. My assignment is due tomorrow. I need groceries, and I have $35 until Friday. What should I do?"
const tasks=[
 ['1:13','Return headphones','35 min'],['2:00','CHEM 110 Lab','3 hr'],
 ['5:15','CS 101 assignment','90 min'],['7:00','Groceries','40 min'],['11:30','Sleep','8 hr']
]
const clock=t=>[Math.floor(t/60),t%60].map(x=>String(x).padStart(2,'0')).join(':')
function Pip({wave,ready}){
 return <svg viewBox="-68 -68 136 136" aria-label="Pip" className="pip">
  <circle r="60" fill="#edeefa"/>
  <ellipse cy="49" rx="35" ry="5" opacity=".08"/>
  <g transform={'rotate('+wave*4+')'}>
   {[-1,1].map(s=><g key={s} transform={'scale('+s+',1)'}>
    <ellipse cx="19" cy="44" rx="12" ry="5" fill="#da9c64" transform="rotate(12 19 44)"/>
    <ellipse cx="35" cy={ready&&s===1?-10:9} rx="8" ry="22" fill="#212638" transform={ready&&s===1?'rotate(-65 35 -10)':'rotate(-24 35 9)'}/>
   </g>)}
   <ellipse rx="39" ry="45.5" stroke="white" strokeWidth="2.5" fill="#212638"/>
   <ellipse cy="6" rx="30.5" ry="36" fill="#fffbf2"/>
   <ellipse cy="-30" rx="6.5" ry="6" fill="#212638"/>
   {[-1,1].map(s=><g key={s}><circle cx={13*s} cy="-10" r="3.7" fill="#212638"/>
    <circle cx={13*s-1} cy="-11" r="1.15" fill="white"/>
    <ellipse cx={20*s} cy="1" rx="5.5" ry="3" fill="#f0b8a2"/></g>)}
   <ellipse cy="3" rx="3.5" ry={2+Math.abs(wave)*3} fill="#a3613c"/>
   <rect x="-6" y="-4" width="12" height="8" rx="3" fill="#da9c64"/>
  </g>
  {ready&&<><circle cx="44" cy="-36" r="14" fill="#306e56"/><path d="M38 -36l4 4 8-9" stroke="white" strokeWidth="3" fill="none"/></>}
 </svg>
}
const starting={step:'idle',progress:0,short:false,elapsed:0,paused:false,completed:false}
export function UniMate({model=null}){
 const [state,set]=useState(starting)
 const {step,progress,short,elapsed,paused,completed}=model||state
 const change=patch=>set(prev=>({...prev,...patch}))
 const focusLength=(short?20:35)*60
 useEffect(()=>{
  if(model)return
  if(step==='note'){
   const at=Date.now()
   const handle=setInterval(()=>{
    const p=(Date.now()-at)/5400
    change(p<1.47?{progress:p}:{step:'plan',progress:1.47})
   },45)
   return ()=>clearInterval(handle)
  }
  if(step==='focus'&&!paused){
   const start=Date.now()-state.elapsed*1000
   const handle=setInterval(()=>{
    const elapsed=Math.floor((Date.now()-start)/1000)
    change(elapsed>=focusLength?{step:'today',completed:true}:{elapsed})
   },250)
   return ()=>clearInterval(handle)
  }
 },[step,paused,focusLength,model])
 const pending=step==='note', ready=step!=='idle'&&!pending
 const message=short?'Outline CS 101 assignment':'Return headphones'
 const done=()=>change({completed:true,step:'today'})
 const words=transcript.split(' ')
 const plan=()=>{
  if(completed)set(starting)
  else change({step:'plan'})
 }
 return <div className="lab-uni">
  <div className="u-layout">
   <div className="u-story">
    <div className="u-wordmark"><Pip ready={false} wave={0}/>UniMate</div>
    <div className="u-quote">{words.map((word,i)=><span key={i} style={{opacity:pending&&i>progress*words.length ? .28 : 1}}>{word} </span>)}</div>
    <div className="u-sub">Sample voice note</div>
   </div>
   <div className="u-device">
    <div className="u-status"><span>{short?'1:35':'1:13'}</span><i/><span>▮▮▮ &nbsp; ▰</span></div>
    <div className="u-body">
     <div className="u-head">{step==='today'?'Today’s plan':step==='focus'?'Focus':'Hey, I’m Pip.'}
      <button type="button" aria-label="Restart example" onClick={()=>set(starting)}>↻</button>
     </div>
     <div className="u-strip"><span>◷</span> {short?25:47} min free until CHEM 110 Lab</div>
     {step==='idle'&&<div className="u-start">
       <Pip ready={false} wave={0}/><div className="u-title">What’s on your mind?</div>
       <div>Say it all. I’ll pick one thing.</div>
       <button className="u-mic" onClick={()=>change({step:'note'})} aria-label="Play sample note">
        <svg width="37" height="37" viewBox="0 0 32 32" fill="none" stroke="white" strokeWidth="2.4" strokeLinecap="round"><rect x="11" y="3" width="10" height="16" rx="5"/><path d="M7 14a9 9 0 0 0 18 0M16 24v5M12 29h8"/></svg>
       </button>
       <button onClick={()=>change({step:'note'})}>Use sample voice note</button>
      </div>}
     {pending&&<div className="u-heard">
      <Pip ready={false} wave={Math.sin(progress*29)}/>
      {progress<1?<><div className="u-wave">{Array.from({length:43},(_,i)=>
       <i key={i} style={{height:5+Math.abs(Math.cos(i*28+progress*54)*Math.sin(i/14+progress*11))*46}}/>)}</div>
       <div className="u-card">{words.slice(0,Math.floor(progress*words.length)+1).join(' ')}</div></>:
       <div className="u-card"><div className="u-label">Pip is working</div>
        {['Heard you','Pulled out 3 tasks','Ranked against 5 rules','Wrote your plan'].map((label,i)=>
         <div className="u-check" key={label} style={{opacity:progress>=1+i*.117?1:.22}}>✓ &nbsp; {label}</div>)}
       </div>}
     </div>}
     {step==='plan'&&<>
      <div className="u-rec"><Pip wave={0} ready/><span>{short?'Here’s what still fits.':'Let’s protect your refund.'}</span></div>
      <div className="u-card">
       <div className="u-label">Do now · {short?20:35} minutes</div>
       <div className="u-title">{message}</div>
       <div className="u-why">{short?'The return takes 35 minutes. Start the outline for tomorrow’s assignment before lab.':'Your $79 refund expires at 5 PM, just as your lab ends. Grab the headphones and receipt now.'}</div>
       <div className="u-chips">{(short?['Due tomorrow','Fits now']:['$79 at risk','Class clash','Fits now']).map(x=><span key={x}>{x}</span>)}</div>
       <button className="u-main" onClick={()=>change({step:'focus',elapsed:0,paused:false})}>Start now</button>
       <button className="u-alt" onClick={()=>change({short:!short})}>{short?'I have 47 minutes':'I only have 25 minutes'}</button>
      </div>
      <button className="u-today" onClick={()=>change({step:'today'})}>See today’s plan &nbsp; →</button>
     </>}
     {step==='focus'&&<div className="u-start">
       <div className="u-dial" style={{'--elapsed':elapsed/focusLength*360+'deg'}}><span>{clock(focusLength-elapsed)}</span></div>
       <div className="u-title">{message}</div>
       <button className="u-main" onClick={()=>change({paused:!paused})}>{paused?'Resume':'Pause'}</button>
       <button className="u-alt" onClick={done}>Done early</button>
      </div>}
     {step==='today'&&<div className="u-list">
      {tasks.map(([at,task,len],i)=><div className="u-slot" key={at}>
       <span>{!i&&short?'1:35':at}</span><div className="u-task">{i?task:message}<div>{!i&&short?'20 min':len}</div></div>{!i&&completed&&<span className="u-ok">✓</span>}
      </div>)}
      <button className="u-main" onClick={plan}>{completed?'Try again':'Back to Pip'}</button>
     </div>}
    </div>
    <div className="u-home"/>
   </div>
  </div>
 </div>
}
