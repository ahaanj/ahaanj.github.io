import React from 'react'
import {Composition,registerRoot,useCurrentFrame} from 'remotion'
import Phantom from './Phantom'
import Dynamic from './Dynamic'
import timing from './timing.json'

import {PhoneFilm,FlightFilm} from './Interactive'
const scenes={phantom:Phantom,dynamic:Dynamic,unimate:PhoneFilm,flight:FlightFilm}
function Movie({name}){
 const Scene=scenes[name]
 const frame=useCurrentFrame()
 return <Scene t={frame/60}/>
}
function Series(){
 return <>{Object.keys(scenes).map(id=><Composition key={id} id={id} width={1920} height={1080} fps={60} durationInFrames={timing[id].seconds*60}
  component={Movie} defaultProps={{name:id}} />)}</>
}
registerRoot(Series)
