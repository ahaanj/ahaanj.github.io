import React from 'react'
export function Wallpaper(){
 return <svg viewBox="0 0 1360 765" width="100%" height="100%" aria-hidden="true" preserveAspectRatio="xMidYMid slice" style={{position:'absolute',inset:0}}>
  <defs>
   <radialGradient id="sky" cx=".23" cy=".21" r=".85"><stop stopColor="#a7cdd1"/><stop offset=".34" stopColor="#679ab0"/><stop offset=".72" stopColor="#385885"/><stop offset="1" stopColor="#232049"/></radialGradient>
   <linearGradient id="surf" x1="0" y1="0" x2=".2" y2="1"><stop stopColor="#daf7eb"/><stop offset=".05" stopColor="#8ec9cf"/><stop offset=".26" stopColor="#39648b"/><stop offset=".7" stopColor="#1a254c"/><stop offset="1" stopColor="#191c3a"/></linearGradient>
  </defs>
  <rect width="1360" height="765" fill="url(#sky)"/>
  {Array.from({length:9},(_,i)=><path key={i} transform={'translate('+(-25*i)+' '+(24*i)+')'} d={'M-50 '+(195+20*i)+' C350 '+(523-i*17)+' 530 781 1040 '+(196+i*17)+' S1480 234 1720 333 L1710 982 H-50Z'} fill="url(#surf)" stroke="#ddfffda0"/>)}
 </svg>
}

