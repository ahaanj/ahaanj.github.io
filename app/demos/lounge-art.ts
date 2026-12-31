import {paint} from './art'
import {seededNoise} from './club-materials'

// Paired, screen-printed skyline studies on either side of the lift.
export function study(side:number){
 return paint(720,1000,c=>{
  const rnd=seededNoise(side+1921)
  const sky=c.createLinearGradient(0,0,680,920)
  sky.addColorStop(0,'#0b141f');sky.addColorStop(1,side<0?'#865a36':'#4f6368')
  c.fillStyle=sky;c.fillRect(0,0,720,1000)
  c.strokeStyle='#b59a64'
  const x=360+side*77
  for(let i=0;i<80;i++){
   const a=i*Math.PI/40
   c.beginPath();c.moveTo(x,371);c.lineTo(x+920*Math.cos(a),371+920*Math.sin(a));c.stroke()
  }
  c.fillStyle=side<0?'#f8c878':'#efe1c4'
  c.beginPath();c.arc(x,371,196,0,Math.PI*2);c.fill()
  for(let j=0;j<3;j++)for(let i=-4;i<=4;i++){
   const w=88+j*31,h=i===0&&j===0?280:420+114*j+rnd()*292
   const bx=360+i*w-side*(64-j*18)
   for(let k=0;k<4;k++){
    const top=h+k*36
    c.fillStyle=['#332b29','#1d232a','#10161c'][j]
    c.fillRect(bx-9*k-12,top,k*18+24,1000-top)
    c.strokeRect(bx-9*k-12,top,k*18+24,1000-top+1)
    for(let u=-k;u<=k;u++){
     c.fillStyle=u<0?'#926f4f':'#554637';c.fillRect(bx+u*11,top+4,4,1000-top)
    }
   }
   c.fillStyle='#c8a770';c.fillRect(bx-1,h-70,2,82)
  }
  c.lineWidth=4;c.strokeRect(24,24,672,952)
 })
}

// The TV's idle print is rendered locally, independent of video loading.
export function nocturne(){
 return paint(1920,1080,c=>{
  const rnd=seededNoise(92761)
  const sky=c.createLinearGradient(0,0,0,1080)
  for(const [t,color] of [[0,'#071628'],[.29,'#254768'],[.53,'#b27762'],[.65,'#ffbe70'],[.67,'#5e6a7a'],[1,'#07101d']] as const)sky.addColorStop(t,color)
  c.fillStyle=sky;c.fillRect(0,0,1920,1080)
  for(let i=0;i<480;i++){
   c.fillStyle='rgba(239,249,255,'+rnd()*.83+')';c.fillRect(rnd()*1920,rnd()*405,rnd()*2,1.5)
  }
  const moon=c.createRadialGradient(1112,360,151,1112,360,480)
  moon.addColorStop(0,'#ffdd9a66');moon.addColorStop(1,'#ecad7100')
  c.fillStyle=moon;c.fillRect(0,0,1920,720)
  c.beginPath();c.arc(1112,360,151,0,Math.PI*2);c.fillStyle='#ffe7bb';c.fill()
  for(let i=0;i<92;i++){
   const x=rnd()*1920,y=175+rnd()*460
   c.fillStyle='rgba(255,194,155,'+rnd()*.073+')'
   c.beginPath();c.ellipse(x,y,180*rnd()+60,1+rnd()*5,-.03,0,Math.PI*2);c.fill()
  }
  function tower(x:number,w:number,h:number,colour:string,spire=false){
   const top=731-h
   c.fillStyle=colour;c.fillRect(x,top,w,h)
   if(spire){
    for(let i=0;i<4;i++)c.fillRect(x+w*(.09+i*.105),top-35-31*i,w*(.82-i*.21),39+31*i)
    c.fillRect(x+w*.48,top-204,w*.04,114)
    c.fillStyle='#ffd390';c.fillRect(x+w*.491,top-191,1.5,95)
    for(let i=1;i<=7;i++)c.fillRect(x+w*(.31+.048*i),top-72,2.4,50)
   }
   for(let i=5;i<w-5;i+=9){
    c.fillStyle='#ffb26922';c.fillRect(x+i,top,1.4,h)
    for(let j=top+6;j<729;j+=11){
     if(rnd()<.74)continue
     c.fillStyle=rnd()>.22?'#ffcb8b95':'#c9deff93';c.fillRect(x+i,j,4,5)
    }
   }
   c.fillStyle='#060d1c66';c.fillRect(x+w*.67,top,w*.33,h)
  }
  const haze=['#995e4e','#543d43','#263142','#111f30','#091221']
  for(let j=0;j<5;j++){
   if(j===3){
    tower(702,125,427,'#162237',true);tower(1273,72,352,'#152536',true)
    tower(313,97,318,'#1b2b3c',true);tower(1646,96,388,'#192537',true)
   }
   for(let x=-10;x<1920;){
    const w=rnd()*39+22+j*9
    tower(x,w,54+(j>2?175:295)*rnd()+35*Math.sin(.014*x+j),haze[j])
    x+=w-1
   }
  }
  for(let i=0;i<260;i++){
   c.fillStyle=rnd()>.5?'#ffac67':'#fff0aa';c.fillRect(1920*rnd(),722+rnd()*8,rnd()*6,2)
  }
  for(let y=0;y<349;y++){
   const stretch=y/349
   c.globalAlpha=.69-stretch*.48
   c.drawImage(c.canvas,0,727-y*1.6,1920,1,-8+(rnd()-.5)*(16+65*stretch),731+y,1936,1)
   for(let i=0;i<19;i++){
    c.fillStyle=rnd()>.53?'#eab88732':'#08102180'
    c.fillRect(rnd()*1920,731+y,rnd()*63,1)
   }
  }
  c.globalAlpha=1
 })
}
