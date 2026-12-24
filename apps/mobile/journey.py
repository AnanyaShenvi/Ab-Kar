import subprocess as sp, imageio_ffmpeg as f,json
exe=f.get_ffmpeg_exe()
p='preview/'
def run(*args):return sp.check_output([exe,'-loglevel','error','-y',*args])
raw=run('-i',p+'journey.webm','-vf','fps=25,scale=1:1','-pix_fmt','rgb24','-f','rawvideo','-')
starts=[i/25 for i in range(25,len(raw)//3) if raw[3*i]<55 and max(raw[3*(i-12):3*i:3])>155]
start=starts[-1]-.44
times=json.load(open(p+'times.json'))
assert len(times)==6,times
offsets=[round(t-times[0]) for t in times]
# Align the soundtrack to rendered frames: Playwright and the audio device run different clocks.
pixels=run('-i',p+'journey.webm','-vf','fps=25,crop=4:4:60:778,scale=1:1','-pix_fmt','rgb24','-f','rawvideo','-')
gold=lambda i: pixels[i*3]>210 and pixels[i*3+2]<138
gray=lambda i: 100<pixels[i*3]<230 and pixels[i*3+2]>143
transitions=[i for i in range(int((start+5.6)*25),len(pixels)//3-4) if gray(i) and any(gold(j) for j in range(i-6,i))]
heads=[i for i in transitions if i-1 not in transitions]
print(heads)
if len(heads)==5: offsets=[0]+[round((i/25-start-.07)*1000) for i in heads]
print('Clip',start,len(raw)/75,offsets)
sources=['arrival','sounds/land','sounds/taxi','sounds/drive','sounds/split','sounds/home']
args=[]
filters=''
for i,file in enumerate(sources):
 args.extend(['-i','assets/'+file+'.wav'])
 filters+=f'[{i+1}:a]adelay={offsets[i]}:all=1[a{i}];'
filters+='[a0][a1][a2][a3][a4][a5]amix=inputs=6:normalize=0[a]'
run('-ss',str(start),'-i',p+'journey.webm',*args,'-filter_complex',filters,'-map','0:v','-map','[a]','-c:v','libx264','-pix_fmt','yuv420p','-crf','16','-c:a','aac','-b:a','160k','-movflags','+faststart',p+'runway-to-road.mp4')
for n,t in [('landing',1.72+offsets[1]/1000),('fold',.8+offsets[2]/1000),('pickup',2.12+offsets[2]/1000),('horn',.35+offsets[4]/1000)]:
 run('-ss',str(t),'-i',p+'runway-to-road.mp4','-frames:v','1',p+n+'.png')



