import * as T from 'three'

// One repeatable height field for both cloud decks. Only density gets baked.
// View direction, lighting, distance through the haze and wind are evaluated
// in the sky shader. This texture is 256 KiB before mipmaps.
function weather(){
 const width=512,field=new Float32Array(width*width)
 let seed=7935
 for(let size=4;size<width;size*=2){
  const cells=new Float32Array(size*size)
  for(let i=0;i<cells.length;i++){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0
   cells[i]=seed/4294967296-.5
  }
  const amplitude=Math.pow(4/size,.74),mask=size-1
  for(let y=0;y<width;y++){
   const v=y*size/width,j=Math.floor(v),b=v-j
   const row=j*size,next=((j+1)&mask)*size,fy=b*b*(3-2*b)
   for(let x=0;x<width;x++){
    const u=x*size/width,i=Math.floor(u),k=(i+1)&mask,a=u-i,fx=a*a*(3-2*a)
    const top=cells[row+i]*(1-fx)+cells[row+k]*fx
    const bottom=cells[next+i]*(1-fx)+cells[next+k]*fx
    field[y*width+x]+=amplitude*(top*(1-fy)+bottom*fy)
   }
  }
 }
 const pixels=new Uint8Array(field.length)
 for(let i=0;i<pixels.length;i++)pixels[i]=Math.round(255*T.MathUtils.clamp(.5+field[i]*.49,0,1))
 const texture=new T.DataTexture(pixels,width,width,T.RedFormat)
 texture.wrapS=texture.wrapT=T.RepeatWrapping
 texture.magFilter=T.LinearFilter
 texture.minFilter=T.LinearMipmapLinearFilter
 texture.generateMipmaps=true
 texture.needsUpdate=true
 return texture
}

export function eveningSky(scene:T.Scene){
 const field=weather()
 const time={value:0}
 const material=new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,
  uniforms:{weather:{value:field},time},
  vertexShader:`
   varying vec3 ray;
   void main(){
    vec4 world=modelMatrix*vec4(position,1.);
    ray=world.xyz-cameraPosition;
    gl_Position=projectionMatrix*viewMatrix*world;
   }`,
  fragmentShader:`
   varying vec3 ray;
   uniform sampler2D weather;
   uniform float time;
   const vec2 west=vec2(.664,-.748);
   const mat2 turn=mat2(.8,.6,-.6,.8);
   float cloud(vec2 p){return texture2D(weather,p).r;}

   // Intersect the viewing ray with curved layers at two altitudes. This
   // also works for the reflected camera, across the horizon and overhead.
   vec2 deck(vec3 d,float altitude){
    float r=1580.+cameraPosition.y;
    float h=altitude-cameraPosition.y;
    float b=r*d.y;
    float t=sqrt(b*b+h*(2.*r+h))-b;
    return cameraPosition.xz+d.xz*t;
   }

   float stars(vec3 d){
    vec2 grid=172.*d.xz/(1.+max(0.,d.y));
    vec3 h=fract(floor(grid).xyx*vec3(.1031,.11369,.13787));
    h+=dot(h,h.yzx+19.19);
    h=fract((h.xxy+h.yxx)*h.zyx);
    vec2 v=fract(grid)-.5-(h.xy-.5)*.61;
    float ri=dot(v,v);
    float bright=smoothstep(.981,1.,h.z);
    float size=.0016+.0021*bright;
    return bright*(.77*exp(-ri/size)+.083*exp(-ri/.025));
   }
   void main(){
    vec3 d=normalize(ray);
    float y=d.y;
    float sunset=max(0.,dot(d.xz,west));
    float amber=sunset*sunset*sunset;
    float horizon=smoothstep(-.07,.19,y);
    vec3 low=mix(vec3(.49,.564,.687),vec3(.995,.641,.444),amber);
    vec3 middle=mix(vec3(.232,.34,.50),vec3(.654,.448,.491),amber);
    vec3 sky=mix(low,middle,horizon);
    sky=mix(sky,vec3(.06,.131,.248),smoothstep(.09,.49,y));
    sky=mix(sky,vec3(.012,.034,.099),smoothstep(.35,.88,y));
    sky+=vec3(.155,.118,.073)*exp(-abs(y+.006)*11.);
    sky+=vec3(.29,.217,.142)*exp(-length(d-vec3(west.x,-.043,west.y))*5.6);
    sky+=vec3(.71,.846,1.)*stars(d)*smoothstep(.145,.54,y);
    if(y>-.13){
     // Fine windswept cirrus, high enough to catch the last sun.
     vec2 high=deck(d,226.)*vec2(.00091,.00202)+vec2(.07,.132)+time*vec2(-.00079,.00021);
     high.y+=.068*cloud(high*1.57);
     float veil=.74*cloud(high)+.26*cloud(high*3.67+.31);
     float thin=smoothstep(.439,.789,veil)*.58*smoothstep(-.12,.16,y);
     vec3 vapour=mix(vec3(.418,.529,.681),vec3(1.,.728,.606),amber);
     sky=mix(sky,vapour,thin*(1.-.78*smoothstep(.16,.78,y)));

     // A lower, broken layer passes under it. Look towards the light
     // through neighbouring density samples for warm rims and cool cores.
     vec2 p=deck(d,86.)*vec2(.00168,.0021)+vec2(.215,.418)-time*vec2(.00183,.00049);
     vec2 detail=turn*p*3.65+vec2(.23,.29)+time*vec2(.00053,.00014);
     float billow=cloud(detail);
     vec2 q=p+.075*(vec2(billow,cloud(detail.yx+.5))-.5);
     float mass=cloud(q);
     float edge=cloud(turn*detail*3.4);
     float density=.74*mass+.19*billow+.07*edge;
     float shade=.74*cloud(q+.028*west)+.19*cloud(detail+.052*turn*west)+.07*edge;
     float rim=clamp(.23+(density-shade)*3.2+(edge-.5)*.46,0.,1.);
     float cover=smoothstep(.427,.565,density);
     float depth=smoothstep(.48,.728,density);
     vec3 base=mix(vec3(.216,.292,.418),vec3(.441,.334,.397),amber);
     vec3 core=mix(vec3(.073,.126,.214),vec3(.206,.198,.286),amber);
     vec3 bank=mix(base,core,depth);
     vec3 light=mix(vec3(.343,.447,.602),vec3(1.,.672,.422),amber);
     bank+=light*rim*(.48-.35*depth);
     bank+=vec3(.46,.211,.108)*amber*(1.-depth)*exp(-abs(y-.053)*7.);
     bank*=1.-.67*smoothstep(.14,.8,y);
     float aerial=smoothstep(-.117,.187,y);
     sky=mix(sky,bank,cover*aerial*(1.-.49*smoothstep(.36,.87,y)));
    }
    sky*=.55+.45*smoothstep(-.31,-.052,y);
    // Subtle screen-space dither keeps the evening gradient smooth.
    float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    sky+=.0037*(grain-.5);
    gl_FragColor=vec4(pow(max(sky,vec3(0.)),vec3(2.2)),1.);
    #include <colorspace_fragment>
   }`
 })
 const dome=new T.Mesh(new T.SphereGeometry(475,36,20),material)
 dome.position.set(0,4,-14)
 // Render after opaque architecture so the GPU can reject hidden sky pixels.
 dome.renderOrder=1000
 scene.add(dome)
 return {update(seconds:number){time.value=seconds},dispose:()=>field.dispose()}
}
