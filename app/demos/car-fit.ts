import type {Object3D} from 'three'

// One fit for both exports, the contact shadow and the camera. Source +Z is the nose.
export const parkedAngle=100*Math.PI/180
export const platformTop=.057
export const pivotPoint=[0,1.77,2.25] as const
// Calibrate the source units once, using the coupe's 2665 mm wheelbase.
// The exporter, discs, rubber, paint masks and shadows all use the same axles.
const unitsPerMM=(3.185+3.516)/2665
// The two floors use different world units. The tyre shadows and orbit are
// authored at the original display scale and follow the same enlargement.
export const parkedScale=.946
export const loungeScale=.467
export const displayRatio=parkedScale/.824
export const groundY=-.0352
function axle(z:number,track:number,section:number,profile:number){
 const radius=(18*25.4/2+section*profile)*unitsPerMM
 const x=track*.5*unitsPerMM,width=section*unitsPerMM
 return {z,x,width,radius,y:groundY+radius,face:x+width*.5-.016}
}
export const axles=[axle(3.185,1635,245,.35),axle(-3.516,1695,335,.30)]
export function positionCar(root:Object3D,bay:{x:number,z:number}){
 root.scale.setScalar(parkedScale)
 root.rotation.y=parkedAngle
 root.position.set(bay.x,platformTop-groundY*parkedScale,bay.z)
}

// Rotate around the forward hinge, with a slight outward cant to clear the sill.
export function doorPose(hinge:Object3D,right:boolean,t:number){
 const side=right?-1:1
 hinge.rotation.set(t*1.12,0,-side*t*.093)
 hinge.position.x=side*.14*Math.sin(t*2)
}
