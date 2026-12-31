export type Film={
 name:string
 slug:string
 file:string
 date:string
 award?:string
 source?:string
 action:string
 url:string
 summary:string
 contribution:string
 stack:string
 caption:string
 chapters:readonly (readonly [string,number])[]
 duration:number
}

export const projectPath=(film:Film)=>'/projects/'+film.slug+'/'

// The slug is the public address. File keys also identify the original media and watch links.
export const films:Film[]=[
 {
  name:'Keynote Study',slug:'keynote-study',file:'keynote',date:'Web app',
  source:'https://github.com/ahaanj/keynote-study',action:'Open app',url:'https://keynote-study-production.up.railway.app/',
  summary:'Turn textbook pages into study cards and practice explaining each term in your own words.',
  contribution:'I built the typing and recall exercises, textbook importer and diagram matching, then added shareable decks.',
  stack:'JavaScript · Node.js · PDF.js · Transformers.js',
  caption:'Follow an anatomy deck from PDF import through diagram matching, recall and sharing.',
  chapters:[['Explore anatomy',0],['Import PDF',4],['Match diagrams',9],['Practice recall',20],['Share deck',32]],
  duration:36
 },
 {
  name:'UniMate',slug:'unimate',file:'unimate',date:'Sep 2026',award:'Winner at PivotHacks',
  source:'https://github.com/rayanali2/pip-pivothacks',action:'Try planner',url:'/demos/play/unimate/',
  summary:'A student planner that turns spoken notes into a prioritized plan for the day.',
  contribution:'I added calendar and reminder actions to our iOS planner and helped connect the app to Snowflake.',
  stack:'SwiftUI · TypeScript · Snowflake Cortex',
  caption:'The browser preview uses a sample voice note. Change the time before class to see how the plan adjusts.',
  chapters:[['Voice note',0],['Rank tasks',7],['Change time',11],['Start focus',16],['Today’s plan',21]],duration:28
 },
 {
  name:'Phantom',slug:'phantom',file:'phantom',date:'Aug 2026',award:'Winner at Ignition Hacks',
  source:'https://github.com/DraxAgon/IgnitionHackv7',action:'Open map',url:'/demos/phantom/index.html',
  summary:'An interactive map for auditing forest carbon projects with satellite data.',
  contribution:'Our team compared forest loss inside project boundaries with similar unprotected areas. The map shows the difference over time and exports a report.',
  stack:'React · MapLibre GL · Turf.js · jsPDF',
  caption:'Explore the working map. This example compares a fictional project with measured forest loss.',
  chapters:[['Choose reserve',0],['Verify',5],['Compare years',10],['View findings',15],['PDF report',19]],duration:25
 },
 {
  name:'Dynamic Bar',slug:'dynamic-bar',file:'dynamic',date:'Windows 11',
  source:'https://github.com/ahaanj/dynamicbar',action:'Try the bar',url:'/demos/play/dynamic/',
  summary:'A compact desktop bar for timers, music controls and a teleprompter.',
  contribution:'I built a Windows toolbar that expands into individual tools, then folds away so you can stay in your current window.',
  stack:'C# · WPF · XAML',
  caption:'The film shows the Windows controls. The browser preview includes a timer, calculator, teleprompter, sample music and weather.',
  chapters:[['Open bar',0],['Timer',3],['Calculator',7],['Teleprompter',13],['Collapse',21]],duration:24
 },
 {
  name:'Rocket Flight Computer',slug:'rocket-flight-computer',file:'flight',date:'Jun 2025',
  action:'Try replay',url:'/demos/play/flight/',
  summary:'An Arduino flight computer that records motion, air pressure and GPS data.',
  contribution:'I built a flight logger that writes sensor readings to an SD card. The replay lets you scrub through a flight and inspect the readings at each point.',
  stack:'Arduino · C++ · GPS · SD storage',
  caption:'Explore simulated readings in the Arduino logger’s format or open your own compatible log locally.',
  chapters:[['Ascent',0],['Pressure',6],['SD log',9],['Descent',13],['Scrub replay',18]],duration:24
 }
]

// The physical hatches run rear, left, near left, right, near right.
export const displays=['keynote','unimate','phantom','dynamic','flight'].map(key=>films.find(f=>f.file===key)!)
