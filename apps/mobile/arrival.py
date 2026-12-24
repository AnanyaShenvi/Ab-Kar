"""Generate the original short stereo airport cue. No samples or network."""
from math import sin,cos,pi,exp,sqrt,tanh
from random import Random
import wave,struct
rng=Random(4826)
rate=44100
def ease(x):
 x=max(0,min(1,x))
 return x*x*(3-2*x)
def bell(x,f):
 if x<=0:return 0
 return ease(x/.035)*exp(-2*x)*(sin(2*pi*f*x)+.25*sin(2*pi*f*2.004*x)+.09*sin(2*pi*f*3*x))
out=bytearray()
a=b=c=phase=0
for i in range(int(5.6*rate)):
 t=i/rate
 # Three soft terminal notes, with a quieter resolving chord.
 music=sum(g*bell(t-start,f) for start,f,g in [(.14,392,.105),(.45,493.88,.095),(.82,587.33,.115),(.84,196,.06),(1.45,739.99,.04),(4.27,493.88,.06),(4.56,587.33,.065),(4.86,784,.085),(4.85,392,.05)])
 x=t-3.47
 power=exp(-1.32*x*x)*ease((5.5-t)/1.2)
 # Passing jet, with a Doppler fall and filtered air noise.
 phase+=2*pi*(101-17*tanh(3*x))/rate
 n=rng.uniform(-1,1)
 a+=.021*(n-a);b+=.19*(n-b);c+=.004*(n-c)
 engine=power*(.77*(a-c)+.21*(b-a)+.044*sin(phase)+.03*sin(phase*1.994)+.009*sin(phase*8.03))
 pan=.5+.36*tanh(2*x)
 out.extend(struct.pack('<hh',*(int(29000*tanh((music+engine*sqrt(p))*ease((5.6-t)/.48))) for p in (1-pan,pan))))
with wave.open('assets/arrival.wav','wb') as w:
 w.setparams((2,2,rate,0,'NONE','NONE'));w.writeframes(out)

