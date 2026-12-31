import * as T from 'three'

// The same silhouette is used for the rack blades and their display piece downstairs.
export function batarang(){
 const wing=new T.Shape()
 wing.moveTo(-1,.27);wing.quadraticCurveTo(-.55,.26,-.36,.14)
 wing.quadraticCurveTo(-.47,-.05,-.101,.018)
 wing.lineTo(-.083,.175);wing.lineTo(-.039,.102);wing.lineTo(.039,.102);wing.lineTo(.083,.175);wing.lineTo(.101,.018)
 wing.quadraticCurveTo(.47,-.05,.36,.14);wing.quadraticCurveTo(.55,.26,1,.27)
 wing.quadraticCurveTo(.73,.02,.83,-.18);wing.quadraticCurveTo(.54,-.05,.49,-.268)
 wing.quadraticCurveTo(.18,-.121,0,-.43);wing.quadraticCurveTo(-.18,-.121,-.49,-.268)
 wing.quadraticCurveTo(-.54,-.05,-.83,-.18);wing.quadraticCurveTo(-.73,.02,-1,.27)
 return wing
}
