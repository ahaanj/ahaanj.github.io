// Rebuild the stand-alone, static Phantom demo from the team's pinned release.
// From the portfolio root, run node scripts/studio/phantom.cjs.
const fs = require('node:fs')
const {execFileSync} = require('node:child_process')
const dir = 'node_modules/.studio/phantom'
const revision = '24f89813f5486d65299b28538276af4c6901b2ff'
if (!fs.existsSync(dir)) {
  execFileSync('git', ['clone','https://github.com/DraxAgon/IgnitionHackv7.git',dir])
  execFileSync('git', ['-C',dir,'checkout','--detach',revision])
}
const git = (...args) => execFileSync('git',['-C',dir,...args],{encoding:'utf8'}).trimEnd()
if (git('rev-parse','HEAD') !== revision) throw Error('Unexpected Phantom revision')
const run = cmd => require('node:child_process').execSync(cmd,{cwd:dir,stdio:'inherit'})
if (!fs.existsSync(dir+'/node_modules/vite')) run('npm ci --ignore-scripts --no-audit --no-fund')

// The original EOX service requires a key. Use NASA GIBS MODIS Terra 8-day
// surface reflectance for the same point in each year (Julian day 209).
// The loss data, rankings and comparison model remain local and unchanged.
for (const name of ['MapView.jsx','App.jsx','Panels.jsx','report.js']) {
  const original = git('show','HEAD:src/'+name)
  const src = original
    .replace(/\/\/ Sentinel-2 cloudless annual[\s\S]+?export const IMAGERY_YEARS = .*?;/,
      'export const IMAGERY_YEARS = Array.from({length: 26}, (_,i) => 2000 + i);')
    .replace(/const s2 = \(year\) =>[\s\S]*?;/, [
      'const s2 = (year) => {',
      '  const day = new Date(Date.UTC(imageryYearFor(year), 0, 209)).toISOString().slice(0,10);',
      '  return "https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/MODIS_Terra_L3_SurfaceReflectance_Bands143_8Day/default/" + day + "/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpeg";',
      '};'
    ].join('\n'))
    // The optional CARTO place labels now also require credentials. Keep the
    // original HTML markers, including their collision and zoom behavior.
    .replace(/^.*basemaps\.cartocdn\.com.*$|^.*tiles: \[PLACES\].*$|^.*<Toggle k="labels".*$/gm,'')
    .replace(/    \/\/ Place labels are useful[\s\S]*?\n    },\n/,'')
    .replace('maxzoom: 14','maxzoom: 8')
    .replace('"raster-fade-duration": 250','"raster-fade-duration": 250, "raster-brightness-max": 0.78, "raster-saturation": 0.18')
    .replaceAll('Sentinel-2 cloudless by EOX','NASA GIBS · Terra MODIS')
    .replaceAll('Sentinel-2 cloudless imagery by EOX','Terra MODIS imagery via NASA GIBS')
    .replaceAll('Sentinel-2 ','MODIS ')
    .replaceAll('https://s2maps.eu','https://www.earthdata.nasa.gov/platforms/tools/gibs')
    .replace('if (!selectedId) { setLossData(null);', 'if (!selectedId || regionKey !== "amazon") { setLossData(null);')
  fs.writeFileSync(dir+'/src/'+name,src+'\n')
}
run('npm run check')
run('npm run build -- --base=/demos/phantom/')
fs.cpSync(dir+'/dist','public/demos/phantom',{recursive:true})

