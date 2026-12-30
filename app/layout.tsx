import {GeistSans} from "geist/font/sans"
import {GeistMono} from "geist/font/mono"
import './style.css'
const title='Ahaan Jacob — Software Engineer'
const description='Computer science at Waterloo and business at Laurier. Selected engineering projects and experience from Toronto, Canada.'
const origin=process.env.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL && 'https://'+process.env.VERCEL_PROJECT_PRODUCTION_URL)
export const metadata={metadataBase:new URL(origin||'https://ahaanjacob.com'),title,description,openGraph:{title,description,images:['/preview.png']},twitter:{card:'summary_large_image',images:['/preview.png']}}
export default function Layout({children}:{children:React.ReactNode}){
 return <html lang="en" suppressHydrationWarning className={GeistSans.variable+' '+GeistMono.variable}>
 <head><script id="appearance" dangerouslySetInnerHTML={{__html:`
    function openSection() {
      if (location.pathname === '/' && ['#top','#experience','#projects','#contact'].includes(location.hash))
        location.replace('/simple/' + location.search + location.hash)
    }
    openSection()
    addEventListener('hashchange', openSection)
    try {
      if (localStorage.getItem('aj-theme') === 'dark') document.documentElement.dataset.theme = 'dark'
    } catch {}
    if (!location.hash && matchMedia('(prefers-reduced-motion: no-preference)').matches)
      document.documentElement.dataset.waiting = 'true'
    setTimeout(() => {
      if (document.documentElement.dataset.waiting === 'true') delete document.documentElement.dataset.waiting
    }, 4000)
 `}}/></head>
 <body>{children}</body></html>
}
