import struct, wave,math
with wave.open('assets/sounds/home.wav','wb') as w:
 w.setparams((2,2,44100,0,'NONE','NONE'))
 for i in range(52920):
  t=i/44100
  def note(s,f):
   return 0 if s<0 else math.sin(s*math.pi*2*f)*min(1,s*100)*math.exp(-5*s)
  y=int(3200*(note(t,392)+note(t-.13,587.33)+note(t-.29,784)+1.8*note(t-.295,103)*math.exp(-max(0,t-.295)*28))*min(1,(1.2-t)*10))
  w.writeframesraw(struct.pack('<hh',y,y))
