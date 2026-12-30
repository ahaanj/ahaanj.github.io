'use client'

import {useState} from 'react'
import {films} from '../demos/catalog'
import FilmPlayer from '../demos/film'
import {contactMarks} from '../content'

export default function ProjectList(){
 const [current,setCurrent]=useState('')
 return films.map(film=>{
  const open=current===film.slug
  return <article className="single-row project" key={film.slug} id={film.slug}>
   <h3 className="title">
    {film.source?<a className="external" href={film.source} aria-label={film.name+' on GitHub'}>
     <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d={contactMarks.GitHub}/></svg>
     {film.name}
     <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M5 19 19 5M6 5h13v13"/></svg>
    </a>:film.name}
    {film.award&&<span className="award">{film.award}</span>}
   </h3>
   <span className="project-date">{film.date}</span>
   <span className="desc">{film.summary}</span>
   <div className="project-links">
    <noscript><a href={'/demos/'+film.file+'.mp4'}>Watch demo</a></noscript>
    <button aria-expanded={open} onClick={e=>{
     const row=e.currentTarget.closest('article')!
     setCurrent(open?'':film.slug)
     // Collapsing another film above this row can otherwise push this control off screen.
     requestAnimationFrame(()=>{
      const top=row.getBoundingClientRect().top
      if(top<0||(!open&&top>innerHeight*.3))row.scrollIntoView({block:'start'})
     })
    }}><span aria-hidden>{open?'×':'▶'}</span>{open?'Close demo':'Watch demo'}</button>
    <a href={film.url} target="_blank" rel="noreferrer"
     onClick={e=>e.currentTarget.closest('article')?.querySelector('video')?.pause()}>{film.action} ↗</a>
   </div>
   {open&&<div className="inline-film"><FilmPlayer film={film}/></div>}
  </article>
 })
}
