import sharp from 'sharp'
import {readFileSync,writeFileSync,mkdirSync,readdirSync} from 'node:fs'
const mark=readFileSync('../../app/art.tsx','utf8').match(/<path\s+fill="#ffca42"\s+d="([^"]+)"/)[1]
const svg=(size,pad,bg)=>'<svg xmlns="http://www.w3.org/2000/svg" width="'+size+'" height="'+size+'" viewBox="0 0 40 40">'+(bg?'<rect width="40" height="40" fill="#142b43"/>':'')+'<path transform="translate('+pad+' '+pad+') scale('+(1-pad/20)+')" fill="#ffca42" d="'+mark+'"/></svg>'
function write(path,data){mkdirSync(path.slice(0,path.lastIndexOf('/')),{recursive:true});writeFileSync(path,data)}
const png=async(path,size,pad=0,bg=false)=>write(path,await sharp(Buffer.from(svg(size,pad,bg))).png().toBuffer())
write('assets/branding/mark.svg',svg(40,0,false))
await png('assets/branding/mark.png',384)
const res='android/app/src/main/res/'
for(const [dpi,k] of Object.entries({mdpi:1,hdpi:1.5,xhdpi:2,xxhdpi:3,xxxhdpi:4})){
 await png(res+'drawable-'+dpi+'/mark.png',88*k)
 await png(res+'drawable-'+dpi+'/splash_icon.png',288*k,13.889)
 await png(res+'mipmap-'+dpi+'/ic_launcher.png',48*k,6,true)
}
write(res+'values/colors.xml','<resources><color name="navy">#142b43</color></resources>')
for(const dir of ['drawable','drawable-v21'])write(res+dir+'/launch_background.xml','<layer-list xmlns:android="http://schemas.android.com/apk/res/android"><item android:drawable="@color/navy"/><item><bitmap android:gravity="center" android:src="@drawable/mark"/></item></layer-list>')
for(const dir of ['values','values-night']){
 const source=readFileSync(res+dir+'/styles.xml','utf8').replace('?android:colorBackground','@color/navy')
 write(res+dir+'/styles.xml',source)
 write(res+dir+'-v31/styles.xml',source.replace('</style>','<item name="android:windowSplashScreenBackground">@color/navy</item><item name="android:windowSplashScreenAnimatedIcon">@drawable/splash_icon</item></style>'))
}
const ios='ios/Runner/Assets.xcassets/'
for(let i=1;i<=3;i++)await png(ios+'LaunchImage.imageset/LaunchImage'+(i===1?'':'@'+i+'x')+'.png',88*i)
const icons=ios+'AppIcon.appiconset/'
for(const file of readdirSync(icons).filter(f=>f.endsWith('.png'))){
 const {width}=await sharp(icons+file).metadata()
 write(icons+file,await sharp(Buffer.from(svg(width,6,true))).removeAlpha().png().toBuffer())
}
for(const file of readdirSync('web/icons'))if(file.endsWith('.png'))await png('web/icons/'+file,(await sharp('web/icons/'+file).metadata()).width,7,true)
await png('web/favicon.png',32,4,true)
const launch='ios/Runner/Base.lproj/LaunchScreen.storyboard'
write(launch,readFileSync(launch,'utf8').replace('red="1" green="1" blue="1"','red="0.078431" green="0.168627" blue="0.262745"').replace('width="168" height="185"','width="88" height="88"'))

