// Coordinates describe the playing surface between cushion noses.
export const W=1000,H=500,R=13,dt=1/180
export const pockets=[[0,0],[500,0],[1000,0],[0,500],[500,500],[1000,500]]
export const pocketNames=['Top left','Top middle','Top right','Bottom left','Bottom middle','Bottom right']
export const modes={solo:'Trick shots',cpu:'Vs computer',local:'Two players'}
export const levels=['Easy','Medium','Hard']
export type Mode=keyof typeof modes
export type Ball={id:number,x:number,y:number,vx:number,vy:number}
export type Match={
 mode:Mode,level:number,balls:Ball[],turn:number,solid:number,breaking:boolean,hand:boolean,
 winner:number,stage:number,shots:number,message:string
}
export type Report={first:number,rail:boolean,rails:number[],pots:number[],eight:number,called:number}
export function report(called=-1):Report{return {first:-1,rail:false,rails:[],pots:[],eight:-1,called}}
export const ball=(id:number,x:number,y:number):Ball=>({id,x,y,vx:0,vy:0})
export const challenges=[
 {title:'Corner pocket',goal:'Sink the yellow in one shot.',limit:1,layout:[[0,260,370],[1,640,180]]},
 {title:'Off the rail',goal:'Bank the blue off a cushion and sink it in one shot.',limit:1,layout:[[0,302,70],[2,462,296]]},
 {title:'Chain reaction',goal:'Hit the red first and sink the violet in the same shot.',limit:1,layout:[[0,190,95],[3,470,235],[4,772,386]]},
 {title:'Clean sweep',goal:'Clear the table in four shots.',limit:4,layout:[[0,245,316],[1,680,135],[3,723,366],[6,307,123]]}
]
export function initial(mode:Mode,level=1,stage=0):Match{
 let balls=[ball(0,244,250)]
 if(mode==='solo')balls=challenges[stage].layout.map(([id,x,y])=>ball(id,x,y))
 else{
  const rack=[1,11,4,10,8,2,6,13,3,12,15,5,14,9,7]
  // One stripe and one solid at the foot corners.
  for(let i=0;i<5;i++)for(let j=0;j<=i;j++)balls.push(ball(rack.shift()!,730+i*22.58,250+(j-i*.5)*26.07))
 }
 return {mode,level,balls,turn:0,solid:-1,breaking:mode!=='solo',hand:false,winner:-1,stage,shots:0,
  message:mode==='solo'?challenges[stage].goal:'Break the rack. Pocket a ball or drive four balls to cushions.'}
}
export function validSpot(balls:Ball[],x:number,y:number){
 return x>=R&&x<=W-R&&y>=R&&y<=H-R&&
  balls.every(b=>b.id===0||Math.hypot(b.x-x,b.y-y)>R*2+.1)&&
  pockets.every(([a,b])=>Math.hypot(a-x,b-y)>28)
}
function replace(balls:Ball[],id:number,x:number){
 for(let d=0;d<=500;d+=28)for(const y of [250+d,250-d])for(let i=0;i<34;i++){
  const a=(x+28*i)%W
  if(validSpot(balls,a,y)){balls.push(ball(id,a,y));return}
 }
}
export function strike(state:Match,angle:number,power:number){
 const balls=state.balls.map(b=>({...b}))
 const cue=balls.find(b=>b.id===0)!
 // The heavier break stroke can scatter the full rack on a straight hit.
 const speed=(60+Math.max(1,Math.min(100,power))*14)*(state.breaking?1.2:1)
 cue.vx=Math.cos(angle)*speed;cue.vy=Math.sin(angle)*speed
 return balls
}

// Fixed substeps keep the fastest break under one ball radius per step.
export function tick(balls:Ball[],log:Report){
 let moving=false
 for(let i=balls.length-1;i>=0;i--){
  const b=balls[i]
  b.x+=b.vx*dt;b.y+=b.vy*dt
  const hole=pockets.findIndex(([x,y])=>(x-b.x)**2+(y-b.y)**2<26**2)
  if(hole>=0){
   log.pots.push(b.id)
   if(b.id===8)log.eight=hole
   balls.splice(i,1);continue
  }
  if(b.x<R||b.x>W-R||b.y<R||b.y>H-R){
   if(log.first>=0)log.rail=true
   if(b.id&&!log.rails.includes(b.id))log.rails.push(b.id)
   if(b.x<R||b.x>W-R){b.vx*=-.86;b.x=b.x<R?2*R-b.x:2*(W-R)-b.x}
   if(b.y<R||b.y>H-R){b.vy*=-.86;b.y=b.y<R?2*R-b.y:2*(H-R)-b.y}
  }
  const speed=Math.hypot(b.vx,b.vy)
  if(speed){
   const k=Math.max(0,1-185*dt/speed)
   if(k){b.vx*=k;b.vy*=k}
   else b.vx=b.vy=0
   moving||=k>0
  }
 }
 for(let i=0;i<balls.length;i++)for(let j=i+1;j<balls.length;j++){
  const a=balls[i],b=balls[j],x=b.x-a.x,y=b.y-a.y,d2=x*x+y*y
  if(d2>=4*R*R||!d2)continue
  const d=Math.sqrt(d2),nx=x/d,ny=y/d,s=(2*R-d)*.5
  a.x-=nx*s;a.y-=ny*s;b.x+=nx*s;b.y+=ny*s
  const dot=(a.vx-b.vx)*nx+(a.vy-b.vy)*ny
  if(dot<=0)continue
  if(log.first<0&&(!a.id||!b.id))log.first=a.id||b.id
  const impulse=dot*.985
  a.vx-=impulse*nx;a.vy-=impulse*ny;b.vx+=impulse*nx;b.vy+=impulse*ny
  moving=true
 }
 return moving
}
export function own(state:Match,id:number){
 return id>0&&id!==8&&(state.solid===-1||(id<8)===(state.turn===state.solid))
}
export const onEight=(s:Match)=>s.solid>=0&&!s.balls.some(b=>own(s,b.id))
export function name(s:Match,i=s.turn){
 return s.mode==='cpu'?(i?'Computer':'You'):'Player '+(i+1)
}
export function settle(before:Match,balls:Ball[],log:Report):Match{
 const s={...before,balls,shots:before.shots+1,hand:false,breaking:false}
 const {pots,first}=log,scratch=pots.includes(0),other=1-s.turn
 if(s.mode==='solo'){
  const success=!scratch&&(s.stage===1?log.rails.includes(2)&&pots.includes(2):
    s.stage===2?first===3&&pots.includes(4):balls.every(b=>!b.id))
  if(success){s.winner=0;s.message='Challenge complete.'}
  else if(scratch||s.shots>=challenges[s.stage].limit){
   s.winner=1;s.message=scratch?'Scratch. Keep the cue ball on the table.':'Try a different line or adjust the power.'
  }
  return s
 }
 const target8=onEight(before)
 const foul=scratch?'Scratch':first<0?'No contact':
  before.breaking&&!pots.length&&log.rails.length<4?'Short break':
  (target8?first!==8:!own(before,first))?'Wrong first ball':
  !pots.length&&!log.rail?'No cushion after contact':''
 if(pots.includes(8)){
  if(before.breaking)replace(balls,8,730)
  else{
   const reason=!target8?'Early 8-ball':foul||(log.eight!==log.called?'Wrong pocket':'')
   s.winner=reason?other:s.turn
   s.message=(reason?reason+'. ':'Called pocket. ')+name(s,s.winner)+(s.mode==='cpu'&&!s.winner?' win!':' wins!')
   return s
  }
 }
 if(scratch)replace(balls,0,240)
 if(foul){
  s.turn=other;s.hand=true;s.message=foul+'. Ball in hand. Place the cue ball anywhere clear.'
  return s
 }
 const made=pots.filter(n=>n&&n!==8)
 if(!before.breaking&&s.solid===-1&&made.length)s.solid=made[0]<8?s.turn:other
 const keep=made.some(id=>own(s,id))||before.breaking&&pots.includes(8)
 if(!keep)s.turn=other
 s.message=before.breaking&&pots.includes(8)?'8-ball re-spotted. Open table.':
  onEight(s)?'Call a pocket for the 8-ball.':s.solid===-1?'Open table. The first legal pot after the break sets groups.':
  keep?'Keep shooting.':'Turn passes.'
 return s
}

// Find a point two radii behind each legal object ball along the pocket line.
// Prefer open paths and shallow cuts. Difficulty controls the aiming error.
export function planShot(state:Match,random=Math.random){
 const balls=state.balls,cue=balls.find(b=>!b.id)!
 if(state.breaking)return {angle:0,power:92,called:-1}
 const targets=balls.filter(b=>onEight(state)?b.id===8:own(state,b.id))
 let best=-Infinity,angle=0,power=55,called=0
 function blocked(ax:number,ay:number,bx:number,by:number,target:Ball){
  const dx=bx-ax,dy=by-ay
  return balls.some(b=>{
   if(!b.id||b===target)return false
   const t=Math.min(1,Math.max(0,((b.x-ax)*dx+(b.y-ay)*dy)/(dx*dx+dy*dy||1)))
   return Math.hypot(b.x-ax-t*dx,b.y-ay-t*dy)<2*R
  })
 }
 for(const t of targets){
  const d=Math.hypot(t.x-cue.x,t.y-cue.y)
  const fallback=-d-(blocked(cue.x,cue.y,t.x,t.y,t)?2000:0)
  if(fallback>best){best=fallback;angle=Math.atan2(t.y-cue.y,t.x-cue.x);power=56;called=0}
  pockets.forEach(([x,y],i)=>{
   const len=Math.hypot(x-t.x,y-t.y),nx=(x-t.x)/len,ny=(y-t.y)/len
   const gx=t.x-2*R*nx,gy=t.y-2*R*ny,dx=gx-cue.x,dy=gy-cue.y,l=Math.hypot(dx,dy)
   const alignment=(nx*dx+ny*dy)/l
   if(alignment<.24||gx<R||gx>W-R||gy<R||gy>H-R||blocked(cue.x,cue.y,gx,gy,t)||blocked(t.x,t.y,x,y,t))return
   const score=3200*alignment-l-len*.7
   if(score>best){
    best=score;angle=Math.atan2(dy,dx);called=i
    power=Math.min(94,Math.round(Math.sqrt(370*(l+len/(alignment*alignment)))/14)+6)
   }
  })
 }
 return {angle:angle+(random()-.5)*[.102,.033,.006][state.level],power,called}
}

export const saveKey='jacob-tower.billiards.v1.'
const integer=(n:number,max:number,min=0)=>Number.isInteger(n)&&n>=min&&n<=max
export function restore(raw:string|null,mode:Mode):Match|null{
 if(!raw)return null
 try{
  const s:Match=JSON.parse(raw)
  if(s.mode!==mode||!integer(s.turn,1)||!integer(s.stage,challenges.length-1)||!integer(s.level,2)||
   !integer(s.solid,1,-1)||!integer(s.winner,1,-1)||!integer(s.shots,1e7)||typeof s.hand!=='boolean'||
   typeof s.breaking!=='boolean'||typeof s.message!=='string'||!Array.isArray(s.balls)||
   s.balls.some(b=>!integer(b.id,15)||!Number.isFinite(b.x)||!Number.isFinite(b.y)||b.x<0||b.y<0||b.x>W||b.y>H||b.vx!==0||b.vy!==0)||
   new Set(s.balls.map(b=>b.id)).size!==s.balls.length)return null
  if(s.winner===-1&&(!s.balls.some(b=>b.id===0)||mode!=='solo'&&!s.balls.some(b=>b.id===8)))return null
  return s
 }catch{return null}
}
