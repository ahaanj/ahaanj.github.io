// Each entry to the tower gets its own skippable camera move.
export function prepareArrival(host:HTMLElement){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 if(reduced.matches)return

 const events=new AbortController()
 const opts={capture:true,passive:true,signal:events.signal}
 host.dataset.arrival='waiting'
 let start=0
 // Expose the static picker on a slow load. Only skip the move if the
 // visitor actually interacts before the 3D room is ready.
 const timeout=window.setTimeout(()=>{delete host.dataset.arrival},1800)
 function dispose(){
  clearTimeout(timeout)
  events.abort()
  delete host.dataset.arrival
 }
 // Keep a moving label under the pointer through release, even when the
 // camera snaps to its final position before the browser dispatches click.
 host.addEventListener('pointerdown',e=>{
  // A touch that skips the fly-in can land on the canvas, then produce a
  // delayed click on a project label that just appeared underneath it.
  if(e.target instanceof HTMLCanvasElement&&e.pointerType==='touch'){
   const guard=new AbortController()
   const capture={capture:true,signal:guard.signal}
   host.addEventListener('click',event=>{
    if(event.detail&&Math.hypot(event.clientX-e.clientX,event.clientY-e.clientY)<15){
     event.preventDefault();event.stopImmediatePropagation()
    }
    guard.abort()
   },capture)
   host.addEventListener('pointerdown',()=>guard.abort(),capture)
   window.setTimeout(()=>guard.abort(),950)
  }
  if(e.target instanceof Element)e.target.closest<HTMLElement>('.bay,.destination,.gear-pin')?.setPointerCapture(e.pointerId)
  dispose()
 },opts)
 host.addEventListener('wheel',dispose,opts)
 host.addEventListener('click',dispose,opts)
 window.addEventListener('keydown',dispose,opts)
 reduced.addEventListener('change',dispose,opts)
 return {
  dispose,
  begin(){
   if(events.signal.aborted)return
   clearTimeout(timeout)
   host.dataset.arrival='flying'
   // Exclude the first frame's shader compilation from the camera move.
   start=performance.now()
  },
  progress(now:number){
   if(events.signal.aborted)return 1
   if(!start)return 0
   const t=Math.max(0,(now-start)/2350)
   if(t>=1){dispose();return 1}
   if(t>=.61&&host.dataset.arrival==='flying')host.dataset.arrival='landing'
   return t
  }
 }
}
