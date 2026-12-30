import * as T from 'three'

export function paint(w:number,h:number,draw:(c:CanvasRenderingContext2D)=>void){
 const canvas=document.createElement('canvas')
 canvas.width=w;canvas.height=h
 draw(canvas.getContext('2d')!)
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 map.anisotropy=4
 return map
}

export function bat(c:CanvasRenderingContext2D,x:number,y:number,size:number,color:string){
 c.save()
 c.translate(x,y);c.scale(size/200,size/200)
 c.fillStyle=color
 c.fill(new Path2D('M-100 -36 Q-52 -36 -37 -26 Q-53 -3 -12 -11 L-9 -32 L-4 -22 H4 L9 -32 L12 -11 Q53 -3 37 -26 Q52 -36 100 -36 Q71 -16 80 12 Q57 -3 49 21 Q19 4 0 43 Q-19 4 -49 21 Q-57 -3 -80 12 Q-71 -16 -100 -36'))
 c.restore()
}

export function sky(random:()=>number){
 return paint(3072,1536,c=>{
  // The horizon is at half height in the equirectangular map.
  // Cool overhead clouds give way to the last light over the Hudson.
  const g=c.createLinearGradient(0,180,0,948)
  ;['#020713','#040b1a','#071020','#0d1d33','#263e5e','#586b86','#a0999a','#616779','#343d52']
   .forEach((color,i)=>g.addColorStop(i/8,color))
  c.fillStyle=g;c.fillRect(0,0,3072,1536)
  c.save();c.translate(1194,789);c.scale(4.53,1)
  const dusk=c.createRadialGradient(0,0,8,0,0,178)
  dusk.addColorStop(0,'#ffc58ade');dusk.addColorStop(.29,'#ffa16d86')
  dusk.addColorStop(.69,'#d783740f');dusk.addColorStop(1,'#a6494100')
  c.fillStyle=dusk;c.fillRect(-180,-180,360,360)
  c.restore()
  // Airborne haze catches the glow of the city in the low cloud deck.
  for(let i=0;i<510;i++){
   c.save()
   const x=random()*3072,y=373+random()*397
   c.translate(x,y);c.scale(.21+random()*1.64,.024+random()*.226)
   const cloud=c.createRadialGradient(0,0,0,0,0,159)
   cloud.addColorStop(0,i%3?'#12233636':x>690&&x<1570&&y>668?'#fda5784a':'#a7b9c729')
   cloud.addColorStop(1,'#39486100')
   c.fillStyle=cloud;c.fillRect(-160,-160,320,320)
   c.restore()
  }
  for(let j=0;j<1350;j++){
   const x=random()*3072,y=155+random()*503,r=.26+random()*.7
   c.fillStyle='rgba(216,229,255,'+random()*.8+')';c.fillRect(x,y,r,r)
  }
  const pixels=c.getImageData(0,0,3072,1536)
  for(let i=0;i<pixels.data.length;i+=4){
   const v=(random()-.5)*9
   for(let k=0;k<3;k++)pixels.data[i+k]+=v
  }
  c.putImageData(pixels,0,0)
 })
}

export function glow(){
 return paint(256,256,c=>{
  const g=c.createRadialGradient(128,128,0,128,128,128)
  g.addColorStop(0,'white');g.addColorStop(.23,'#ffffff77');g.addColorStop(.56,'#ffffff23');g.addColorStop(1,'#ffffff00')
  c.fillStyle=g;c.fillRect(0,0,256,256)
 })
}

// Seamless grain and mineral veining give angled surfaces a directional finish.
export function finish(kind:'wood'|'slate'|'rug',random:()=>number){
 const texture=paint(768,512,c=>{
  const image=c.createImageData(768,512)
  const field=Float32Array.from({length:256*256},()=>random()-.5)
  function noise(x:number,y:number){
   const i=Math.floor(x),j=Math.floor(y),s=x-i,t=y-j
   const row=(j:number)=>field[(j&255)*256+(i&255)]*(1-s)+field[(j&255)*256+((i+1)&255)]*s
   return row(j)*(1-t)+row(j+1)*t
  }
  for(let j=0;j<512;j++)for(let i=0;i<768;i++){
   const u=i/768,v=j/512,grain=random()-.5
   let value
   if(kind==='wood'){
    const y=j+11*Math.sin(5*u+v*8)+noise(u*5,v*6)*8
    value=181+noise(u*4,y*1.4)*96+Math.sin(y*.44+noise(u*3,y*.06)*5)*17+noise(u*2,y*.1)*33+grain*27
   }else if(kind==='slate'){
    let n=0
    for(let f=2;f<=128;f*=2)n+=noise(u*f,v*f)*Math.pow(2/f,.52)
    const line=Math.pow(Math.max(0,1-Math.abs(n+.37)*36),2)
    value=142+96*n+grain*44+line*69
   }else value=174+grain*94+Math.sin(j*2)*18+Math.cos(i*2)*23
   const idx=(j*768+i)*4
   image.data[idx]=image.data[idx+1]=image.data[idx+2]=value;image.data[idx+3]=255
  }
  c.putImageData(image,0,0)
 })
 texture.wrapS=texture.wrapT=T.MirroredRepeatWrapping
 texture.anisotropy=4
 return texture
}
