import {useEffect,useState} from 'react'
import {displays,projectPath} from './catalog'
import {pad} from './film'

export function ProjectOverview({index,stage,watch,lower,change}:{
 index:number,stage:'rising'|'up'|'lowering',watch:()=>void,lower:()=>void,change:(step:number)=>void
}){
 const film=displays[index]
 const [expanded,expand]=useState(false)
 const [result,report]=useState('')
 const raised=stage==='up'
 async function copy(){
  const url=new URL(projectPath(film),location.origin).href
  try{
   await navigator.clipboard.writeText(url)
   report('Copied')
  }catch{report(url)}
 }
 useEffect(()=>{
  if(result!=='Copied')return
  const reset=setTimeout(()=>report(''),2300)
  return ()=>clearTimeout(reset)
 },[result])
 return <section className="controls overview" aria-label={film.name}>
  <div className="project-heading" aria-live="polite">
   <small>Project {pad(index+1)} / {pad(displays.length)} · 00:{pad(film.duration)}</small>
   <div><h2>{film.name}</h2>{film.award&&<span>{film.award}</span>}</div>
   <p>{film.summary}</p>
  </div>
  {expanded&&raised&&<div className="contribution" id="contribution">
   <p>{film.contribution}</p>
   <div>{film.stack}</div>
   {film.source&&<a href={film.source} target="_blank" rel="noreferrer">GitHub ↗</a>}
  </div>}
  <div className="demo-actions">
   <button className="open" disabled={!raised} onClick={watch}>
    {raised?<><span aria-hidden>▶</span>Watch demo</>:stage==='lowering'?'Submerging…':'Raising display…'}
   </button>
   {raised&&<>
    <a href={film.url} target="_blank" rel="noreferrer">{film.action} ↗</a>
    <button className="disclose" aria-expanded={expanded} aria-controls={expanded?'contribution':undefined} onClick={()=>expand(!expanded)}>Project details <span aria-hidden>{expanded?'−':'+'}</span></button>
    <button className="copy-link" onClick={copy} aria-live="polite">{result==='Copied'?'Copied ✓':'Copy link'}</button>
   </>}
  </div>
  {result&&result!=='Copied'&&raised&&<label className="copy-manually">Copy this link
   <input readOnly autoFocus onFocus={e=>e.target.select()} value={result}/></label>}
  <div className="tools">
   <button aria-label="Previous project" onClick={()=>change(-1)}>←</button>
   <button className="lower" onClick={lower}>↓ &nbsp;Lower</button>
   <button aria-label="Next project" onClick={()=>change(1)}>→</button>
  </div>
 </section>
}
