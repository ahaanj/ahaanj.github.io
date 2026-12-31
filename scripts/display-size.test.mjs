import test from 'node:test'
import assert from 'node:assert/strict'
import {lookSpeed,sceneDisplay} from '../app/demos/display-size.ts'

function monitor(){
 const sizes=[]
 const display=sceneDisplay({setDrawingBufferSize:(w,h,ratio)=>sizes.push([w,h,ratio])})
 display.resize(1280,800,1)
 return {display,sizes}
}

test('normal walking and intermittent drags keep a stable, sharp drawing buffer',()=>{
 const {display,sizes}=monitor()
 for(let i=0;i<100;i++)display.update(i*16,true,true)
 for(let i=0;i<20;i++)display.update(1800+i*300,true,true)
 display.update(9000,true,false)
 assert.deepEqual(sizes,[[1280,800,1.25]])
 assert(Math.abs(100*lookSpeed('mouse')*180/Math.PI-8)<1)
})

test('slow walking drops one tier, holds across short stops and sharpens after settling',()=>{
 const {display,sizes}=monitor()
 for(let i=0;i<=30;i++)display.update(i*34,true,true)
 display.update(1140,true,false)
 display.update(1400,true,true)
 assert.deepEqual(sizes,[[1280,800,1.25],[1280,800,1]])
 assert.equal(display.update(2700,true,false),true)
 assert.equal(display.update(2800,true,false),false)
 assert.deepEqual(sizes.at(-1),sizes[0])
})

test('inspections restore full quality immediately and resizing preserves the large-screen budget',()=>{
 const {display,sizes}=monitor()
 display.resize(2560,1440,2)
 const full=sizes.at(-1)
 for(let i=0;i<=12;i++)display.update(40*i,true,true)
 const pixels=([w,h,ratio])=>Math.round(w*h*ratio**2)
 assert.equal(pixels(full),2560000)
 assert.equal(pixels(sizes.at(-1)),1280000)
 assert.equal(display.update(490,false,true),true)
 assert.deepEqual(sizes.at(-1),full)
})
