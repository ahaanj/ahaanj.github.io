import * as T from 'three'

// The recordings and their covers come from the playable Gameroom canvases.
// Only start a decoder when a visitor approaches or points at this cabinet.
export function cabinetPreview(game:string,invalidate:()=>void){
 const path='/demos/arcade/'+game
 const poster=new T.TextureLoader().load(path+'.png',invalidate)
 poster.colorSpace=T.SRGBColorSpace
 poster.anisotropy=4
 poster.magFilter=T.NearestFilter
 const material=new T.MeshBasicMaterial({map:poster,toneMapped:false})
 let clip:T.VideoTexture|undefined,active=false,version=-1

 function update(visible:boolean){
  if(visible!==active){
   active=visible
   if(visible){
    if(!clip){
     const el=document.createElement('video')
     el.muted=true;el.loop=true;el.playsInline=true
     el.src=path+'.mp4'
     clip=new T.VideoTexture(el)
     clip.colorSpace=T.SRGBColorSpace
    }
    // Use the gameplay still if autoplay is denied or the codec is unavailable.
    const el:HTMLVideoElement=clip.image
    el.play().catch(()=>{})
   }else clip?.image.pause()
  }
  if(!clip)return false
  const el:HTMLVideoElement=clip.image
  const live=active&&!el.paused&&!el.error&&el.readyState>=el.HAVE_CURRENT_DATA
  const frame=live?clip:poster
  if(material.map!==frame){
   material.map=frame
   // Three uses a different sRGB decode path for a video texture.
   material.needsUpdate=true
  }else if(!live||(version===clip.version&&'requestVideoFrameCallback' in el))return false
  version=clip.version
  return true
 }
 function dispose(){
  if(!clip)return
  const el:HTMLVideoElement=clip.image
  el.pause();clip.dispose()
  el.removeAttribute('src');el.load()
  material.map=poster // the scene disposes the poster with the screen
 }
 return {material,update,dispose}
}
