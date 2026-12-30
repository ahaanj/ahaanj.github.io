(() => {
  const name = document.querySelector('h1')
  const motion = matchMedia('(prefers-reduced-motion: no-preference)')
  const brand = document.querySelector('.brand')
  if (!name || !brand) return

  const root = document.documentElement
  const toggle = document.querySelector('.theme')
  const dark = () => root.dataset.theme === 'dark'
  toggle.setAttribute('aria-pressed', String(dark()))
  toggle.addEventListener('click', () => {
    if (dark()) delete root.dataset.theme
    else root.dataset.theme = 'dark'
    toggle.setAttribute('aria-pressed', String(dark()))
    try { localStorage.setItem('aj-theme', dark() ? 'dark' : 'light') } catch {}
  })

  const landing = name.closest('.landing')
  if(!landing) { delete root.dataset.waiting; return }
  // Like the windows, each square lights up in place, then decays on its own
  // clock. The moving light sweeps the grid without dragging the pixels along.
  function cursorLight(canvas){
    const ctx=canvas?.getContext('2d')
    if(!ctx)return
    const sky=landing.querySelector('#hoops')
    const cell=6,radiusX=13.5,radiusY=10
    let cols,rows,energy,noise,frame=0,previous=0,changed=0
    const idleDelay=400,fadeDuration=1200
    let x,y,toX,toY,cursor,brightness=1
    function hide(){
      cancelAnimationFrame(frame)
      frame=0
      previous=0
      energy.fill(0)
      ctx.clearRect(0,0,cols,rows)
      canvas.classList.remove('following')
    }
    function resize(){
      cursor=null
      cols=canvas.width=Math.ceil(innerWidth/cell)
      rows=canvas.height=Math.ceil(innerHeight/cell)
      energy=new Float32Array(cols*rows)
      noise=Float32Array.from(energy,()=>Math.random())
      hide()
    }
    function illuminate(cx,cy){
      const left=Math.max(0,Math.floor(cx-radiusX)),right=Math.min(cols-1,Math.ceil(cx+radiusX))
      const top=Math.max(0,Math.floor(cy-radiusY)),bottom=Math.min(rows-1,Math.ceil(cy+radiusY))
      for(let j=top;j<=bottom;j++)for(let i=left;i<=right;i++){
        const k=j*cols+i
        const falloff=1-((i+.5-cx)/radiusX)**2-((j+.5-cy)/radiusY)**2
        if(falloff<=0||noise[k]>falloff*1.16)continue
        const strength=falloff*(.26+.74*noise[(k*31+7)%noise.length])
        energy[k]=Math.max(energy[k],strength)
      }
    }
    function draw(now){
      const dt=previous?Math.max(1,now-previous):16
      previous=now
      // Over a building, let the existing squares decay without adding more.
      if(canvas.classList.contains('following')){
        const idle=now-changed-idleDelay
        if(idle>=fadeDuration)return leave()
        if(idle>0){
          const t=idle/fadeDuration
          brightness=1-t*t*(3-2*t)
        }else{
          brightness+=(1-brightness)*(1-Math.exp(-dt/65))
        }
        const ease=1-Math.exp(-dt/51)
        const dx=(toX-x)*ease,dy=(toY-y)*ease
        const steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)/4))
        for(let i=1;i<=steps;i++)illuminate(x+dx*i/steps,y+dy*i/steps)
        x+=dx
        y+=dy
      }
      ctx.clearRect(0,0,cols,rows)
      // Blend 32% of the deep #103036 swatch into #00b6cc to retain cyan on beige.
      ctx.fillStyle='#058b9c'
      for(let k=0;k<energy.length;k++){
        if(!energy[k])continue
        ctx.globalAlpha=energy[k]*brightness
        ctx.fillRect(k%cols,Math.floor(k/cols),1,1)
        energy[k]=Math.max(0,energy[k]-dt/(470+440*noise[k]))
      }
      frame=now-changed<idleDelay+fadeDuration?requestAnimationFrame(draw):0
      if(!frame)previous=0
    }
    function follow(event){
      if(!cursor)return
      const active=canvas.classList.contains('following')
      if(sky?.isBuildingAt?.(cursor.x,cursor.y)){
        if(!active)return
        canvas.classList.remove('following')
      }else{
        if(active&&event.type==='scroll')return
        toX=cursor.x/innerWidth*cols
        toY=cursor.y/innerHeight*rows
        if(!active){
          x=toX
          y=toY
          brightness=1
          canvas.classList.add('following')
        }
      }
      changed=performance.now()
      if(!frame)frame=requestAnimationFrame(draw)
    }
    function leave(){
      if(!cursor)return
      cursor=null
      hide()
    }
    resize()
    canvas.addEventListener('transitionend',e=>{
      if(e.propertyName==='opacity'&&!canvas.classList.contains('following'))hide()
    })
    document.addEventListener('pointermove',e=>{
      if(e.pointerType==='touch'||!motion.matches)return leave()
      cursor={x:e.clientX,y:e.clientY}
      follow(e)
    },{passive:true})
    document.documentElement.addEventListener('pointerleave',leave)
    window.addEventListener('scroll',follow,{passive:true})
    window.addEventListener('resize',resize)
    window.addEventListener('blur',leave)
    motion.addEventListener('change',leave)
  }
  cursorLight(document.querySelector('#cursor-light'))
  if(landing.classList.contains('gameroom')){
    delete root.dataset.waiting
    return
  }
  let frame
  const tracks = []

  function finish(){
    cancelAnimationFrame(frame)
    for(const {element,canvas} of tracks){
      canvas.remove()
      element.style.removeProperty('--intro-opacity')
    }
    tracks.length=0
    delete root.dataset.waiting
  }

  // Measure the words where the browser actually wrapped them. The original
  // elements keep their layout, links, keyboard focus and accessible text.
  function drawWords(ink,element,box,pad){
    const rows=[]
    function measure(rect){
      const y=rect.top-box.top+rect.height/2+2
      const left=rect.left-box.left+pad,right=left+rect.width
      const row=rows.find(line=>Math.abs(line.y-y)<5)
      if(row){
        row.left=Math.min(row.left,left)
        row.right=Math.max(row.right,right)
      }else rows.push({y,left,right})
    }
    const words=document.createTreeWalker(element,NodeFilter.SHOW_TEXT)
    const range=document.createRange()
    for(let node=words.nextNode();node;node=words.nextNode()){
      const style=getComputedStyle(node.parentElement)
      ink.font=style.fontWeight+' '+style.fontSize+' '+style.fontFamily
      ink.letterSpacing=style.letterSpacing
      ink.wordSpacing=style.wordSpacing
      ink.fillStyle=style.color
      const metrics=ink.measureText('Hg')
      const middle=Number.isFinite(metrics.fontBoundingBoxAscent)
        ? (metrics.fontBoundingBoxAscent-metrics.fontBoundingBoxDescent)/2
        : parseFloat(style.fontSize)*.35
      // A hyphenated word can occupy two lines on a narrow phone.
      for(const match of node.data.matchAll(/[^\s-]+-?|-/g)){
        range.setStart(node,match.index)
        range.setEnd(node,match.index+match[0].length)
        const rect=range.getBoundingClientRect()
        measure(rect)
        const baseline=rect.top-box.top+rect.height/2+middle
        ink.fillText(match[0],rect.left-box.left+pad,Math.round(baseline)+2)
      }
    }
    // Include the AJ monogram, availability marker and contact icons.
    for(const svg of element.querySelectorAll('svg')){
      const rect=svg.getBoundingClientRect(),view=svg.viewBox.baseVal
      measure(rect)
      ink.save()
      ink.translate(rect.left-box.left+pad,rect.top-box.top+2)
      ink.scale(rect.width/view.width,rect.height/view.height)
      for(const path of svg.querySelectorAll('path')){
        const style=getComputedStyle(path)
        const shape=new Path2D(path.getAttribute('d'))
        if(style.fill!=='none'){
          ink.fillStyle=style.fill
          ink.fill(shape,style.fillRule)
        }
        if(style.stroke!=='none'){
          ink.lineWidth=parseFloat(style.strokeWidth)
          ink.lineCap=style.strokeLinecap
          ink.lineJoin=style.strokeLinejoin
          ink.strokeStyle=style.stroke
          ink.stroke(shape)
        }
      }
      ink.restore()
    }
    return rows.sort((a,b)=>a.y-b.y)
  }

  // All text assembles together. Give each line its own pair of edges so
  // a short wrapped line and the full name both meet in the middle.
  const sweep=1180,refine=1070,blendTime=370
  function prepare(element,parent){
    const box=element.getBoundingClientRect()
    const heading=element===name
    const pad=Math.max(2,Math.floor(Math.min(heading?42:14,box.left-parent.left-1,parent.right-box.right-1)))
    const w=Math.ceil(box.width)+2*pad,h=Math.ceil(box.height)+4
    const canvas=document.createElement('canvas')
    canvas.className='pixels'
    canvas.setAttribute('aria-hidden','true')
    canvas.width=w
    canvas.height=h
    canvas.style.left=(box.left-parent.left-pad)+'px'
    canvas.style.top=(box.top-parent.top-2)+'px'
    const ctx=canvas.getContext('2d')
    if(!ctx)return null
    const rows=drawWords(ctx,element,box,pad)
    if(!rows.length)return null
    const data=ctx.getImageData(0,0,w,h).data
    ctx.clearRect(0,0,w,h)

    const sizes=heading?[Math.round(h/10),Math.max(3,Math.round(h/22)),2]:[3,2,1]
    for(const [i,row] of rows.entries()){
      row.width=Math.max(1,row.right-row.left)
      row.bottom=i+1<rows.length ? (row.y+rows[i+1].y)/2 : h
    }
    // Sparse pixel grids at three sizes. Small copy resolves to single pixels
    // before the final handoff to the browser's sharp, selectable text.
    const layers=sizes.map(size=>{
      const pixels=[]
      let rowIndex=0
      for(let y=0;y<h;y+=size)for(let x=0;x<w;x+=size){
        let fill=0,peak=0,index=0
        for(let j=y;j<Math.min(h,y+size);j++)for(let i=x;i<Math.min(w,x+size);i++){
          const k=(j*w+i)*4
          const alpha=data[k+3]
          fill+=alpha
          if(alpha>peak){peak=alpha;index=k}
        }
        if(fill<255*size*size*(heading ? .33 : .21))continue
        while(rowIndex+1<rows.length && y+size/2>=rows[rowIndex].bottom)rowIndex++
        const row=rows[rowIndex]
        const jitter=((x*449+y*239+x*y*7)%997)/997
        const side=2*(x+size/2-row.left)/row.width-1
        const wave=sweep*Math.max(0,1-Math.abs(side))
        const delay=wave+refine*.31*jitter
        const offset=Math.sign(side)*(pad-2)*(.48+.52*jitter)
        const color='rgb('+data[index]+','+data[index+1]+','+data[index+2]+')'
        pixels.push({x,y,offset,wave,delay,color,warm:jitter<.55,opacity:size===1?peak/255:1})
      }
      return {size,pixels}
    })
    return {element,canvas,ctx,layers}
  }

  function play(){
    finish()
    if(!motion.matches || landing.classList.contains('shooting'))return
    root.dataset.waiting='playing'
    const parent=landing.getBoundingClientRect()
    try{
      for(const el of landing.querySelectorAll('[data-reveal]')){
        const track=prepare(el,parent)
        if(!track){finish();return}
        tracks.push(track)
      }
    }catch{
      // A browser without the canvas text or path APIs still gets the real copy.
      finish()
      return
    }
    for(const {canvas} of tracks)landing.append(canvas)
    const colors=dark()?['#63c9cf','#ec94a5']:['#288c99','#892c48']
    const startTime=performance.now()
    function render(now){
      const t=now-startTime
      const blend=Math.max(0,(t-sweep-refine)/blendTime)
      if(blend>=1){finish();return}
      for(const {element,canvas,ctx,layers} of tracks){
        ctx.clearRect(0,0,canvas.width,canvas.height)
        for(const [level,{size,pixels}] of layers.entries()){
          for(const pixel of pixels){
            if(t<pixel.delay)continue
            const local=(t-pixel.wave)/refine
            const stage=local<.56?0:local<.89?1:2
            if(stage!==level)continue
            const age=t-pixel.delay
            // Loose blocks slide inward, then lock to the pixel grid before
            // subdividing. The smaller cells stay aligned with the live text.
            const drift=level===0 ? pixel.offset*Math.max(0,1-age/275)**2 : 0
            ctx.globalAlpha=pixel.opacity*Math.min(1,age/115)
            ctx.fillStyle=t-pixel.delay<refine*.23?colors[pixel.warm?0:1]:pixel.color
            ctx.fillRect(pixel.x+Math.round(drift),pixel.y,size,size)
          }
        }
        if(blend>0){
          canvas.style.opacity=String(1-blend)
          element.style.setProperty('--intro-opacity',String(blend))
        }
      }
      frame=requestAnimationFrame(render)
    }
    frame=requestAnimationFrame(render)
  }

  brand.addEventListener('click',play)
  toggle.addEventListener('click',finish)
  motion.addEventListener('change',finish)
  window.addEventListener('resize',finish)
  // Yield immediately to the visitor, including a shot started during load.
  const skip=()=>{if(root.dataset.waiting)finish()}
  landing.addEventListener('pointerdown',skip,true)
  document.addEventListener('focusin',skip)
  window.addEventListener('keydown',e=>{if(e.key==='Escape')finish()})
  window.addEventListener('scroll',()=>{if(scrollY>80)skip()},{passive:true})
  document.fonts.ready.then(()=>{
    if(root.dataset.waiting && scrollY<80)play()
    else finish()
  })
})()
