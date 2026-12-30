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
const phone={viewport:{width:390,height:844},hasTouch:true,isMobile:true}
const filmPlaying=p=>p.waitForFunction(()=>{
 const v=document.querySelector('video')
 return v&&!v.paused&&v.currentTime>0
})
const ready=p=>p.waitForSelector('main[data-mode=ready]')
const click=(p,selector)=>p.locator(selector).click()
const failures=[]
const button=(p,name)=>p.getByRole('button',{name,exact:true})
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
 p.on('response',r=>{if(r.status()>=400&&r.url().startsWith(site))failures.push([r.status(),r.url()])})
 return p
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
 assert.equal(await p.locator('.bay:visible').count(),5)
 assert.equal(await button(p,'Projects').getAttribute('aria-pressed'),'true')
 await shot(p,'tower-phone')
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
 await button(p,'Raise UniMate').tap()
 await p.locator('.overview .open').tap()
 await filmPlaying(p)
 assert(waiting)
 assert.equal(await p.locator('main').getAttribute('data-mode'),'loading')
 await p.evaluate(()=>{window.testPlayer=document.querySelector('video')})
 const before=await p.locator('video').evaluate(v=>v.currentTime)
 resume()
 await ready(p)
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
 assert.equal(await p.locator('.bay:visible').count(),5)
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
 await button(p,'Batsuits').click()
 await p.waitForSelector('.suitKey:visible')
 await p.locator('.suitKey').first().click()
 await button(p,'Inspect details').click()
 await button(p,'Full suit').click()
 await click(p,'.controls .lower')
 await button(p,'Projects').click()
 await p.waitForSelector('.bay:not(.suitKey):visible')
 await button(p,'Gadgets').click()
 await p.waitForSelector('[data-view=west]')
 await button(p,'Inspect Batarang').click()
 await button(p,'Next gadget').click()
 await button(p,'Return from gadget').click()
 await button(p,'East wall').click()
 await p.waitForSelector('[data-view=east]')
 await click(p,'.controls .lower')
 await button(p,'Enjoy the view').click()
 await p.waitForSelector('[data-view=balcony]')
 assert.equal(await p.locator('.city-link').last().getAttribute('href'),'/simple/')
 if(await p.evaluate(()=>!!document.pointerLockElement))await p.evaluate(()=>document.exitPointerLock())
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
 await p.waitForSelector('[data-view=room]')
 await p.keyboard.up('s')
 await p.close()
 console.log('Keyboard order, quick profile, suits, gadgets, balcony controls and focus restoration passed.')
}

async function normalMotion(browser){
 const p=await page(browser,{reducedMotion:'no-preference'})
 await p.goto(site+'/')
 await ready(p)
 await p.waitForSelector('.bay:visible')
 assert.equal(await p.locator('.bay:visible').count(),5)
 await shot(p,'tower-home')
 await button(p,'Raise Keynote Study').click()
 await p.waitForSelector('.overview .open:disabled')
 await p.waitForSelector('.overview .open:enabled')
 await click(p,'.overview .lower')
 await p.waitForSelector('.bay:visible')
 await p.setViewportSize({width:750,height:420})
 await p.waitForFunction(()=>document.querySelector('canvas').clientWidth===750&&document.querySelectorAll('.bay:not([hidden]):not(.compact)').length===5)
 await shot(p,'tower-landscape')
 await p.close()
 console.log('Normal motion, live project lift and landscape labels passed.')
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
  await normalMotion(browser)
  assert.deepEqual(failures,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
