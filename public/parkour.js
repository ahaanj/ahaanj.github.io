import {drawSprite} from './sprite.js'

// Skyline Sprint. World positions are in pixel-art units, independent of
// the canvas scale. Player coordinates refer to the middle of the boots.
;(() => {
  const $=s=>document.querySelector(s)
  const canvas=$('#parkour')
  if(!canvas)return
  const room=$('.gameroom'),play=$('#play-parkour'),exit=$('#run-exit')
  const pause=$('#run-pause'),resume=$('#run-resume'),restart=$('#run-restart')
  const overlay=$('#run-overlay'),message=$('#run-message')
  const clock=$('#run-time'),gems=$('#run-gems'),counter=$('#run-roof')
  const pad=$('.run-pad'),jumpButton=pad.querySelector('[data-move=jump]')
  const toolbar=$('.run-toolbar')
  const reduce=matchMedia('(prefers-reduced-motion: reduce)')
  const {min,max,round,ceil,floor,abs,sin,cos,PI}=Math
  const clamp=(n,a,b)=>max(a,min(b,n))
  const random=n=>{const f=sin(n*379.07+.83)*7425.18;return f-floor(f)}
  const smooth=(v,target,speed)=>v+clamp(target-v,-speed,speed)
  const format=t=>floor(t/60)+':'+String(floor(t)%60).padStart(2,'0')+'.'+floor(t*10)%10
  // Gap, width and elevation. The taller walls have climbable light strips.
  const plan=[
    [0,139,0],[48,102,13],[60,89,120],[76,82,92],[59,100,112],
    [70,72,239],[87,99,198],[67,73,229],[77,95,370],[95,70,330],
    [69,92,350],[79,84,476],[99,74,442],[61,88,478],[84,142,624]
  ]
  const roofs=[]
  let end=-48
  for(const [gap,width,altitude] of plan){
    const x=end+gap,y=-altitude,i=roofs.length
    end=x+width
    roofs.push({x,end,y,width,i,climb:i>0&&roofs[i-1].y-y>55})
  }
  const final=roofs.at(-1)
  const collected=new Set(),dust=[]
  let mode='menu',started=false,best=0,time=0,elapsed=0,misses=0,player
  let respawn=0,notice='',noticeUntil=0,buffer=0,grace=0
  let W,H,camX=0,camY=0,previous=0,accumulator=0,raf=0,menuTop=0
  try{best=Number(localStorage.getItem('aj-sprint-best'))||0}catch{}
  const pressed=new Map()
  const down=action=>{for(const held of pressed.values())if(action===held)return true;return false}
  function releaseAll(){
    pressed.clear()
    buffer=0
    for(const button of pad.children)button.classList.remove('pressed')
  }
  function showDialog(show){
    overlay.hidden=!show
    toolbar.inert=pad.inert=show
  }
  function input(id,action){
    if(mode!=='play'||respawn||pressed.has(id))return
    pressed.set(id,action)
    started=true
    if(action==='jump'||action==='up')buffer=.14
  }
  function spawn(index){
    const r=roofs[index]
    player={x:r.x+(index?18:65),y:r.y,vx:0,vy:0,face:1,ground:index,safe:index,
      wall:null,mantle:0,jumped:false,step:0,bend:0}
    grace=.1
    respawn=0
    releaseAll()
    centerView(0,true)
  }
  function start(){
    if(mode==='menu')menuTop=scrollY
    room.classList.add('running')
    mode='play'
    started=false
    time=elapsed=misses=noticeUntil=respawn=accumulator=previous=0
    collected.clear()
    dust.length=0
    showDialog(false)
    window.scrollTo({top:0,behavior:'instant'})
    spawn(0)
    resize()
    centerView(0,true)
    canvas.focus({preventScroll:true})
    paint()
    wake()
  }
  function leave(){
    if(mode==='menu')return
    mode='menu'
    releaseAll()
    showDialog(false)
    room.classList.remove('running')
    play.focus({preventScroll:true})
    window.scrollTo({top:menuTop,behavior:'instant'})
    previous=0
    resize()
  }
  function intermission(finished){
    if(mode!=='play')return
    mode=finished?'won':'paused'
    releaseAll()
    const record=finished&&(!best||elapsed<best)
    if(record){
      best=elapsed
      try{localStorage.setItem('aj-sprint-best',String(best))}catch{}
    }
    $('#run-title').textContent=finished?'Skyline cleared!':'Paused'
    $('#run-results').textContent=format(elapsed)+'  ·  '+collected.size+'/'+(roofs.length-1)+' gems  ·  '+misses+' fall'+(misses===1?'':'s')
    $('#run-best').textContent=record?'New best time!':best?'Best time '+format(best):'Reach the flag on roof '+roofs.length
    resume.hidden=resume.disabled=finished
    restart.textContent=finished?'Play again':'Restart'
    showDialog(true)
    ;(finished?restart:resume).focus({preventScroll:true})
  }
  function unpause(){
    if(mode!=='paused')return
    showDialog(false)
    previous=0
    mode='play'
    canvas.focus({preventScroll:true})
    wake()
  }
  play.addEventListener('click',start)
  exit.addEventListener('click',leave)
  $('#run-menu').addEventListener('click',leave)
  pause.addEventListener('click',()=>intermission(false))
  restart.addEventListener('click',start)
  resume.addEventListener('click',unpause)
  const bindings={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'up',KeyW:'up',Space:'jump'}
  window.addEventListener('keydown',e=>{
    if(mode==='menu'||e.altKey||e.ctrlKey||e.metaKey)return
    if(e.code==='Escape'){e.preventDefault();leave();return}
    if(e.code==='KeyP'&&!e.repeat){
      e.preventDefault()
      if(mode==='paused')unpause()
      else intermission(false)
      return
    }
    const action=bindings[e.code]
    if(!action||mode!=='play'||(e.code==='Space'&&e.target instanceof HTMLButtonElement))return
    e.preventDefault()
    if(!e.repeat)input(e.code,action)
  })
  window.addEventListener('keyup',e=>pressed.delete(e.code))
  for(const button of pad.children){
    button.addEventListener('pointerdown',e=>{
      e.preventDefault()
      button.setPointerCapture(e.pointerId)
      input(e.pointerId,button.dataset.move)
      button.classList.add('pressed')
    })
    for(const event of ['pointerup','pointercancel','lostpointercapture']){
      button.addEventListener(event,e=>{
        pressed.delete(e.pointerId)
        if(!down(button.dataset.move))button.classList.remove('pressed')
      })
    }
  }
  window.addEventListener('blur',()=>intermission(false))
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)intermission(false)
    else{previous=0;wake()}
  })

  function burst(x,y,color){
    if(reduce.matches)return
    for(let i=0;i<9;i++){
      const angle=i*PI*2/9
      dust.push({x,y,vx:cos(angle)*39,vy:sin(angle)*36-14,age:0,color})
    }
  }
  function land(r){
    const p=player
    p.y=r.y
    p.bend=.085
    p.ground=r.i
    p.safe=max(p.safe,r.i)
    p.vy=0
    p.jumped=false
    p.wall=null
    grace=.1
    burst(p.x,p.y-1,'#abecf0')
  }
  function climb(dt){
    const p=player,r=p.wall,dir=p.face
    if(p.mantle>0){
      p.mantle=max(0,p.mantle-dt/.18)
      const f=1-p.mantle
      p.x=(dir>0?r.x:r.end)+dir*(f*18-7)
      p.y=r.y+14*(1-f)**2-5*sin(f*PI)
      if(!p.mantle)land(r)
      return
    }
    const steer=Number(down('right'))-Number(down('left'))
    if(steer===-dir){
      // Push away from a wall to drop back into the gap.
      p.wall=null;p.vx=-dir*66;p.jumped=false
      return
    }
    if(down('up')||down('jump')){
      p.step+=dt*16
      p.y-=dt*(88+24*sin(p.step*2))
      buffer=0
      if(p.y<=r.y+14)p.mantle=1
    }
  }
  function move(dt){
    const p=player
    const steer=Number(down('right'))-Number(down('left'))
    if(steer)p.face=steer
    if(buffer>0&&grace>0){
      p.vy=-268
      p.ground=-1
      p.jumped=true
      grace=buffer=p.bend=0
      burst(p.x,p.y,'#ffe09a')
    }
    p.vx=smooth(p.vx,steer*134,dt*(p.ground>=0?1190:780))
    const lastX=p.x,lastY=p.y
    p.x=clamp(p.x+p.vx*dt,roofs[0].x+5,final.end-5)
    p.step+=abs(p.x-lastX)*.31
    if(p.ground>=0){
      const floor=roofs[p.ground]
      if(p.x>=floor.x-2&&p.x<=floor.end+2){grace=.1;return}
      p.ground=-1
    }
    grace=max(0,grace-dt)
    p.vy=min(480,p.vy+625*dt)
    p.y+=p.vy*dt
    for(const r of roofs){
      if(p.x<r.x-7||p.x>r.end+7)continue
      if(p.vy>=0&&lastY<=r.y&&p.y>=r.y&&p.x>=r.x-3&&p.x<=r.end+3){
        land(r)
        break
      }
      if(p.y<=r.y)continue
      // Catch vertical faces only after a jump. Cyan walls allow a long
      // ascent, while ordinary roof lips give a small last-chance grab.
      const side=lastX<=r.x-7?1:lastX>=r.end+7?-1:0
      if(!side)continue
      p.x=side>0?r.x-7:r.end+7
      p.vx=0
      const bottom=r.climb?roofs[r.i-1].y+4:r.y+14
      if(p.jumped&&p.y<=bottom&&steer===side){
        p.face=side;p.wall=r;p.vy=0
        if(p.y<=r.y+14)p.mantle=1
      }
      break
    }
    const foothold=roofs[p.safe]
    if(p.y>foothold.y+max(120,H*.38)){
      respawn=.44
      elapsed+=2
      misses++
      notice='Missed jump  +2s'
      noticeUntil=time+1.55
      releaseAll()
    }
  }
  function tick(dt){
    const p=player
    time+=dt
    if(started)elapsed+=dt
    for(let i=dust.length-1;i>=0;i--){
      const d=dust[i]
      d.age+=dt;d.x+=d.vx*dt;d.y+=d.vy*dt;d.vy+=112*dt
      if(d.age>.36)dust.splice(i,1)
    }
    if(respawn){
      respawn-=dt
      if(respawn<=0)spawn(p.safe)
      return
    }
    p.bend=max(0,p.bend-dt)
    if(p.wall)climb(dt)
    else move(dt)
    buffer=max(0,buffer-dt)
    for(const r of roofs){
      if(!r.i||collected.has(r.i)||abs(r.x+r.width/2-p.x)>10)continue
      if(abs(p.y-r.y)<22){
        collected.add(r.i)
        burst(r.x+r.width/2,r.y-20,'#ffce61')
      }
    }
    centerView(dt,false)
    if(p.ground===final.i&&p.x>=final.end-34)intermission(true)
  }
  function centerView(dt,snap){
    const p=player
    if(!p)return
    const left=p.x-min(W*.27,144)
    const y=p.ground<0&&!p.wall?min(p.y+24,roofs[p.safe].y):p.y
    const top=y-H*.635
    camX=snap?left:camX+(left-camX)*(1-Math.exp(-dt*12))
    camY=snap?top:camY+(top-camY)*(1-Math.exp(-dt*8))
  }


  // Render on a low resolution canvas. Distant layers are tiled so the city
  // moves at a different speed from the ledges, even on a long climb.
  function surface(w,h){
    const layer=document.createElement('canvas')
    layer.width=w;layer.height=h
    return layer
  }
  const screen=canvas.getContext('2d',{alpha:false})
  const actor=surface(40,34),pen=actor.getContext('2d')
  let ctx,sky,city,near
  function rect(x,y,w,h,c){
    ctx.fillStyle=c
    ctx.fillRect(round(x),round(y),round(w),round(h))
  }
  function glow(x,y,r,color){
    const g=ctx.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,color)
    g.addColorStop(1,color.slice(0,7)+'00')
    rect(x-r,y-r,r*2,r*2,g)
  }
  function disc(x,y,r,c){
    for(let i=-r;i<=r;i++){
      const span=round(Math.sqrt(r*r-i*i))
      rect(x-span,y+i,span*2+1,1,c)
    }
  }
  function skyArt(){
    sky=surface(W,H)
    ctx=sky.getContext('2d')
    const g=ctx.createLinearGradient(0,0,0,H)
    const stops=['#0a1231','#172957','#254b80','#477cab','#80bed3','#ffc1a2','#d28596','#513c74']
    stops.forEach((c,i)=>g.addColorStop(i/(stops.length-1),c))
    rect(0,0,W,H,g)
    for(let i=0;i<W*.65;i++){
      const x=random(i+12)*W,y=random(i*17+8)*H*.59
      rect(x,y,1,1,i%5?'#8fcdff96':'#ffefc9')
      if(i%39===0){
        rect(x-1,y,3,1,'#e0f4ffc5')
        rect(x,y-1,1,3,'#e0f4ffc5')
        glow(x,y,5,'#bdebff70')
      }
    }
    const x=round(W*.68),y=round(H*.286),r=round(min(W*.116,H*.122))
    glow(x,y,r*3.1,'#65edff8c')
    glow(x,y,r*1.42,'#bdfcfbdc')
    disc(x,y,r,'#b5e5ee')
    disc(x-1,y-1,r-1,'#eefbe7')
    for(let i=0;i<18;i++){
      const a=random(i*17)*PI*2,rho=r*random(i*841)*.81
      disc(x+cos(a)*rho,y+sin(a)*rho,max(1,round(r*(.04+random(i+22)*.085))),'#a1d7e641')
    }
    // Thin bands of rim-lit cloud and a few distant wisps.
    for(let i=0;i<14;i++){
      const Y=H*(.245+random(i*17+5)*.37)
      const X=random(i*27+2)*W
      const len=round(W*(.045+.2*random(31*i+5)))
      rect(X-len/2,Y,len,1,'#adc9f190')
      for(let j=0;j<7;j++){
        const dy=round(random(i+j*81)*H*.023)
        rect(X-len*.5+j*len/8,Y-dy,len*.22,dy,'#6593c52b')
      }
      rect(X-len*.34,Y+3,len*.3,1,'#bbdcf046')
    }
  }
  function cityLayer(front){
    const width=max(860,W)
    const layer=surface(width,H)
    ctx=layer.getContext('2d')
    const wall=front?'#1a2851':'#465888',side=front?'#283967':'#576b96'
    const edge=front?'#415882':'#7787aa',pane=front?'#172446':'#324570'
    for(let x=-3,i=0;x<width;i++){
      const seed=i*44+(front?30:9)
      const w=round(11+random(seed)*27)
      const span=front?.32:.29
      const y=round(H*((front?.50:.395)+random(seed+1)*span))
      const h=round(H*(.17+random(seed+2)*.16))
      const slim=i%5===1
      if(slim){
        const X=x+round(w*.34)
        rect(X,y-h,8,h,side)
        rect(X+5,y-h,4,h,wall)
        rect(X+1,y-h+1,1,h,edge)
        for(let j=y-h+5;j<y;j+=7)rect(X,j,9,1,edge)
        rect(X+5,y-h-9,1,10,wall)
        rect(X+5,y-h-9,1,1,'#ffad9f')
      }
      if(i%4===2){
        for(let j=1;j<=3;j++)rect(x+j*2,y-j*4,w-4*j,5,side)
        rect(x+floor(w/2),y-22,1,13,wall)
      }
      rect(x,y,w,H-y,wall)
      rect(x,y,round(w*.27),H-y,side)
      rect(x,y,w,1,edge)
      rect(x+2,y-3,w*.43,3,wall)
      for(let Y=y+4;Y<H;Y+=5)for(let X=x+2;X<x+w-2;X+=4){
        const v=random(X*71+Y*8+seed)
        rect(X,Y,2,2,v>.88?(front?'#fabc88':'#c197a0'):v>.72?'#7fb3cd':v>.54?edge:pane)
      }
      if(i%3===1)rect(x+w-4,y,1,H-y,side)
      x+=w-1
    }
    return layer
  }
  function background(t){
    ctx=screen
    ctx.drawImage(sky,0,0)
    for(const [layer,k] of [[city,.12],[near,.32]]){
      const start=-((round(camX*k)%layer.width+layer.width)%layer.width)
      const shift=round(clamp(-camY*.045-7,0,H*.15)*(k/.32))
      for(let x=start;x<W;x+=layer.width)ctx.drawImage(layer,x,shift)
    }
    if(!reduce.matches)for(let i=0;i<6;i++){
      const x=round(random(i+17)*W),y=round(random(i*19+29)*.31*H)
      ctx.globalAlpha=.5+.46*sin(2*t+i*97)
      rect(x-1,y,3,1,'#fffbd9');rect(x,y-1,1,3,'#dffbff')
    }
    ctx.globalAlpha=1
  }
  function diamond(x,y,t){
    y+=round(2*sin(t*3.4))
    glow(x,y,13,'#ffd465a6')
    for(let j=-6;j<=6;j++){
      const w=round((6-abs(j))*.78)
      rect(x-w,y+j,2*w+1,1,j<0?'#fff3ac':'#eb863d')
      if(w>0)rect(x-w+1,y+j,w,1,'#ffc34e')
    }
    rect(x-1,y-2,2,3,'#fffde0')
    if(sin(t*3.4)>.55){rect(x+4,y-6,3,1,'#fff4b0');rect(x+5,y-7,1,3,'#fff4b0')}
  }
  function roofArt(r,x,y,t){
    const {width:w,i}=r
    const dark='#0c1430',trim='#233760',shade='#152446',rim='#5777a0'
    const yellow='#ffbe67',aqua='#6bf8ee'
    if(x>W+6||x+w<-6)return
    // Vents, exhaust pipes and railings silhouetted behind the playable lip.
    if(i%3===0){
      const v=x+8
      rect(v,y-13,22,13,dark)
      rect(v+2,y-11,18,10,trim)
      for(let j=0;j<3;j++)rect(v+4,y-9+j*3,13,2,shade)
      rect(v-1,y-14,24,2,rim)
      rect(v+19,y-21,2,7,trim)
      rect(v+19,y-22,2,2,'#ff726f')
      glow(v+20,y-21,6,'#ff776699')
    }else if(i%3===1){
      for(let j=0;j<4;j++)rect(x+10+j*9,y-9,1,9,trim)
      rect(x+10,y-10,28,2,trim)
      rect(x+10,y-5,28,1,trim)
    }else{
      rect(x+w-22,y-13,12,14,trim)
      rect(x+w-20,y-20,3,10,dark)
      rect(x+w-15,y-16,2,10,dark)
      rect(x+w-25,y-11,20,11,shade)
      rect(x+w-25,y-11,20,1,rim)
    }
    rect(x,y,w,H-y,dark)
    rect(x+3,y+6,w-6,H-y,shade)
    rect(x+6,y+8,w-12,H-y,dark)
    for(let j=0,Y=y+15;Y<H;j++,Y+=20){
      rect(x+4,Y-3,w-8,1,trim)
      for(let k=0,X=x+10;X<x+w-15;k++,X+=13){
        const v=random(i*257+k+61*j)
        rect(X,Y,9,11,v<.43?'#19274c':v<.81?'#233c66':v<.95?'#347695':'#ed9565')
        rect(X,Y,9,2,v<.81?'#26385d':v<.95?'#72cfcc':'#ffce84')
        rect(X+4,Y,1,11,dark)
        rect(X,Y+6,9,1,shade)
        if(v>.95)glow(X+4,Y+5,11,'#ffb14a36')
      }
    }
    rect(x-2,y,w+4,6,dark)
    rect(x-2,y,w+4,2,rim)
    rect(x+1,y,w-2,1,'#a0c6dc')
    rect(x+3,y+7,w-6,1,trim)
    for(const dx of [0,w-8])rect(x+dx,y,8,2,r.climb?aqua:yellow)
    if(r.climb){
      const distance=roofs[i-1].y-r.y+6
      rect(x,y+3,6,distance,dark)
      rect(x,y+3,1,distance,'#55c6d8')
      for(let j=7;j<distance;j+=12){
        rect(x+1,y+j,4,2,aqua)
        rect(x+1,y+j+2,1,3,'#499dbe')
      }
      glow(x+2,y+3,12,'#65fbff8a')
      for(let j=0;j<3;j++){
        const Y=y+distance-42+j*7
        for(let a=-3;a<=3;a++)rect(x+12+a,Y+abs(a),1,2,aqua)
      }
    }
    if(i&&!collected.has(i)&&x+w/2<W-6)diamond(x+w/2,y-20,t+i*.67)
    if(i===final.i){
      const X=x+w-32
      rect(X-4,y-3,10,3,rim)
      rect(X,y-45,2,43,'#d8fcf1')
      for(let j=0;j<6;j++)for(let k=0;k<4;k++)rect(X+2+j*4,y-44+k*4+sin(t*4+j),4,4,(j+k)%2?dark:'#ffdd88')
      glow(X,y-45,16,'#ffe78099')
    }
  }


  function character(x,y,face,pose,phase,t){
    drawSprite(pen,face,pose,phase,t)
    // Moonlight around the silhouette keeps the dark cape readable.
    glow(x,y-16,22,'#91e8ff77')
    ctx.drawImage(actor,round(x)-20,round(y)-31)
  }
  function preview(){
    // Show a jump from the same course, framed for the smaller game menu.
    camX=0;camY=0
    background(0)
    const y=round(H*.735)
    roofArt({...roofs[0],width:112},-40,y,0)
    roofArt({...roofs[1],width:68},149,y-19,0)
    roofArt({...roofs[2],width:120},W-49,y-74,0)
    character(105,y-51,1,'jump',.5,.4)
  }
  function paint(){
    if(!W||!H)return
    if(mode==='menu'){preview();return}
    const p=player,t=reduce.matches?0:time
    background(t)
    const X=round(camX),Y=round(camY)
    for(const r of roofs)roofArt(r,r.x-X,r.y-Y,t)
    for(const d of dust){
      ctx.globalAlpha=1-d.age/.36
      rect(d.x-X,d.y-Y,2,2,d.color)
    }
    ctx.globalAlpha=1
    const x=round(p.x-X),y=round(p.y-Y)
    const pose=p.wall?(p.mantle?'jump':'climb'):p.ground<0?'jump':p.bend?'crouch':abs(p.vx)>8?'run':'idle'
    if(p.ground>=0)rect(x-7,y-1,14,2,'#070d23a6')
    if(!respawn){
      character(x,y,p.face,pose,p.step,t)
      if(!started){
        const y0=y-41+round(sin(t*4)*2)
        for(let k=-4;k<=4;k++)rect(x+k,y0-abs(k),1,2,'#ffdb78')
      }
    }
    const touch=pad.offsetHeight>0
    const label='Roof '+(p.safe+1)+' / '+roofs.length
    if(counter.textContent!==label)counter.textContent=label
    if(gems.textContent!==String(collected.size))gems.textContent=String(collected.size)
    const reading=format(elapsed)
    if(clock.textContent!==reading)clock.textContent=reading
    const text=time<noticeUntil?notice:p.wall?'Hold '+(touch?'Climb':'↑ or Space')+' to climb':
      !started&&touch?'Move right and jump the gap':p.safe===final.i?'Reach the flag →':''
    if(message.textContent!==text)message.textContent=text
    const action=p.wall?'Climb':'Jump'
    if(jumpButton.textContent!==action)jumpButton.textContent=action
  }
  function resize(){
    const bounds=canvas.getBoundingClientRect()
    if(!bounds.width||!bounds.height)return
    const scale=mode==='menu'?bounds.width/306:min(bounds.width/275,bounds.height/342)
    W=canvas.width=round(bounds.width/scale)
    H=canvas.height=round(bounds.height/scale)
    skyArt()
    city=cityLayer(false)
    near=cityLayer(true)
    centerView(0,true)
    paint()
  }
  function wake(){
    if(!raf&&!document.hidden&&mode==='play')raf=requestAnimationFrame(frame)
  }
  function frame(now){
    raf=0
    if(mode!=='play'||document.hidden)return
    accumulator+=previous?min((now-previous)/1000,.09):0
    previous=now
    const step=1/120
    while(accumulator>=step&&mode==='play'){
      tick(step)
      accumulator-=step
    }
    paint()
    wake()
  }
  new ResizeObserver(resize).observe(canvas)
  resize()
})()
