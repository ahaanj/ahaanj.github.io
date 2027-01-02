import Script from 'next/script'

export function PixelAccent({children}:{children:React.ReactNode}){
 return <strong className="pixel-accent">{children}<span className="glints" aria-hidden="true"><i/><i/><i/><i/><i/><i/></span></strong>
}

function ThemeToggle(){
 return <button className="theme" aria-label="Dark mode" aria-pressed="false" title="Toggle dark mode">
  <svg aria-hidden viewBox="0 0 24 24" width="19" height="19" stroke="currentColor" strokeWidth="1.75" fill="none" strokeLinecap="round" strokeLinejoin="round">
    <path className="moon" d="M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z"/>
    <g className="sun"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5"/></g>
  </svg>
 </button>
}

export function Header({room=false}){
 const monogram=<svg width="40" height="32" viewBox="0 0 50 40" fill="none" stroke="currentColor" strokeWidth="6" aria-hidden><path d="M4 35 15 5h2l11 30M8 25h16M31 7h12v17q0 12-11 10"/></svg>
 return <header className="flex items-center justify-between">
  {room?<a className="brand" href="/" aria-label="Ahaan Jacob home">{monogram}</a>:
    <button className="brand" data-reveal="" aria-label="Replay landing page animation" title="Replay animation">{monogram}</button>}
  <nav className="flex items-center gap-6 sm:gap-9" aria-label="Main">
   {['Experience','Projects','Jacob Tower','Gameroom','Contact'].map(label=>{
    const isRoom=label==='Gameroom'
    return <a data-reveal={room?undefined:''} key={label} aria-label={label}
      aria-current={room&&isRoom?'page':undefined}
      href={label==='Jacob Tower'?'/':isRoom?'/gameroom/':(room?'/simple/':'')+'#'+label.toLowerCase()}>
      {label==='Jacob Tower'?<PixelAccent><span className="tower-first">Jacob </span>Tower</PixelAccent>:label}
    </a>
   })}
   <ThemeToggle/>
  </nav>
 </header>
}

export function RooftopCourt({children}:{children?:React.ReactNode}){
 return <><canvas id="hoops" aria-hidden="true"/>
 {children}<CourtControls/></>
}

function CourtControls(){
 return <figure className="court" aria-label="Rooftop Hoops">
  <canvas id="shots" aria-hidden="true"/>
  <button id="ball" aria-label="Aim basketball" aria-describedby="court-help"/>
  <button id="exit-game" aria-keyshortcuts="Escape">
   <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="m3 3 10 10M13 3 3 13"/></svg>
   Exit game
  </button>
  <button id="runner" aria-label="Send Batman to the next rooftop">
   <canvas width="40" height="34" aria-hidden="true"/>
  </button>
  <figcaption>
    <span className="hint" data-reveal="">Drag to shoot ↗</span>
    <span className="score">Streak 0 · Best 0</span>
  </figcaption>
  <span className="sr-only" id="court-help">Start on the ball. Drag up and right to aim. Drag farther for more power. The white dots show the flight path. Release to shoot. Left and right change the angle. Up and down change power. Space or Enter shoots. Escape exits the game.</span>
  <span className="sr-only" role="status" aria-live="polite" id="court-result"/>
 </figure>
}

export function SiteScripts(){
 return <><Script src="/effects.js" strategy="afterInteractive"/><Script src="/court.js" type="module" strategy="afterInteractive"/></>
}
