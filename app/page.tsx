import {contacts,contactMarks,experience,projects,education} from './content'
import {Header,RooftopCourt,SiteScripts} from './site'
const paths={
 GitHub:'M9 22v-4c-4 1-4-2-6-3m12 7v-4q0-2-1-2c4-.5 7-2 7-7q0-2-2-4l-.1-3q-2 0-4 1a15 15 0 00-6 0Q7 2 5 2L5 5Q3 7 3 9c0 5 3 6.5 7 7q-1 0-1 2',
 Arrow:'M5 19 19 5M6 5h13v13'
}
function Icon({name}:{name:keyof typeof paths}){
 return <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]}/></svg>
}
function CompanyLogo({file}:{file?:string}){
 return file?<img className="logo" data-file={file} width="40" height="40" src={'/logos/'+file} alt=""/>:
 <span className="logo weve"><svg viewBox="0 0 32 32" aria-hidden><path d="M4 10q5 25 12 2 6 21 12-2" stroke="white" fill="none" strokeWidth="4" strokeLinecap="round"/></svg></span>
}
function Rows({work=false}){
 return (work?experience:projects).map(item=>{
 const logo=<CompanyLogo file={item.logo}/>
 const row=<>
 {work&&(item.link?<a className="mark" href={item.link} aria-label={item.name+' website'}>{logo}</a>:logo)}
 <span className="title">
 {item.link?<a className="external" href={item.link} aria-label={item.name+(work?' website':' on GitHub')}>
  {!work&&<Icon name="GitHub"/>}{item.name}<Icon name="Arrow"/>
 </a>:item.name}
 {item.detail&&<span className={work?'role':'award'}>{item.detail}</span>}</span>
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
 </section></RooftopCourt></div>
 <div className="reading">
 <section id="experience"><h2>Experience</h2><Rows work/></section>
 <section id="projects"><h2>Selected projects</h2><a href="/demos/" className="all">▶ Watch project demos</a><Rows/>
 <a className="all" href={contacts[1][1]}>View all projects on GitHub <Icon name="Arrow"/></a></section>
 <section><h2>Education</h2>{education.map(([name,degree,date])=><div className="school" key={name}><strong>{name}</strong><time>{date}</time><div className="desc">{degree}</div></div>)}</section>
 <footer id="contact"><h2>Get in touch</h2><p>Have a project in mind or just want to say hi?</p><Links/>
 <div className="end flex justify-between"><span>© {new Date().getFullYear()} Ahaan Jacob</span><a href="#">Back to top ↑</a></div></footer>
 </div><SiteScripts/></main>
}
