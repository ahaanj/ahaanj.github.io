import * as T from 'three'
import {marquee,pavement} from './landmarks'

// Box coordinates keep windows evenly spaced on both sides of a corner.
// An inset is the horizontal displacement of each edge at the roof.
export function facades(){
 return new T.ShaderMaterial({
  uniforms:{time:{value:0},ground:{value:pavement},marqueeAt:{value:new T.Vector3(marquee.x,marquee.y,marquee.z)}},
  vertexShader:`
   attribute vec4 profile;
   varying vec3 p,face;
   varying float style,seed,belowRoof;
   void main(){
    float h=length(instanceMatrix[1].xyz);
    p=(instanceMatrix*vec4(position,1.)).xyz;
    float inset=position.x<0.?profile.y:-profile.z;
    p.x+=inset*(position.y+.5);
    p.z-=sign(position.z)*profile.w*(position.y+.5);
    face=normalize(mat3(instanceMatrix)*normal);
    face.y+=(abs(face.z)*profile.w-face.x*inset)/h;
    face=normalize(face);
    style=profile.x;
    belowRoof=(.5-position.y)*h;
    seed=instanceMatrix[3].x*32.4+instanceMatrix[3].z*.54;
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   }`,
  fragmentShader:`
   uniform float time,ground;
   uniform vec3 marqueeAt;
   varying vec3 p,face;
   varying float style,seed,belowRoof;
   float hash(vec2 id){
    vec3 q=fract(id.xyx*.1031);
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
   }
   float line(float d,float w,float aa){
    return 1.-smoothstep(max(0.,w-aa),w+aa,d);
   }
   const vec3 gold=vec3(1.,.704,.387);
   const vec3 ice=vec3(.645,.817,1.);
   vec3 fittings(float span){
    vec3 c=vec3(.116,.144,.196)*(.69+.5*face.y+.2*face.z);
    if(style>8.5)c=vec3(1.,.173,.076)*(.19+.81*smoothstep(.56,.9,sin(time*2.54+seed)));
    if(style>9.5)c=vec3(.066,.083,.113)+.033*face.z+.032*face.y;
    if(style>10.5)c=vec3(1.,.818,.567);
    if(style>11.5)c=vec3(.248,.267,.288)*(.56+.36*step(.52,fract(p.y*8.)));
    if(style>12.5)c=vec3(.57,.807,.984);
    if(style>13.5)c=mix(vec3(.216,.372,.533),vec3(.982,.738,.394),smoothstep(-36.,-31.,p.z));
    if(style>16.5)c=vec3(.67,.432,.279)*(.6+.4*abs(sin(span*12.)));
    if(style>17.5)c=vec3(.415,.481,.562)*(.79+.29*face.z+.32*face.y);
    if(style>20.5)c=vec3(.735,.817,.921)*(.91+.18*face.z);
    if(style>22.5){
     c=vec3(.163,.24,.269)*(.85+.37*face.x+.49*face.y);
     c+=vec3(.132,.086,.047)*step(.84,fract(3.15*span));
    }
    if(face.y>.9&&style<12.5){
     c+=vec3(.073,.043,.021)*smoothstep(-31.,-5.,p.y);
     // Tar, gravel, service corridors and a warm edge from the street.
     c*=.93+.085*hash(floor(p.xz*15.));
     c+=vec3(.012,.022,.036)*hash(floor(p.xz*1.68));
     c+=.037*hash(floor(p.xz*vec2(.62,.41))+seed);
     if(abs(p.y+25.43)<.1){
      c+=vec3(.056,.115,.24)*smoothstep(33.,38.,-p.z);
      c*=.52+.48*smoothstep(.0,1.,abs(abs(p.x)-12.5)-4.);
     }
    }
    return c;
   }
   vec3 facade(float span,float dist,float footprint){
    bool deco=style>1.&&style<7.5;
    bool stone=style==15.;
    bool modern=style>=16.;
    bool curtain=style<.32||modern;
    bool brick=style>.68&&style<=1.;
    float story=mix(1.07,1.39,smoothstep(48.,142.,dist));
    vec2 coord=vec2(span*(deco?2.12:curtain?1.87:brick?1.07:1.46),p.y*story);
    if(stone)coord=vec2(abs(face.x)>.5?p.z+79.:p.x+48.,belowRoof)/.9;
    if(modern)coord=vec2(span*2.26,p.y*1.32);
    vec2 cell=floor(coord),uv=fract(coord),edge=abs(uv-.5);
    float key=modern?style*3.:seed;
    float id=hash(cell+key);
    float row=hash(vec2(key,cell.y));
    float band=hash(vec2(key,cell.x));
    float office=hash(vec2(floor(cell.x*(brick?.7:.33))+key,cell.y));
    float width=stone?.373:curtain?.458:brick?.286:.356;
    float height=stone?.373:curtain?.419:brick?.29:.365;
    float aa=min(.195,footprint*.61);
    float pane=line(edge.x,width,aa)*line(edge.y,height,aa);
    float sky=smoothstep(-25.,10.,p.y);
    float facing=.55+.42*face.z+.19*face.x;
    float glint=.5+.5*sin(span*.67+key*.42+sin(p.y*.31)*.115);
    float shade=step(uv.y,.32+.61*hash(cell-71.));
    float lit=smoothstep(.628,.784,.36*id+.46*office+.18*row);
    if(office>.932&&office<.959)
     lit*=smoothstep(-.21,.08,sin(time*.147+office*2312.));
    vec3 light=mix(ice,vec3(1.,.781,.52),smoothstep(.18,.65,row+.15*band));
    float blind=.925+.075*cos(uv.y*57.);
    float frame=.78+.22*step(.09,abs(uv.x-.51));
    vec3 interior=light*(lit*(.58+.47*band)*blind*frame*(1.-shade*.34)+.052*id);
    vec3 glass=vec3(.048,.082,.139)*(.62+sky*.62)*(.64+band*.43);
    vec3 wall=mix(vec3(.148,.165,.197),vec3(.283,.245,.232),float(brick));
    wall*=.58+band*.17+row*.11+min(style,1.)*.12;
    if(curtain){
     float sheen=sky*(.22+.37*glint+.29*band)+.24;
     glass+=vec3(.103,.192,.304)*sheen;
     wall=vec3(.082,.106,.145);
     if(!modern&&style>.19)wall+=vec3(.047,.064,.085)*step(.82,fract(p.y*story*.25));
     if(modern){
      // Blue curtain walls, vertically striped glass and the darker
      // faceted west tower have distinct reflections of the sky.
      glass+=vec3(.048,.096,.146)*(.48+.52*glint);
      wall+=vec3(.13,.178,.244)*(.5+.5*sky);
      if(style==19.){
       float stripe=hash(vec2(floor(span*1.57),12.));
       glass+=vec3(.169,.168,.158)*stripe;
       wall+=.17*stripe;
      }
      if(style==20.){
       glass*=.57;
       wall*=.38;
       interior*=.67;
      }
      // The opposite skyline breaks up the horizon in the glazing.
      // Use the view ray so the reflections move across panes on foot.
      vec3 reflected=reflect(normalize(p-cameraPosition),face);
      float azimuth=reflected.x+.75*reflected.z;
      float silhouette=.48*hash(vec2(floor(azimuth*38.),2.))
                      +.52*hash(vec2(floor(azimuth*14.),4.));
      float horizon=reflected.y+.048+.163*silhouette;
      float gleam=smoothstep(-.03,.048,horizon);
      vec3 cloud=mix(vec3(.24,.302,.393),vec3(.653,.386,.187),smoothstep(-.52,.73,-reflected.x));
      glass*=.64+.36*gleam;
      glass+=cloud*gleam*(.22+.47*band)*exp(-abs(reflected.y)*5.2);
      glass+=vec3(.168,.137,.106)*pow(max(0.,sin(span*1.37+style*.32)),12.)*sky;
      interior*=.836;
     }
    }
    if(stone){
     wall=vec3(.604,.61,.613)*(.68+.32*sky);
     wall+=vec3(.149,.085,.012)*max(0.,face.x);
     glass=vec3(.081,.122,.192)+vec3(.103,.122,.138)*sky*band;
     interior*=.84;
    }
    vec3 c=mix(wall,glass,pane)*facing;
    c+=pane*interior;
    if(style>=.32&&style<.48)c+=vec3(.102,.102,.109)*line(.5-edge.y,.048,aa);
    if(style>.53&&style<.68)c+=vec3(.098,.114,.14)*line(.5-edge.x,.072,aa);
    if(deco){
     float rib=abs(fract(span*1.31)-.5);
     c+=vec3(.22,.226,.244)*smoothstep(.365,.468,rib);
     c+=gold*pow(max(.0,1.-rib*2.),3.)*(.16+.57*smoothstep(2.,6.,style));
     c+=vec3(.49,.305,.154)*smoothstep(-6.,10.,p.y);
     c+=gold*pow(max(0.,cos(span*3.14)),12.)*.28;
    }
    if(abs(face.y)>.98)c=vec3(.163,.181,.215);
    if(dist<56.){
     vec3 spill=p.x<0.?vec3(.065,.231,.46):vec3(.17,.303,.294);
     c+=spill*exp(-abs(abs(p.x)-marqueeAt.x)*.2-abs(p.z-marqueeAt.z)*.16-abs(p.y-marqueeAt.y)*.114);
     c+=vec3(.32,.183,.072)*(1.-smoothstep(ground,ground+6.,p.y));
    }
    return c;
   }
   void main(){
    float dist=length(p.xz-vec2(0.,-14.));
    float span=abs(face.x)>.02?p.z:p.x;
    float footprint=max(fwidth(span),fwidth(p.y));
    vec3 c;
    if(style==22.){
     vec2 tile=abs(fract((p.xz+vec2(4.65,67.99))/vec2(9.3,11.6))-.5);
     float road=smoothstep(.403,.469,max(tile.x,tile.y));
     c=vec3(.055,.066,.094)+road*vec3(.052,.052,.046);
     c+=gold*.36*road*pow(hash(floor(p.xz*vec2(.81,.74))),6.);
    }
    else if(style>7.5&&style!=15.&&style!=16.&&style!=19.&&style!=20.)c=fittings(span);
    else c=facade(span,dist,footprint);
    if(p.y<ground+14.&&p.z>-30.2&&p.z<-29.7){
     c+=mix(vec3(.76,.45,.18),vec3(.13,.3,.68),step(0.,p.x))*exp(-abs(p.y-ground-3.)*.32)*.48;
    }
    vec2 direction=normalize(p.xz-vec2(0.,-14.));
    float west=pow(max(.0,dot(direction,vec2(.64,-.768))),3.);
    float rim=smoothstep(-26.,7.,p.y)*west;
    if(style<8.||style==16.||style==19.){
     c+=vec3(.22,.113,.056)*max(0.,face.x)*smoothstep(-27.,9.,p.y);
     c+=vec3(.165,.081,.057)*rim*max(0.,face.z);
     c+=vec3(.084,.046,.026)*west*max(0.,face.y);
    }
    float fog=.042+.275*smoothstep(23.,168.,dist)+.47*smoothstep(131.,424.,dist);
    fog+=max(0.,-p.y-8.)*.0019;
    vec3 mist=mix(vec3(.186,.282,.406),vec3(.526,.582,.681),smoothstep(96.,400.,dist));
    mist+=vec3(.274,.098,.03)*west*smoothstep(24.,281.,dist);
    c=mix(c,mist,min(.925,fog));
    gl_FragColor=vec4(pow(max(c,vec3(0.)),vec3(2.2)),1.);
    #include <colorspace_fragment>
   }`
 })
}
