// Exercise the static export through the public controls, including a delayed mesh.
const assert=require('node:assert/strict')
const {chromium}=require('playwright-core')
const site='http://127.0.0.1:'+Number(process.env.PORTFOLIO_TEST_PORT||4310)
const errors=[]
const frame=p=>p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())))))
const control=(p,name)=>p.getByRole('button',{name,exact:true})
const click=async(p,name)=>{await control(p,name).click();await frame(p)}
const press=async(p,key)=>{await p.locator('main>canvas').focus();await p.keyboard.press(key);await frame(p)}
const visible=(p,sel)=>p.locator(sel).waitFor()
const wait=p=>visible(p,'main[data-mode=ready]')
const faceCar=async p=>{
 assert.deepEqual(await p.locator('header .collection button').allInnerTexts(),['Projects','Batsuits'])
 await press(p,'g')
}
const enter=async p=>{
 const {width,height}=p.viewportSize()
 await p.touchscreen.tap(width/2,height/2)
 await visible(p,'.car-hud');await frame(p)
}
const settings=async(p,expected)=>{
 const states=await p.locator('.car-panel button').evaluateAll(list=>list.map(b=>Number(b.getAttribute('aria-pressed')==='true')).join(''))
 assert.equal(states,expected)
}
async function page(browser,phone){
 const p=await browser.newPage({viewport:phone?{width:390,height:844}:{width:1366,height:790},hasTouch:true,isMobile:phone,reducedMotion:'reduce'})
 p.setDefaultTimeout(40000)
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error'&&/THREE|shader|WebGL/i.test(m.text()))errors.push(m.text())})
 return p
}
async function desktop(browser){
 const p=await page(browser,false),assets=[]
 p.on('request',r=>{if(r.url().endsWith('.glb'))assets.push(r.url().split('/').pop())})
 await p.goto(site+'/projects/keynote-study/');await wait(p)
 await visible(p,'.overview .open:enabled')
 await click(p,'Walk around')
 await faceCar(p)
 await press(p,'e')
 await visible(p,'.car-hud')
 await p.getByText(/Drag to orbit/).waitFor()
 await settings(p,'0000')
 // Aim at the physical projector and near door, independent of the HUD.
 await p.mouse.click(372,456);await frame(p);await settings(p,'0010')
 await click(p,'Headlights')
 await p.touchscreen.tap(731,435);await frame(p)
 await settings(p,'1000')
 await click(p,'Right door')
 await click(p,'Headlights');await settings(p,'1110')
 await click(p,'Taillights');await settings(p,'1111')
 await click(p,'Right door');await settings(p,'1011')
 await click(p,'Zoom in');await press(p,'ArrowUp');await press(p,'=');await press(p,'Home')
 await p.mouse.move(1030,360);await p.mouse.down();await p.mouse.move(597,351,{steps:10});await p.mouse.up()
 await p.mouse.wheel(0,100)
 await press(p,'Escape')
 await visible(p,'main[data-car=false][data-view=walk] .touring .project-github[href$="keynote-study"]')
 const session=await p.context().newCDPSession(p)
 const memory=async()=>{
  await session.send('HeapProfiler.collectGarbage')
  return Math.round((await session.send('Runtime.getHeapUsage')).usedSize/1e5)/10
 }
 const first=await memory()
 for(let i=0;i<5;i++){
  await enter(p);await settings(p,'1011');await press(p,'ArrowRight');await click(p,'← Penthouse')
 }
 console.log('JS heap before and after five returns (MB)',first,await memory())
 assert.deepEqual(assets,['walk.glb','detail.glb'])
 await click(p,'Look back')
 await p.touchscreen.tap(683,395)
 await visible(p,'main[data-away=true][data-ride=""]')
 await click(p,'Elevator ↑')
 await visible(p,'main[data-away=false][data-ride=""]')
 await faceCar(p)
 await enter(p);await settings(p,'1011')
 await p.reload();await wait(p)
 await click(p,'Walk around');await faceCar(p);await enter(p)
 await settings(p,'0000')
 await p.close()
 console.log('Glass selection, controls, walk position, raised project, reuse, elevator and refresh passed.')
}
async function phone(browser){
 const p=await page(browser,true)
 let release
 const delay=new Promise(resolve=>{release=resolve})
 await p.route('**/garage/walk.glb',route=>route.abort(),{times:1})
 await p.route('**/garage/detail.glb',async route=>{await delay;await route.abort()},{times:1})
 await p.goto(site+'/');await wait(p);await click(p,'Walk around')
 await visible(p,'.car-retry')
 await click(p,'Overview');await visible(p,'.bay:visible >> nth=0')
 await click(p,'Walk around');await click(p,'Retry');await faceCar(p)
 await enter(p);await p.getByText(/Loading detail/).waitFor()
 await click(p,'Right door');await settings(p,'0100')
 release()
 await visible(p,'.car-retry')
 await click(p,'Taillights');await settings(p,'0101')
 await click(p,'Retry');await p.getByText(/Drag to orbit/).waitFor()
 await settings(p,'0101')
 const session=await p.context().newCDPSession(p)
 const touch=(type,points)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y],id)=>({x,y,id}))})
 await touch('touchStart',[[133,370],[241,370]])
 await touch('touchMove',[[89,370],[295,370]])
 await touch('touchEnd',[])
 await touch('touchStart',[[282,421]])
 await touch('touchMove',[[64,392]])
 await touch('touchEnd',[])
 await click(p,'Reset car view');await settings(p,'0101')
 for(const [width,height] of [[320,660],[390,844],[740,360],[844,390],[1024,768]]){
  await p.setViewportSize({width,height});await frame(p)
  const blocked=await p.locator('.car-hud :is(button,a)').evaluateAll(nodes=>nodes.filter(b=>{
   const r=b.getBoundingClientRect()
   return r.left<0||r.right>innerWidth||r.top<0||r.bottom>innerHeight||!b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
  }).map(b=>b.textContent))
  assert.deepEqual(blocked,[],width+'x'+height+' blocked controls '+blocked.join(','))
 }
 await click(p,'← Penthouse');await enter(p);await settings(p,'0101')
 await p.locator('.nameplate').click();await click(p,'Batcomputer')
 await visible(p,'.desk')
 await click(p,'Close archive')
 await visible(p,'main[data-car=false][data-view=walk]')
 await enter(p);await settings(p,'0101')
 await p.close()
 console.log('Phone, delayed detail, missing models, retries, touch gestures and responsive layout passed.')
}
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 try{
  if(process.argv[2]!=='phone')await desktop(browser)
  if(process.argv[2]!=='desktop')await phone(browser)
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
