import Lab from '../Lab'
import '../lab.css'
import '../uni.css'
import '../flight.css'
import '../dynamic.css'

export const dynamicParams = false
export function generateStaticParams() {
 return ['unimate','dynamic','flight'].map(project=>({project}))
}
export default async function Page({params}:{params:Promise<{project:string}>}){
 const {project}=await params
 return <Lab project={project}/>
}
