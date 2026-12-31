import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {paint} from './art'
import {grain} from './walnut'
import {displayMetre} from './water'
import {pilasters,rackX} from './floorplan'
import {gear} from './gear'
import {batarang} from './batarang'

// Two flush walnut returns. The hardware is modelled in wall-local coordinates
// and batched by finish, including the pegs that hold each piece off the wood.
export function mounts(scene:T.Scene,walnut:T.MeshPhongMaterial){
 const objects:T.Group[]=[]
 // Tinted studio strips follow the contours when a piece is turned.
 // Keep the brushed grain in the part's local frame as it rotates.
 const finish=(color:string,specular:string,shininess:number)=>{
  const material=new T.MeshPhongMaterial({color,specular,shininess})
  material.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec3 grainPosition;\n'+shader.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\ngrainPosition=position;')
   shader.fragmentShader='varying vec3 grainPosition;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 q=fract(floor(grainPosition*vec3(132.,1860.,370.))*.107);
    q+=dot(q,q.zyx+33.33);
    float fleck=fract((q.x+q.z)*q.y)-.5;
    vec3 eye=normalize(vViewPosition);
    vec3 bounced=reflect(-eye,normal);
    float edge=pow(1.-abs(dot(normal,eye)),3.);
    float window=pow(max(0.,dot(bounced,normalize(vec3(-.65,.2,.8)))),29.);
    float strip=pow(max(0.,dot(bounced,normalize(vec3(.74,.77,.15)))),9.);
    float gloss=clamp(shininess*.018,.12,.96);
    outgoingLight*=.89+fleck*.16;
    outgoingLight+=(vec3(.35,.56,.77)*window*.55+vec3(1.,.85,.57)*strip*.34+edge*.17)*gloss;
    #include <opaque_fragment>`)
  }
  return material
 }
 const iron=finish('#181b21','#a8a7a3',30),carbon=finish('#090b0e','#555253',18)
 const bronze=finish('#a77a44','#ffc98e',36),steel=finish('#939194','#fff1ce',45)
 const lamp=new T.MeshBasicMaterial({color:'#ffdeac'})
 const brass=finish('#d9a454','#fff1bc',46),rubber=finish('#22252a','#626772',14)
 const glass=finish('#0d3149','#bcdfff',66),red=finish('#a03923','#ffdfad',39)
 const ice=new T.MeshBasicMaterial({color:'#8cd5ef'})
 const oak=paint(512,768,c=>{
  const shade=c.createRadialGradient(256,90,30,256,220,570)
  shade.addColorStop(0,'#e3b27f');shade.addColorStop(.32,'#ab7246')
  shade.addColorStop(.69,'#684329');shade.addColorStop(1,'#231517')
  c.fillStyle=shade;c.fillRect(0,0,512,768)
  const edges=c.createLinearGradient(0,0,512,0)
  edges.addColorStop(0,'#170d0bf1');edges.addColorStop(.18,'#200f0608')
  edges.addColorStop(.82,'#200f0608');edges.addColorStop(1,'#170d0bf1')
  c.fillStyle=edges;c.fillRect(0,0,512,768)
 })
 for(const side of [-1,1]){
  const root=new T.Group()
  root.position.set(side*rackX,0,-3.32)
  scene.add(root)
  type Batch=Map<T.Material,T.BufferGeometry[]>
  const wall:Batch=new Map(),items=new Map<number,Batch>()
  let parts=wall
  // The suit is built in centimetres. Use the same conversion as the
  // lifted display, including the projection geometry for the shadows.
  let scale=1,origin=0,at=0,left=0
  function fit(index:number,width:number,cm:number,center:number,height:number,offset=0){
   parts=new Map()
   items.set(index,parts)
   scale=cm*displayMetre/(100*width)
   origin=center;at=height;left=offset
  }
  function add(mat:T.Material,geo:T.BufferGeometry,x:number,y:number,z:number,roll=0){
   geo.rotateZ(roll);geo.scale(scale,scale,scale)
   geo.translate(x*scale+left,(y-origin)*scale+at,z*scale)
   if(!parts.has(mat))parts.set(mat,[])
   parts.get(mat)!.push(geo.index?geo.toNonIndexed():geo)
   if(geo.index)geo.dispose()
  }
  function bar(mat:T.Material,x:number,y:number,z:number,w:number,h:number,d:number,r=.009,roll=0){
   const mesh=r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d)
   if(mat===walnut)grain(mesh,x*.62+side)
   add(mat,mesh,x,y,z,roll)
  }
  function stud(x:number,y:number,r=.049,z=.145,mat:T.Material=bronze){
   add(mat,new T.CylinderGeometry(r,r,.09,24).rotateX(Math.PI/2),x,y,z)
  }
  function tube(x:number,y:number,r:number,len:number,mat:T.Material,z=.21){
   add(mat,new T.CylinderGeometry(r,r,len,24),x,y,z,Math.PI/2)
  }
  function drum(m:T.Material,x:number,y:number,z:number,r:number,d:number,dir:'up'|'out'='up',r2=r){
   const cylinder=new T.CylinderGeometry(r,r2,d,40)
   if(dir==='out')cylinder.rotateX(Math.PI/2)
   add(m,cylinder,x,y,z)
  }
  function ring(m:T.Material,x:number,y:number,z:number,r:number,d:number,upright=false){
   const torus=new T.TorusGeometry(r,d,10,48)
   if(upright)torus.rotateX(Math.PI/2)
   add(m,torus,x,y,z)
  }
  function grip(y:number,r:number,h:number,n:number,z:number){
   drum(rubber,0,y,z,r,h)
   for(let i=0;i<n;i++)ring(iron,0,y+(i/(n-1)-.5)*h*.89,z,r,.012,true)
  }
  function lens(x:number,y:number,z:number,r:number){
   drum(iron,x,y,z,r,.16,'out')
   drum(glass,x,y,z+.074,r*.82,.05,'out')
   ring(bronze,x,y,z+.104,r*.81,r*.034)
   add(glass,new T.SphereGeometry(1,32,16).scale(r*.73,r*.73,r*.15),x,y,z+.084)
   ring(carbon,x,y,z+.047,r,.023)
   ring(steel,x,y,z+.093,r*.956,r*.017)
   ring(iron,x,y,z+.126,r*.61,r*.025)
   ring(bronze,x,y,z+.142,r*.52,r*.012)
  }
  function plaque(label:string,x:number,y:number,z:number,width:number,angle=0){
   const map=paint(512,96,c=>{
    c.fillStyle='#171a1e';c.fillRect(0,0,512,96)
    c.strokeStyle='#968161';c.lineWidth=3;c.strokeRect(6,6,500,84)
    c.fillStyle='#eed7ad';c.font='bold 42px monospace';c.textAlign='center';c.fillText(label,256,63,468)
   })
   add(new T.MeshBasicMaterial({map}),new T.PlaneGeometry(width,width*96/512),x,y,z,angle)
  }
  bar(walnut,0,5.45,-.69,3.05,10.9,1.31)
  for(const s of [-1,1]){
   bar(carbon,s*1.43,5.46,.02,.087,10.92,.15)
   bar(bronze,s*1.401,5.46,.1,.018,10.92,.017)
   for(let j=0;j<6;j++)bar(walnut,s*(1.128+.046*j),2.996,.015,.026,4.61,.055)
  }
  // The return meets the rack fascia flush and runs to the stone pier.
  // Both legs of the diffuser share one edge, height and colour.
  const front=.49,end=pilasters[1]-.78-root.position.z
  bar(walnut,0,5.36,.16,3.02,.12,.66)
  bar(walnut,side*.916,5.36,(front+end)/2,1.04,.12,end-front)
  const width=.044,corner=1.124,start=front-.024,stop=end-.11
  bar(lamp,side*(corner-1.315)/2,5.294,start-width/2,corner+1.315,.016,width,0)
  bar(lamp,side*(corner-width/2),5.294,(start+stop)/2,width,.016,stop-start,0)
  bar(carbon,0,.727,.07,2.81,.17,.24)
  bar(lamp,0,.782,.197,2.65,.015,.014)
  if(side<0){
   // Honed edges catch the overhead strip, with a blackened face above.
   const wing=batarang()
   for(let j=0;j<3;j++){
    const y=3.99-j*.553,k=1
    fit(j,2,29-j*3,y,y)
    for(const [i,mat] of [steel,iron,carbon].entries()){
     const f=k*(1-i*.032)
     add(mat,new T.ExtrudeGeometry(wing,{depth:.026,bevelSize:.011,bevelThickness:.009,bevelSegments:2}).scale(f,f*(1-i*.108),1),0,y,.137+.035*i)
    }
    for(const s of [-1,1])stud(.145*s*k,y-.075,.018,.2)
    for(const side of [-1,1]){
     bar(j===1?bronze:iron,.55*side,y+.048,.241,.373,.023,.018,.008,.27*side)
     bar(iron,.55*side,y+.048,.131,.373,.027,.024,.008,.27*side)
     stud(.406*side,y+.02,.019,.212,j===2?ice:steel)
    }
    if(j===1){
     drum(bronze,0,y-.084,.19,.106,.19,'out')
     ring(steel,0,y-.084,.29,.06,.009)
     stud(0,y-.084,.038,.257,carbon)
    }
   }
   // The smaller equipment shares the construction scale of the suits.
   fit(3,1.94,24,0,4.61)
   bar(iron,0,.03,.28,1.29,.51,.47,.096)
   for(const s of [-1,1]){
    const x=.517*s
    drum(rubber,x,0,.38,.45,.81,'out',.404)
    drum(iron,x,0,.021,.358,.16,'out')
    for(let j=0;j<6;j++)ring(j===1?bronze:carbon,x,0,.24+j*.068,.435,.018)
    lens(x,0,.78,.423)
    lens(x,0,-.049,.318)
   }
   drum(bronze,0,.047,.46,.16,.25,'out')
   ring(iron,0,.047,.577,.125,.022)
   plaque('WK  /  8 × 32',0,.012,.624,.411)
   fit(4,2.3,52,0,3.6,-.757)
   grip(-.62,.106,.98,11,.131)
   drum(iron,0,.51,.131,.091,1.24)
   for(const y of [-1.12,-.16,.01,.85,1.08])drum(y===.01?brass:steel,0,y,.131,.113,.043)
   drum(carbon,0,1.11,.131,.129,.09)
   fit(5,1.99,26,0,3.61,.761)
   grip(-.286,.22,1.27,11,.318)
   drum(iron,0,.537,.318,.36,.46,'up',.214)
   drum(carbon,0,.815,.318,.373,.271)
   drum(glass,0,.951,.318,.29,.03)
   ring(steel,0,.974,.318,.334,.034,true)
   for(const y of [.724,.812,.892])ring(bronze,0,y,.318,.37,.011,true)
   drum(bronze,0,-.95,.318,.237,.079)
   stud(0,.125,.086,.533,rubber)
   for(let i=0;i<3;i++){
    const stripe=[brass,steel,red][i]
    fit(6+i,1.8,i===1?16:19,0,2.207,(i-1)*.572)
    const z=.477
    drum(iron,0,-.086,z,.43,1.38)
    drum(carbon,0,-.788,z,.459,.154)
    drum(rubber,0,.66,z,.32,.21,'up',.445)
    drum(stripe,0,.76,z,.29,.053)
    drum(carbon,0,.839,z,.264,.115)
    for(const y of [-.67,-.567,.42,.529])ring(stripe,0,y,z,.431,.022,true)
    for(let k=0;k<24;k++){
     const a=k*Math.PI/12
     drum(rubber,.416*Math.cos(a),-.08,z+.416*Math.sin(a),.026,.84)
    }
    bar(iron,.203,.884,z,.66,.108,.223,.032)
    bar(steel,.494,.333,z,.078,1.065,.19,.027,.047)
    ring(steel,-.353,.782,z+.085,.177,.021)
    bar(carbon,0,-.063,z+.435,.483,.593,.051,.036)
    for(let j=0;j<=i;j++)bar(stripe,(j-i*.5)*.106,-.046,z+.47,.059,.29,.023,.006,-.19)
    plaque(['SMOKE  /  01','SMOKE  /  02','SIGNAL  /  03'][i],0,-.266,z+.465,.393)
    for(const s of [-1,1])stud(s*.179,.165,.022,z+.424,steel)
    drum(carbon,0,-.86,z,.36,.054)
    ring(steel,0,-.89,z,.328,.01,true)
   }
   fit(9,2,22,0,1.406)
   drum(iron,0,0,.297,.89,.44,'out')
   for(let j=0;j<7;j++)ring(rubber,0,0,.101+j*.059,.91,.052)
   for(const z of [.05,.56]){
    ring(steel,0,0,z,.95,.04)
    ring(bronze,0,0,z,.691,.041)
    for(let j=0;j<6;j++)bar(iron,0,0,z,1.81,.089,.094,.019,Math.PI*j/6)
    drum(bronze,0,0,z,.301,.172,'out')
    drum(carbon,0,0,z,.215,.2,'out')
   }
  }else{
   // Grapnel, wound spool, sprung hook and the belt beneath it.
   fit(10,2.04,31,3.84,3.71)
   bar(iron,-.17,3.912,.153,1.33,.4,.286,.064)
   bar(carbon,-.557,3.48,.173,.36,.958,.243,.071,-.33)
   for(let i=0;i<6;i++)bar(iron,-.622+i*.033,3.242+i*.097,.293,.33,.042,.033,.015,-.33)
   bar(bronze,-.708,3.031,.177,.366,.078,.243,.022,-.33)
   tube(.027,4.16,.126,1.74,iron)
   tube(.64,4.171,.06,.86,steel)
   for(const x of [-.82,-.75,-.5,-.42,.34,.44,.54,.79])tube(x,4.16,.15,.043,bronze)
   for(const s of [-1,1]){
    bar(iron,.768,4.16+s*.214,.21,.518,.085,.085,.023,s*.793)
    bar(steel,.726,4.16+s*.379,.21,.39,.058,.07,.016,s*.092)
   }
   stud(.018,3.808,.338,.329,carbon);stud(.018,3.808,.281,.384,bronze)
   stud(.018,3.808,.242,.412,iron);stud(.018,3.808,.139,.429,steel);stud(.018,3.808,.082,.449,carbon)
   ring(steel,.018,3.808,.461,.213,.009)
   ring(iron,.018,3.808,.449,.161,.014)
   ring(brass,.018,3.808,.497,.079,.008)
   for(let j=0;j<24;j++){
    const a=j*Math.PI/12
    bar(j%3?steel:bronze,.018+Math.sin(a)*.183,3.808+Math.cos(a)*.183,.461,.009,.031,.009,0,-a)
   }
   for(const x of [-.76,-.338,.412])stud(x,3.884,.032,.268,steel)
   plaque('JACOB TOWER / G-01',-.547,3.985,.3,.387)
   for(let j=0;j<8;j++){
    const a=j*Math.PI/4
    stud(.018+Math.sin(a)*.256,3.808+Math.cos(a)*.256,.016,.41,steel)
   }
   bar(rubber,-.17,3.902,.026,1.28,.313,.082,.025)
   for(let j=0;j<5;j++)bar(bronze,-.67+j*.134,3.904,-.02,.078,.184,.015,.006,-.3)
   fit(11,2.176,53,2.12,2.89)
   add(carbon,new T.BoxGeometry(2.176,.373,.101,40,1,1),0,2.138,.144)
   for(const y of [2.01,2.261])add(rubber,new T.BoxGeometry(2.162,.022,.014,40,1,1),0,y,.093)
   for(const s of [-1,1]){
    drum(iron,s*1.034,2.117,.206,.061,.513)
    for(const y of [1.927,2.129,2.31])ring(brass,s*1.034,y,.206,.059,.009,true)
    for(let j=0;j<3;j++){
     const x=s*(.415+j*.267)
     bar(bronze,x,2.112,.218,.242,.527,.174,.024)
     bar(iron,x,2.231,.312,.222,.114,.03,.012)
     stud(x,2.191,.028,.305)
     bar(iron,x,2.004,.307,.19,.166,.018,.012)
     for(let k=0;k<3;k++)bar(bronze,x,1.966+.04*k,.316,.155,.014,.008,.003)
     for(const k of [-1,1])stud(x+.077*k,2.25,.01,.286,steel)
    }
   }
   bar(bronze,0,2.119,.246,.56,.421,.16,.042)
   stud(0,2.124,.168,.316,iron);stud(0,2.124,.104,.344,bronze)
   ring(brass,0,2.124,.354,.141,.012)
   drum(carbon,0,2.124,.388,.081,.026,'out')
   ring(steel,0,2.124,.403,.048,.007)
   for(const s of [-1,1])for(const y of [2.015,2.235])stud(s*.219,y,.016,.297,iron)
   // Contour the webbing and pouch plates around the same gentle arc.
   for(const geos of parts.values())for(const geo of geos){
    const p=geo.getAttribute('position'),n=geo.getAttribute('normal')
    for(let v=0;v<p.count;v++){
     const theta=p.getX(v)*1.12,r=.89+p.getZ(v)
     const sin=Math.sin(theta),cos=Math.cos(theta)
     p.setXYZ(v,r*sin,p.getY(v),r*cos-.717)
     n.setXYZ(v,n.getX(v)*cos+n.getZ(v)*sin,n.getY(v),n.getZ(v)*cos-n.getX(v)*sin)
    }
   }
   fit(12,2.13,26,0,4.56)
   bar(iron,0,0,.184,1.96,.42,.27,.052)
   for(const s of [-1,1]){
    const x=s*.515
    bar(carbon,x,0,.302,1.04,.744,.36,.167,s*.08)
    bar(bronze,x,0,.49,.909,.638,.047,.054,s*.08)
    bar(glass,x,0,.54,.831,.588,.098,.049,s*.08)
    bar(iron,s*1.009,.067,.215,.135,.439,.292,.031)
    for(let j=0;j<3;j++)bar(ice,x+s*(.14+j*.066),.154,.594,.025,.074,.01,.001)
   }
   drum(iron,0,.142,.546,.108,.16,'out')
   fit(13,2,25,0,3.751,-.76)
   grip(-.11,.282,1.02,10,.396)
   drum(iron,0,.565,.396,.389,.366,'up',.294)
   drum(rubber,0,.837,.396,.391,.205)
   drum(glass,0,.946,.396,.346,.04)
   ring(steel,0,.961,.396,.368,.026,true)
   drum(iron,0,-.821,.396,.233,.411)
   for(const y of [-.69,-.635,.415,.754,.876])ring(bronze,0,y,.396,y<0?.252:y<.6?.312:.392,.019,true)
   lens(0,.073,.681,.112)
   fit(14,2,22,0,3.778,.762)
   bar(rubber,0,-.25,.221,.84,1.507,.422,.093)
   bar(iron,0,-.265,.383,.715,1.303,.187,.048)
   drum(carbon,-.259,.714,.185,.064,.714)
   drum(brass,.217,.566,.23,.139,.186)
   bar(glass,0,.092,.49,.603,.322,.04,.014)
   for(let j=0;j<7;j++)bar(j<5?lamp:bronze,-.211+.067*j,.087,.518,.031,.102+.053*Math.sin(j),.01,.004)
   for(let j=0;j<5;j++)bar(carbon,0,-.364-.092*j,.495,.525,.042,.033,.009)
   fit(15,2,25,0,2.051)
   for(const x of [-.69,.69]){
    bar(rubber,x,0,.24,.613,.972,.331,.095)
    for(let j=0;j<4;j++)bar(carbon,x+(.113*j-.17),0,.411,.061,.83,.032,.012)
   }
   bar(iron,0,0,.321,1.18,1.28,.53,.112)
   bar(brass,0,0,.579,1.04,1.075,.049,.027)
   bar(glass,0,0,.609,.982,.991,.037,.018)
   const dial=paint(512,512,c=>{
    c.fillStyle='#091721';c.fillRect(0,0,512,512)
    for(let j=0;j<512;j+=16){
     c.fillStyle='#19353b';c.fillRect(j,0,1,512);c.fillRect(0,j,512,1)
    }
    c.translate(256,252);c.strokeStyle='#70cacb';c.lineWidth=2
    for(const r of [58,116,174,204]){
     c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke()
    }
    for(let i=0;i<120;i++){
     c.fillStyle=i%10?'#67acbd':'#fff0bb';c.fillRect(0,-204,2,i%10?7:18);c.rotate(Math.PI/60)
    }
    c.fillStyle='#80e3eb35';c.beginPath();c.moveTo(0,0);c.arc(0,0,173,-1.5,-.66);c.fill()
    c.fillStyle='#dae5de';c.font='bold 18px monospace';c.fillText('GOTHAM',-216,-208)
    c.fillText('N',-5,-216);c.fillText('SECTOR  07',102,226)
   })
   add(new T.MeshBasicMaterial({map:dial}),new T.PlaneGeometry(.896,.896),0,0,.631)
   for(const a of [0,Math.PI/2])bar(ice,0,0,.646,.582,.003,.008,0,a)
   stud(.139,.148,.019,.611,lamp)
   ring(brass,.139,.148,.654,.043,.003)
   for(const s of [-1,1]){
    bar(rubber,s*.591,0,.487,.122,.394,.099,.023)
    for(const sy of [-1,1])stud(s*.48,sy*.483,.037,.59,iron)
   }
   fit(16,2.15,18,0,2.054,-.758)
   const line=new T.CatmullRomCurve3([[-.53,.235],[-.53,.737],[.024,.984],[.577,.582],[.535,.153],[.185,-.8],[-.264,-.931],[-.563,-.545],[-.53,.235]].map(([x,y])=>new T.Vector3(x,y,.198)))
   add(iron,new T.TubeGeometry(line,60,.13,16),0,0,0)
   drum(bronze,-.54,-.117,.198,.18,.823)
   for(let j=0;j<6;j++)ring(iron,-.54,-.343+.091*j,.198,.177,.012,true)
   fit(17,2,19,0,2.072,.756)
   for(let j=0;j<5;j++)bar(j%2?iron:steel,0,0,.058+j*.082,.55,1.891,.076,.034)
   for(const z of [.015,.452]){
    bar(carbon,0,0,z,.623,2,.15,.073)
    bar(rubber,0,0,z,.497,1.63,.176,.076)
    for(const s of [-1,1])stud(0,s*.78,.105,z+.056*s,brass)
   }
   for(let j=-3;j<=3;j++)bar(iron,0,.129*j,.546,.45,.064,.043,.011,.29)
   fit(18,2.12,27,0,1.362)
   bar(rubber,0,.063,.276,1.64,.493,.314,.118)
   for(const s of [-1,1]){
    const x=.655*s
    drum(iron,x,0,.308,.41,.479,'out')
    ring(bronze,x,0,.563,.34,.028)
    drum(carbon,x,0,.544,.305,.092,'out')
    for(let j=-3;j<=3;j++)bar(rubber,x,.071*j,.598,.515-.02*j*j,.031,.034,.009)
   }
   bar(iron,0,.046,.499,.623,.618,.301,.088)
   ring(steel,0,.045,.665,.171,.018)
   drum(carbon,0,.045,.667,.141,.031,'out')
   for(const y of [0,.045,.09])bar(bronze,0,y,.693,.162,.016,.017,.005)
  }
  scale=1;origin=at=left=0;parts=wall
  // Project the pegs and their attached objects onto the timber once.
  // Their soft shadows stay in register as the viewer orbits the pool.
  const timber=paint(512,768,c=>{
   c.drawImage(oak.image as HTMLCanvasElement,0,0)
   const silhouettes=document.createElement('canvas')
   silhouettes.width=512;silhouettes.height=768
   const g=silhouettes.getContext('2d')!
   g.setTransform(512/2.78,0,0,-768/4.64,256,5.31*768/4.64)
   g.fillStyle='#170a04'
   for(const item of items.values())for(const geos of item.values()){
    for(const geo of geos){
     const p=geo.getAttribute('position')
     for(let i=0;i<p.count;i+=3){
      g.beginPath()
      for(let j=i;j<i+3;j++)g.lineTo(p.getX(j),p.getY(j)-p.getZ(j)*.73)
      g.fill()
     }
    }
   }
   c.filter='blur(5px)';c.globalAlpha=.67
   c.drawImage(silhouettes,0,0)
  })
  // The shadow projection uses the full panel, independent of the veneer scale.
  const board=new T.BoxGeometry(2.78,4.64,.04)
  board.setAttribute('uv1',board.attributes.uv.clone())
  timber.channel=1
  const backing=new T.MeshBasicMaterial({map:walnut.map,lightMap:timber,lightMapIntensity:5.1})
  add(backing,grain(board,side*.33),0,2.99,-.026)
  function batch(group:T.Group,bins:Batch){
   for(const [mat,geos] of bins){
    group.add(new T.Mesh(mergeGeometries(geos),mat))
    geos.forEach(g=>g.dispose())
   }
  }
  for(const [id,bins] of items){
   const group=new T.Group()
   group.name=gear[id][0]
   batch(group,bins)
   const bounds=new T.Box3().setFromObject(group)
   bounds.getCenter(group.position)
   const {x,y,z}=group.position
   for(const mesh of group.children)(mesh as T.Mesh).geometry.translate(-x,-y,-z)
   // The two brass pegs remain behind when the item comes forward.
   const gap=Math.min(.095,(bounds.max.x-bounds.min.x)*.26)
   for(const s of [-1,1])drum(bronze,x+s*gap,y,.016,.019,.054,'out')
   root.add(group);objects[id]=group
  }
  batch(root,wall)
 }
 oak.dispose()
 return objects
}
