type Item = {name:string, detail:string, date:string, summary:string, more?:string, link?:string, logo?:string}
export const contactMarks={
 Email:'M0 5.5C0 3.44 2.35 2.26 4 3.5l8 6 8-6c1.65-1.24 4-.06 4 2v13.8c0 .94-.76 1.7-1.7 1.7H19V10.25l-7 5.25-7-5.25V21H1.7A1.7 1.7 0 0 1 0 19.3Z',
 GitHub:'M12 .3A12 12 0 0 0 8.21 23.69c.6.11.82-.26.82-.58v-2.23c-3.34.72-4.04-1.42-4.04-1.42-.55-1.39-1.34-1.76-1.34-1.76-1.09-.75.08-.73.08-.73 1.2.09 1.84 1.24 1.84 1.24 1.07 1.84 2.81 1.31 3.5 1 .11-.78.42-1.31.76-1.61-2.66-.3-5.46-1.33-5.46-5.93 0-1.31.47-2.38 1.24-3.22-.12-.3-.54-1.52.12-3.18 0 0 1.01-.32 3.3 1.23a11.4 11.4 0 0 1 6 0c2.29-1.55 3.3-1.23 3.3-1.23.66 1.66.24 2.88.12 3.18.77.84 1.23 1.91 1.23 3.22 0 4.61-2.8 5.62-5.47 5.92.43.37.82 1.1.82 2.22v3.3c0 .32.22.69.83.57A12 12 0 0 0 12 .3Z',
 LinkedIn:'M1.8 0h20.4A1.8 1.8 0 0 1 24 1.8v20.4a1.8 1.8 0 0 1-1.8 1.8H1.8A1.8 1.8 0 0 1 0 22.2V1.8A1.8 1.8 0 0 1 1.8 0ZM5.34 3.22a2.08 2.08 0 1 0 0 4.16 2.08 2.08 0 0 0 0-4.16ZM3.55 9h3.58v11.45H3.55Zm5.8 0h3.42v1.56h.05c.47-.9 1.64-1.85 3.38-1.85 3.62 0 4.29 2.38 4.29 5.48v6.26h-3.57V14.9c0-1.33-.03-3.04-1.86-3.04-1.86 0-2.15 1.45-2.15 2.95v5.64H9.35Z'
}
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
