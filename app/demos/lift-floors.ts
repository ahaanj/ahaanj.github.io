// Ground level is 1. The only stop below it is the private lounge, B1.
export const penthouseFloor=80
export const travelMs=4200

export function floorName(floor:number){
 return floor===0?'B1':String(floor)
}

// Integrate a constant-speed run with equal acceleration and braking ramps.
// Even at top speed each number stays on the display for over 40 ms.
export function floorAt(ms:number,up:boolean){
 const t=Math.max(0,Math.min(1,ms/travelMs)),ramp=.18
 const distance=t<ramp?t*t/(2*ramp):
  t>1-ramp?1-ramp-(1-t)**2/(2*ramp):t-ramp/2
 const passed=Math.round(penthouseFloor*distance/(1-ramp))
 return up?passed:penthouseFloor-passed
}
