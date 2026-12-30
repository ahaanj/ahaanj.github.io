// Small deterministic stereo score, synchronized to the camera's click track.
const timing=require('./timing.json')
module.exports=function score(id,out){
 const {seconds,tones,key,clicks}=timing[id]
 const rate=48000, count=rate*seconds
 const audio=[new Float32Array(count),new Float32Array(count)]
 const sin=t=>Math.sin(t*Math.PI*2)
 const pitch=m=>440*2**((m+key-69)/12)
 let seed=321
 const noise=()=>((seed=seed*16807%2147483647)/1073741824-1)
 function mix(at,length,gain,pan,fn){
  const start=Math.round(at*rate)
  for(let i=0;i<length*rate&&i+start<count;i++){
   const t=i/rate, v=fn(t)*gain*Math.min(1,(length-t)*120)
   audio[0][i+start]+=v*(1-pan)
   audio[1][i+start]+=v*(1+pan)
  }
 }
 function ring(at,note,gain,pan=0){
  const f=pitch(note)
  mix(at,1.6,gain,pan,t=>Math.min(1,t*230)*Math.exp(-3.6*t)*(sin(t*f)+.31*sin(t*f*2.002)*Math.exp(-7*t)))
 }
 const progression=[[50,57,61,64,69],[45,52,59,61,64],[47,54,57,62,66],[43,50,54,57,62]]
 for(let beat=0;beat<seconds*2;beat++){
  const at=beat/2, c=progression[(Math.floor(beat/4)+tones.length+key+4)%4]
  if(beat%4===0){
   c.slice(1).forEach((n,j)=>{
    const f=pitch(n)
    mix(at,3.5,.038,(j-1.5)*.21,t=>Math.min(1,t*2.7)*Math.exp(-.82*t)*(sin(t*f)+.64*sin(t*(f+.45))))
   })
   const bass=pitch(c[0]-12)
   mix(at,1.84,.138,0,t=>Math.min(1,t*14)*Math.exp(-1.75*t)*(sin(t*bass)+.22*sin(t*bass*2)))
  }
  if(at<seconds-1.6){
   if(beat%2===0||beat%8===3)mix(at,.36,.202,0,t=>sin(47*t+2*(1-Math.exp(-49*t)))*Math.exp(-13*t))
   if(beat>3){
    mix(at+.25,.084,.037,.23,t=>noise()*Math.exp(-60*t))
    if(beat%2===1){let lp=0;mix(at,.18,.092,-.18,t=>(lp+=.33*(noise()-lp))*Math.exp(-22*t))}
   }
   if(beat%4===0||beat%4===3)ring(at+(beat%4?.25:0),c[2+beat%3]+12,.036,noise()*.35)
  }
 }
 for(const t of tones){ring(t,74,.07,.08);ring(t+.12,81,.043,-.18)}
 for(const t of clicks){
  mix(t,.075,.14,.01,u=>Math.exp(-100*u)*(.75*noise()+sin(u*(680-3100*u))))
  mix(t+.048,.054,.07,0,u=>Math.exp(-103*u)*(.77*noise()+sin(u*940)))
 }
 const wav=Buffer.alloc(44+count*4)
 wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8)
 wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(2,22)
 wav.writeUInt32LE(rate,24);wav.writeUInt32LE(rate*4,28);wav.writeUInt16LE(4,32);wav.writeUInt16LE(16,34)
 wav.write('data',36);wav.writeUInt32LE(count*4,40)
 for(let i=0;i<count;i++){
  const fade=Math.min(1,(count-i)/rate,i/480)
  for(let c=0;c<2;c++)wav.writeInt16LE(Math.round(29200*fade*Math.tanh(1.64*audio[c][i])),44+i*4+2*c)
 }
 require('node:fs').writeFileSync(out,wav)
}
