import subprocess as sp, imageio_ffmpeg as f
exe=f.get_ffmpeg_exe()
p='preview/'
def run(*args):return sp.check_output([exe,'-loglevel','error','-y',*args])
raw=run('-i',p+'preview.webm','-vf','fps=25,scale=1:1','-pix_fmt','rgb24','-f','rawvideo','-')
starts=[i/25 for i in range(25,len(raw)//3) if raw[3*i]<55 and max(raw[3*(i-12):3*i:3])>155]
if not starts: raise Exception('No opening replay detected')
start=starts[-1]-.44
print('Clip starts',start,len(raw)/75)
run('-ss',str(start),'-i',p+'preview.webm','-i','assets/arrival.wav','-t','6.1','-c:v','libx264','-pix_fmt','yuv420p','-crf','17','-c:a','aac','-b:a','160k','-movflags','+faststart',p+'arrival.mp4')
for n,t in [('opening',2),('flight',3.72),('taxi',4.53),('wipe',5.04)]:
 run('-ss',str(t),'-i',p+'arrival.mp4','-frames:v','1',p+n+'.png')

