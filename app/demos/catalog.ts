import {projects} from '../content'

export type Film={
 name:string
 file:string
 source?:string
 action:string
 url:string
 summary:string
 chapters:readonly (readonly [string,number])[]
 duration:number
}

function project(name:string,file:string,action:string,duration:number,summary:string,chapters:Film['chapters']):Film {
 return {name,file,source:projects.find(p=>p.name===name)?.link,action,duration,summary,chapters,
  url:file==='phantom'?'/demos/phantom/index.html':'/demos/play/'+file+'/'}
}

// Hatch order: rear, left, near left, right, near right.
export const films:Film[]=[
 {
  name:'Keynote Study',file:'keynote',action:'Open app',url:'https://keynote-study-production.up.railway.app/',
  summary:'Study textbook terms by typing, recalling definitions and identifying diagrams.',
  chapters:[['Explore anatomy',0],['Import PDF',4],['Match diagrams',9],['Practice recall',20],['Share deck',32]],
  duration:36
 },
 project('UniMate','unimate','Try planner',28,
  'Try the iOS planner in a browser preview using a sample voice note. Change the time before class to see how Pip adjusts the plan.',
  [['Voice note',0],['Rank tasks',7],['Change time',11],['Start focus',16],['Today’s plan',21]]),
 project('Phantom','phantom','Open map',25,
  'Explore the working map. This example compares a fictional project with measured forest loss.',
  [['Choose reserve',0],['Verify',5],['Compare years',10],['View findings',15],['PDF report',19]]),
 project('Dynamic Bar','dynamic','Try the bar',24,
  'The film uses Windows controls. The browser preview includes a timer, calculator, teleprompter, sample music and weather.',
  [['Open bar',0],['Timer',3],['Calculator',7],['Teleprompter',13],['Collapse',21]]),
 project('Rocket Flight Computer','flight','Try replay',24,
  'Explore simulated readings in the Arduino logger’s format or open your own compatible log locally.',
  [['Ascent',0],['Pressure',6],['SD log',9],['Descent',13],['Scrub replay',18]])
]
