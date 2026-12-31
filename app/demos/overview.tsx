import {useEffect,useState} from 'react'
import {displays,projectPath} from './catalog'
import {pad} from './film'
import {contactMarks} from '../content'

export function ProjectGitHub({index}:{index:number}){
 const film=displays[index]
 return film.source&&<a className="project-github" href={film.source} target="_blank" rel="noreferrer"
  aria-label={film.name+' on GitHub'}>
  <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path fillRule="evenodd" d={contactMarks.GitHub}/></svg>
  GitHub <svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden><path d="M3 13 13 3M3 3h10v10"/></svg>
 </a>
}

export function ProjectOverview({index,stage,watch,lower,change,detect}:{
 index:number,stage:'rising'|'up'|'lowering',watch:()=>void,lower:()=>void,change:(step:number)=>void,detect:()=>void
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
   <div>
    <h2>{film.name}</h2>
    {film.award&&<span>{film.award}</span>}
    <ProjectGitHub index={index}/>
   </div>
   <p>{film.summary}</p>
  </div>
  {expanded&&raised&&<div className="contribution" id="contribution">
   <p>{film.contribution}</p>
   <div>{film.stack}</div>
  </div>}
  <div className="demo-actions">
   <button className="open" disabled={!raised} onClick={watch}>
    {raised?<><span aria-hidden>▶</span>Watch demo</>:stage==='lowering'?'Submerging…':'Raising display…'}
   </button>
   {raised&&<>
    <a href={film.url} target="_blank" rel="noreferrer">{film.action} ↗</a>
    <button onClick={detect} className="detect-link">Detective Mode</button>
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
