// Run after a static build with the local preview server on port 4310.
const assert=require('node:assert/strict')
const fs=require('node:fs')
const {chromium}=require('playwright-core')
const site='http://127.0.0.1:'+Number(process.env.PORTFOLIO_TEST_PORT||4310)
const chunks='out/_next/static/chunks/'
const chunkFor=needle=>fs.readdirSync(chunks).find(f=>f.endsWith('.js')&&fs.readFileSync(chunks+f,'utf8').includes(needle))
const club=chunkFor('P E N T H O U S E'),pool=chunkFor('jacob-tower.billiards.v1.')
assert(club&&pool)
const errors=[]
const button=(p,name)=>p.getByRole('button',{name,exact:true})
const click=(p,name)=>button(p,name).click()
const visible=(p,selector)=>p.locator(selector).waitFor()
const frames=(p,count=3)=>p.evaluate(async count=>{while(count--)await new Promise(requestAnimationFrame)},count)
const here=(p,away)=>visible(p,'main[data-away='+away+'][data-ride=""]')
const ready=p=>visible(p,'main[data-mode=ready]')
const watchKey='jacob-tower.billiards.v1.'
async function page(browser,phone=false){
 const p=await browser.newPage({viewport:phone?{width:390,height:844}:{width:1280,height:780},hasTouch:true,isMobile:phone,reducedMotion:'reduce'})
 p.setDefaultTimeout(24000)
 p.on('pageerror',e=>errors.push(e.message))
 await p.addInitScript(()=>{
  window.graphics={Texture:0,Buffer:0,Program:0}
  for(const key in window.graphics)for(const method of ['create','delete']){
   const name=method+key
   const proto=WebGL2RenderingContext.prototype,fn=proto[name]
   proto[name]=function(...args){
    const out=fn.apply(this,args)
    if(method==='create'&&out)window.graphics[key]++
    else if(method==='delete'&&args[0])window.graphics[key]--
    return out
   }
  }
 })
 return p
}
async function faceClock(p){
 await click(p,'Walk around');await frames(p)
 await click(p,'Look back');await frames(p)
}
async function travel(p){
 const {width,height}=p.viewportSize()
 await p.touchscreen.tap(width/2,height/2);await here(p,true);await frames(p)
}
async function returnTrip(p){
 await click(p,'Elevator ↑');await here(p,false);await frames(p)
}
async function screening(p,mobile=false){
 if(mobile)await click(p,'TV')
 else await p.touchscreen.tap(640,299) // the physical screen, above the sofa
 await visible(p,'.lounge-tv')
 const player=p.locator('.lounge-tv video')
 assert.equal(await player.getAttribute('src'),null)
 await click(p,'Play demo')
 await p.waitForFunction(()=>document.querySelector('.lounge-tv video')?.currentTime>.1)
 await click(p,'Pause')
 await click(p,'Next demo')
 await p.waitForFunction(()=>{
  const v=document.querySelector('.lounge-tv video')
  return v?.currentSrc.endsWith('/unimate.mp4')&&v.currentTime>0
 })
 if(mobile)await click(p,'Back to lounge')
 else await p.keyboard.press('Escape')
 await player.waitFor({state:'detached'});await frames(p)
}
async function cabinets(p,urls){
 for(const game of ['hoops','sprint']){
  assert(urls.some(url=>url.endsWith('/arcade/'+game+'.png')))
  assert(!urls.some(url=>url.endsWith('/arcade/'+game+'.mp4')))
 }
 // Each cabinet is in the initial field of view, beyond autoplay distance.
 await p.emulateMedia({reducedMotion:'no-preference'})
 for(const [x,game] of [[310,'hoops'],[420,'sprint']]){
  await p.mouse.move(x,303)
  await p.waitForFunction(game=>window.attract.some(v=>v.src.endsWith('/'+game+'.mp4')&&!v.paused&&v.currentTime>.1),game)
 }
 await p.emulateMedia({reducedMotion:'reduce'})
 await p.waitForFunction(()=>window.attract.every(v=>v.paused))
 await p.mouse.move(640,390)
 console.log('Both cabinet covers, filmed previews and reduced-motion pause passed.')
}
async function desk(p){
 await p.locator('.nameplate').click()
 assert.equal(await p.locator('.identity a[href="/gameroom/"]').count(),0)
 await click(p,'Batcomputer');await click(p,'Education')
 assert.match(await p.locator('.desk').innerText(),/Waterloo/)
 await click(p,'Skills');await click(p,'JavaScript')
 assert.equal(await p.locator('.related').count(),2)
 await p.locator('.related button').nth(1).click()
 await p.locator('details summary').click()
 assert.match(await p.locator('details').innerText(),/10 points/)
 await p.locator('.archive-primary').click()
 await p.waitForFunction(()=>document.querySelector('video')?.currentTime>=9)
 await click(p,'Return to room')
 assert(await p.locator('.archive details').evaluate(e=>e.open))
 await click(p,'← Back');assert.equal(await button(p,'JavaScript').getAttribute('aria-pressed'),'true')
 await click(p,'Close archive')
 await p.locator('.nameplate').click();await click(p,'Gotham Gazette')
 const papers=await p.evaluate(()=>window.gazettePages.map(words=>words.join(' ')))
 assert.equal(papers.length,3)
 for(const name of ['UniMate','Phantom','Nexus VC']){
  await click(p,name)
  const story=await p.locator('.gazette p').allTextContents()
  assert(story.join(' ').length>300)
  assert(papers.some(page=>page.includes(story.join(' '))),name+' is missing text on the wall')
 }
 await p.locator('.gazette button').click()
 await visible(p,'.desk [data-job="FinTech Nexus"]')
 await click(p,'Close archive')
 console.log('Profile, related examples, chapter seek, nested return and three articles passed.')
}
async function elevators(browser){
 const p=await page(browser),urls=[]
 // Read the print on the physical pages, independently of the article dialog.
 await p.addInitScript(()=>{
  const play=HTMLMediaElement.prototype.play
  window.attract=[]
  HTMLMediaElement.prototype.play=function(){
   if(this.src.includes('/demos/arcade/'))window.attract.push(this)
   return play.call(this)
  }
  window.gazettePages=[]
  const pages=new WeakMap()
  const proto=CanvasRenderingContext2D.prototype,draw=proto.fillText
  proto.fillText=function(text,...args){
   if(text==='Gotham Gazette'){
    const words=[]
    pages.set(this,words)
    window.gazettePages.push(words)
   }
   pages.get(this)?.push(text)
   return draw.call(this,text,...args)
  }
 })
 p.on('request',r=>urls.push(r.url()))
 await p.goto(site+'/projects/keynote-study/');await ready(p)
 await desk(p)
 for(let i=0;i<5;i++){
  await click(p,'Detective Mode')
  const nodes=p.locator('.blueprint button')
  assert.equal(await nodes.count(),5)
  for(let j=0;j<5;j++){
   await nodes.nth(j).click()
   await p.locator('.detective summary').click()
   assert.equal(await p.locator('.detective details a').count(),Number(i!==4))
  }
  await click(p,'Close archive');await click(p,'Next project');await visible(p,'.detect-link')
 }
 assert.equal(p.url(),site+'/projects/keynote-study/')
 await faceClock(p)
 assert(!urls.some(u=>u.endsWith(club)||u.endsWith(pool)))
 await p.route('**/'+club,r=>r.abort(),{times:1})
 await p.mouse.click(640,390);await click(p,'Try again')
 await here(p,true);await frames(p)
 assert(!urls.some(u=>u.endsWith(pool)))
 const session=await p.context().newCDPSession(p)
 const memory=async()=>{
  await session.send('HeapProfiler.collectGarbage')
  const {usedSize}=await session.send('Runtime.getHeapUsage')
  return {...await p.evaluate(()=>window.graphics),heapMB:Math.round(usedSize/1e6)}
 }
 const first=await memory();console.log('Lounge resources',first)
 await cabinets(p,urls)
 await screening(p)
 const frame=p.frameLocator('.game-wrap iframe')
 for(const [x,selector] of [[310,'#exit-game'],[420,'#run-exit']]){
  await p.touchscreen.tap(x,303);await frame.locator(selector).waitFor()
  if(x===310)await frame.locator(selector).click()
  else await p.keyboard.press('Escape')
  await p.locator('iframe').waitFor({state:'detached'});await frames(p)
 }
 for(const name of ['Tower','Batarang','Bat-Signal']){
  await click(p,name);await click(p,'Zoom in');await p.keyboard.press('ArrowRight');await click(p,'Back to lounge');await frames(p)
 }
 await returnTrip(p)
 assert.equal(p.url(),site+'/projects/keynote-study/')
 await visible(p,'.touring .project-github[href$="keynote-study"]')
 await p.mouse.move(640,390);await p.getByText('Grandfather clock',{exact:true}).waitFor()
 await click(p,'Overview');await visible(p,'.detect-link')
 await click(p,'Batsuits');await p.locator('.suitKey').first().waitFor()
 await p.locator('.suitKey').first().click()
 await button(p,'Inspect details').waitFor()
 await faceClock(p);await travel(p)
 const second=await memory();console.log('Lounge resources after second descent',second)
 for(const k of ['Buffer','Texture','Program'])assert.equal(second[k],first[k])
 await returnTrip(p)
 assert.equal(await button(p,'Batsuits').getAttribute('aria-pressed'),'true')
 await click(p,'Overview');await button(p,'Inspect details').waitFor()
 await p.close()
 console.log('All project diagrams, lazy loading, retry, cabinet touch, collection and project/suit round trips passed.')
}
async function phone(browser){
 const p=await page(browser,true)
 async function open(){
  await p.goto(site+'/');await ready(p)
  console.log('Mobile ready (ms)',await p.evaluate(()=>Math.round(performance.now())))
  await faceClock(p);await travel(p)
  await p.mouse.move(190,444);await p.mouse.down();await p.mouse.move(205,444);await p.mouse.up()
  await frames(p);assert.equal(await p.locator('.game-wrap').count(),0)
  await click(p,'Pool');await visible(p,'.pool-setup')
 }
 await open();await click(p,'Start challenges')
 for(const [x,y] of [[640,180],[462,296]]){
  const r=await p.locator('.pool-play canvas').boundingBox()
  await p.touchscreen.tap(r.x+(546-y)*r.width/592,r.y+(x+46)*r.height/1092)
  await click(p,'Shoot');await click(p,'Next challenge')
 }
 const save=async mode=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),watchKey+mode)
 assert.equal((await save('solo')).stage,2)
 await click(p,'← Game menu')
 for(const [mode,label] of [['local','Two players'],['cpu','Vs computer']]){
  await click(p,label);await click(p,'New match')
  await click(p,'Shoot')
  await p.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).shots>=1,watchKey+mode)
  if(mode==='cpu')await p.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).shots>=2,watchKey+mode)
  await click(p,'← Game menu')
 }
 const local=await save('local'),cpu=await save('cpu')
 await open()
 await p.getByText(/Resume.*Chain reaction/).click()
 await click(p,'Shoot')
 await click(p,'Exit game')
 assert.equal((await save('solo')).shots,0)
 await frames(p);await screening(p,true)
 await frames(p);await click(p,'Pool');await click(p,'Two players')
 assert.deepEqual(await save('local'),local)
 await click(p,'Vs computer');assert.deepEqual(await save('cpu'),cpu)
 await p.close()
 console.log('Phone aiming, challenge progression, CPU, local match and interrupted shot storage passed.')
}
async function offline(browser){
 const p=await page(browser,true)
 await p.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new Error('Storage blocked')}}))
 await p.goto(site+'/');await ready(p);await faceClock(p)
 await p.route('**/'+club,r=>r.abort(),{times:1})
 await p.touchscreen.tap(195,422);await click(p,'Return upstairs');await here(p,false);await frames(p)
 await p.route('**/'+club,async r=>{await new Promise(r=>setTimeout(r,1200));await r.continue()},{times:1})
 await travel(p)
 await click(p,'Pool');await visible(p,'.pool-setup')
 assert.match(await p.locator('.pool-play').innerText(),/Storage unavailable/)
 await click(p,'Two players');await click(p,'New match')
 await click(p,'Shoot');await button(p,'Shoot').waitFor()
 await p.waitForFunction(()=>document.querySelector('.pool-score').innerText.includes('Player 2'))
 await click(p,'Exit game');await frames(p);await click(p,'Pool');await click(p,'Two players')
 await p.getByText(/Resume.*Player 2/).click()
 await click(p,'← Game menu');await click(p,'New match');await click(p,'Replace saved game? Confirm')
 assert.match(await p.locator('.pool-score').innerText(),/Player 1/)
 await p.close()
 console.log('Storage blocked, play in memory, new rack, delayed load and return after failed load passed.')
}
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 try{
  await elevators(browser)
  await phone(browser)
  await offline(browser)
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
