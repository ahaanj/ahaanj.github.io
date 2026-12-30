import {Header,RooftopCourt,SiteScripts} from '../site'
import Script from 'next/script'

export const metadata={
 title:'Gameroom — Ahaan Jacob',
 description:'Play Rooftop Hoops or race across the city in Skyline Sprint.'
}

function PlayButton({parkour=false}){
 return <button className="launch-game" id={parkour?'play-parkour':'play-game'} aria-describedby={parkour?'parkour-instructions':'game-instructions'}>
  <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor" aria-hidden="true">
   <path d="M2 1h2v1h2v1h2v1h2v1h2v1h1v2h-1v1h-2v1H8v1H6v1H4v1H2Z"/>
  </svg>
  {parkour?'Play parkour':'Play basketball'}
 </button>
}

function SkylineSprint(){
 return <section className="game-feature parkour" aria-label="Skyline Sprint">
  <div className="run-stage">
   <canvas id="parkour" tabIndex={-1} aria-label="Skyline Sprint parkour course" aria-describedby="run-help"/>
   <div className="run-ui">
    <div className="run-toolbar">
     <div className="run-score">
      <strong id="run-roof">Roof 1 / 15</strong>
      <span className="run-gems"><i aria-hidden="true"/><span id="run-gems">0</span></span>
      <span id="run-time">0:00.0</span>
     </div>
     <button id="run-pause" aria-label="Pause game" aria-keyshortcuts="P" title="Pause (P)">
      <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M3 2h3v12H3zm7 0h3v12h-3z"/></svg>
     </button>
     <button id="run-exit" aria-keyshortcuts="Escape">× Exit game</button>
    </div>
    <div className="run-guidance">
     <span id="run-message" role="status" aria-live="polite"/>
     <span className="run-keys">← → Move　 Space Jump　 ↑ Hold to climb</span>
    </div>
    <div className="run-pad">
     <button data-move="left" aria-label="Move left">←</button>
     <button data-move="right" aria-label="Move right">→</button>
     <button data-move="jump" aria-label="Jump or hold to climb">Jump</button>
    </div>
    <div id="run-overlay" role="dialog" aria-modal="true" aria-labelledby="run-title" hidden>
     <div>
      <h2 id="run-title">Paused</h2>
      <p id="run-results"/>
      <p id="run-best"/>
      <button id="run-resume">Resume</button>
      <button id="run-restart">Restart</button>
      <button id="run-menu">Gameroom</button>
     </div>
    </div>
    <span className="sr-only" id="run-help">Reach the flag on roof 15. Use A and D or the left and right arrows to move. Press Space to jump. Hold Space, W or the up arrow to climb a wall. P pauses and Escape exits.</span>
   </div>
  </div>
  <div className="game-info">
   <h2>Skyline Sprint</h2>
   <p id="parkour-instructions">Jump across 15 rooftops, climb skyscrapers and race to the flag.</p>
   <PlayButton parkour/>
  </div>
 </section>
}

export default function Gameroom(){
 return <main>
  <div className="landing gameroom">
   <canvas id="cursor-light" aria-hidden="true"/>
   <Header room/>
   <section className="hero">
    <h1>Gameroom</h1>
    <a href="/simple/#top" className="back-home">← Back to portfolio</a>
   </section>
   <div className="game-library">
    <section className="game-feature hoops" aria-label="Rooftop Hoops">
     <div className="playfield"><RooftopCourt/></div>
     <div className="game-info">
      <h2>Rooftop Hoops</h2>
      <p id="game-instructions">Drag the ball up and right to aim. Drag farther for more power.</p>
      <PlayButton/>
     </div>
    </section>
    <SkylineSprint/>
   </div>
  </div>
  <SiteScripts/>
  <Script type="module" src="/parkour.js" strategy="afterInteractive"/>
 </main>
}
