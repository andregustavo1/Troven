"""Folhas das lanças do plano: `python3 plano/folha.py [pasta]` grava fichas.png, misturas.png e vivas.gif."""
import json,math,os,subprocess,sys,tempfile
from PIL import Image,ImageDraw,ImageFont
P=os.path.dirname(os.path.abspath(__file__))+'/'
S=(sys.argv[1].rstrip('/') if len(sys.argv)>1 else P.rstrip('/'))+'/'
J=tempfile.mktemp('.json')
SKY=(173,177,188); SH=(150,154,167); GR=(31,22,38); ED=(58,48,68); BG=(24,18,30)
H=lambda c:tuple(int(c[i:i+2],16) for i in (1,3,5))
R='/usr/share/fonts/truetype/liberation/LiberationSans-'; F=lambda n,b=True:ImageFont.truetype(R+('Bold' if b else 'Regular')+'.ttf',n)
d=json.load(open(P+'pinguim.json'))['parado']; wood={'#a8744a','#c9955f','#6b4329','#4a2c1e','#f0d2a0','#cfa068'}
body={(x,y):k for x,y,k in d['f']}; w=[p for p,k in body.items() if k in wood]
for p in w: del body[p]
ys=[p[1] for p in w]; lo=[p[0]+.5 for p in w if p[1]>=max(ys)-1]; hi=[p[0]+.5 for p in w if p[1]<=min(ys)+1]
a=(sum(lo)/len(lo),max(ys)+1); b=(sum(hi)/len(hi),min(ys)); ang=math.atan2(b[1]-a[1],b[0]-a[0]); TAIL=7 # o cabo cresce para trás: apoiada no chão, a lança sobe
cx,cy=round((a[0]+b[0])/2+math.cos(ang)*TAIL),round((a[1]+b[1])/2+math.sin(ang)*TAIL)
BAG=(['.lllllll.','lllllllbk','bbbbbbbbk','bbbggbbbk','bkkggkkbk','bbbbbbbbk','.kkkkkkk.']); BP={'k':'#3a2218','b':'#8a5430','l':'#b5773f','g':'#f0c24a'}
hx,hy=round(d['hip'][0]),round(d['hip'][1])
subprocess.run(['node','--experimental-strip-types','--no-warnings',P+'cenas.ts',J,str(ang)],check=True)
D=json.load(open(J))
def scene(px,w0=44,h0=54,ox=17):
    I=Image.new('RGB',(w0,h0),SKY); q=ImageDraw.Draw(I); g=h0-5; q.rectangle((0,g,w0,h0),fill=GR); q.line((0,g+2,w0,g+2),fill=ED)
    al={(x+cx,y+cy):k for x,y,k in px if y+cy<0}; al.update(body)
    for y,r in enumerate(BAG):
        for x,c in enumerate(r):
            if c!='.' and body.get((hx-8+x,hy-3+y),'#16151f')=='#16151f': al[(hx-8+x,hy-3+y)]=BP[c]
    for off in (2,0):
        for (x,y),k in al.items():
            p=(ox+x+off,g+y+off)
            if 0<=p[0]<w0 and 0<=p[1]<(g if off else h0): I.putpixel(p,SH if off else H(k))
    return I
def num(v): return f'{v:.2f}'.replace('.',',')
# fichas
Z=11; cw,ch=52,19; W=Image.new('RGB',(2*(cw*Z+14)+14,9*(ch*Z+92)+10),BG); q=ImageDraw.Draw(W)
for i,c in enumerate(D['cards']):
    X=14+(i%2)*(cw*Z+14); Y=10+(i//2)*(ch*Z+92)
    q.text((X,Y),c['n'],font=F(28),fill=(246,244,239)); q.text((X+cw*Z,Y),num(c['d']),font=F(28),fill=(240,194,74),anchor='ra')
    I=Image.new('RGB',(cw,ch),SKY)
    for off in (1,0):
        for x,y,k in c['p']:
            p=(28+x+off,9+y+off)
            if 0<=p[0]<cw and 0<=p[1]<ch: I.putpixel(p,SH if off else H(k))
    W.paste(I.resize((cw*Z,ch*Z),0),(X,Y+36)); q.text((X,Y+42+ch*Z),c['s'],font=F(19,False),fill=(200,196,210))
W.save(S+'fichas.png')
# misturas
Z=8; w0,h0=44,54; W=Image.new('RGB',(4*(w0*Z+8)+8,3*(h0*Z+74)+4),BG); q=ImageDraw.Draw(W)
for i,c in enumerate(D['mix']):
    X=8+(i%4)*(w0*Z+8); Y=(i//4)*(h0*Z+74)
    q.text((X+2,Y+8),'cabo de '+c['a'].lower(),font=F(23),fill=(246,244,239)); q.text((X+2,Y+38),'ponta de '+c['b'].lower(),font=F(23),fill=(240,194,74)); W.paste(scene(c['p']).resize((w0*Z,h0*Z),0),(X,Y+70))
W.save(S+'misturas.png')
# vivas
Z=6; cols=3; frames=[]
N=len(D['hand'][0]['f'])
for f in range(N):
    W=Image.new('RGB',(cols*(w0*Z+6)+6,6*(h0*Z+34)+4),BG); q=ImageDraw.Draw(W)
    for i,c in enumerate(D['hand']):
        X=6+(i%cols)*(w0*Z+6); Y=(i//cols)*(h0*Z+34)
        q.text((X+2,Y+7),c['n'],font=F(20),fill=(246,244,239)); W.paste(scene(c['f'][f]).resize((w0*Z,h0*Z),0),(X,Y+32))
    frames.append(W)
strip=Image.new('RGB',(frames[0].width,frames[0].height*3)); [strip.paste(fr,(0,k*fr.height)) for k,fr in enumerate(frames[::12][:3])]
pal=strip.quantize(256,method=0,dither=0)
q=[fr.quantize(palette=pal,dither=0) for fr in frames]
q[0].save(S+'vivas.gif',save_all=True,append_images=q[1:],duration=80,loop=0,optimize=False)
os.remove(J)
