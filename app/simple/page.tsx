import {contacts,contactMarks,experience,education} from '../content'
import {Header,RooftopCourt,SiteScripts} from '../site'
import ProjectList from './projects'
import './simple.css'

export const metadata={title:'Ahaan Jacob — Simple View'}
const paths={
 Arrow:'M5 19 19 5M6 5h13v13'
}
function Icon({name}:{name:keyof typeof paths}){
 return <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]}/></svg>
}
function CompanyLogo({file}:{file?:string}){
 return file?<img className="logo" data-file={file} width="40" height="40" src={'/logos/'+file} alt=""/>:
 <span className="logo weve"><svg viewBox="0 0 32 32" aria-hidden><path d="M4 10q5 25 12 2 6 21 12-2" stroke="white" fill="none" strokeWidth="4" strokeLinecap="round"/></svg></span>
}
function Experience(){
 return experience.map(item=>{
 const logo=<CompanyLogo file={item.logo}/>
 const row=<>
 {item.link?<a className="mark" href={item.link} aria-label={item.name+' website'}>{logo}</a>:logo}
 <span className="title">
 {item.link?<a className="external" href={item.link} aria-label={item.name+' website'}>
  {item.name}<Icon name="Arrow"/>
 </a>:item.name}
 {item.detail&&<span className="role">{item.detail}</span>}</span>
 <time>{item.date}</time>
 <span className="desc">{item.summary}</span>
 </>
 return item.more?<details key={item.name}>
   <summary>{row}<span className="plus" aria-hidden/></summary>
   <div className="more">{item.more}</div>
 </details>:<div className="single-row" key={item.name}>{row}</div>
 })
}
function Links(){
 return <div className="links" data-reveal="">{contacts.map(([name,url])=>
  <a href={url} key={name} aria-label={name} title={name}>
   <svg aria-hidden="true" width="23" height="23" viewBox="0 0 24 24" fill="currentColor">
    <path fillRule="evenodd" d={contactMarks[name]}/>
   </svg>
  </a>)}</div>
}
export default function Home(){
 return <main>
 <div className="landing" id="top">
 <RooftopCourt>
 <canvas id="cursor-light" aria-hidden="true"/>
 <Header/>
 <section className="hero relative">
 <h1 data-reveal="">Ahaan Jacob</h1>
 <p data-reveal="">I'm currently taking on two degrees at once, computer science at <strong>Waterloo</strong> and business at <strong>Laurier</strong>.</p>
 <p data-reveal="">I'm passionate about machine learning and love building AI tools.</p>
 <p className="availability" data-reveal="">
  <svg aria-hidden="true" viewBox="0 0 10 10" width="10" height="10"><path fill="currentColor" d="M2 0h6v2h2v6H8v2H2V8H0V2h2Z"/></svg>
  <span>Seeking <strong>Summer 2027<span className="glints" aria-hidden="true"><i/><i/><i/><i/><i/><i/></span></strong> internship opportunities</span>
 </p>
 <Links/>
 </section></RooftopCourt>
 <a className="scroll-cue" href="#experience" aria-label="Scroll to experience" data-reveal="">
  <svg aria-hidden width="32" height="32" viewBox="0 0 16 16" fill="currentColor" shapeRendering="crispEdges">
   <path d="M7 1h2v10h1v-1h1V9h1V8h1V7h2v2h-1v1h-1v1h-1v1h-1v1h-1v1H9v1H7v-1H6v-1H5v-1H4v-1H3v-1H2V9H1V7h2v1h1v1h1v1h1v1h1Z"/>
  </svg>
 </a>
 </div>
 <div className="reading">
 <section id="experience"><h2>Experience</h2><Experience/></section>
 <section id="projects"><h2>Selected projects</h2><a href="/" className="all">Explore Jacob Tower <Icon name="Arrow"/></a><ProjectList/>
 <a className="all" href={contacts[1][1]}>View all projects on GitHub <Icon name="Arrow"/></a></section>
 <section><h2>Education</h2>{education.map(([name,degree,date])=><div className="school" key={name}><strong>{name}</strong><time>{date}</time><div className="desc">{degree}</div></div>)}</section>
 <footer id="contact"><h2>Get in touch</h2><p>Have a project in mind or just want to say hi?</p><Links/>
 <div className="end flex justify-between"><span>© {new Date().getFullYear()} Ahaan Jacob</span><a href="#">Back to top ↑</a></div></footer>
 </div><SiteScripts/></main>
}
