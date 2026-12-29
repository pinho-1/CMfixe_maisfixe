import sys,json,numpy as np
for k in sys.argv[1].split(','):
    x=np.frombuffer(open(f'/tmp/f/som_{k}.raw','rb').read(),'<i2')/32768; J=json.load(open(f'/tmp/f/som_{k}.json')); m=J['m']; R=24000
    def seg(a,b):
        y=x[int(a*R):int(b*R)]; r=np.sqrt((y**2).mean()); S=np.abs(np.fft.rfft(y*np.hanning(len(y))))**2; f=np.fft.rfftfreq(len(y),1/R); A=S*(f>25); i=A.argmax(); return r,f[i],(S*f).sum()/S.sum()
    L=J['log']; g=[q[1] for q in L]; i=min(range(len(L)),key=lambda i:abs(L[i][0]-5.5)); rpm=m['i']+(m['r']-m['i'])*L[i][2]; fe=rpm/(60 if m.get('s') else 120)*m['c']
    a,bb,c=seg(.3,.95),seg(5.2,5.8),seg(6.5,7.5); fi=m['i']/(60 if m.get('s') else 120)*m['c']
    print(f"{k:9s} {m['cv']:4d}cv pico {J['mx']:.2f} | ralenti {20*np.log10(a[0]+1e-9):5.1f}dB dom {a[1]:4.0f}Hz (expl. {fi:3.0f}) centro {a[2]:4.0f} | fundo {20*np.log10(bb[0]+1e-9):5.1f}dB dom {bb[1]:4.0f}Hz (expl. {fe:3.0f}) centro {bb[2]:4.0f} | largar {20*np.log10(c[0]+1e-9):5.1f}dB | mudanças {''.join(map(str,g))}")
