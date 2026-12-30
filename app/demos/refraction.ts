import * as T from 'three'

// Read the colour already drawn underneath a transparent pass. The pool
// samples the real slate and brass. The falls also see the finished pool.
// Never copy a nested reflection render into the main camera texture.
export function refraction(){
 const size=new T.Vector2()
 let texture=new T.FramebufferTexture(1,1)
 const uniforms={behind:{value:texture},resolution:{value:new T.Vector2()},captured:{value:false}}
 function capture(renderer:T.WebGLRenderer,dirty=true){
  uniforms.captured.value=renderer.getRenderTarget()===null
  if(!uniforms.captured.value)return
  renderer.getDrawingBufferSize(size)
  if(!size.equals(uniforms.resolution.value)){
   texture.dispose()
   texture=new T.FramebufferTexture(size.x,size.y)
   texture.minFilter=texture.magFilter=T.LinearFilter
   uniforms.behind.value=texture
   uniforms.resolution.value.copy(size)
   dirty=true
  }
  if(dirty)renderer.copyFramebufferToTexture(texture)
 }
 return {uniforms,capture,dispose:()=>texture.dispose()}
}

export const refractionGLSL=`
 uniform sampler2D behind;
 uniform vec2 resolution;
 uniform bool captured;
 vec3 transmitted(vec2 offset){
  vec2 st=clamp(gl_FragCoord.xy/resolution+offset,vec2(.001),vec2(.999));
  return pow(texture2D(behind,st).rgb,vec3(2.2));
 }
`
