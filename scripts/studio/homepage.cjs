// Run against the exported site. This only uses a loopback preview.
const assert=require('node:assert/strict')
const fs=require('node:fs')
const {chromium}=require('playwright-core')
const site='http://127.0.0.1:'+Number(process.env.PORTFOLIO_TEST_PORT||4310)
const projects=[
 ['keynote-study','keynote','Keynote Study'],
 ['unimate','unimate','UniMate'],
 ['phantom','phantom','Phantom'],
 ['dynamic-bar','dynamic','Dynamic Bar'],
 ['rocket-flight-computer','flight','Rocket Flight Computer']
]
const repos={
 keynote:'ahaanj/keynote-study',
 unimate:'rayanali2/pip-pivothacks',
 phantom:'DraxAgon/IgnitionHackv7',
 dynamic:'ahaanj/dynamicbar'
}
const phone={viewport:{width:390,height:844},hasTouch:true,isMobile:true}
const filmPlaying=p=>p.waitForFunction(()=>{
 const v=document.querySelector('video')
 return v&&!v.paused&&v.currentTime>0
})
const ready=p=>p.waitForSelector('main[data-mode=ready]')
const click=(p,selector)=>p.locator(selector).click()
const failures=[]
const button=(p,name)=>p.getByRole('button',{name,exact:true})
const walkingWith=(p,index)=>p.waitForSelector('[data-view=walk] .collection button:nth-child('+index+')[aria-pressed=true]:enabled')
const title=p=>p.locator('.project-heading h2').innerText()
const currentPath=p=>new URL(p.url()).pathname.replace(/\/$/,'')
const folder='node_modules/.studio/checks'
fs.mkdirSync(folder,{recursive:true})
const shot=(p,label)=>p.screenshot({path:folder+'/'+label+'.png'})
const desktop={viewport:{width:1280,height:800}}
async function page(browser,options={}){
 const p=await browser.newPage({...desktop,reducedMotion:'reduce',...options})
 p.setDefaultTimeout(25000)
 p.on('pageerror',e=>failures.push(e.message))
 p.on('console',m=>{if(/GL_INVALID_|Shader Error|VALIDATE_STATUS false/.test(m.text()))failures.push(m.text())})
 p.on('response',r=>{if(r.status()>=400&&r.url().startsWith(site))failures.push([r.status(),r.url()])})
 return p
}

async function checkRoomLabels(p,count){
 // Let the new camera projection and measured button sizes reach the screen.
 await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
 const labels=await p.locator('.bay:visible,.destination:visible').evaluateAll(nodes=>nodes.map(node=>{
  const {left,right,top,bottom}=node.getBoundingClientRect()
  return {left,right,top,bottom,name:node.innerText,bay:node.classList.contains('bay'),size:parseFloat(getComputedStyle(node).fontSize)}
 }))
 const {width,height}=p.viewportSize()
 assert.equal(labels.filter(a=>a.bay).length,count)
 for(const [i,a] of labels.entries()){
  assert(/[a-z]/i.test(a.name)&&a.size>=12,'Missing or undersized label: '+a.name)
  assert(a.left>=0&&a.right<=width&&a.top>=0&&a.bottom<=height,a.name+' clipped')
  for(const b of labels.slice(0,i)){
   assert(a.left>=b.right||b.left>=a.right||a.top>=b.bottom||b.top>=a.bottom,a.name+' overlaps '+b.name)
  }
 }
}

async function simpleView(browser){
 const p=await page(browser,phone)
 const requests=[]
 p.on('request',r=>requests.push(new URL(r.url()).pathname))
 await p.goto(site+'/simple/#projects')
 await p.waitForLoadState('networkidle')
 assert.equal(await p.locator('.project').count(),5)
 assert.equal(await p.locator('video').count(),0)
 const mp4=()=>[...new Set(requests.filter(path=>path.endsWith('.mp4')))]
 assert.deepEqual(mp4(),[])
 assert(!requests.some(path=>path.startsWith('/demos/')))
 const initialJS=requests.filter(path=>path.endsWith('.js'))
 for(const path of initialJS){
  if(!path.startsWith('/_next/'))continue
  assert(!fs.readFileSync('out'+path,'utf8').includes('THREE.WebGLRenderer'),'Simple View loaded Three.js')
 }
 for(const [i,[slug,file]] of projects.entries()){
  const row=p.locator('#'+slug)
  const previous=await p.locator('video').elementHandles()
  await row.locator('button').first().tap()
  await filmPlaying(p)
  assert.equal(await p.locator('video').count(),1)
  assert.equal(await row.locator('video').getAttribute('src'),'/demos/'+file+'.mp4')
  assert.equal(mp4().length,i+1)
  assert.equal(await row.locator('.chapters button').count(),5)
  if(previous.length)assert(await previous[0].evaluate(v=>v.paused))
  if(file==='unimate')await shot(p,'inline-phone')
 }
 await p.locator('#rocket-flight-computer .project-links button').tap()
 assert.equal(await p.locator('video').count(),0)
 assert(await p.locator('#rocket-flight-computer').evaluate(e=>e.getBoundingClientRect().top<innerHeight))
 await p.locator('#projects a[href="/"]').tap()
 await ready(p)
 await checkRoomLabels(p,5)
 assert.equal(await button(p,'Projects').getAttribute('aria-pressed'),'true')
 await shot(p,'tower-phone')
 await button(p,'Walk around').tap()
 await p.locator('.walk-pad').waitFor()
 await button(p,'Batsuits').tap()
 await walkingWith(p,2)
 await button(p,'Projects').tap()
 await walkingWith(p,1)
 await p.touchscreen.tap(195,422)
 await p.waitForSelector('.touring .project-github[href$="keynote-study"]')
 await p.touchscreen.tap(335,452)
 await p.waitForSelector('.touring .project-github[href$="dynamicbar"]')
 await button(p,'Lower ↓').tap()
 await button(p,'Face balcony doors').tap()
 await click(p,'.touring .tools .lower')
 await p.waitForSelector('[data-view=room]')
 await button(p,'Enjoy the view').tap()
 await p.waitForSelector('[data-view=balcony]')
 for(const direction of ['Look toward LinkedIn and email','Look toward GitHub and home']){
  const control=button(p,direction)
  const bounds=await control.boundingBox()
  assert(bounds.x>=0&&bounds.x+bounds.width<=phone.viewport.width)
  await control.tap()
 }
 await shot(p,'balcony-phone')
 await p.locator('header .shortcuts a').tap()
 await p.waitForURL(site+'/simple/')
 await p.getByRole('link',{name:'Scroll to experience'}).tap()
 await p.waitForURL('**/simple/#experience')
 assert(await p.locator('#experience h2').evaluate(e=>e.getBoundingClientRect().bottom<innerHeight))
 await p.close()
 console.log('Simple View loads no films or 3D, switches all five inline players and returns to Projects.')
}

async function sharing(browser){
 for(const [slug,file,name] of projects){
  const p=await page(browser,{permissions:['clipboard-write','clipboard-read']})
  const path='/projects/'+slug+'/'
  await p.goto(site+path)
  await ready(p)
  await p.locator('.overview .open:enabled').waitFor()
  assert.equal(await title(p),name)
  const source=p.locator('.overview .project-github')
  if(repos[file]){
   assert(await source.isVisible())
   assert.equal(await source.getAttribute('href'),'https://github.com/'+repos[file])
   assert.equal(await source.getAttribute('target'),'_blank')
  }else assert.equal(await source.count(),0)
  assert.equal(await p.title(),name+' — Ahaan Jacob')
  const meta=key=>p.locator('meta[property="og:'+key+'"]').getAttribute('content')
  assert.equal(await meta('title'),await p.title())
  assert.equal(await meta('description'),await p.locator('.project-heading p').innerText())
  assert.equal(await meta('url'),'https://ahaanjacob.com'+path)
  assert.equal(await meta('image'),'https://ahaanjacob.com/demos/'+file+'.jpg')
  assert.equal(await p.locator('meta[name="twitter:image"]').getAttribute('content'),await meta('image'))
  assert.equal(await p.locator('header .shortcuts a').getAttribute('href'),'/simple/#'+slug)
  if(['unimate','phantom'].includes(file))assert.match(await p.locator('.project-heading span').innerText(),/Winner/)
  await click(p,'.disclose')
  assert((await p.locator('.contribution').innerText()).length>50)
  await click(p,'.disclose')
  await click(p,'.copy-link')
  await p.getByText('Copied ✓').waitFor()
  assert.equal(await p.evaluate(()=>navigator.clipboard.readText()),site+path)
  await click(p,'.demo-actions .open')
  await filmPlaying(p)
  assert.equal(await p.locator('video').getAttribute('src'),'/demos/'+file+'.mp4')
  await button(p,'Return to room').click()
  if(file==='unimate'){
   await button(p,'Next project').click()
   await p.locator('.overview .open:enabled').waitFor()
   assert.equal(await title(p),'Phantom')
   assert.equal(currentPath(p),'/projects/phantom')
  }
  await click(p,'.overview .lower')
  await p.waitForSelector('.bay:visible')
  assert.equal(currentPath(p),'')
  assert.equal(await p.locator('.bay:visible').count(),5)
  await p.close()
 }
 console.log('Five fresh project entries, metadata, copy, videos, switching and lowering passed.')
}

async function handoff(browser){
 const p=await page(browser,{...phone,reducedMotion:'no-preference'})
 const initial=fs.readFileSync('out/index.html','utf8')
 let resume
 const sceneReady=new Promise(resolve=>{resume=resolve})
 let waiting=false
 await p.route('**/_next/static/chunks/*.js',async route=>{
  if(!initial.includes(new URL(route.request().url()).pathname)){
   waiting=true
   await sceneReady
  }
  await route.continue()
 })
 await p.goto(site+'/',{waitUntil:'domcontentloaded'})
 await p.waitForSelector('main[data-arrival=waiting]')
 await p.keyboard.press('Escape')
 await button(p,'Raise UniMate').tap()
 await p.locator('.overview .open').tap()
 await filmPlaying(p)
 assert(waiting)
 assert.equal(await p.locator('main').getAttribute('data-mode'),'loading')
 await p.evaluate(()=>{window.testPlayer=document.querySelector('video')})
 const before=await p.locator('video').evaluate(v=>v.currentTime)
 resume()
 await ready(p)
 assert.equal(await p.locator('main').getAttribute('data-arrival'),null)
 await p.waitForFunction(t=>window.testPlayer.currentTime>t,before)
 assert(await p.evaluate(()=>window.testPlayer===document.querySelector('video')&&!window.testPlayer.paused))
 await p.locator('.cinema .shortcuts button').tap()
 await p.locator('.identity[open]').waitFor()
 const paused=await p.locator('video').evaluate(v=>v.currentTime)
 assert(await p.locator('video').evaluate(v=>v.paused))
 await p.locator('.close-panel').tap()
 assert.equal(await p.locator('video').evaluate(v=>v.currentTime),paused)
 assert.equal(await p.locator('.cinema .shortcuts a').getAttribute('href'),'/simple/#unimate')
 await p.locator('.close-film').tap()
 assert.equal(await title(p),'UniMate')
 await p.evaluate(()=>document.querySelector('canvas').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext())
 await p.waitForSelector('main[data-mode=flat]')
 assert.equal(await title(p),'UniMate')
 await p.locator('.lower').tap()
 assert.equal(await p.locator('.bay:visible').count(),5)
 await p.close()
 console.log('Playback survived a delayed scene on mobile. Contact preserved position and context loss kept the selected display.')
}

async function fallback(browser){
 const p=await page(browser,phone)
 await p.addInitScript(()=>{
  const original=HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext=function(kind,...opts){
   return kind.includes('webgl')?null:original.call(this,kind,...opts)
  }
 })
 await p.goto(site+'/')
 await p.waitForSelector('main[data-mode=flat]')
 await checkRoomLabels(p,5)
 await button(p,'Raise Dynamic Bar').tap()
 await p.locator('.overview .open').tap()
 await filmPlaying(p)
 await p.locator('.close-film').tap()
 await button(p,'Next project').tap()
 assert.equal(await title(p),'Rocket Flight Computer')
 await p.goto(site+'/demos/?watch=unimate')
 await p.waitForSelector('main[data-mode=flat]')
 await p.locator('.cinema[open] video').waitFor()
 assert(await p.locator('video').evaluate(v=>v.paused))
 assert.equal(await p.locator('video').getAttribute('src'),'/demos/unimate.mp4')
 await p.locator('.close-film').tap()
 await p.waitForFunction(()=>!location.search)
 assert.equal(await title(p),'UniMate')
 await p.locator('header .shortcuts a').tap()
 await p.waitForURL('**/simple/#unimate')
 await p.close()

 const plain=await page(browser,{javaScriptEnabled:false})
 await plain.goto(site+'/')
 await click(plain,'header .shortcuts a')
 await plain.waitForURL('**/simple/')
 assert.equal(await plain.locator('.hero h1').innerText(),'Ahaan Jacob')
 assert.equal(await plain.locator('.project').count(),5)
 assert(await plain.locator('#contact a').first().isVisible())
 assert.equal(await plain.locator('.project-links a[href$=".mp4"]:visible').count(),5)
 await plain.getByRole('link',{name:'Scroll to experience'}).click()
 await plain.waitForURL('**/simple/#experience')
 await plain.close()
 console.log('WebGL disabled, legacy watch links and the no-script link to Simple View passed.')
}

async function paths(browser){
 const p=await page(browser)
 for(const id of ['experience','projects','contact','top']){
  await p.goto(site+'/#'+id,{waitUntil:'commit'})
  await p.waitForURL('**/simple/#'+id)
  await p.waitForFunction(target=>{
   const box=document.getElementById(target)?.getBoundingClientRect()
   return box&&box.top<innerHeight&&box.bottom>0
  },id)
 }
 await p.getByRole('link',{name:'Gameroom'}).click()
 await p.waitForURL('**/gameroom/')
 assert.equal(await p.locator('.back-home').getAttribute('href'),'/simple/#top')
 assert.equal(await p.locator('header a[href="/simple/#projects"]').count(),1)
 assert(await p.locator('#play-parkour').isVisible())
 await p.close()
 console.log('Original bookmarks and Gameroom navigation passed.')
}

async function tour(browser){
 const p=await page(browser)
 await p.goto(site+'/')
 await ready(p)
 assert.equal(await p.locator('main').getAttribute('data-arrival'),null,'Reduced motion should skip the arrival')
 await p.keyboard.press('Tab')
 assert(await p.locator('.nameplate').evaluate(e=>e===document.activeElement))
 await p.keyboard.press('Enter')
 await p.locator('.identity[open]').waitFor()
 assert.equal(await p.locator('.contact-list a').count(),3)
 assert.equal(await p.locator('.more-links a').first().getAttribute('href'),'/simple/#experience')
 await p.keyboard.press('Escape')
 await p.keyboard.press('Tab')
 assert(await p.locator('header .shortcuts button').evaluate(e=>e===document.activeElement))
 await p.keyboard.press('Tab')
 assert(await p.locator('header .shortcuts a').evaluate(e=>e===document.activeElement))
 // Exercise the actual canvas hit areas without launching email or leaving the local preview.
 await p.evaluate(()=>{
  window.contactActions=[]
  document.addEventListener('click',e=>{
   const a=e.target.closest('a.city-link')
   if(a){e.preventDefault();window.contactActions.push(a.href)}
  },true)
 })
 for(const [x,y,label] of [[74,432,'Open LinkedIn'],[105,415,'Email Ahaan'],[135,400,'Open GitHub']]){
  await p.mouse.move(x,y)
  assert.equal(await p.locator('.walk-prompt').textContent(),label)
  assert(await p.locator('.walk-prompt').evaluate(e=>getComputedStyle(e).clipPath!=='none'))
  await p.mouse.click(x,y)
 }
 assert.deepEqual(await p.evaluate(()=>window.contactActions),[
  'https://www.linkedin.com/in/ahaan-jacob/','mailto:ahaanjacob@gmail.com','https://github.com/ahaanj'
 ])
 await p.mouse.move(55,300)
 assert.equal(await p.locator('.walk-prompt').textContent(),'Open Simple View')
 await p.mouse.click(55,300)
 assert.equal(await p.evaluate(()=>window.contactActions.pop()),site+'/simple/')
 await p.mouse.move(1160,315)
 assert.equal(await p.locator('.walk-prompt').textContent(),'Open Batcomputer')
 await p.mouse.click(1179,438)
 await p.locator('.archive[open] .desk').waitFor()
 assert.match(await p.locator('.desk').innerText(),/Ahaan Jacob/)
 assert.match(await p.locator('.desk').innerText(),/WinWin/)
 assert.doesNotMatch(await p.locator('.desk').innerText(),/résumé/i)
 await p.keyboard.press('Escape')
 await button(p,'Zoom out').click()
 await button(p,'Zoom out').click()
 await p.mouse.move(320,260)
 await p.mouse.down()
 await p.mouse.move(580,130,{steps:4})
 await p.mouse.up()
 await checkRoomLabels(p,5)
 await button(p,'Batsuits').click()
 await p.waitForSelector('.suitKey:visible')
 await checkRoomLabels(p,6)
 await button(p,'Reset camera').click()
 await p.locator('.suitKey').first().click()
 await button(p,'Inspect details').click()
 await button(p,'Full suit').click()
 await click(p,'.controls .lower')
 await button(p,'Projects').click()
 await p.waitForSelector('.bay:not(.suitKey):visible')
 assert.equal(await button(p,'Gadgets').count(),0)
 await button(p,'West wall').click()
 await p.waitForSelector('[data-view=west]')
 await button(p,'Inspect Batarang').click()
 await button(p,'Next gadget').click()
 await button(p,'Return from gadget').click()
 await button(p,'East wall').click()
 await p.waitForSelector('[data-view=east]')
 await click(p,'.controls .lower')
 await button(p,'Enjoy the view').click()
 await p.waitForSelector('[data-view=balcony]')
 assert.deepEqual(await p.locator('.collection button').allInnerTexts(),['Projects','Batsuits'])
 assert.equal(await button(p,'Projects').getAttribute('aria-keyshortcuts'),'1')
 assert.equal(await button(p,'Batsuits').getAttribute('aria-keyshortcuts'),'2')
 assert.equal(await p.locator('.city-link').last().getAttribute('href'),'/simple/')
 if(await p.evaluate(()=>!!document.pointerLockElement))await p.evaluate(()=>document.exitPointerLock())
 await p.waitForFunction(()=>!document.pointerLockElement)
 // Check the independent hit target of each billboard from the default balcony view.
 for(const [x,y] of [[260,410],[282,590],[1000,410],[996,590]])await p.mouse.click(x,y)
 assert.deepEqual(await p.evaluate(()=>window.contactActions.slice(3)),[
  'https://www.linkedin.com/in/ahaan-jacob/','mailto:ahaanjacob@gmail.com','https://github.com/ahaanj',site+'/simple/'
 ])
 await p.locator('header .shortcuts button').focus()
 await p.keyboard.press('Enter')
 await p.locator('.identity[open]').waitFor()
 await p.keyboard.down('s')
 await p.keyboard.press('Escape')
 await p.waitForSelector('.identity',{state:'hidden'})
 assert(await p.locator('header .shortcuts button').evaluate(e=>e===document.activeElement))
 // Movement keys pressed in a dialog must not be queued for the balcony.
 await p.waitForTimeout(2000)
 assert.equal(await p.locator('main').getAttribute('data-view'),'balcony')
 await p.keyboard.up('s')
 await p.keyboard.down('s')
 await p.waitForSelector('[data-view=walk]')
 await p.waitForTimeout(1100)
 await p.keyboard.up('s')
 assert.equal(await p.locator('main').getAttribute('data-view'),'walk')
 await p.keyboard.down('w')
 await p.waitForSelector('[data-view=balcony]')
 await p.keyboard.up('w')
 await click(p,'.touring .tools .lower')
 await p.waitForSelector('[data-view=room]')
 await p.keyboard.press('w')
 await p.waitForSelector('[data-view=walk]')
 await p.keyboard.press('Escape')
 await p.waitForSelector('[data-view=room]')
 await button(p,'Walk around').click()
 await p.waitForSelector('[data-view=walk]')
 if(await p.evaluate(()=>!!document.pointerLockElement))await p.evaluate(()=>document.exitPointerLock())
 // The pointerlockchange handler clears the old target. Complete the handoff
 // to desktop controls before moving over a case with the unlocked pointer.
 await p.waitForFunction(()=>!document.pointerLockElement&&!document.querySelector('main.looking'))
 await p.locator('.touring .tools .lower').waitFor()
 await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
 // Looking up and right moves a stationary marker down and left. Check
 // the scale too, then drag back so the click targets below stay exact.
 const marker=p.locator('.walk-mark.play').first()
 const start=await marker.boundingBox()
 await p.mouse.move(620,365)
 await p.mouse.down()
 await p.mouse.move(720,305,{steps:6})
 await p.mouse.up()
 await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
 const end=await marker.boundingBox()
 assert(start.x-end.x>65&&start.x-end.x<105,'100px right should turn the view about 8 degrees right')
 assert(end.y-start.y>35&&end.y-start.y<65,'60px up should raise the view about 5 degrees')
 await p.mouse.down()
 await p.mouse.move(620,365,{steps:6})
 await p.mouse.up()
 await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
 assert.deepEqual(await marker.boundingBox(),start)
 await p.mouse.move(640,400)
 await p.getByText('Raise Keynote Study',{exact:true}).waitFor()
 await p.waitForTimeout(460)
 assert(await button(p,'Face pool').isVisible(),'Hover alone must not open the first case')
 await p.mouse.click(640,400)
 await button(p,'Lower ↓').waitFor()
 assert.equal(await p.locator('.touring .project-github').getAttribute('href'),'https://github.com/'+repos.keynote)
 // Neither passing over UniMate nor lingering on Dynamic Bar should move a case.
 await p.mouse.move(464,438)
 await p.mouse.move(816,438)
 await p.waitForTimeout(700)
 assert.equal(await p.locator('.walk-prompt').textContent(),'Raise Dynamic Bar')
 assert.equal(await p.locator('.touring .project-github').getAttribute('href'),'https://github.com/'+repos.keynote)
 await p.mouse.click(816,438)
 await p.waitForSelector('.touring .project-github[href$="dynamicbar"]')
 assert.equal(await p.locator('main').getAttribute('data-view'),'walk')
 await p.keyboard.press('l')
 await button(p,'Face pool').waitFor()
 // Swap with the lift still up, then verify that the same view can raise a suit.
 await p.mouse.click(640,400)
 await button(p,'Lower ↓').waitFor()
 await p.keyboard.press('2')
 await walkingWith(p,2)
 await button(p,'Face pool').waitFor()
 await p.mouse.move(640,400)
 assert.equal(await p.locator('.walk-prompt').textContent(),'Raise Dark Knight')
 await p.mouse.click(640,400)
 await button(p,'Lower ↓').waitFor()
 await p.mouse.move(806,405)
 await p.getByText('Raise Vengeance',{exact:true}).waitFor()
 await p.waitForTimeout(600)
 assert.equal(await p.locator('.walk-prompt').textContent(),'Raise Vengeance')
 await p.mouse.click(806,405)
 await p.locator('.walk-prompt').waitFor({state:'hidden'})
 await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
 await p.mouse.move(806,404)
 await p.getByText('Inspect Vengeance',{exact:true}).waitFor()
 await p.keyboard.press('1')
 await walkingWith(p,1)
 await p.mouse.move(151,206)
 await p.getByText('Inspect Batarang',{exact:true}).waitFor()
 await p.mouse.click(151,206)
 await button(p,'Return from gadget').click()
 await button(p,'Face pool').waitFor()
 assert(await p.locator('main > canvas').evaluate(e=>document.activeElement===e))
 await click(p,'.touring .tools .lower')
 await p.waitForSelector('.bay:visible')
 await p.close()
 console.log('Profile, contact logos, billboards, suits, gadgets, balcony crossings, click-to-swap and focus restoration passed.')
}

async function arrival(p){
 await p.waitForSelector('main[data-mode=ready][data-arrival=flying]')
 await p.waitForSelector('main[data-arrival=landing] .bay:visible')
 await p.waitForSelector('main[data-mode=ready]:not([data-arrival])')
 assert.equal(await p.locator('.bay:visible').count(),5)
}

async function ambience(browser){
 const p=await page(browser,phone)
 const requested=new Set()
 p.on('request',r=>{if(r.url().includes('/sounds/'))requested.add(r.url().split('/').pop())})
 await p.addInitScript(()=>{
  window.towerSounds=[]
  const start=AudioBufferSourceNode.prototype.start
  AudioBufferSourceNode.prototype.start=function(...args){
   const result=start.apply(this,args)
   window.towerSounds.push(this.loop?'street':'effect')
   return result
  }
 })
 await p.goto(site+'/')
 await ready(p)
 assert.equal(requested.size,0)
 await button(p,'Walk around').tap()
 await p.waitForSelector('.walk-mark.play:visible')
 assert.equal(await p.locator('.walk-mark.play:visible').count(),5)
 const tap=async selector=>{
  const b=await p.locator(selector+':visible').first().boundingBox()
  await p.touchscreen.tap(b.x+b.width/2,b.y+b.height/2)
 }
 await tap('.walk-mark.play')
 await button(p,'Lower ↓').tap()
 await p.waitForSelector('.walk-mark.balcony:visible')
 assert.equal(requested.size,0,'Raising and lowering a display should be silent')
 // Mute while the street recording loads. A late decode must stay silent.
 let release
 const pending=new Promise(resolve=>{release=resolve})
 await p.route('**/sounds/avenue.mp3',async route=>{await pending;await route.continue()},{times:1})
 const loading=p.waitForRequest('**/sounds/avenue.mp3')
 await tap('.walk-mark.balcony')
 await p.waitForSelector('main[data-view=balcony]')
 await loading
 await button(p,'Mute sound effects').tap()
 const response=p.waitForResponse('**/sounds/avenue.mp3')
 release();await response
 assert.deepEqual(await p.evaluate(()=>window.towerSounds),[])
 await p.keyboard.press('v')
 await p.waitForFunction(()=>window.towerSounds.includes('street'))
 await p.waitForFunction(()=>window.towerSounds.includes('effect'))
 assert(requested.has('horn.mp3'))
 await button(p,'Mute sound effects').tap()
 await p.reload()
 await button(p,'Unmute sound effects').waitFor()
 await p.close()
 console.log('Touch hints, silent lifts, delayed balcony ambience, horns and saved mute passed.')
}

async function normalMotion(browser){
 const p=await page(browser,{reducedMotion:'no-preference'})
 const requests=new Set()
 p.on('request',r=>requests.add(new URL(r.url()).pathname))
 await p.goto(site+'/')
 await arrival(p)
 for(const [,file] of projects)assert(!requests.has('/demos/'+file+'.jpg'),'Unused poster loaded during intro: '+file)
 assert(![...requests].some(path=>/\.(glb|mp4)$/.test(path)),'The intro should not load cars or films')
 await shot(p,'tower-home')
 await p.mouse.click(1160,315)
 await p.waitForSelector('main[data-raising=true] .archive:not([open])',{state:'attached'})
 assert.equal(await p.locator('.bay:visible').count(),0)
 await p.waitForSelector('.archive[open] .desk')
 assert.equal(await p.locator('.bay:visible').count(),0)
 await button(p,'Close archive').click()
 await p.waitForSelector('main[data-raising=false] .bay:visible')
 await checkRoomLabels(p,5)
 await button(p,'Raise Keynote Study').click()
 await p.waitForSelector('.overview .open:disabled')
 await p.waitForSelector('.overview .open:enabled')
 assert(requests.has('/demos/keynote.jpg'),'The raised monitor should load its poster')
 await click(p,'.overview .lower')
 await p.waitForSelector('.bay:visible')
 await button(p,'Batsuits').click()
 await p.waitForSelector('.suitKey:visible')
 assert(![...requests].some(path=>path.startsWith('/demos/sounds/')),'The lift and platform swap should be silent')
 await button(p,'Projects').click()
 await p.waitForSelector('.bay:not(.suitKey):visible')
 await p.setViewportSize({width:750,height:420})
 await p.waitForFunction(()=>document.querySelector('canvas').clientWidth===750)
 await checkRoomLabels(p,5)
 await shot(p,'tower-landscape')
 await p.setViewportSize({width:667,height:375})
 const tabs=await p.locator('header .collection').boundingBox()
 const shortcuts=await p.locator('header .shortcuts').boundingBox()
 assert(tabs.x+tabs.width<=shortcuts.x)
 await p.reload()
 await arrival(p)
 await click(p,'header .shortcuts a')
 await click(p,'header a[aria-label="Jacob Tower"]')
 await arrival(p)
 await click(p,'header .shortcuts a')
 await p.waitForURL(site+'/simple/')
 // A page restored from the browser cache does not fire another load event.
 await p.goBack({waitUntil:'commit'})
 await arrival(p)
 await p.close()
 const touch=await page(browser,{...phone,reducedMotion:'no-preference'})
 await touch.goto(site+'/projects/unimate/')
 await ready(touch)
 assert.equal(await touch.locator('main').getAttribute('data-arrival'),null)
 assert.equal(await title(touch),'UniMate')
 await touch.goto(site+'/')
 await touch.waitForSelector('main[data-mode=ready][data-arrival=flying]')
 // Tap the place where Keynote Study will land. It should only skip the shot.
 await touch.touchscreen.tap(195,420)
 await touch.waitForSelector('main:not([data-arrival]) .bay:visible')
 assert.equal(await touch.locator('.bay:visible').count(),5)
 await button(touch,'Raise Keynote Study').tap()
 await touch.waitForSelector('.overview .open:enabled')
 await touch.close()
 console.log('Arrival, refresh, Simple View return, browser Back, touch skip, lift and landscape labels passed.')
}

;(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 try{
  await simpleView(browser)
  await sharing(browser)
  await handoff(browser)
  await fallback(browser)
  await paths(browser)
  await tour(browser)
  await ambience(browser)
  await normalMotion(browser)
  assert.deepEqual(failures,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
