import {W,H,R,pockets,type Ball} from './billiards'
export const pad=46
export const width=W+2*pad,height=H+2*pad
const colors=['#f7edcf','#ffba16','#1c57bf','#cf241a','#6432a6','#ec6215','#07a16a','#84212a','#121119']

function drawCloth(){
 const texture=document.createElement('canvas')
 texture.width=width*2;texture.height=height*2
 const c=texture.getContext('2d')!;c.scale(2,2);c.translate(pad,pad)
 const wood=c.createLinearGradient(0,-pad,0,H+pad)
 ;['#391e16','#845237','#32221b','#291b17','#63351e','#251a14'].forEach((v,i)=>wood.addColorStop(i/5,v))
 c.fillStyle=wood;c.beginPath();c.roundRect(-pad,-pad,width,height,36);c.fill()
 c.strokeStyle='#b58b54';c.lineWidth=1.6;c.stroke()
 c.clip()
 let seed=45
 function random(){seed=(seed*16807)%2147483647;return seed/2147483647}
 for(let y=-45;y<H+46;y+=1.32){
  c.strokeStyle='rgba(9,4,3,'+random()*.18+')'
  c.beginPath();c.moveTo(-pad,y);c.bezierCurveTo(420,y+9,740,y-11,W+pad,y);c.stroke()
 }
 c.fillStyle='#0a261e';c.fillRect(-20,-20,W+40,H+40)
 const cloth=c.createRadialGradient(490,180,22,490,180,585)
 cloth.addColorStop(0,'#257668');cloth.addColorStop(.67,'#126051');cloth.addColorStop(1,'#093f39')
 c.fillStyle=cloth;c.fillRect(0,0,W,H)
 for(let i=0;i<87000;i++){
  c.fillStyle=i%2?'#ffffff0a':'#021b1917';c.fillRect(random()*W,random()*H,.8,1.5)
 }
 c.fillStyle='#061d1c28';c.font='27px Georgia';c.textAlign='center'
 c.fillText('J A C O B    T O W E R',500,258)
 for(const x of [250,730]){
  c.fillStyle='#ead9a368';c.beginPath();c.arc(x,250,3,0,Math.PI*2);c.fill()
 }
 for(let i=0;i<4;i++){
  c.save()
  if(i===1){c.translate(W,H);c.rotate(Math.PI)}
  if(i===2){c.translate(W,0);c.rotate(Math.PI/2)}
  if(i===3){c.translate(0,H);c.rotate(-Math.PI/2)}
  for(let x=0;x<(i<2?1000:500);x+=500){
   c.beginPath();c.moveTo(x+17,-17);c.lineTo(x+483,-17);c.lineTo(x+467,0);c.lineTo(x+33,0);c.closePath()
   c.shadowBlur=9;c.shadowOffsetY=5;c.shadowColor='#0009'
   c.fillStyle='#195348';c.fill();c.shadowBlur=c.shadowOffsetY=0;c.shadowColor='transparent'
   c.strokeStyle='#478377';c.lineWidth=1;c.stroke()
   for(let m=1;m<4;m++){
    c.save();c.translate(x+m*125,-32);c.rotate(.785)
    c.fillStyle='#f7dda1';c.fillRect(-2.6,-2.6,5.2,5.2);c.restore()
   }
  }
  c.restore()
 }
 for(const [x,y] of pockets){
  c.fillStyle='#030807';c.strokeStyle='#99704a';c.lineWidth=4
  c.beginPath();c.arc(x,y,26,0,2*Math.PI);c.stroke();c.fill()
 }
 return texture
}

let cloth:HTMLCanvasElement|undefined
export function draw(canvas:HTMLCanvasElement,balls:Ball[],angle:number,power:number,aiming:boolean,called:number,placing:boolean){
 const c=canvas.getContext('2d')!,portrait=canvas.clientHeight>canvas.clientWidth
 const w=portrait?height:width,h=portrait?width:height
 const density=Math.min(2.5,Math.max(1,devicePixelRatio*canvas.clientWidth/w))
 const pixelW=Math.round(w*density),pixelH=Math.round(h*density)
 if(canvas.width!==pixelW||canvas.height!==pixelH){canvas.width=pixelW;canvas.height=pixelH}
 c.setTransform(pixelW/w,0,0,pixelH/h,0,0);c.clearRect(0,0,w,h)
 if(portrait){c.translate(height,0);c.rotate(Math.PI/2)}
 c.drawImage(cloth??=drawCloth(),0,0,width,height);c.translate(pad,pad)
 function circle(x:number,y:number,r:number){c.beginPath();c.arc(x,y,r,0,Math.PI*2)}
 if(called>=0){
  const [x,y]=pockets[called];circle(x,y,25);c.strokeStyle='#ffdc8f';c.lineWidth=5;c.stroke()
 }
 const q=balls.find(b=>!b.id)
 if(q&&aiming){
  if(placing){c.strokeStyle='#ffde9c';c.lineWidth=2;circle(q.x,q.y,24);c.stroke()}
  else{
   c.save();c.translate(q.x,q.y);c.rotate(angle)
   const dx=Math.cos(angle),dy=Math.sin(angle)
   let end=Math.min(((dx>0?W-R:R)-q.x)/(dx||1e-8),((dy>0?H-R:R)-q.y)/(dy||1e-8))
   if(Math.abs(dx)<1e-8)end=((dy>0?H-R:R)-q.y)/dy
   if(Math.abs(dy)<1e-8)end=((dx>0?W-R:R)-q.x)/dx
   let hit:Ball|undefined
   for(const b of balls)if(b.id){
    const x=b.x-q.x,y=b.y-q.y,d=x*dx+y*dy,gap=4*R*R-(x*dy-y*dx)**2
    if(d<=0||gap<0)continue
    const k=d-Math.sqrt(gap)
    if(k<end){end=k;hit=b}
   }
   c.strokeStyle='#fffdebab';c.lineWidth=2;c.setLineDash([8,7]);c.beginPath();c.moveTo(R,0);c.lineTo(end,0);c.stroke()
   c.setLineDash([]);circle(end,0,R);c.stroke()
   if(hit){
    const x=hit.x-q.x,y=hit.y-q.y
    const tx=x*dx+y*dy,ty=y*dx-x*dy
    c.beginPath();c.moveTo(tx,ty);c.lineTo(tx+(tx-end)*3,4*ty);c.strokeStyle='#ffd380';c.stroke()
   }
   c.translate(-R-7-power*.55,0);c.fillStyle='#c9a473';c.beginPath();c.moveTo(0,-2.7)
   c.lineTo(-348,-6.3);c.lineTo(-348,6.3);c.lineTo(0,2.7);c.fill()
   c.fillStyle='#173337';c.fillRect(-5,-3,5,6);c.fillStyle='#f6e6cc';c.fillRect(-19,-3,14,6)
   c.fillStyle='#281612';c.fillRect(-346,-6,116,12);c.restore()
  }
 }
 for(const {x,y,id} of balls){
  c.save();c.translate(x,y)
  if(portrait)c.rotate(-Math.PI/2)
  circle(2,4,R+1);c.fillStyle='#02100cb3';c.fill()
  circle(0,0,R);c.clip()
  c.fillStyle=id>8?'#fff7d8':colors[id];c.fillRect(-R,-R,2*R,2*R)
  if(id>8){c.fillStyle=colors[id-8];c.fillRect(-R,-8,2*R,16)}
  if(id){
   circle(0,0,7);c.fillStyle='#fff6e3';c.fill()
   c.font='bold 10px Arial';c.textAlign='center';c.fillStyle='#0c0c0c';c.fillText(String(id),0,3.5)
  }
  const sheen=c.createRadialGradient(-4,-6,0,0,1,R+1)
  sheen.addColorStop(0,'#ffffffe0');sheen.addColorStop(.25,'#ffffff11')
  sheen.addColorStop(.63,'#12100d05');sheen.addColorStop(1,'#0705049e')
  c.fillStyle=sheen;c.fillRect(-R,-R,R*2,R*2);c.restore()
 }
}
export function point(rect:DOMRect,x:number,y:number){
 const u=(x-rect.left)/rect.width,v=(y-rect.top)/rect.height
 return rect.height>rect.width?{x:v*width-pad,y:(1-u)*height-pad}:{x:u*width-pad,y:v*height-pad}
}
