type Item = {name:string, detail:string, date:string, summary:string, more?:string, link?:string, logo?:string}
export const contacts = [
 ['Email','mailto:ahaanjacob@gmail.com'],
 ['GitHub','https://github.com/ahaanj'],
 ['LinkedIn','https://www.linkedin.com/in/ahaan-jacob/']
] as const
export const experience:Item[] = [
 {name:'UW Blueprint',detail:'Incoming Software Developer',date:'Winter 2027',
 logo:'bp.svg',link:'https://uwblueprint.org/',
 summary:'Joining UW Blueprint in W27 to build software.'},
 {name:'WinWin Marketing',detail:'Software Engineer',date:'Jun 2025 – Present',
 logo:'win.svg',link:'https://winwinmarketing.ca/',
 summary:'Built an AI hub for 4,000+ RE/MAX agents across the GTA.',
 more:'I also built a custom door configurator and automated billing for SNB Doors. Monthly orders doubled and revenue grew by over $10,000 a month.'},
 {name:'FinTech Nexus',detail:'Co-Founder & COO',date:'Jul 2024 – Present',
 logo:'fin.jpg',link:'https://fintechnexus.ca/',
 summary:'Raised funds to back student founders and launched Nexus VC.',
 more:'I led a team of 50+ serving over 1,000 student founders. Our accelerator event with the University of Toronto drew 600+ registrants worldwide and was backed by the ICUBE startup accelerator.'},
 {name:'Weve',detail:'Software Engineer',date:'May 2024 – Sep 2025',
 summary:'Built local event discovery tools for a beta with 5,000+ pre-registrations.',
 more:'I coordinated web and mobile development and built map filters, saved pins and event submissions with React Native and Supabase.'},
 {name:'STEM Fellowship',detail:'Web Developer',date:'Sep 2024 – Feb 2025',
 logo:'stem.png',link:'https://www.stemfellowship.org/',
 summary:'Rebuilt the website for 1,000+ active users.'}
]
export const projects:Item[]=[
 {name:'UniMate',detail:'Winner at PivotHacks',date:'Sep 2026',summary:'A brain dump style student planner that turns spoken notes into organized tasks.',
 link:'https://github.com/rayanali2/pip-pivothacks'},
 {name:'Phantom',detail:'Winner at Ignition Hacks',date:'Aug 2026',summary:'An interactive map for auditing forest carbon projects with satellite data.',
 link:'https://github.com/DraxAgon/IgnitionHackv7'},
 {name:'Dynamic Bar',detail:'',date:'Windows 11',summary:'A compact desktop bar for timers, music controls and a teleprompter.',
 link:contacts[1][1]+'/dynamicbar'},
 {name:'Rocket Flight Computer',detail:'',date:'Jun 2025',summary:'An Arduino flight computer that records motion, air pressure and GPS data.'}
]
export const education=[
 ['University of Waterloo','Bachelor of Computer Science','2026 – 2031'],
 ['Wilfrid Laurier University','Bachelor of Business Administration','2026 – 2031']
]
