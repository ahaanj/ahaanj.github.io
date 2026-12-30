import {notFound} from 'next/navigation'
import {displays,projectPath} from '../../demos/catalog'
import Player from '../../demos/player'
import '../../demos/room.css'

type Props={params:Promise<{slug:string}>}
export const dynamicParams=false

export function generateStaticParams(){
 return displays.map(({slug})=>({slug}))
}

async function findProject({params}:Props){
 const {slug}=await params
 return displays.find(f=>f.slug===slug)??notFound()
}

export async function generateMetadata(props:Props){
 const film=await findProject(props)
 const title=film.name+' — Ahaan Jacob'
 const description=film.summary
 const images=[{url:'/demos/'+film.file+'.jpg',alt:film.name+' demo'}]
 const url=projectPath(film)
 return {title,description,alternates:{canonical:url},
  openGraph:{title,description,url,images},
  twitter:{card:'summary_large_image',title,description,images}}
}

export default async function Project(props:Props){
 const project=await findProject(props)
 return <Player initialProject={displays.indexOf(project)}/>
}
