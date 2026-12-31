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

export function glow(){
 return paint(256,256,c=>{
  const g=c.createRadialGradient(128,128,0,128,128,128)
  g.addColorStop(0,'white');g.addColorStop(.23,'#ffffff77');g.addColorStop(.56,'#ffffff23');g.addColorStop(1,'#ffffff00')
  c.fillStyle=g;c.fillRect(0,0,256,256)
 })
}

export function slate(random:()=>number){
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
   let n=0
   for(let f=2;f<=128;f*=2)n+=noise(u*f,v*f)*Math.pow(2/f,.52)
   const line=Math.pow(Math.max(0,1-Math.abs(n+.37)*36),2)
   const value=142+96*n+grain*44+line*69
   const idx=(j*768+i)*4
   image.data[idx]=image.data[idx+1]=image.data[idx+2]=value;image.data[idx+3]=255
  }
  c.putImageData(image,0,0)
 })
 texture.wrapS=texture.wrapT=T.MirroredRepeatWrapping
 texture.anisotropy=4
 return texture
}
