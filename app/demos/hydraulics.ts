// Lengths are in scene units. Both the moving machinery and the water
// use the same time, rim heights and slot locations in either direction.
export const swapDuration=10.8
export const slots=[-3.36,0,3.36]
export const slotWidth=2.38
export const carriage={halfWidth:4.96,halfLength:4.48}
export const restHeight=-.216
export const outlet=-.092
export const riseDuration=3.55
export const lowerDuration=2.6
export const lidHeight=3.06
export const parkedLid=restHeight+.1145

function ease(t:number,a:number,b:number){
 const x=Math.min(1,Math.max(0,(t-a)/(b-a)))
 return x*x*(3-2*x)
}

// The marked slate on the deck is also the roof of the display. Travel
// includes the last ten centimetres below the surface in both directions.
export function liftPose(progress:number,rising:boolean,size:{x:number,y:number,z:number}){
 const u=Math.max(0,Math.min(1,(progress*riseDuration-.28)/2.7))
 const h=u*u*(3-2*u)
 const height=lidHeight*size.y
 const offset=(height-parkedLid)*h
 const roof=parkedLid+offset
 const velocity=6*u*(1-u)*(height-parkedLid)/2.7*(rising?1:-riseDuration/lowerDuration)
 return {h,offset,roof,velocity,base:roof-height,halfX:1.51*size.x,halfZ:.57*size.z}
}

export type LiftPose=ReturnType<typeof liftPose>

// Integrate each passage across the frame instead of checking for an
// exact contact instant. A slow frame mustn't skip the rim or hit it twice.
export function contact(previous:LiftPose,current:LiftPose){
 const {roof,base,velocity,h}=current
 const entering=previous.roof>roof
 const crossing=(low:number,high:number)=>Math.abs(ease(previous.roof,low,high)-ease(roof,low,high))
 const seal=crossing(-.081,.049)
 const lip=crossing(.13,.32)
 const heel=(low:number,high:number)=>Math.abs(ease(previous.base,low,high)-ease(base,low,high))
 const foot=heel(-.21,-.008),sill=heel(-.65,-.43)
 const movement=Math.abs(previous.roof-roof)
 // Each horizontal rail changes the displaced volume as it passes.
 const scale=(roof-base)/lidHeight
 const rails=heel(-.94*scale,-.75*scale)+heel(-2.52*scale,-2.32*scale)
 const energy=seal+lip*.62+foot*.53+sill*.36+rails*.18+movement*.22
 const push=entering?lip*.021-seal*.025+foot*.023-sill*.018+rails*.011:
  seal*.024-lip*.017+foot*.012-sill*.009+rails*.005
 const pour=velocity>0?ease(roof,-.075,.055)*(1-ease(h,.036,.69)):0
 return {push,energy,pour,entering}
}

export function waterline(x:number,z:number,{halfX,halfZ,base,roof,velocity}:LiftPose){
 const glass=ease(roof,.16,.55)*(1-ease(base,-.69,-.23))
 const speed=ease(roof,-.064,.16)*ease(Math.abs(velocity),0,2.7)
 return {x,z,halfX:halfX*(1-.065*glass),halfZ:halfZ*(1-.12*glass),speed}
}
export type Waterline=ReturnType<typeof waterline>

export function cycle(t:number){
 // Brake as each carriage reaches the surface and accelerate again
 // underwater. Both meet at the same depth with zero vertical velocity.
 const drain=ease(t,0,.316),fill=ease(t,.663,1)
 const level=-2.03*(drain-fill)
 const outgoing=t<.49
 const bottom=-3.68
 const deck=outgoing
  ?restHeight+.164*ease(t,.024,.153)-1.78*ease(t,.155,.347)
   -.53*ease(t,.292,.447)+(bottom+2.362)*ease(t,.398,.49)
  :bottom+1.33*ease(t,.49,.582)+.58*ease(t,.54,.665)
   +(restHeight+1.77)*ease(t,.619,.899)
 const crest=deck+.012-level
 const overflow=ease(crest,0,.16)
 const pump=ease(t,.559,.62)*(1-ease(t,.846,.943))
 // Water retained on the deck bleeds off into the perimeter gutter.
 // The next deck emerges wet and catches the wall fountains.
 const film=outgoing?1-ease(t,.07,.29):ease(t,.563,.877)
 // The footprint of a falling sheet floods before the rest of the
 // surface. Keep the impact spray above the edges of the raised lids.
 const receiver=Math.max(level,deck+.016+.14*film+.118*pump*(1-film))
 const height=Math.max(0,outlet-receiver)
 const inlet=pump*ease(height,.015,.28)
 const reach=Math.sqrt(2*height/9.81)*1.94*(.72+.28*pump)
 const run=overflow*(.17+.83*film)
 const surge=Math.min(1,.53*Math.sin(drain*Math.PI)+.57*Math.sin(fill*Math.PI)
  +.8*inlet+.54*run+.68*ease(t,.267,.373)*(1-ease(t,.451,.66)))
 const step=t>=1?0:t<.184?1:outgoing?2:t<.664?3:4
 return {step,level,deck,receiver,film,surge,run,inlet,reach,progress:t}
}

export type WaterState=ReturnType<typeof cycle>
