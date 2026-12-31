import type {WebGLRenderer} from 'three'

// Keep both floors equally sharp on 1x displays while bounding GPU work on phones and large monitors.
export function fitDisplay(renderer:WebGLRenderer,canvas:HTMLCanvasElement){
 const {clientWidth:w,clientHeight:h}=canvas
 const budget=Math.sqrt(2560000/Math.max(1,w*h))
 renderer.setPixelRatio(Math.min(Math.max(1.25,devicePixelRatio),1.75,budget))
 renderer.setSize(w,h,false)
}
