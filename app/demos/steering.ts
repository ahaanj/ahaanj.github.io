// Positive yaw looks right, with zero facing down the room (-Z).
export function walkingGuide(){
 let held=0,origin=0,elapsed=0,offset=0,manual=false
 function reset(){
  held=0;elapsed=offset=0;manual=false
 }
 function override(){
  manual=true
 }
 function step(yaw:number,side:number,forward:number,dt:number,freeLook=false){
  if(!side){
   reset()
   return {yaw,heading:yaw}
  }
  if(freeLook||forward<0||manual){
   // Taking over with the mouse mid-turn must not redirect the current
   // stride by the amount the camera has already turned.
   override()
   return {yaw,heading:held===side?yaw-offset:yaw}
  }

  // Keep travel relative to the start of this keypress. Feeding the
  // rotating view back into movement would turn a straight path into a circle.
  if(held!==side){
   held=side;origin=yaw;elapsed=0
  }
  elapsed+=dt
  const angle=forward?Math.PI/4:Math.PI/2
  // Taps sidestep. A sustained press eases into a quarter turn, or half
  // that on a diagonal. Adding W mid-turn should never turn the view back.
  const distance=Math.max(angle,side*(yaw-origin))
  const target=origin+side*distance
  const speed=2.15*Math.min(1,Math.max(0,(elapsed-.075)/.18))
  const remaining=Math.abs(target-yaw)
  const turn=Math.min(speed*dt,remaining*(1-Math.exp(-8*dt)))
  yaw+=side*turn
  const heading=target-side*angle
  offset=yaw-heading
  return {yaw,heading}
 }
 return {step,reset,override}
}
