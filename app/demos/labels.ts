import * as T from 'three'
import {rackX} from './floorplan'

const {clamp}=T.MathUtils

// The labels follow real locations. Use the rendered type and hit area to
// separate neighbours as the perspective changes, including after font loads.
export function roomLabels(canvas:HTMLCanvasElement,pins:HTMLElement[],bays:number[][],redraw:()=>void){
 const walls=rackX-.46
 const anchors=bays.map(([x,z])=>new T.Vector3(x,.03,z))
 anchors.push(new T.Vector3(-walls,.53,-2.75),new T.Vector3(walls,.53,-2.75),new T.Vector3(0,1.6,-8.28))
 const doors=Array.from(canvas.parentElement!.querySelectorAll<HTMLElement>('.destination'))
 const labels=[...pins,...doors].map((button,i)=>({
  button,anchor:anchors[i],door:i>=pins.length,w:0,h:0,x:0,y:0
 }))
 const sizes=new ResizeObserver(entries=>{
  for(const entry of entries){
   const label=labels.find(item=>item.button===entry.target)!
   const size=entry.borderBoxSize[0]
   label.w=size.inlineSize;label.h=size.blockSize
  }
  redraw()
 })
 labels.forEach(({button})=>sizes.observe(button,{box:'border-box'}))
 const point=new T.Vector3()
 function place(cam:T.Camera){
  const w=canvas.clientWidth,h=canvas.clientHeight
  const top=h<=530?65:w<=720?132:88
  const bottom=h-(h<=530?59:w<=720?113:91)
  const visible=labels.filter(item=>{
   if(item.button.hidden)return false
   point.copy(item.anchor).project(cam)
   const offscreen=item.door&&(Math.abs(point.x)>1.02||point.z>1||point.z<0)
   item.button.style.visibility=offscreen?'hidden':''
   item.x=(1+point.x)*w/2
   item.y=(1-point.y)*h/2
   return !offscreen&&item.w>0
  })
  // Keep each name close to its lid. Share just the displacement required
  // to clear a neighbour, preferring the shorter horizontal or vertical move.
  for(let pass=0;pass<10;pass++){
   let changed=false
   for(const a of visible){
    a.x=clamp(a.x,a.w/2+9,w-a.w/2-9)
    a.y=clamp(a.y,top+a.h/2,bottom-a.h/2)
   }
   for(let i=0;i<visible.length;i++)for(let j=0;j<i;j++){
    const a=visible[i],b=visible[j],dx=a.x-b.x,dy=a.y-b.y
    const overlapX=(a.w+b.w)/2+4-Math.abs(dx)
    const overlapY=(a.h+b.h)/2+1-Math.abs(dy)
    if(overlapX<.1||overlapY<.1)continue
    if(overlapX<overlapY){
     const shift=Math.sign(dx||1)*overlapX*.5
     a.x+=shift;b.x-=shift
    }else{
     const shift=Math.sign(dy||1)*overlapY*.5
     a.y+=shift;b.y-=shift
    }
    changed=true
   }
   if(!changed)break
  }
  for(const item of labels){
   if(item.button.hidden)continue
   item.button.style.left=item.x+'px'
   item.button.style.top=item.y+'px'
  }
 }
 return {place,dispose:()=>sizes.disconnect()}
}
