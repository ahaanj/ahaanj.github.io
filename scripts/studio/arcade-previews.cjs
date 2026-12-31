// Re-record the cabinet screens from the exported games. Run against npm run preview.
const {chromium}=require('playwright-core')
const {spawnSync}=require('node:child_process')
const ffmpeg=require('@ffmpeg-installer/ffmpeg').path
const fs=require('node:fs'),path=require('node:path')
const site='http://127.0.0.1:'+Number(process.env.PORTFOLIO_TEST_PORT||4310)
const output=path.resolve(__dirname,'../../public/demos/arcade')
const fps=20

async function record(browser,name){
 const hoops=name==='hoops'
 const p=await browser.newPage({viewport:{width:912,height:672},colorScheme:'light'})
 const zero=new Date('2026-01-01T12:00:00Z')
 await p.clock.install({time:zero})
 await p.goto(site+'/gameroom/')
 await p.waitForFunction(()=>document.querySelector('#parkour').width===306)
 await p.clock.pauseAt(new Date(+zero+10000))
 await p.locator(hoops?'#play-game':'#play-parkour').evaluate(button=>button.click())
 await p.clock.runFor(128)
 const frames=[]
 let scored=false,landed=false
 const keys=p.keyboard
 for(let frame=0;frame<(hoops?57:93);frame++){
  if(hoops){
   if(frame===0){
    for(let i=0;i<8;i++)await keys.press('ArrowLeft')
    for(let i=0;i<21;i++)await keys.press('ArrowUp')
   }
   if(frame===14)await keys.press('Space')
  }else{
   if(frame===0)await keys.down('d')
   if([9,31,70].includes(frame))await keys.down('Space')
   if([17,65,83].includes(frame))await keys.up('Space')
  }
  await p.clock.runFor(1000/fps)
  // Only capture the game layers, leaving fullscreen controls to the actual game.
  const snap=await p.evaluate(hoops=>{
   const source=document.querySelector(hoops?'#hoops':'#parkour')
   const c=document.createElement('canvas')
   c.width=source.width*2;c.height=source.height*2
   const ctx=c.getContext('2d');ctx.imageSmoothingEnabled=false
   ctx.drawImage(source,0,0,c.width,c.height)
   if(hoops)ctx.drawImage(document.querySelector('#shots'),0,0)
   const status=document.querySelector(hoops?'.score':'#run-roof').textContent
   return {status,data:c.toDataURL().split(',')[1]}
  },hoops)
  if(snap.status.startsWith('Streak 1'))scored=true
  if(snap.status.startsWith('Roof 4 '))landed=true
  frames.push(Buffer.from(snap.data,'base64'))
  if(frame%8===0)console.log(name,frame,snap.status)
 }
 await p.close()
 if(hoops&&!scored)throw Error('Shot no longer reaches the basket')
 if(!hoops&&!landed)throw Error('Runner no longer reaches the fourth rooftop')
 fs.mkdirSync(output,{recursive:true})
 // Select midair poses that are visible above the cabinet joysticks.
 fs.writeFileSync(path.join(output,name+'.png'),frames[hoops?21:18])
 const encoded=spawnSync(ffmpeg,['-loglevel','error','-y','-f','image2pipe','-framerate',String(fps),'-vcodec','png','-i','pipe:0',
  '-an','-c:v','libx264','-pix_fmt','yuv420p','-crf','16','-preset','slow','-movflags','+faststart',path.join(output,name+'.mp4')],
  {input:Buffer.concat(frames),windowsHide:true})
 if(encoded.status!==0)throw Error(String(encoded.stderr))
}
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{for(const name of ['hoops','sprint'])await record(browser,name)}
 finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
