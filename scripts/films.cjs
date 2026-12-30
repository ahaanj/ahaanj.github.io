// Full-interface frames from the same edits that play in the gallery.
// Seek in seconds so the poster stays independent of playback frame rate.
const {execFileSync}=require('node:child_process')
const {join}=require('node:path')
const ffmpeg=require('./studio/node_modules/@ffmpeg-installer/ffmpeg').path
const directory=join(__dirname,'../public/demos')
const shots={
 keynote:0.2,   // Anatomy deck and labelled diagram
 unimate:0.24,  // Sample voice note and phone
 phantom:0.55,  // Amazon satellite map and project list
 dynamic:2.2,   // Expanded timer
 flight:16.8,   // Full flight trace and sensor diagram
}
for(const [file,seconds] of Object.entries(shots)){
 execFileSync(ffmpeg,[
  '-hide_banner','-loglevel','error','-y','-ss',String(seconds),'-i',join(directory,file+'.mp4'),
  '-frames:v','1','-q:v','2',join(directory,file+'.jpg'),
 ],{windowsHide:true,stdio:'inherit'})
}
