import * as T from 'three'

// One continuous cut through the stone. The small noise table is shared with
// the pool and mipmapped so that fine flecks fade at grazing angles.
export function terrace(noise:T.Texture,edge:number){
 const floor=new T.Mesh(new T.PlaneGeometry(18.06,-8.25-edge),new T.ShaderMaterial({
  uniforms:{field:{value:noise},rail:{value:edge}},
  vertexShader:`
   varying vec3 world;
   void main(){
    world=(modelMatrix*vec4(position,1.)).xyz;
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
   }`,
  fragmentShader:`
   varying vec3 world;
   uniform sampler2D field;
   uniform float rail;
   vec3 sampleField(vec2 p){
    vec2 s=fract(p);
    return texture2D(field,(floor(p)+s*s*(3.-2.*s)+.5)/256.).rgb-.5;
   }
   vec3 layers(vec2 uv){
    mat2 rot=mat2(1.72,1.25,-1.25,1.72);
    vec3 a=sampleField(uv);
    uv=rot*uv;
    a+=sampleField(uv)*.52;
    uv=rot*uv;
    return a+sampleField(uv)*.26+sampleField(rot*uv)*.13;
   }
   float line(float d,float width){
    float aa=clamp(fwidth(d)*.59,.0001,.09);
    return 1.-smoothstep(width-aa,width+aa,abs(d));
   }
   void main(){
    vec2 p=world.xz;
    vec2 q=mat2(.89,-.456,.456,.89)*p;
    vec3 bed=layers(q*vec2(.32,.57));
    vec3 strata=layers(q*vec2(1.84,3.7)+bed.xy*1.24);
    vec3 fine=layers(q*vec2(16.,24.)+strata.yz);
    vec3 pores=sampleField(p*188.);
    // Branching mineral seams and sparse lighter inclusions.
    float fault=q.y+.76*bed.x+.35*bed.z+.139*strata.y+.028*fine.r;
    float seam=mod(fault+1.45,3.45)-1.725;
    float branch=seam+.37*strata.x+.19*bed.z;
    float width=.008+.011*smoothstep(.08,.48,fine.g+strata.x);
    float mineral=.81*line(seam,width)+.24*line(branch,.006)
                 +.19*exp(-abs(seam)*16.)+.14*line(bed.y+.16*strata.z+.045*fine.r,.004);
    mineral*=smoothstep(-.39,.34,strata.z+.58*bed.g+.23*fine.z);
    vec3 stone=vec3(.014,.017,.021)*(.99+.4*bed.g+.2*strata.r+.15*fine.r+.16*pores.r);
    stone+=mix(vec3(.119,.089,.058),vec3(.08,.101,.132),smoothstep(-.25,.18,bed.x))*mineral;
    stone+=.022*smoothstep(.41,.6,pores.g+.17*fine.b);
    // A flush bronze inlay follows the rail and wraps into the door reveal.
    float side=8.95-abs(p.x),front=p.y-rail,door=-8.28-p.y;
    float rim=min(side,min(front,door));
    float band=line(rim-.371,.014)+.62*line(rim-.445,.004);
    stone*=.68+.32*smoothstep(.35,.39,rim);
    stone=mix(stone,vec3(.28,.157,.066)*(.91+.22*pores.b),band);
    // Reflect the actual height and direction of the handrail in the satin
    // finish. A soft analytic reflection avoids a second full scene pass.
    vec3 V=normalize(cameraPosition-world);
    vec3 R=reflect(-V,normalize(vec3(.009*fine.r,1.,.008*fine.g)));
    float tSide=(8.98-sign(R.x)*p.x)/max(abs(R.x),.001);
    float tFront=front/max(.001,-R.z);
    float t=min(tSide,tFront);
    float h=t*R.y;
    float railing=exp(-abs(h-2.)/(.056+.043*t));
    float x=abs(p.x+t*R.x);
    float post=min(abs(x-2.91),min(abs(x-5.94),abs(x-8.98)));
    float glass=smoothstep(.09,.31,h)*(1.-smoothstep(1.87,2.09,h));
    vec3 gold=vec3(1.,.61,.29);
    float view=pow(1.-clamp(V.y,0.,1.),2.);
    stone+=vec3(.054,.082,.13)*view*(1.-.52*glass);
    stone+=gold*railing*(.013+.035*view);
    stone*=1.-.39*glass*exp(-post*6.)*step(tFront,tSide);
    float base=max(min(front,side)-.08,0.);
    stone+=gold*(.069*exp(-base*6.4)+.014*exp(-base*1.25));
    stone+=gold*.025*exp(-door*1.32)*(1.-smoothstep(2.64,3.66,abs(p.x)));
    gl_FragColor=vec4(stone,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 }))
 floor.rotation.x=-Math.PI/2
 floor.position.set(0,.501,(edge-8.25)/2)
 return floor
}
