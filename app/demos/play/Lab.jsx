'use client'
import {UniMate} from './UniMate'
import {Flight} from './Flight'
import {DynamicBar} from './DynamicBar'
import {films} from '../catalog'

export default function Lab({project}){
 const film=films.find(f=>f.file===project)
 return <main className="try-lab">
  <div className="try-title">
   <a href={'/demos/?watch='+project}>← Watch demo</a>
   <h1>{film.name}</h1>
   <span>{project==='flight'?'Local replay':'Browser preview'}</span>
  </div>
  <div className="try-stage">
   {project==='unimate'&&<UniMate/>}
   {project==='flight'&&<Flight/>}
   {project==='dynamic'&&<DynamicBar/>}
  </div>
 </main>
}
