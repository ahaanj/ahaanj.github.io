const {bundle}=require('@remotion/bundler')
const {selectComposition,renderMedia,renderStill}=require('@remotion/renderer')
const {execFileSync}=require('node:child_process')
const path=require('node:path')
const fs=require('node:fs')
const timing=require('./timing.json')
const ff=require('@ffmpeg-installer/ffmpeg').path
const dir=path.resolve('node_modules/.studio')
const browserExecutable=process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe'

;(async()=>{
 const serveUrl=await bundle({entryPoint:require.resolve('./series.jsx'),publicDir:path.join(dir,'frames'), rootDir:__dirname,
  webpackOverride(config){
   // The website and the offline renderer have independent dependencies.
   for(const key of ['react','react-dom']) config.resolve.alias[key]=path.join(__dirname,'node_modules',key)
   return config
  }})
 const opts={serveUrl,browserExecutable}
 for(const id of process.argv.slice(2).filter(a=>a in timing)){
  const composition=await selectComposition({...opts,id})
  const dst=path.join(dir,id)
  if(process.argv.includes('--stills')){
   const frames=[...timing[id].stills]
   await Promise.all(Array.from({length:3},async()=>{
    while(frames.length){
     const t=frames.shift()
     await renderStill({...opts,composition,frame:Math.round(t*60),scale:.36,output:dst+t+'.png'})
    }
   }))
   console.log('Stills ready',id)
   continue
  }
  let checkpoint=0
  await renderMedia({...opts,composition,codec:'h264',outputLocation:dst+'-video.mp4',concurrency:5,crf:16,jpegQuality:96,
   onProgress({renderedFrames:f}){if(f>=checkpoint){console.log(id, f, new Date().toISOString());checkpoint=f+180}}})
  require('./sound.cjs')(id,dst+'.wav')
  // Keep the old film intact until both rendering and audio encoding succeed.
  execFileSync(ff,['-v','error','-y','-i',dst+'-video.mp4','-i',dst+'.wav','-c:v','copy','-c:a','aac','-b:a','192k','-movflags','+faststart',dst+'.mp4'])
  fs.copyFileSync(dst+'.mp4','public/demos/'+id+'.mp4')
  if(id==='dynamic')execFileSync(ff,['-v','error','-y','-i',dst+'.mp4','-vn','-c:a','copy','public/demos/score.m4a'])
  console.log('Finished',id)
 }
})().catch(e=>{console.error(e);process.exitCode=1})
