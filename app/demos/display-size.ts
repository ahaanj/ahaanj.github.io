import type {WebGLRenderer} from 'three'

// Radians per CSS pixel. Short windows should not make a mouse drag turn faster.
export const lookSpeed=(pointerType:string)=>pointerType==='touch'?.0022:.00145

// Keep the buffer stable on fast devices. Resizing on every start/stop can
// stall the GPU for several frames, especially with MSAA and refraction.
export function sceneDisplay(renderer:WebGLRenderer){
 let width=0,height=0,still=1,walking=1,ratio=0
 let lastMotion=-Infinity,slowFrames=0
 function apply(next:number){
  if(next===ratio)return false
  ratio=next
  renderer.setDrawingBufferSize(width,height,ratio)
  return true
 }
 function resize(w:number,h:number,dpr=devicePixelRatio){
  width=w;height=h
  const area=Math.max(1,w*h)
  still=Math.min(Math.max(1.25,dpr),1.75,Math.sqrt(2560000/area))
  walking=Math.min(still*.8,Math.sqrt(1280000/area))
  ratio=0;lastMotion=-Infinity;slowFrames=0
  apply(still)
 }
 function update(now:number,firstPerson:boolean,moving:boolean){
  const gap=now-lastMotion
  if(!firstPerson||(!moving&&gap>1200)){
   lastMotion=-Infinity;slowFrames=0
   return apply(still)
  }
  if(!moving)return false
  lastMotion=now
  if(ratio===walking)return false
  // Sustained slow frames, not a single asset upload or a pause between drags.
  if(gap>250)slowFrames=0
  else slowFrames=Math.max(0,slowFrames+(gap>23?1:-1))
  return slowFrames>=10&&apply(walking)
 }
 return {resize,update}
}
