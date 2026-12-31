import {useState,useRef,useEffect} from 'react'
import {experience,education} from '../content'
import {displays as films} from './catalog'
import {pad} from './film'
import {issues} from './issues'
import {diagrams} from './diagrams'

export type Page={kind:'desk',job?:string}|{kind:'news',id:number}|{kind:'detect',id:number,step?:number}
type Watch=(id:number,start:number)=>void
const skills=Array.from(new Set(films.flatMap(f=>f.stack.split(' · '))))
// Index into the same chapter lists the films and diagram use.
const examples:Record<string,Record<string,number>>={
 keynote:{JavaScript:2,'Node.js':4,'PDF.js':1,'Transformers.js':3},
 unimate:{SwiftUI:2,TypeScript:1,'Snowflake Cortex':1},
 phantom:{JavaScript:1,React:2,'MapLibre GL':0,'Turf.js':1,jsPDF:4},
 dynamic:{'C#':1,WPF:0,XAML:3},
 flight:{Arduino:0,'C++':2,GPS:3,'SD storage':2}
}
const nodeIcons=[
 'M4 5h16v14H4z M9 5v14m4-10h4m-4 4h4',
 'M4 6c0-4 16-4 16 0s-16 4-16 0v12c0 4 16 4 16 0V6M4 12c0 4 16 4 16 0',
 'M3 4h7v6H3z M14 14h7v6h-7z M10 7h7v7 M6 10v7h8',
 'M5 20V9m7 11V4m7 16v-7',
 'M4 3h12l4 4v14H4z M8 11h8m-8 4h6m1-12v5h5'
]
function Detective({id,watch,initial}:{id:number,watch:Watch,initial:number}){
 const f=films[id],[index,select]=useState(initial)
 const steps=diagrams[f.file]
 const [label,time]=f.chapters[index],step=steps[index]
 const link=f.file==='keynote'&&index===2?f.source+'/blob/main/match-figures.mjs#L92-L192':f.source
 return <div className="detective">
  <small>Detective Mode / System diagram</small>
  <h2>{f.name}</h2><p>{f.summary}</p>
  <div className="blueprint" role="group" aria-label="Architecture steps">
   {steps.map(([name],i)=><button key={name} aria-pressed={i===index} onClick={()=>select(i)}>
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden><path d={nodeIcons[i]}/></svg>
    <b>{name}</b><span>{f.chapters[i][0]}</span>
   </button>)}
  </div>
  <section key={index} aria-live="polite">
   <small>Step {index+1} of {steps.length}</small><h3>{label}</h3><p>{step[1]}</p>
   <details><summary>Engineering notes</summary><p>{step[2]}</p>
    <p>{f.stack}</p>
    {link&&<a href={link} target="_blank" rel="noreferrer">View {link===f.source?'project':'matcher'} on GitHub ↗</a>}
   </details>
   <button className="archive-primary" onClick={()=>watch(id,time)}>▶ &nbsp; Watch from 00:{pad(time)}</button>
  </section>
  <p className="archive-credit">{f.contribution} {f.caption}</p>
 </div>
}

export default function Library({page,close,watch}:{page:Page,close:()=>void,watch:Watch}){
 const [current,go]=useState(page),[tab,select]=useState('Experience'),[skill,choose]=useState(skills[0])
 const [history,remember]=useState<{page:Page,offset:number,tab:string}[]>([])
 const restore=useRef<number|null>(null)
 const top=useRef<HTMLDivElement>(null)
 useEffect(()=>{
  const modal=top.current?.closest('dialog')
  if(restore.current!==null)modal?.scrollTo(0,restore.current)
  else if(current.kind==='desk'&&current.job)modal?.querySelector('[data-job="'+current.job+'"]')?.scrollIntoView({block:'center'})
  else modal?.scrollTo(0,0)
  restore.current=null
  top.current?.focus({preventScroll:true})
 },[current])
 function open(next:Page){
  remember([...history,{page:current,offset:top.current?.closest('dialog')?.scrollTop??0,tab}])
  if(next.kind==='desk')select('Experience')
  go(next)
 }
 function back(){
  const prior=history[history.length-1]
  restore.current=prior.offset;go(prior.page);select(prior.tab);remember(history.slice(0,-1))
 }
 function actions(id:number,step=0){return <div className="archive-actions">
  <button onClick={()=>watch(id,films[id].chapters[step][1])}>▶ &nbsp;Watch demo</button>
  <button onClick={()=>open({kind:'detect',id,step})}>Detective Mode →</button>
 </div>}
 const issue=issues[current.kind==='news'?current.id:0]
 const related=films.findIndex(f=>f.file===issue.file)
 return <div className="archive-body" tabIndex={-1} ref={top}>
  <div className="archive-top">
   {history.length?<button onClick={back}>← Back</button>:<small>Jacob Tower &nbsp; / &nbsp; Archive</small>}
   <button onClick={close} aria-label="Close archive">✕</button>
  </div>
  {current.kind==='detect'?<Detective id={current.id} watch={watch} initial={current.step??0}/>:
   current.kind==='desk'?<div className="desk">
    <small>Batcomputer / Personnel</small><h2>Ahaan Jacob</h2>
    <nav>{['Experience','Education','Skills'].map(name=>
     <button key={name} aria-pressed={tab===name} onClick={()=>select(name)}>{name}</button>)}</nav>
    {tab==='Experience'?experience.map(job=><section key={job.name} data-job={job.name}>
     <small>{job.date}</small><h3>{job.name}</h3><b>{job.detail}</b>
     <p>{job.summary} {job.more}</p>
     {job.link&&<a target="_blank" rel="noreferrer" href={job.link}>Visit organization ↗</a>}
     {job.name==='FinTech Nexus'&&!history.some(h=>h.page.kind==='news')&&<button onClick={()=>open({kind:'news',id:2})}>Read in the Gazette →</button>}
    </section>):tab==='Education'?education.map(([school,degree,date])=><section key={school}>
     <small>{date}</small><h3>{school}</h3><p>{degree}</p></section>):<>
     <div className="skill-list">{skills.map(s=><button key={s} aria-pressed={s===skill} onClick={()=>choose(s)}>{s}</button>)}</div>
     <div aria-live="polite">{films.map((film,id)=>skill in examples[film.file]&&
      <section className="related" key={film.file}>
       <img alt="" src={'/demos/'+film.file+'.jpg'}/>
       <div><small>{skill} · {film.chapters[examples[film.file][skill]][0]}</small>
        <h3>{film.name}</h3><p>{film.summary}</p>{actions(id,examples[film.file][skill])}</div>
      </section>)}</div>
    </>}
   </div>:<>
    <nav>{issues.map((entry,i)=><button key={entry.title} aria-pressed={i===current.id} onClick={()=>go({kind:'news',id:i})}>{entry.title}</button>)}</nav>
    <article className="gazette">
     <h2>Gotham Gazette</h2><small>{issue.tag} &nbsp; · &nbsp; {issue.dateline}</small>
     <h3>{issue.headline.join(' ')}</h3>
     {issue.file&&<img alt={issue.title+' project'} src={'/demos/'+issue.file+'.jpg'}/>}
     {issue.body.map(p=><p key={p}>{p}</p>)}
     <a href={issue.link} rel="noreferrer" target="_blank">{issue.source} ↗</a>
     {issue.file==='phantom'&&<a href={films[related].url} target="_blank" rel="noreferrer">Explore the map ↗</a>}
     {related>=0?actions(related):<div className="archive-actions"><button onClick={()=>open({kind:'desk',job:'FinTech Nexus'})}>FinTech Nexus on the Batcomputer →</button></div>}
    </article>
   </>}
 </div>
}
