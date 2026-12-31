import type {createRoom} from './scene'
import type {createLounge,LoungeAction} from './lounge'
import {travelMs} from './lift-floors'

type Penthouse=ReturnType<typeof createRoom>
type Lounge=ReturnType<typeof createLounge>
export type Ride=''|{phase:'boarding'|'closing'|'moving'|'arrived'|'retry'|'failed'|'doors',up:boolean}
export type Journey=ReturnType<typeof passage>

// The room pauses during the ride, but the elevator uses the same mute control.
function motor(output?:GainNode){
 if(!output)return
 const ctx=output.context,bus=ctx.createGain()
 bus.gain.value=.42
 bus.connect(output)
 function tone(hz:number,end:number,delay:number,duration:number,level:number){
  const o=ctx.createOscillator(),g=ctx.createGain(),start=ctx.currentTime+delay
  o.frequency.setValueAtTime(hz,start);o.frequency.exponentialRampToValueAtTime(end,start+duration)
  g.gain.setValueAtTime(.0001,start);g.gain.linearRampToValueAtTime(level,start+Math.min(.08,duration*.15))
  g.gain.exponentialRampToValueAtTime(.0001,start+duration)
  o.connect(g);g.connect(bus);o.start(start);o.stop(start+duration)
 }
 tone(160,43,0,.31,.13)
 return {
  doors(){tone(81,38,0,.86,.065);tone(111,37,.94,.32,.085)},
  shut(){tone(92,39,0,.33,.085)},
  run(){
   tone(42,84,0,travelMs/1000,.085);tone(87,52,.07,travelMs/1000,.04)
  },
  bell(){tone(782,782,0,.97,.037);tone(1174,1174,.08,.94,.016)},
  stop(){bus.disconnect()}
 }
}

export function passage(canvas:HTMLCanvasElement,room:{current:Penthouse|null},
 rebuild:(pose:ReturnType<Penthouse['depart']>,renderer:Penthouse['renderer'])=>Penthouse,
 setRide:(r:Ride)=>void,setAway:(b:boolean)=>void,action:(a:LoungeAction|null)=>void,
 onLost:()=>void,audio:{readonly output?:GainNode}){
 let downstairs:Lounge|null=null,render:Penthouse['renderer']|undefined
 let pose:ReturnType<Penthouse['depart']>|undefined
 let dead=false,busy=false,sound:ReturnType<typeof motor>
 let generation=0
 const wait=(ms:number)=>new Promise<void>(res=>setTimeout(res,ms))
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const lost=()=>{if(!dead){dispose();setRide('');setAway(false);onLost()}}
 async function ride(up=false,retry=false){
  if(dead||busy||(!retry&&(up?!downstairs:!room.current)))return
  busy=true
  const id=++generation
  const valid=()=>!dead&&generation===id
  const instant=reduced.matches
  if(!instant&&!retry)try{sound=motor(audio.output)}catch{/* Audio may be unavailable. */}
  if(!up&&!retry){
   pose=room.current!.depart()
   render=room.current!.renderer
   room.current!.pause(true)
  }
  downstairs?.pause(true)
  setRide({phase:retry?'retry':instant?'arrived':'boarding',up})
  const pending=up?null:import('./lounge').catch(()=>null)
  // Keep the final, closed-cabin frame onscreen while the renderer changes
  // floors. The opposite doors line up with it at the start of the exit.
  function holdCabin(){
   const still=canvas.parentElement?.querySelector<HTMLCanvasElement>('.lift-hold')
   if(!still)return
   still.width=canvas.width;still.height=canvas.height
   still.getContext('2d')?.drawImage(canvas,0,0)
  }
  function walk(floor:Penthouse|Lounge,boarding:boolean){
   const shot=floor.liftWalk(boarding)
   return new Promise<void>((resolve,reject)=>{
    let last=0,seconds=0,sounded=false
    function frame(now:number){
     if(!valid()){resolve();return}
     try{
      if(last)seconds=Math.min(shot.duration,seconds+Math.min(.14,(now-last)/1000))
      shot.draw(seconds)
      if(!last&&!boarding)setRide({phase:'doors',up})
      last=now
      if(!sounded&&seconds>=shot.openAt){sound?.doors();sounded=true}
      if(seconds<shot.duration){requestAnimationFrame(frame);return}
      if(boarding)holdCabin()
      resolve()
     }catch(error){reject(error)}
    }
    requestAnimationFrame(frame)
   })
  }
  try{
   if(!instant&&!retry){
    await walk(up?downstairs!:room.current!,true)
    if(!valid())return
    sound?.shut()
    setRide({phase:'closing',up})
   }
   await wait(retry?0:instant?180:410)
   if(!valid())return
   if(up){
    downstairs?.destroy();downstairs=null
    room.current=rebuild(pose!,render!)
    room.current.pause(true)
    setAway(false)
   }else{
    if(room.current){room.current.destroy(true);room.current=null}
    const module=await Promise.race([pending,wait(12000).then(()=>null)])
    if(!valid())return
    if(!module)throw Error('Lounge unavailable')
    downstairs=module.createLounge(canvas,render!,action,()=>void ride(true),lost)
    downstairs.pause(true)
    setAway(true)
   }
   // Scene creation can block the main thread. Give the counter its full
   // travel time once the destination is ready, even on a cold first visit.
   await wait(180)
   if(!valid())return
   if(!instant&&!retry){
    setRide({phase:'moving',up})
    sound?.run()
    await wait(travelMs)
    if(!valid())return
    sound?.bell()
    setRide({phase:'arrived',up})
    await wait(540)
   }
   if(!valid())return
   downstairs?.prepareArrival()
   if(instant){
    setRide({phase:'doors',up})
    await wait(180)
   }else await walk(up?room.current!:downstairs!,false)
   if(!valid())return
   setRide('');busy=false
   downstairs?.pause(false)
   room.current?.pause(false)
   canvas.focus({preventScroll:true})
  }catch(error){
   if(!valid())return
   console.warn('Tower transition failed',error)
   if(up){lost();return}
   busy=false;setRide({phase:'failed',up})
  }finally{sound?.stop();sound=undefined}
 }
 function dispose(){
  dead=true;generation++;sound?.stop();sound=undefined
  downstairs?.destroy();downstairs=null
  if(!room.current)render?.dispose()
 }
 return {ride,dispose,get lounge(){return downstairs}}
}
