type Sample='avenue'|'horn'
type Voice={source:AudioBufferSourceNode,gain:GainNode}
const preference='jacob-tower.muted'

// Audio belongs to this visit, separate from the demo players and arcade games.
// Decode each small recording only when the visitor reaches that part of the room.
export function towerSound(){
 const events=new AbortController()
 const buffers=new Map<Sample,Promise<AudioBuffer|undefined>>()
 const voices=new Map<Sample,Voice>()
 let context:AudioContext|undefined
 let output:GainNode|undefined
 let muted=false,paused=false,outside=false,street=false,hornTimer=0
 try{muted=localStorage.getItem(preference)==='1'}catch{/* Private browsing */}
 const quiet=()=>muted||paused||document.hidden||events.signal.aborted

 function stop(channel:Sample){
  const voice=voices.get(channel)
  voices.delete(channel)
  // stop() is invalid on a source still waiting for its recording.
  if(!voice?.source.buffer||!context)return
  const t=context.currentTime
  const fade=muted||paused||document.hidden?.012:channel==='avenue'?.18:.045
  voice.gain.gain.cancelScheduledValues(t)
  voice.gain.gain.setTargetAtTime(0,t,fade)
  voice.source.stop(t+fade*6)
 }
 function sample(name:Sample,ctx:AudioContext){
  if(!buffers.has(name)){
   buffers.set(name,fetch('/demos/sounds/'+name+'.mp3',{signal:events.signal})
    .then(r=>{if(!r.ok)throw Error('Missing sound');return r.arrayBuffer()})
    .then(bytes=>ctx.decodeAudioData(bytes))
    .catch(()=>{buffers.delete(name);return undefined}))
  }
  return buffers.get(name)!
 }
 async function play(channel:Sample,level:number,rate=1){
  if(quiet()||!context)return
  const ctx=context
  stop(channel)
  // Reserve the channel so stepping inside or muting cancels pending audio.
  const source=ctx.createBufferSource(),gain=ctx.createGain()
  const voice={source,gain}
  voices.set(channel,voice)
  const started=ctx.currentTime
  const buffer=await sample(channel,ctx)
  if(voices.get(channel)!==voice)return
  if(!buffer||quiet()||!output){voices.delete(channel);return}
  const loop=channel==='avenue'
  const offset=loop?0:(ctx.currentTime-started)*rate
  if(offset>=buffer.duration){voices.delete(channel);return}
  source.buffer=buffer;source.loop=loop;source.playbackRate.value=rate
  gain.gain.value=0
  gain.gain.setTargetAtTime(level,ctx.currentTime,loop?.43:.023)
  source.connect(gain).connect(output)
  source.onended=()=>{
   if(voices.get(channel)===voice)voices.delete(channel)
   source.disconnect();gain.disconnect()
  }
  source.start(0,offset)
 }
 function horn(){
  if(!street)return
  void play('horn',.16,.94+Math.random()*.1)
  hornTimer=window.setTimeout(horn,29000+Math.random()*24000)
 }
 function sync(){
  if(output&&context)output.gain.setTargetAtTime(muted||document.hidden?0:1,context.currentTime,.015)
  const audible=outside&&!quiet()&&!!context
  if(audible===street)return
  street=audible
  if(street){
   void play('avenue',.18)
   hornTimer=window.setTimeout(horn,3600+Math.random()*1600)
  }else{
   window.clearTimeout(hornTimer)
   stop('avenue');stop('horn')
  }
 }
 function unlock(){
  if(muted||document.hidden||typeof AudioContext==='undefined')return
  try{
   if(!context){
    context=new AudioContext()
    output=context.createGain()
    output.connect(context.destination)
    sync()
   }
   if(context.state!=='running')void context.resume().catch(()=>{})
  }catch{/* The room also works without Web Audio. */}
 }
 const options={signal:events.signal,capture:true}
 document.addEventListener('pointerdown',unlock,options)
 document.addEventListener('pointerup',unlock,options)
 document.addEventListener('keydown',unlock,options)
 document.addEventListener('visibilitychange',sync,options)
 return {
  get output(){return output},
  get muted(){return muted},
  toggle(){
   muted=!muted
   try{localStorage.setItem(preference,muted?'1':'0')}catch{/* Keep this visit's setting. */}
   if(!muted)unlock()
   sync()
   return muted
  },
  balcony(value:boolean){if(value!==outside){outside=value;sync()}},
  pause(value:boolean){paused=value;sync()},
  dispose(){
   events.abort();sync();buffers.clear()
   void context?.close().catch(()=>{})
  }
 }
}
