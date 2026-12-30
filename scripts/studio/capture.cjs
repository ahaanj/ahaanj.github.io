// Capture the real app at 2x, including a PDF exported via the project's own UI.
const {chromium} = require('playwright-core')
const fs = require('node:fs')
const dir = 'node_modules/.studio/frames'
fs.mkdirSync(dir,{recursive:true})
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 try {
  const p=await b.newPage({viewport:{width:1360,height:765},deviceScaleFactor:2})
  p.setDefaultTimeout(16000)
  const wait=t=>p.waitForTimeout(t)
  const point=async selector=>{
   const {x,y,width,height}=await p.locator(selector).first().boundingBox()
   const pos=[x+width/2,y+height/2].map(Math.round)
   console.log(selector,pos)
   return pos
  }
  const save=async(name)=>p.screenshot({path:dir+'/'+name+'.jpg',quality:96})
  const stable=async()=>{await p.waitForLoadState('networkidle');await wait(800)}
  p.on('pageerror',err=>console.error(err.message))
  await p.goto((process.env.PORTFOLIO||'http://127.0.0.1:4311')+'/demos/phantom/index.html')
  const pin='[data-id="PJ-4648"]'
  await p.waitForSelector(pin)
  await wait(2400)
  await stable()
  await save('overview')
  const target=await point(pin)
  await p.mouse.click(...target)
  await wait(2800)
  await stable()
  const go=await point('text=Run independent verification')
  await p.mouse.move(822,108)
  await save('project')
  await p.mouse.click(...go)
  await p.mouse.move(822,108)
  await wait(260)
  await save('matching')
  await wait(410)
  await save('ranking')
  await p.waitForSelector('text=Download PDF',{state:'attached'})
  await stable()
  for(let year=2016; year<=2023; year++){
   const select='[aria-label="'+year+'"]'
   await point(select)
   if(year!==2016) {
    await p.locator(select).click()
    await p.mouse.move(822,108)
    await wait(330)
    await stable()
   }
   await save('y'+year)
  }
  // Capture the entire scrolling article, then animate its actual scroll offset.
  const scroll=await p.locator('.side-body').evaluate(el=>{
   const r=el.getBoundingClientRect()
   return [r.x,r.y,r.width,r.height,el.scrollHeight-el.clientHeight]
  })
  console.log('panel',scroll)
  await p.locator('.side-body').evaluate(el=>{el.scrollTop=410})
  await wait(600)
  await save('middle')
  await p.locator('.side-body').evaluate(el=>{el.scrollTop=el.scrollHeight})
  await wait(680)
  await save('report')
  const pdf=await point('text=Download PDF')
  const download=p.waitForEvent('download')
  await p.mouse.click(...pdf)
  await (await download).saveAs(dir+'/audit.pdf')
  await wait(390)
  await save('saved')
 } finally {await b.close()}
})()
