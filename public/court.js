import {drawSprite} from './sprite.js'
// Rooftop Hoops — the scene and the shot share a responsive pixel grid.
;(() => {
  const $=s=>document.querySelector(s)
  const sky=$('#hoops'), shots=$('#shots'), grip=$('#ball'),runnerButton=$('#runner'),exit=$('#exit-game')
  if(!sky||!shots||!grip||!runnerButton||!exit)return
  const hint=$('.hint'),score=$('.score'),status=$('#court-result'),landing=$('.landing')
  const root=document.documentElement,hero=$('.hero'),court=$('.court')
  const play=$('#play-game'),stage=sky.parentElement
  const inRoom=!!play
  if(inRoom)court.inert=true
  const reduce=matchMedia('(prefers-reduced-motion: reduce)')
  const {PI,sin,cos,round,floor,ceil,abs,max,min,sqrt,hypot}=Math
  const clamp=(n,a,b)=>min(b,max(n,a))
  const hash=n=>{const v=sin(168.431*n+8.12)*42981.362;return v-floor(v)}
  const bg=document.createElement('canvas'),buildings=document.createElement('canvas')
  const skyline=document.createElement('canvas'),roofLayer=document.createElement('canvas')
  const blend=document.createElement('canvas'),panes=[],windowLights=[]
  let reveal=0,idleR,linksBottom
  // Store the actual horizontal ledges while each skyline is painted. The
  // same stop has two heights and blends with the buildings during a shot.
  const rooftops={city:{},court:{}}
  function roof(scene,key,x,y,width){
    scene[key]={x:x+width/2,y,left:x,right:x+width}
  }
  let ctx, W,H,unit,dark,c,base,deck,R,netY,netX,board,left,right,g,maxSpeed,dragLimit
  let time=0, lit=0, madeAt=-10, starAt=-10, netAt=-10, streak=0, best=0
  const windows=[],beacons=[],trail=[]
  const day={
    sky:['#f5edde','#f7e9d4','#ffd8ad','#ffa776','#dc7070'],
    clouds:['#fff8dd','#ffe7be','#ffc794','#f89c83'],
    far:['#e6a18b','#edb497','#ffce97'],mid:['#a95064','#bc6c73','#ec9376'],
    near:['#542e50','#783e60','#bd6167'],front:['#2d223e','#492844','#a04755'],
    edge:'#ffd28a', rail:'#39243c',stripe:'#9b515d',glint:'#ffc177',
    floor:'#ba6060', floor2:'#f59269',key:'#894252',paint:'#ffe1ac',steel:'#f4ac78',
    plant:['#1f2837','#2b3e46','#49574b','#9a7843']
  }
  const night={
    sky:['#281322','#391724','#5c243d','#992e50','#bf5056'],
    clouds:['#b45b63','#934153','#6e2b47','#63243e'],
    far:['#79304c','#953955','#ca6764'],mid:['#52213f','#68294a','#b34963'],
    near:['#21132d','#411a3a','#85345a'],front:['#130e21','#24112c','#652343'],
    edge:'#ff9b78', rail:'#190f25',stripe:'#652c4b',glint:'#ed956b',
    floor:'#592846',floor2:'#ab505c',key:'#462139',paint:'#fca782',steel:'#ffc88e',
    plant:['#100f22','#162238','#2a3744','#a2504e']
  }
  function box(x,y,w,h,fill){
    ctx.fillStyle=fill
    ctx.fillRect(round(x),round(y),round(w),round(h))
  }
  const dot=(x,y,col)=>box(x,y,1,1,col)
  function line(x,y,X,Y,col){
    const count=max(1,ceil(max(abs(X-x),abs(Y-y))))
    for(let i=0;i<=count;i++)dot(x+(X-x)*i/count,y+(Y-y)*i/count,col)
  }
  function oval(x,y,rx,ry,col){
    ry=max(1,round(ry))
    for(let i=-ry;i<=ry;i++){
      const s=floor(rx*sqrt(1-(i/(ry+.4))**2))
      box(x-s,y+i,2*s+1,1,col)
    }
  }
  function glow(x,y,r,col){
    const grad=ctx.createRadialGradient(x,y,0,x,y,r)
    grad.addColorStop(0,col);grad.addColorStop(1,col.slice(0,7)+'00')
    box(x-r,y-r,2*r,2*r,grad)
  }
  function gradient(y,end,colors){
    const grad=ctx.createLinearGradient(0,y,0,end)
    colors.forEach((v,i)=>grad.addColorStop(i/(colors.length-1),v))
    return grad
  }
  let narrow, sunX,sunY,sunRadius
  function paintSky(){
    ctx=bg.getContext('2d')
    box(0,0,W,H,gradient(0,deck,c.sky))
    // A soft atmospheric opening for the portfolio copy.
    glow(W*.29,H*.25,W*.47,dark?'#30151ed6':'#f5eddeef')
    sunX=round(W*(narrow?.73:.704))
    sunY=round(H*(narrow?(H<349?.535:.482):.315))
    sunRadius=round(min(W*.086,H*.121)*(dark?.74:1))
    if(dark){
      for(let i=0;i<W*.51;i++){
        const x=hash(i+22)*W,y=hash(i+475)*H*.68
        if(x>W*.09&&x<W*.59&&y<H*.52)continue
        dot(x,y,i%5?'#ba75786b':'#fff6c7bd')
      }
    }
    glow(sunX,sunY,sunRadius*2.8,dark?'#ffe0a664':'#ffb45acc')
    const fill=gradient(sunY-sunRadius,sunY+sunRadius,dark?
      ['#fff9da','#ffd59a']:['#ffffdd','#fff1ac','#ffbf64'])
    oval(sunX,sunY,sunRadius,sunRadius,fill)
    if(!dark){
      for(let j=0;j<5;j++){
        const y=sunY+sunRadius*(.31+j*.14)
        box(sunX-sunRadius,y,sunRadius*2,1+floor(j*.45),'#ffb0759c')
      }
    }else{
      for(let i=0;i<8;i++){
        oval(sunX+sunRadius*(.4*sin(i*23)-.13),sunY+sunRadius*.74*cos(i*11),1+i%4,1+i%3,'#edab7c55')
      }
    }
  }
  function cloud(x,y,size,id){
    const s=size/75
    // Irregular stepped silhouettes and long, broken bands of reflected light.
    for(let i=0;i<13;i++){
      const a=hash(i+id*24)
      const z=(i-6)/7
      const tall=(1-z*z)*(4+13*a)*s
      const dx=x+z*size*.45
      const span=ceil((6+8*hash(9*i+id))*s)
      for(let j=0;j<tall;j+=2){
        const r=round(span*sqrt(1-(j/tall)**2))
        box(dx-r,y-j,2*r,2,c.clouds[j>tall-2.1?0:j>tall*.63?1:2])
      }
    }
    box(x-size*.53,y,size*1.06,2,c.clouds[1])
    for(let i=0;i<8;i++){
      const dx=(hash(id+i*7)-.56)*size
      box(x+dx,y+2+i%4*2,size*(.04+.18*hash(i+id)),1,i%2?c.clouds[2]:c.clouds[0])
    }
  }
  function weather(t){
    const drift=sin(t*.078)*8
    ctx.globalAlpha=dark?.56:.84
    const w=min(W,H*1.7)
    cloud(W*.82+drift,sunY+sunRadius*.52,w*.19,2)
    cloud(W*.61-drift*.6,sunY+sunRadius*.82,w*.13,9)
    cloud(W*.79-drift,sunY-sunRadius*1.23,w*.095,5)
    cloud(W*.19-drift,H*.575,w*.16,6)
    cloud(W*.43+drift,H*.613,w*.14,13)
    if(!narrow)cloud(W*.018+drift,H*.276,w*.12,7)
    ctx.globalAlpha=1
    if(dark){
      for(let i=0;i<11;i++){
        const x=hash(8*i)*W,y=hash(79*i)*H*.41
        if(x<.56*W&&x>.1*W)continue
        const r=sin(t*1.5+i*38)>.67?1:0
        box(x-r,y,r*2+1,1,c.edge);box(x,y-r,1,r*2+1,c.edge)
      }
    }
    if(!reduce.matches && time-starAt<1.65){
      const u=(time-starAt)/1.65
      const x=W*(.12+.95*u),y=H*(.54-.49*u)
      for(let i=0;i<49;i++){
        ctx.globalAlpha=(1-i/49)*min(1,(1-u)*8)
        dot(x-i,y+i*.52*H/W,dark?'#fff5c3':'#9f3453')
      }
      ctx.globalAlpha=1
      glow(x,y,13,'#ffe075ed')
      box(x-3,y,7,1,'#fffadc');box(x,y-3,1,7,'#fffadc')
    }
  }

  // Staggered setbacks, strips of mirrored glass and rows of occupied floors.
  function tower(x,y,w,colors,id,style=0){
    x=round(x);y=round(y);w=max(5,round(w))
    const [shadow,face,trim]=colors
    const toward=x<W*.57?1:-1
    const side=max(2,round(w*.28)), edge=toward>0?x+w-1:x
    const front=toward>0?x:x+side
    const high=style>0
    // The flat mechanical penthouses on these four buildings are walkable.
    const stop={261:'west',224:'midtown',265:'low',230:'terrace'}[id]
    if(stop)roof(rooftops.court,stop,x+2,y-3,max(2,round(w*.55)))
    // Discard lights obscured by a closer facade, including its setbacks.
    let kept=0
    const topEdge=y-(high?round(w*.265*style):3)
    for(const pane of windows){
      if(pane[0]+pane[2]<=x || pane[0]>=x+w || pane[1]+pane[3]<topEdge)windows[kept++]=pane
    }
    windows.length=kept
    if(high){
      const spire=x+floor(w/2)
      for(let i=1;i<=style;i++){
        const cut=round(w*i*.097)
        const top=y-round(i*w*.265)
        box(x+cut,top,w-2*cut,y-top,shadow)
        box(x+cut+1,top+1,w-2*cut-2,1,trim)
        box(spire-1,top+3,2,y-top,face)
        box(spire+3,top+3,1,y-top,trim)
      }
      const roof=y-round(style*w*.265)
      const tip=max(3,roof-round(w*.62))
      box(spire,tip,1,roof-tip,shadow)
      box(spire-1,tip+(roof-tip)*.56,3,(roof-tip)*.44,face)
      box(spire+4,roof-w*.33,1,w*.35,shadow)
      beacons.push([spire,tip])
    }else{
      box(x+2,y-3,max(2,w*.55),4,shadow)
      if(id%3===0)box(x+3,y-8,1,7,shadow)
    }
    box(x,y,w,deck-y,face)
    box(front,y,w-side,deck-y,shadow)
    box(x,y,w,1,trim)
    box(edge,y,1,deck-y,trim)
    const step=high?5:4
    for(let row=0,Y=y+3;Y<deck;Y+=step,row++){
      if(row%9===7&&w>14){
        box(x,Y,w,1,trim)
        box(x,Y+2,w,1,shadow)
        continue
      }
      for(let col=0,X=x+2;X<x+w-2;X+=high?4:3,col++){
        const v=hash(id*419+row*42+col)
        const bright=dark?v>.75:v>.946
        const sunnyside=(toward>0?X>x+w-side:X<front)
        const color=bright?(v>.962?'#ffefac':c.edge):
          sunnyside?(v>.56?trim:shadow):v>.58?face:trim
        ctx.globalAlpha=bright?1:v>.58?.82:.29
        box(X,Y,high?2:1,high?3:2,color)
        ctx.globalAlpha=1
        if(!bright && Y<deck-6 && X>1 && X<W-2 && (!high || (X>=front+7 || X<front-1))){
          windows.push([X,Y,high?2:1,high?3:2])
        }
      }
    }
    if(high){
      for(let i=0;i<3;i++)box(front+i*3,y+1,1,deck-y-1,i===0?trim:face)
      box(edge-toward*2,y+1,1,deck-y-1,trim)
    }
  }

  // A few slender silhouettes above the lower Midtown blocks. Both scenes
  // share the same proportions, but use their own palettes and window lists.
  function drawRow(bottom,height,quietPalette){
    const quiet=!!quietPalette,facades=quiet?panes:windows
    const towers=[
      // Center, relative height, width, facade
      [.095,.89,.030,'grid'],
      [.508,.60,.022,'blade'],
      [.615,.932,.018,'truss'],
      [.741,.675,.032,'slope'],
      [narrow&&quiet?.947:.894,1,.036,'glass'],
      [.036,.69,.023,'steps'],
      [.237,.82,.028,'offset'],
      [.397,.945,.020,'fins']
    ]
    for(const [i,[at,rise,span,kind]] of towers.entries()){
      if(narrow&&kind==='blade')continue
      const w=clamp(round(min(W*span*(narrow?1.48:1),height*span*4.15)),kind==='truss'?6:9,28)
      const h=round(height*rise),x=round(at*W-w*.5),y=bottom-h
      const inset=kind==='glass'?round(w*.27):kind==='slope'?ceil(w*.54):
        kind==='blade'||kind==='offset'?ceil(w*.52):kind==='steps'?round(w*.29):0
      const rightInset=kind==='glass'?2:kind==='steps'?inset:0
      roof(quiet?rooftops.city:rooftops.court,kind,x+inset,y,w-inset-rightInset)
      const [edge,wall,light]=quiet?
        [quietPalette[5],quietPalette[3],quietPalette[1]]:(i%2===0?c.mid:c.far)
      let kept=0
      for(const pane of facades){
        if(pane[0]+pane[2]<=x||pane[0]>=x+w||pane[1]+pane[3]<y)facades[kept++]=pane
      }
      facades.length=kept
      // Keep every window in the facade and ambient animation. Only a
      // staggered selection lights up on hover, with a tighter halo.
      const pane=(dx,dy,width,size,color,interactive)=>{
        box(dx,dy,width,size,color)
        facades.push([dx,dy,width,size,interactive?3:0])
      }
      if(kind==='grid'){
        // A flat square crown with a regular punched grid and double air floors.
        const step=w>=13?3:2, cols=floor((w-1)/step),width=cols*step+1
        box(x,y,w,h,edge)
        box(x,y,width,h,light)
        for(let j=0,Y=y+1;Y<bottom-step;Y+=step,j++){
          if(j%10===8){
            box(x,Y,width,1,edge)
            box(x,Y+2,width,1,edge)
            Y+=4
          }
          const stride=step===2?3:2
          for(let k=0;k<cols;k++){
            pane(x+1+k*step,Y,step-1,step-1,hash(Y+k*17)>.76?wall:edge,(k+j)%stride===0)
          }
        }
      }else if(kind==='truss'){
        // Pencil-thin shaft with mechanical bands and an exposed lattice crown.
        const end=y+max(6,round(h*.16))
        box(x,y,w,h,wall)
        box(x+w-2,y,2,h,edge)
        box(x,y,1,h,light)
        box(x,y,w,end-y,edge)
        for(let Y=y+1;Y<end;Y+=w-1){
          line(x+1,Y,x+w-2,min(end,Y+w-3),light)
          line(x+w-2,Y,x+1,min(end,Y+w-3),light)
        }
        for(let j=0,Y=end;Y<bottom-3;Y+=3,j++){
          const band=j%8===0
          box(x,Y,w-1,band?2:1,band?edge:light)
          if(!band)facades.push([x+1+floor(hash(Y)*(w-3)),Y+1,1,1,j%3?3:0])
        }
      }else if(kind==='steps'||kind==='fins'){
        const stepped=kind==='steps'
        for(let k=0;k<w;k++){
          const distance=min(k,w-1-k)
          const tier=stepped?(distance<round(w*.15)?2:distance<round(w*.29)?1:0):0
          const start=y+round(tier*h*.09)
          const rib=!stepped&&k%3===1
          box(x+k,start,1,bottom-start,distance===0||rib?edge:k<w*.35?light:wall)
          box(x+k,start,1,1,edge)
          if(!distance||rib||stepped&&k%2===0)continue
          for(let Y=y+3;Y<bottom-2;Y+=4){
            if(Y<=start+1)continue
            const slot=stepped?floor(k/2):floor(k*2/3)
            const row=(Y-y-3)/4
            pane(x+k,Y,1,stepped?1:2,hash(k+Y*19)>.54?edge:light,(slot+row)%(stepped?2:3)===0)
          }
        }
      }else{
        // Faceted glass, a sloped roofline and offset upper stories.
        const wing=round(w*.27),top=round(h*.091),setback=round(h*.38)
        for(let k=0;k<w;k++){
          const start=kind==='glass'?(k<wing?top:k>=w-2?setback:0):
            kind==='slope'?max(0,round((w*.54-k)*1.5)):
            k<wing?round(h*.24):k<w*.52?round(h*.15):0
          const face=k<wing||k>w*.8?edge:wall
          box(x+k,y+start,1,h-start,face)
          if(k===wing||k===w-3||k===1)box(x+k,y+start,1,h-start,light)
          if(kind!=='glass'&&k%2===0)continue
          for(let Y=y+3;Y<bottom-3;Y+=3){
            if(Y<=y+start||k===0||k>=w-2)continue
            const v=hash(k*389+Y*59)
            if(v<=.27)continue
            const stride=kind==='glass'?4:2
            const slot=kind==='glass'?k-1:floor(k/2)
            pane(x+k,Y,1,1,v>.53?light:edge,slot%stride===floor(hash(Y+91)*stride))
          }
        }
        if(kind==='glass'){
          for(const f of [.31,.56,.78]){
            box(x,y+round(h*f),w-2,1,edge)
            box(x,y+round(h*f)+1,w-2,1,light)
          }
        }
        if(kind==='blade')line(x,y+round(h*.24),x+w-2,y+round(h*.68),light)
      }
    }
  }

  function paintCity(){
    ctx=buildings.getContext('2d')
    ctx.clearRect(0,0,W,H)
    rooftops.court={}
    windows.length=0
    beacons.length=0
    for(let layer=0;layer<3;layer++){
      const colors=[c.far,c.mid,c.near][layer]
      for(let i=0,x=-3;x<W;i++){
        const seed=27+layer*37+i
        const w=round((.027+.033*hash(seed*5))*W)+1
        const f=x/W
        const center=f>.09&&f<.58
        const lift=center&&!narrow?.07:0
        const top=.55+layer*.093+hash(seed)*.118+lift
        const y=min(deck-6,round(top*H))
        tower(x,y,w,colors,seed)
        x+=w-1
      }
      if(layer===0){
        tower(W*.186,H*.51,W*.041,c.far,221,1)
        tower(W*.278,H*.445,W*.051,c.far,224)
        tower(W*.375,H*.47,W*.053,c.far,228,1)
        tower(W*.448,H*.54,W*.041,c.far,229)
        tower(W*.555,H*.51,W*.034,c.far,230)
        tower(W*.815,H*.54,W*.047,c.far,232)
        tower(W*.954,H*.43,W*.043,c.far,236,1)
        drawRow(deck,H*(narrow?.54:.625))
      }else if(layer===1){
        tower(W*.149,H*.56,W*.049,c.mid,261)
        tower(W*.226,H*.64,W*.06,c.mid,262,1)
        tower(W*.332,H*.55,W*.043,c.mid,264)
        tower(W*.413,H*.595,W*.062,c.mid,265)
        tower(W*.557,H*.584,W*.035,c.mid,266,1)
        tower(W*.658,H*.51,W*.034,c.mid,269,1)
        tower(W*.753,H*.617,W*.06,c.mid,24)
        tower(W*.834,H*.525,W*.038,c.mid,16)
        tower(W*.013,H*.434,W*.05,c.mid,77,1)
        tower(W*.924,H*.462,W*.031,c.mid,91,1)
      }else{
        tower(W*.184,H*.662,W*.08,c.near,281)
        tower(W*.286,H*.591,W*.045,c.near,283,1)
        tower(W*.329,H*.655,W*.055,c.near,284)
        tower(W*.411,H*.64,W*.039,c.near,285)
        tower(W*.522,H*.612,W*.052,c.near,286,1)
        tower(W*.612,H*.638,W*.047,c.near,287)
        tower(W*.813,H*.631,W*.076,c.near,289)
        tower(-W*.019,H*.535,W*.073,c.near,12,1)
        tower(W*.867,H*.626,W*.073,c.near,103)
        tower(W*.949,H*.55,W*.067,c.front,22,1)
        tower(-W*.012,H*.652,W*.085,c.front,43)
        tower(W*.081,H*.66,W*.061,c.near,69)
        tower(W*.736,H*.61,W*.039,c.near,45,1)
      }
    }
    ctx=roofLayer.getContext('2d')
    ctx.clearRect(0,0,W,H)
    const fence=round(deck-H*.108)
    box(0,deck-4,W,5,c.rail)
    box(0,deck-4,W,1,c.stripe)
    ctx.globalAlpha=.52
    const depth=deck-fence-4
    for(let x=-depth;x<W;x+=8){
      line(x,fence,x+depth,deck-4,c.rail)
      line(x,deck-4,x+depth,fence,c.rail)
    }
    ctx.globalAlpha=1
    for(let x=0;x<W;x+=round(W/12)){
      box(x,fence-2,2,depth+2,c.rail)
      box(x+1,fence-2,1,depth+1,c.stripe)
    }
    box(0,fence,W,2,c.rail);box(0,fence,W,1,c.stripe)
    // The roof is a single playable plane stretching from edge to edge.
    box(0,deck,W,H-deck,gradient(deck,H,[c.floor2,c.floor,c.key]))
    for(let j=1;j<8;j++)box(0,deck+(H-deck)*(j/8)**1.6,W,1,c.floor)
    for(let i=0;i<W*1.8;i++){
      ctx.globalAlpha=.4
      box(hash(i)*W,deck+hash(i*79)*(H-deck),hash(i*53)*5+1,1,i%4?c.floor2:c.key)
    }
    ctx.globalAlpha=1
    const py=round(base+R*.23),depthY=round((H-deck)*.31)
    const lane=round(netX-W*.145)
    for(let j=-depthY;j<=depthY;j++){
      const r=sqrt(1-(j/(depthY+.5))**2)
      const at=lane+j*.18
      box(at,py+j,W-at,1,c.key)
      const next=sqrt(max(0,1-((j+1)/(depthY+1))**2))
      line(at-W*.17*r,py+j,at+.18-W*.17*next,py+j+1,c.paint)
      if(abs(j)<=depthY*.68){
        const q=sqrt(1-(j/(depthY*.68))**2)*W*.052
        const finish=sqrt(max(0,1-((j+1)/(depthY*.68))**2))*W*.052
        for(const sign of [-1,1])line(at+q*sign,py+j,at+.18+finish*sign,py+j+1,c.paint)
      }
    }
    line(lane-depthY*.18,py-depthY,lane+depthY*.18,py+depthY,c.paint)
    for(const d of [-depthY,depthY])box(lane+d*.18,py+d,W-lane+5,1,c.paint)
    line(W*.26,deck,W*.18,H,c.paint)
    box(0,deck+2,W,1,c.paint);box(0,H-4,W,1,c.paint)
    // A pair of rooftop street lamps.
    for(const x of [round(W*.094),round(W*.942)]){
      const y=round(deck-H*.211)
      box(x,y,2,deck-y,c.rail)
      box(x+1,y,1,deck-y,c.stripe)
      box(x,y,10,2,c.rail);box(x+7,y-1,8,3,c.rail)
      box(x+8,y+2,6,1,dark?'#fff7af':c.steel)
      if(dark)glow(x+11,y+3,18,'#ffac54c2')
    }
    const front=round(deck+H*.15)
    box(0,front-1,W,2,c.paint)
    box(0,front+1,W,2,c.rail)
    box(0,front+3,W,H-front,c.front[1])
    for(let row=0;row<4;row++){
      const y=front+3+row*5
      box(0,y,W,1,c.front[0])
      for(let x=0;x<W;x+=18){
        const bx=x+(row%2)*9
        box(bx,y,1,5,c.front[0])
        if(hash(bx+row)>.73)box(bx+1,y+1,16,1,c.stripe)
      }
    }
    for(const x of [2,W-4,10,W-10]){
      for(let i=0;i<53;i++){
        const a=hash(i*x)*2-1
        const dx=round(a*15),dy=round((1-abs(a)*.48)*(3+hash(i+15)*22))
        line(x,front,x+dx,front-dy,c.plant[i%3])
        box(x+dx-1,front-dy-1,3,3,c.plant[(i+1)%3])
        if(i%3===0)dot(x+dx,front-dy-2,c.plant[3])
      }
    }
  }

  // A small, separate skyline for reading. It uses the same pixel grid,
  // ground line and input coordinates as the full court.
  function paintSkyline(){
    ctx=skyline.getContext('2d')
    const paper=getComputedStyle(root).getPropertyValue('--paper').trim()
    const color=dark?'#fff4df':'#2e3047'
    const shade=opacity=>{
      const mix=i=>round(parseInt(paper.slice(i,i+2),16)*(1-opacity)+parseInt(color.slice(i,i+2),16)*opacity)
      return 'rgb('+[1,3,5].map(mix).join(',')+')'
    }
    const palette=[0,.055,.085,.11,.14,.17,.21,.34].map(shade)
    box(0,0,W,H,paper)
    rooftops.city={}
    panes.length=0
    // Raise the taller roofs while preserving a gap under the links on short screens.
    linksBottom=hero.querySelector('.links').getBoundingClientRect().bottom-landing.getBoundingClientRect().top
    const peak=round(max((narrow?.58:.53)*H,(linksBottom+26)/unit)),height=base-peak
    function block(x,y,w,tone,id,style=0){
      const mid=x+floor(w/2)
      const tiers=style===2?2:style===1?1:0
      const rise=clamp(round(w*.18),2,5)
      const top=y-tiers*rise
      const wall=palette[tone], side=palette[tone+1]
      // Only keep windows whose buildings are still visible.
      let kept=0
      for(const pane of panes){
        if(pane[0]+pane[2]<=x || pane[0]>=x+w || pane[1]+pane[3]<top-2)panes[kept++]=pane
      }
      panes.length=kept
      for(let i=1;i<=tiers;i++){
        const step=max(1,round(w*.115*i))
        box(x+step,y-rise*i,w-2*step,rise,wall)
        box(x+w-step-2,y-rise*i,2,rise,side)
      }
      if(tiers){
        const tip=max(peak,top-round(height*(style===2?.16:.07)))
        box(mid,tip,1,top-tip,side)
        box(mid-1,top-3,3,3,wall)
        if(style===2)box(mid+3,top-4,1,4,side)
      }else if(style===3){
        box(x+2,top-2,floor(w*.55),2,wall)
        box(x+3,top-5,1,3,side)
      }
      box(x,y,w,base-y,wall)
      const width=max(2,round(w*.22))
      box(x+w-width,y,width,base-y,side)
      if(style)box(x,y,w,1,side)
      const size=unit>2?1:2
      const pitch=size+2
      for(let j=y+3;j<base-pitch;j+=pitch+1){
        for(let k=x+2;k<=x+w-size-2;k+=pitch){
          const v=hash(k*31+j*83+id)
          if(v<.13)continue
          if(v>.79)box(k,j,size,2,palette[tone-1])
          else if(v>.47)box(k,j,size,2,side)
          if(v>.22)panes.push([k,j,size,2])
        }
      }
    }
    for(let x=-4,i=0;x<W;i++){
      const w=round(7+hash(i+77)*12)
      block(x,base-round(height*(.12+hash(i+121)*.335)),w,1,i,i%4===0?3:0)
      x+=w
    }
    // Leave distinct gaps around the tall crowns. Lower masonry rooftops
    // sit in front of the glass, with just a few Art Deco setbacks.
    const landmarks=[
      [.019,.48,.042,0],[.063,.35,.024,1],[.157,.355,.041,0,'west'],
      [narrow?.22:.202,.48,.036,2],[.25,.42,.044,3],[.305,.52,.057,0,'midtown'],
      [.389,.38,.047,3],[.426,.315,.054,0,'low'],[.554,.418,.044,0,'terrace'],
      [.67,.434,.027,1],[.709,.34,.025,0],[.825,.39,.045,0],
      [.85,.51,.024,3],[.935,.553,.029,1],[.98,.415,.036,3]
    ]
    drawRow(base,height,palette)
    for(const [i,[at,h,span,style,stop]] of landmarks.entries()){
      if(narrow&&!stop&&![0,3,9,11,14].includes(i))continue
      const w=clamp(round(span*W*(narrow?1.42:1)),8,30)
      const x=round(at*W-w/2),y=base-round(height*h)
      block(x,y,w,stop||i%3===1?3:2,50+i,style)
      if(stop){
        roof(rooftops.city,stop,x,y,w)
        box(x,y,w,1,palette[6])
      }
    }
    for(let x=-6,i=0;x<W;i++){
      const w=round(9+hash(i+35)*17)
      block(x,base-round(height*(.08+hash(i+5)*.2)),w,i%3===0?4:3,100+i)
      x+=w
    }
    box(0,base,W,1,palette[7])
    // Keep lit windows separate from the grey skyline so switching a light
    // off restores the original facade, including its window texture.
    windowLights.length=0
    const wine=dark?'#c46281':'#a25c73',cyan=dark?'#63c9cf':'#399eac'
    // Spread accents across the view even on a phone with very few panes.
    const strips=max(6,round(W*unit/76))+2
    const groups=Array.from({length:strips+3},()=>[])
    for(const pane of panes){
      const [x,y,w,h]=pane
      if(x<1||x+w>=W)continue
      // Give the three highest crowns a light of their own. Otherwise the
      // many more windows on the low buildings drown them out.
      const upper=y<base-height*.68
      const group=upper?strips+(x<W*.32?0:x<W*.8?1:2):floor(strips*x/W)
      groups[group].push(pane)
    }
    groups.forEach((group,i)=>{
      if(!group.length)return
      // Divide each strip into independent sets of addresses so two tenants
      // can never light the same room, even on a narrow screen.
      const cool=i%4===0||i%4===3
      const upper=i>=strips
      const colors=upper?[i===strips+1?wine:cyan]:cool?[cyan,wine]:[wine,cyan]
      if(!upper&&i%3===1&&group.length>5)colors.push(dark?'#f8ca80':'#f0b54d')
      colors.forEach((color,j)=>{
        const rooms=group.filter((_,k)=>k%colors.length===j)
        if(!rooms.length)return
        const index=floor(hash(i*7+j+302)*rooms.length)
        windowLights.push({
          rooms,index,color,on:j!==1,
          changed:time-2,fade:1,next:time+.7+Math.random()*7,
          upper,flicker:upper||j===2||(i+j)%3===0,
          flickAt:time+.4+Math.random()*3
        })
      })
    })
  }

  function drawWindowLights(){
    for(const light of windowLights){
      if(!reduce.matches&&time>=light.next){
        light.on=!light.on
        light.changed=time
        light.fade=.45+Math.random()*.62
        light.next=time+(light.upper&&!light.on?1.4+Math.random()*2:3+Math.random()*7)
        const n=light.rooms.length
        if(light.on&&n>1){
          light.index=(light.index+1+floor(Math.random()*(n-1)))%n
        }
      }
      const f=reduce.matches?1:clamp((time-light.changed)/light.fade,0,1)
      const level=f*f*(3-2*f)
      let brightness=light.on?level:1-level
      if(brightness===0)continue
      if(!reduce.matches&&light.flicker){
        // One short dip, occasionally followed by a smaller second one.
        const age=time-light.flickAt
        if(age>.48)light.flickAt=time+1.9+Math.random()*2.2
        else if(age>=0){
          if(age<.18)brightness*=.22
          else if(age>.29&&age<.42)brightness*=.6
        }
      }
      const [x,y,w]=light.rooms[light.index]
      ctx.globalAlpha=brightness
      box(x,y,w,w,light.color)
    }
    ctx.globalAlpha=1
  }

  // Read the static silhouette once per repaint, before the windows animate.
  // The cursor can then switch effects even on narrow crowns and setbacks.
  let roofline
  function cacheRoofline(){
    const layer=inRoom?buildings:skyline
    const pixels=new Uint32Array(layer.getContext('2d').getImageData(0,0,W,H).data.buffer)
    const bottom=inRoom?deck:base
    roofline=new Int32Array(W).fill(bottom)
    for(let x=0;x<W;x++){
      for(let y=0;y<bottom;y++){
        if(pixels[y*W+x]===pixels[0])continue
        roofline[x]=y
        break
      }
    }
  }
  sky.isBuildingAt=(clientX,clientY)=>{
    const bounds=sky.getBoundingClientRect()
    if(!roofline||!bounds.width||!bounds.height)return false
    const x=floor((clientX-bounds.left)*W/bounds.width)
    const y=(clientY-bounds.top)*H/bounds.height
    return x>=0&&x<W&&y>=roofline[x]&&y<(inRoom?deck:base)
  }

  let focusX=.7,focusY=.4,notice=-10
  function lightTrail(e){
    if(reduce.matches || reading || pointer!==null || e.target===grip)return
    const bounds=sky.getBoundingClientRect()
    focusX=(e.clientX-bounds.left)/bounds.width
    focusY=(e.clientY-bounds.top)/bounds.height
    if(!reveal && (focusY<.48 || focusY>.97))return
    notice=time
    const previous=trail.at(-1)
    if(!previous || time-previous.t>.042 || hypot(previous.x-focusX*W,previous.y-focusY*H)>8){
      trail.push({x:focusX*W,y:focusY*H,t:time})
      if(trail.length>24)trail.shift()
    }
  }
  document.addEventListener('pointermove',lightTrail,{passive:true})
  document.addEventListener('pointerdown',lightTrail,{passive:true})
  function lights(t,facades){
    const small=facades===panes
    if(dark&&!small)for(const [x,y] of beacons){
      if(sin(t*2.7+x)>.15){dot(x,y,'#ff6b56');glow(x,y,4,'#fa5637ab')}
    }
    for(let i=0;i<min(lit,facades.length);i++){
      const [x,y,w,h]=facades[i]
      box(x,y,w,h,small?'#ffc33d':'#fffab2')
      glow(x+1,y+1,5,'#ffbb478a')
      if(i===lit-1 && time-madeAt<1.65&&!reduce.matches)glow(x+1,y+1,16,'#ffcd6ad0')
    }
    // Only windows close to the pointer light up. Fade the trail in place.
    if(reduce.matches || time-notice>=1)return
    for(const [x,y,w,h,hoverRadius=5] of facades){
      if(!hoverRadius)continue
      let brightness=0
      for(let i=trail.length-1;i>=0;i--){
        const mark=trail[i], age=time-mark.t
        if(age>=1)break
        const dx=x-mark.x,dy=y-mark.y
        const radius=small?round(30/unit)+age*5:(narrow?16:21)+age*13
        if(abs(dx)>radius||abs(dy)>radius)continue
        brightness=max(brightness,(1-(dx*dx+dy*dy)/(radius*radius))*(1-age))
      }
      if(brightness<.12)continue
      ctx.globalAlpha=min(1,brightness*1.6)
      if(brightness>.5)glow(x+1,y+1,hoverRadius,'#ffb71c91')
      box(x,y,w,h,small&&!dark?'#ffb513':'#fff068')
    }
    ctx.globalAlpha=1
  }
  function life(t){
    // Flocks cross the whole skyline, parting around the pointer.
    for(let i=0;i<12;i++){
      const v=i%4, group=floor(i/4)
      const phase=((t/(35+group*7)+group*.361+.04)%1)
      let x=(W+80)*phase-38-v*6
      let y=(.17+group*.16+.044*sin(phase*8+group))*H+(v%2?1:-1)*v*2
      if(!reduce.matches && time-notice<3){
        const dx=x-W*focusX,dy=y-H*focusY
        const push=clamp(1-hypot(dx,dy)/58,0,1)*min(1,3-(time-notice))
        y+=(dy<0?-1:1)*push*14
        x+=push*dx*.22
      }
      if(x<W*(narrow?.94:.56)&&x>W*.056&&y<H*.526)ctx.globalAlpha=0
      const lift=round(1.4*sin(t*5+i*3))
      line(x-2,y+lift,x,y,dark?c.edge:c.rail)
      line(x,y,x+2,y+lift,dark?c.edge:c.rail)
      ctx.globalAlpha=1
    }
  }

  // A loop with alternate routes out and back. Thin screens omit the blade.
  const route=['west','grid','midtown','low','blade','terrace','truss','slope',
               'glass','slope','truss','blade','low','fins','midtown','offset','grid','steps']
  const sprite=runnerButton.querySelector('canvas')
  const pen=sprite.getContext('2d')
  let stop=0,trip=null,queued=false,face=1,runnerHover=false,autoAt=7
  let px=1
  const mix=(a,b,t)=>a+(b-a)*t
  function ledge(index){
    const key=route[index],a=rooftops.city[key],b=rooftops.court[key]
    return {x:mix(a.x,b.x,reveal),y:mix(a.y,b.y,reveal),
            left:mix(a.left,b.left,reveal),right:mix(a.right,b.right,reveal)}
  }
  function nextStop(){
    let index=stop
    do{index=(index+1)%route.length}while(!rooftops.city[route[index]])
    return index
  }
  function resetRoute(){
    px=sprite.getBoundingClientRect().width/40
    if(trip)stop=trip.to
    trip=null
    queued=false
    if(!rooftops.city[route[stop]])stop=nextStop()
    autoAt=time+6+Math.random()*3
  }
  function travel(){
    if(trip){queued=true;return}
    const to=nextStop(),a=ledge(stop),b=ledge(to)
    face=Math.sign(b.x-a.x)
    const rise=(a.y-b.y)*unit,dist=abs(a.x-b.x)*unit
    const climb=rise>57?clamp((rise-36)/126,.38,1.65):0
    const jump=clamp(.36+dist/760+max(0,-rise)/960,.4,.99)
    if(reduce.matches){
      stop=to
      face=Math.sign(ledge(nextStop()).x-b.x)
    }else trip={to,start:time,climb,jump}
    dirty=true
    wake()
  }
  runnerButton.addEventListener('click',travel)
  runnerButton.addEventListener('pointerenter',e=>{
    runnerHover=e.pointerType!=='touch'
    dirty=true
    wake()
  })
  runnerButton.addEventListener('pointerleave',()=>{runnerHover=false;dirty=true;wake()})

  function runnerPose(){
    if(!trip&&time>=autoAt&&!reveal&&!reading&&!runnerHover&&!reduce.matches&&
       !runnerButton.matches(':focus-visible')&&!root.dataset.waiting)travel()
    const a=ledge(stop)
    if(!trip)return {...a,pose:'idle'}
    const {to,start,climb,jump}=trip,b=ledge(to)
    let age=time-start
    if(age<.11)return {...a,pose:'crouch'}
    age-=.11
    // Jump to the near wall on a big ascent. A ballistic arc with two
    // different flight times lets the feet clear either lip on the way down.
    const side=face===1?b.left:b.right
    const wall=side-face*7*px/unit
    const gripY=climb?max(b.y+29*px/unit,a.y-36/unit):b.y
    if(age<jump){
      const t=age/jump
      const lift=clamp(abs(b.x-a.x)*.19,16/unit,46/unit)
      // Shorten the apex on compact displays to leave the contact icons clear.
      const high=min(a.y,gripY)
      const limit=min(a.x,b.x)<W*.49?(linksBottom+32*px+11)*(1-reveal)/unit:0
      const top=min(high,max(high-lift,limit))
      const y=top+mix(-sqrt(a.y-top),sqrt(gripY-top),t)**2
      return {x:mix(a.x,climb?wall:b.x,t),y,pose:'jump',phase:t}
    }
    age-=jump
    if(age<climb){
      // Two alternating handholds per stride with a brief pause at each.
      const u=age/climb,steps=max(2,round(climb*5))
      const phase=PI*steps*u
      const progress=u-.62*sin(2*phase)/(2*PI*steps)
      return {x:wall,y:mix(gripY,b.y+18*px/unit,progress),pose:'climb',phase}
    }
    age-=climb
    if(climb){
      if(age<.31){
        // Pull up past the ledge first, then swing both boots onto the roof.
        const t=age/.31,u=clamp((t-.27)/.73,0,1)
        const y=b.y+(18*(1-t)**2-5*sin(PI*t))*px/unit
        return {x:mix(wall,b.x,u*u*(3-2*u)),y,pose:t<.4?'climb':'jump',phase:t}
      }
      age-=.31
    }
    if(age<.115)return {...b,pose:'crouch'}
    stop=to
    trip=null
    face=Math.sign(ledge(nextStop()).x-b.x)
    autoAt=time+6+Math.random()*8
    if(queued){queued=false;travel()}
    return {...b,pose:'idle'}
  }

  function drawRunner(t){
    const {x,y,pose,phase=0}=runnerPose()
    const centerX=round(x*sky.clientWidth/W),centerY=round(y*sky.clientHeight/H)-14*px
    runnerButton.style.left=centerX+'px'
    runnerButton.style.top=centerY+'px'
    drawSprite(pen,face,pose,phase,t)
  }

  // The little hoop grows about its foot as the skyline opens up. At full
  // height these coordinates match the collision geometry exactly.
  function hoop(t){
    const r=round(idleR+(R-idleR)*reveal)
    const y=round(base-(1-reveal)*min(H*.095,10*idleR)-reveal*(base-netY))
    const L=netX-round(r*1.99),rightEdge=netX+round(r*1.99)
    const back=rightEdge+max(3,round(r*.64)),top=y-4.4*r,stand=back+r*1.2
    const rail=reveal>.6?c.rail:dark?'#d0adb0':'#554953'
    const mesh=dark||reveal>.6?'#fff6db':'#887981'
    if(reveal>.6)line(stand,base,stand-r*6,base+r*.6,c.rail)
    box(stand,y-1.7*r,.63*r,base-y+r*1.7,rail)
    box(stand,y-1.7*r,1,base-y+r*1.7,reveal>.6?c.steel:rail)
    line(back,top+2,stand+1,y-r,rail)
    line(stand+1,y+r*2,back,y-1,rail)
    if(reveal>.6){
      box(stand-.43*r,base-2*r,1.5*r,2*r,c.rail)
      box(stand-.43*r,base-2*r,1,2*r,c.stripe)
    }
    box(stand-.71*r,base-1,2.1*r,2,rail)
    box(back,top,r,5.6*r,rail)
    box(back+1,top+1,r-2,5.6*r-2,'#fff3cf')
    box(back+2,top+r,1,3.5*r,'#c94b32')
    box(rightEdge,y-1,back-rightEdge+2,3,rail)
    const age=time-netAt,hit=reduce.matches?0:max(0,1-age*1.7)
    const sway=round(sin(t*2)*reveal+hit*r*.77*sin(age*16))
    const bottom=round(y+r*(2.45+hit*.75))
    const count=r>=7?6:4
    for(let i=0;i<=count;i++){
      const u=L+1+(rightEdge-L-2)*i/count, tip=netX+r*1.25*(i*2/count-1)+sway
      line(u,y,tip,bottom,mesh)
      if(i<count)line(u+(rightEdge-L-2)/count,y,tip,bottom,mesh)
    }
    line(netX+sway-r*1.25,bottom,netX+sway+r*1.25,bottom,mesh)
    rim(L,rightEdge,y)
  }
  function rim(start=left,end=right,y=netY){
    box(start-1,y-1,end-start+3,reveal>.6?4:3,'#482138')
    box(start-1,y-1,end-start+3,2,'#ff5c24')
    box(start,y-1,end-start+1,1,'#ffb151')
  }
  function basketball(x,y,angle,r){
    const ca=cos(angle),sa=sin(angle)
    for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){
      const d=(i*i+j*j)/(r*r)
      if(d>1.08)continue
      const u=(i*ca-j*sa)/r,v=(i*sa+j*ca)/r
      const seam=abs(u)<.55/r||abs(v)<.52/r||abs(abs(v)-.51-u*u*.65)<.53/r
      const color=d>.80||seam?'#381a2c':i+j<-.64*r?'#ffc05c':i+j>.46*r?'#d34019':'#ff7620'
      dot(x+i,y+j,color)
    }
    box(x-r*.38,y-r*.71,2,1,'#ffe6ac')
  }

  const positions=[.212,.305,.136,.373,.256,.175,.342]
  let spot=0,home,ball,mode='ready',pointer=null,origin=null
  let angle=50,power=55,lastAim=[50,55],keyAim=false,scored=false
  let launched=0,returnAt=0,returnFrom=0,nextHome=0
  let elapsed=0,raf=0,previous=0,reading=false,dirty=true
  try {best=Number(localStorage.getItem('aj-skyline-best'))||0}catch{}
  let restoreTimer,scoreTimer
  function showText(){
    clearTimeout(restoreTimer)
    landing.classList.remove('shooting')
    dirty=true
    wake()
  }
  function clearCourt(){
    clearTimeout(restoreTimer)
    landing.classList.add('shooting')
    court.classList.remove('show-score')
    dirty=true
  }
  function update(){
    dirty=true
    const aiming=pointer!==null||keyAim
    if(aiming||mode!=='ready')clearCourt()
    if(mode==='ready'){
      hint.textContent=aiming?round(angle)+'°  ·  Power '+round(power)+'%':
        'Drag to shoot ↗'
    }else if(scored)hint.textContent=streak%3===0?'Shooting star!':'Basket!'
    else hint.textContent=mode==='return'?'Miss  ·  Try again':'In the air…'
    score.textContent='Streak '+streak+' · Best '+best
    if(mode==='ready'&&aiming)status.textContent=hint.textContent
    grip.style.pointerEvents=mode==='ready'?'auto':'none'
    wake()
  }
  function atHome(){
    const returned=mode==='return'
    mode='ready'
    scored=false
    home=round(W*positions[spot])
    ball={x:home,y:base-R,vx:0,vy:0,spin:.38}
    grip.style.left=(home/W*100)+'%'
    court.style.setProperty('--home',grip.style.left)
    grip.style.top=((base-R)/H*100)+'%'
    grip.style.width=grip.style.height=max(50,2*R*unit+12)+'px'
    update()
    // A Gameroom session stays open for the next shot until the player exits.
    if(inRoom)return
    if(returned){
      restoreTimer=setTimeout(()=>{
        showText()
        court.classList.add('show-score')
        clearTimeout(scoreTimer)
        scoreTimer=setTimeout(()=>court.classList.remove('show-score'),3000)
      },850)
    }else showText()
  }
  function paint(){
    dark=root.dataset.theme==='dark'
    c=dark?night:day
    paintSky()
    paintCity()
    if(inRoom){
      rooftops.city=rooftops.court
      linksBottom=0
    }else paintSkyline()
    cacheRoofline()
    dirty=true
    wake()
  }
  function resize(){
    const bounds=stage.getBoundingClientRect()
    if(!bounds.width||!bounds.height)return
    narrow=bounds.width<=760
    unit=clamp(round(min(bounds.width/440,bounds.height/330)),2,4)
    trail.length=0
    W=round(bounds.width/unit)
    H=round(bounds.height/unit)
    if(W===sky.width && H===sky.height && ball)return
    for(const canvas of [bg,buildings,sky,skyline,roofLayer,blend]){canvas.width=W;canvas.height=H}
    // Half-size pixels for the guide. The ball and power bar still use whole court cells.
    shots.width=W*2
    shots.height=H*2
    shots.getContext('2d').scale(2,2)
    const floorY=H-round(.022*H)
    deck=round(floorY-H*.15)
    base=round(floorY-H*.064)
    R=clamp(round(min(W*.025,H*.027)),5,12)
    idleR=min(R,round(14/unit))
    landing.style.setProperty('--below',((H-base)/H*100)+'%')
    netY=round(base-H*(narrow?.204:.262))
    netX=round(W*.79)
    left=netX-round(R*1.99)
    right=netX+round(R*1.99)
    board=right+max(3,round(R*.64))
    g=W*1.55+H*.62
    maxSpeed=sqrt(g*(1.12*W+.48*H))
    dragLimit=clamp(min(bounds.height*.31,bounds.width*.42),105,232)
    pointer=null;keyAim=false
    paint()
    resetRoute()
    atHome()
  }

  function velocity(){
    const speed=power*.01*maxSpeed
    return [speed*cos(angle*PI/180),-speed*sin(angle*PI/180)]
  }
  function launch(){
    if(mode!=='ready'||reading)return
    pointer=null
    keyAim=false
    if(power<8){cancel();return}
    lastAim=[angle,power]
    mode='flight'
    launched=time
    ;[ball.vx,ball.vy]=velocity()
    update()
  }
  function basket(){
    scored=true
    dirty=true
    madeAt=netAt=time
    streak++
    lit=lit>=windows.length?1:lit+1
    if(streak%3===0)starAt=time
    if(streak>best){
      best=streak
      try{localStorage.setItem('aj-skyline-best',String(best))}catch{}
    }
    status.textContent='Basket! Streak '+streak+'. Best '+best+'.'+(streak%3===0?' Shooting star!':'')
    update()
  }
  function bounce(x,y,rest){
    const dx=ball.x-x,dy=ball.y-y,d=hypot(dx,dy)
    if(d>=R+1||d===0)return
    const nx=dx/d,ny=dy/d
    const vn=ball.vx*nx+ball.vy*ny
    ball.x=x+nx*(R+1)
    ball.y=y+ny*(R+1)
    if(vn<0){
      ball.vx-=(1+rest)*vn*nx
      ball.vy-=(1+rest)*vn*ny
    }
  }
  function retrieve(){
    mode='return'
    returnAt=time
    returnFrom=ball.x
    if(scored)spot=(spot+1)%positions.length
    else {
      streak=0
      status.textContent='Miss. Try again.'
    }
    nextHome=round(W*positions[spot])
    update()
  }
  // Integrate in short steps so a fast ball cannot pass through the rim.
  function physics(dt){
    if(mode==='ready')return
    if(mode==='return'){
      const f=clamp((time-returnAt)/.64,0,1)
      const x=returnFrom+(nextHome-returnFrom)*f*f*(3-2*f)
      ball.spin-=(x-ball.x)/R
      ball.x=x;ball.y=base-R
      if(f===1)atHome()
      return
    }
    const oldY=ball.y
    ball.x+=ball.vx*dt
    ball.y+=ball.vy*dt+g*dt*dt/2
    ball.vy+=g*dt
    ball.spin-=ball.vx*dt/(R*2)
    if(!scored){
      bounce(clamp(ball.x,board,board+R),clamp(ball.y,netY-4.4*R,netY+1.2*R),.72)
      bounce(left,netY,.63)
      bounce(right,netY,.63)
      if(oldY<netY && ball.y>=netY && ball.vy>0 && ball.x>left+R && ball.x<right-R){
        basket()
        ball.vx*=.13;ball.vy*=.60
      }
    }else if(ball.y<netY+R*2.6){
      ball.vx+=(netX-ball.x)*dt*28
    }
    if(ball.x<R||ball.x>W-R){
      ball.x=clamp(ball.x,R,W-R)
      ball.vx*=-.4
    }
    if(ball.y>=base-R){
      ball.y=base-R
      ball.vy*=-.43
      ball.vx*=.65
      if(abs(ball.vy)<sqrt(g*R)*.76 || time-launched>2.75)retrieve()
    }
    if(mode==='flight'&&time-launched>4)retrieve()
  }
  function drawScene(){
    const t=reduce.matches?0:time
    reveal=inRoom?1:reduce.matches?Number(landing.classList.contains('shooting')):1-Number(getComputedStyle(hero).opacity)
    const screen=sky.getContext('2d')
    if(reveal<1){
      ctx=screen
      ctx.drawImage(skyline,0,0)
      drawWindowLights()
      lights(t,panes)
    }
    if(reveal>0){
      // Composite the entire rooftop as one layer so the sky, buildings and
      // floor fade together. Avoid the extra copy outside the transition.
      ctx=reveal<1?blend.getContext('2d'):screen
      ctx.drawImage(bg,0,0)
      weather(t)
      ctx.drawImage(buildings,0,0)
      lights(t,windows)
      ctx.drawImage(roofLayer,0,0)
      life(t)
      if(reveal<1){
        screen.globalAlpha=reveal
        screen.drawImage(blend,0,0)
        screen.globalAlpha=1
      }
    }
    ctx=screen
    drawRunner(t)
    hoop(t)
    dirty=false
  }
  // Build a small stepped circle once, with a solid white core and a one-pixel rim.
  const guideDot=document.createElement('canvas')
  guideDot.width=guideDot.height=7
  const ink=guideDot.getContext('2d')
  for(const [row,width] of [3,5,7,7,7,5,3].entries()){
    ink.fillStyle='#2c162cba'
    ink.fillRect((7-width)/2,row,width,1)
    if(row>0&&row<6){
      ink.fillStyle='#fff'
      ink.fillRect((9-width)/2,row,width-2,1)
    }
  }
  // Preview the same ballistic path as physics(), up to first contact.
  // Space dots by distance so the arc stays readable at its slowest point.
  function drawGuide(){
    if(power<8)return
    const [vx,vy]=velocity()
    const spacing=clamp(W*.016,6,10)
    let prevX=home,prevY=base-R,travel=0,next=R+spacing*.78
    const initialY=base-R
    const end=-2*vy/g
    for(let i=1;i/240<=end;i++){
      const t=i/240
      const x=home+vx*t,y=initialY+vy*t+g*t*t/2
      if(x>=W-R || hypot(x-left,y-netY)<=R+1 || hypot(x-right,y-netY)<=R+1 ||
         hypot(x-clamp(x,board,board+R),y-clamp(y,netY-4.4*R,netY+1.2*R))<=R+1)break
      const crossedRim=prevY<netY && y>=netY && vy+g*t>0
      travel+=hypot(x-prevX,y-prevY)
      prevX=x;prevY=y
      if(travel>=next){
        next+=spacing
        if(y>=0)ctx.drawImage(guideDot,(floor(x*2)-3)/2,(floor(y*2)-3)/2,3.5,3.5)
      }
      if(crossedRim && x>left+R && x<right-R)break
    }
  }
  function drawShot(){
    ctx=shots.getContext('2d')
    ctx.clearRect(0,0,W,H)
    const aiming=mode==='ready'&&(pointer!==null||keyAim)
    if(aiming){
      drawGuide()
      const x=max(1,home-23),y=base+R*.7
      box(x,y,46,4,'#351b30')
      box(x+1,y+1,44*power/100,2,power>90?'#ff7452':'#ffe69d')
      for(let j=1;j<=3;j++)box(x+11*j,y,1,4,'#351b30')
    }
    const r=mode==='ready'?round(idleR+(R-idleR)*reveal):R
    const shadow=r*(.42+.74*clamp(ball.y/base,0,1))
    oval(ball.x,base+1,shadow,max(1,round(r*.20)),'#30132750')
    if(ball.y<-R){
      for(let j=0;j<4;j++)box(ball.x-j,2+j,2*j+1,1,'#ff711f')
    }else basketball(ball.x,ball.y+R-r,ball.spin,r)
    if(scored && abs(ball.x-netX)<R*3 && abs(ball.y-netY)<R*1.4)rim()
  }

  let sceneAt=-1
  function wake(){
    if(!raf&&!document.hidden)raf=requestAnimationFrame(frame)
  }
  function frame(now){
    raf=0
    if(document.hidden||landing.classList.contains('running')){previous=0;return}
    elapsed+=previous?min((now-previous)/1000,.075):0
    previous=now
    const tick=1/240
    while(elapsed>=tick){ time+=tick;physics(tick);elapsed-=tick }
    const changing=!inRoom&&reveal!==Number(landing.classList.contains('shooting'))
    const animated=trip || time-notice<1.1 || runnerHover
    const refresh=animated ? .012 : reveal ? .04 : .07
    const paintBall=dirty || changing || mode!=='ready'
    if(dirty || changing || (!reduce.matches && time-sceneAt>refresh)){
      drawScene()
      sceneAt=time
    }
    if(paintBall)drawShot()
    if((!reduce.matches&&!reading)||mode!=='ready')wake()
    else previous=0
  }
  function cancel(){
    if(!inRoom&&mode==='ready')showText()
    pointer=null;keyAim=false
    ;[angle,power]=lastAim
    update()
  }
  play?.addEventListener('click',()=>{
    clearCourt()
    court.inert=false
    window.scrollTo({top:0,behavior:'instant'})
    resize()
    grip.focus({preventScroll:true})
    status.textContent='Drag the ball up and right to shoot. Escape exits the game.'
  })
  // Exit also works during the flight, roll-back or the pause between shots.
  function exitGame(){
    if(!landing.classList.contains('shooting'))return
    const id=pointer
    pointer=null
    keyAim=false
    if(id!==null&&grip.hasPointerCapture(id))grip.releasePointerCapture(id)
    if(mode==='flight'&&scored)spot=(spot+1)%positions.length
    mode='ready'
    ;[angle,power]=lastAim
    clearTimeout(scoreTimer)
    court.classList.remove('show-score')
    if(inRoom){
      showText()
      court.inert=true
      resize()
      play.focus({preventScroll:true})
    }else if(document.activeElement===exit)grip.focus({preventScroll:true})
    status.textContent='Game closed.'
    atHome()
  }
  exit.addEventListener('click',exitGame)
  window.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&landing.classList.contains('shooting')){
      e.preventDefault()
      exitGame()
    }
  })
  function aim(e){
    const dx=e.clientX-origin.x,dy=origin.y-e.clientY
    angle=clamp(Math.atan2(dy,dx)*180/PI,10,85)
    power=dx<0||dy<0?0:clamp(hypot(dx,dy)/dragLimit*100,0,100)
    update()
  }
  function beginAim(e){
    if(mode!=='ready'||pointer!==null||e.button!==0||reading)return
    const offset=max(0,landing.offsetHeight-innerHeight)
    if(scrollY>offset+1)window.scrollTo({top:offset,behavior:'instant'})
    if(e.currentTarget===hint){
      // Keep the label's default mouse action from blurring the ball.
      e.preventDefault()
      grip.focus({preventScroll:true})
    }
    pointer=e.pointerId
    grip.setPointerCapture(pointer)
    origin={x:e.clientX,y:e.clientY}
    keyAim=false
    power=0
    update()
  }
  grip.addEventListener('pointerdown',beginAim)
  hint.addEventListener('pointerdown',beginAim)
  grip.addEventListener('pointermove',e=>{if(e.pointerId===pointer)aim(e)})
  grip.addEventListener('pointerup',e=>{
    if(e.pointerId!==pointer)return
    if(exit.contains(document.elementFromPoint(e.clientX,e.clientY))){exitGame();return}
    aim(e)
    launch()
  })
  for(const event of ['pointercancel','lostpointercapture']){
    grip.addEventListener(event,e=>{if(e.pointerId===pointer)cancel()})
  }
  grip.addEventListener('blur',e=>{if(e.relatedTarget!==exit)cancel()})
  exit.addEventListener('blur',e=>{if(keyAim&&e.relatedTarget!==grip)cancel()})
  grip.addEventListener('focus',()=>{
    if(grip.matches(':focus-visible') && scrollY>12)window.scrollTo({top:0,behavior:'instant'})
  })
  grip.addEventListener('click',e=>e.preventDefault())
  grip.addEventListener('keydown',e=>{
    const k=e.key
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' ','Enter'].includes(k))return
    e.preventDefault()
    if(mode!=='ready'||pointer!==null)return
    keyAim=true
    if(k==='ArrowLeft'||k==='ArrowRight')angle=clamp(round(angle)+(k==='ArrowLeft'?1:-1),10,85)
    if(k==='ArrowDown'||k==='ArrowUp')power=clamp(round(power)+(k==='ArrowUp'?1:-1),8,100)
    if(k===' '||k==='Enter'){
      if(!e.repeat)launch()
    }else update()
  })
  function scroll(){
    const wasReading=reading
    const offset=max(0,landing.offsetHeight-innerHeight)
    reading=scrollY>=landing.offsetHeight
    if(scrollY>offset+12&&(pointer!==null||keyAim))cancel()
    if(wasReading&&!reading){dirty=true;wake()}
  }
  new MutationObserver(paint).observe(root,{attributes:true,attributeFilter:['data-theme']})
  window.addEventListener('resize',()=>{resize();scroll()})
  window.addEventListener('scroll',scroll,{passive:true})
  document.addEventListener('visibilitychange',()=>{
    previous=0
    if(!document.hidden)wake()
  })
  reduce.addEventListener('change',()=>{paint();resetRoute()})
  resize()
  document.fonts.ready.then(resize)
  new ResizeObserver(()=>{resize();wake()}).observe(stage)
  scroll()
})()
