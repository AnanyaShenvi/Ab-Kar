"""Original short musical cues, synchronized with the journey painter."""
from math import sin, pi, exp, tanh, sqrt
from random import Random
import struct,wave,os
os.makedirs("assets/sounds",exist_ok=True)
rng=Random(118)
def ramp(x):
    x=max(0,min(1,x))
    return x*x*(3-2*x)
def note(t,hz,decay=5):
    if t<=0:return 0
    p=2*pi*t*hz
    return ramp(t/.014)*exp(-decay*t)*(sin(p)+.26*sin(2.002*p)+.1*sin(3.01*p))
def toot(t,d):
    if not 0<t<d:return 0
    env=ramp(t/.019)*ramp((d-t)/.038)
    def reed(hz):
        p=2*pi*hz*(t+.00035*sin(t*24))
        return sin(p)+.45*sin(2*p)+.19*sin(3*p)+.11*sin(4*p)
    return .072*env*(reed(392)+reed(493.88))
for i,(name,duration) in enumerate([('land',1.45),('taxi',1.8),('drive',1.45),('split',2.2)]):
    data=bytearray()
    a=b=phase=0
    for k in range(int(duration*44100)):
        t=k/44100
        n=rng.uniform(-1,1)
        a+=.025*(n-a);b+=.28*(n-b)
        pan=.25+.55*ramp(t/duration)
        p=2*pi*t
        if i==0:
            phase+=2*pi*(150-55*ramp(t/.9))/44100
            effect=(.65*a+.12*b+.03*sin(phase*2)+.036*sin(phase))*ramp(t/.22)*ramp((1.2-t)/.7)
            effect+=.12*note(t-.72,587)+.12*note(t-.93,784)
        elif i==1:
            phase+=2*pi*(410+350*ramp(t/1.18))/44100
            effect=(.68*a+.07*b+.03*sin(phase))*exp(-10*(t-.7)**2)
            for start in [.64,.86,1.08]:
                effect+=.18*note(t-start,190,38)+.18*b*exp(-90*abs(t-start))
            effect+=.11*note(t-1.01,587)+.12*note(t-1.2,880)
        elif i==2:
            phase+=2*pi*(59+68*ramp((t-.2)/1.1))/44100
            effect=.24*note(t-.06,95,19)+.27*b*exp(-48*abs(t-.08))
            effect+=(.055*sin(phase)+.048*sin(phase*2)+.023*sin(phase*3)+.34*a)*ramp(t/.3)*ramp((duration-t)/.75)
        else:
            effect=toot(t-.13,.145)+toot(t-.355,.24)
            effect+=.13*note(t-.75,587)+.11*note(t-.91,784)+.095*note(t-1.1,987)+.06*note(t-1.1,392,3)
            phase+=2*pi*(65+75*ramp(t/1.2))/44100
            effect+=(.31*a+.044*sin(phase*2)+.04*sin(phase))*exp(-6*(t-.87)**2)
        data.extend(struct.pack('<hh',*(int(30000*tanh(effect*sqrt(s))*ramp((duration-t)/.12)) for s in (1-pan,pan))))
    with wave.open('assets/sounds/'+name+'.wav','wb') as w:
        w.setparams((2,2,44100,0,'NONE','NONE'));w.writeframes(data)

