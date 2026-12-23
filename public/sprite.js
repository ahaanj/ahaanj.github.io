const {sin,cos,round,min,abs}=Math
// Miniature pixel adaptation of the supplied sprite. Feet sit at (20,31)
// so the separate cape, hands and head can move without moving a roof.
const inks={k:'#101114',d:'#292a30',m:'#53545a',g:'#828389',s:'#b8bac0',
            e:'#fffbed',p:'#e8ba96',a:'#a86520',y:'#f4bb42'}
const cowl=[
  '.k.......k.',
  '.kk.....kk.',
  '.kdkkkkkdk.',
  '.kddmmmgmk.',
  'kkdmmmgggkk',
  'kdddmmmmmmk',
  'kddkkkmmmdk',
  'kddksekkkdk',
  '.kdkkeekkkk',
  '.kdkkppppk.',
  '..kkkppkk..',
  '....kkkk...'
]
const chest=[
  '..kkddkk..',
  '.kggdmmmk.',
  'kgsmmkmggk',
  'kgmkkkkkmk',
  'kdmmdkkgmk',
  '.kddggmmk.',
  '.kmmddmmk.',
  '.kayyyayk.',
  '.kddddddk.',
  '..kkkkkk..'
]
function stamp(pen,rows,x,y){
  rows.forEach((row,j)=>{
    for(let i=0;i<row.length;i++){
      const color=inks[row[i]]
      if(color){pen.fillStyle=color;pen.fillRect(x+i,y+j,1,1)}
    }
  })
}
export function drawSprite(pen,face,pose,phase,t){
  const climbing=pose==='climb',air=pose==='jump',duck=pose==='crouch'
  const swing=climbing?round(cos(phase)*2):0
  const running=pose==='run',stride=running?sin(phase):0
  const dy=duck?3:air?1:running?-round(abs(stride)):0
  const fill=(x,y,w,h,color)=>{
    pen.fillStyle=inks[color]
    pen.fillRect(x,y,w,h)
  }
  pen.clearRect(0,0,40,34)
  pen.save()
  pen.translate(20,31)
  pen.scale(face,1)
  // Wind pulls the folds out behind a leap and lets them settle at rest.
  for(let i=0;i<16;i++){
    const u=i/15,wind=sin(t*3-i*.4)*u
    const edge=-4-round((air?14:running?11:climbing?7:5)*u+wind)
    const bottom=-17+dy+round(i*(air?.56:running?.72:duck?.8:1))
    const end=air?-round(9*u):3
    fill(edge,bottom,end-edge,1,'k')
    if(i<14){
      fill(edge+1,bottom,2,1,'d')
      fill(edge+4,bottom,1,1,i>7?'m':'d')
    }
    if(i===15){
      fill(edge,bottom,2,2,'k')
      fill(edge+5,bottom,2,1,'k')
    }
  }
  // Offset boots and bent knees, facing the wall during the climb.
  for(const side of [-1,1]){
    const up=air?(side>0?4:1):climbing?2+side*swing:running?round(2+2*side*cos(phase)):0
    const x=air?side*5:climbing?side*2:running?round(side*5*stride):side*3
    const knee=-8+dy-round(up*.55)
    if(running)fill(min(x,0)-1,knee,abs(x)+3,4,'d')
    fill(x-2,knee,5,-knee-up,'k')
    fill(x-1,knee+1,3,3,'m')
    fill(x,knee+1,2,2,'g')
    fill(x-2,-3-up,5,3,'k')
    fill(x-1,-3-up,2,2,'d')
    fill(x+2,-1-up,2,1,'k')
  }
  stamp(pen,chest,-5,-18+dy)
  if(climbing){
    for(const side of [-1,1]){
      const hand=-19+side*swing*2
      fill(4,min(-16,hand),3,abs(hand+16)+3,'k')
      fill(5,min(-16,hand)+1,1,abs(hand+16)+1,'m')
      fill(5,hand,3,3,'k')
      fill(6,hand,2,1,'g')
    }
    stamp(pen,['.kkk.','kggmk','kgmmk','.kddk','..kkk'],-5,-17)
  }else if(air){
    stamp(pen,['..kkkkk','kkmgddkk','kmmddkk.','kkkk....'],3,-18+dy)
    stamp(pen,['...kkkk','..kggmk','.kkmmkk','kddkk..','kkk....'],-10,-17+dy)
  }else{
    stamp(pen,['kk.','kgk','kmk','kdk','kdk','kkk'],4-round(stride*2),-16+dy)
    stamp(pen,['.kkk.','kgsmk','kggmk','kdmkk','kddk.','kmkk.','kdk..','kkk..'],-7+round(stride*3),-17+dy)
  }
  stamp(pen,cowl,air?-3:-4,-28+dy)
  pen.restore()
}
