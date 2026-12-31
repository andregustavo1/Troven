"""Três conceitos do templo com a forja: `python3 plano/templo.py [pasta]` grava templo-1.png a templo-3.png e templos.gif."""
import json,math,os,random,subprocess,sys,tempfile
import numpy as np
from PIL import Image,ImageDraw
P=os.path.dirname(os.path.abspath(__file__))+'/'
OUT=(sys.argv[1] if len(sys.argv)>1 else P).rstrip('/')+'/'
W,H,G,N=340,150,130,12   # a sala inteira, o chão e os quadros da animação
CX,EX=170,286            # a forja, no centro, e o lugar de examinar a lança
H3=lambda c:tuple(int(c[i:i+2],16) for i in (1,3,5))
BAYER=np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]])/16
sin,cos,pi=math.sin,math.cos,math.pi

# ---------------------------------------------------------------- pinguim e peças
d=json.load(open(P+'pinguim.json'))['parado']; wood={'#a8744a','#c9955f','#6b4329','#4a2c1e','#f0d2a0','#cfa068'}
body={(x,y):k for x,y,k in d['f']}; w=[p for p,k in body.items() if k in wood]
for p in w: del body[p]
ys=[p[1] for p in w]; lo=[p[0]+.5 for p in w if p[1]>=max(ys)-1]; hi=[p[0]+.5 for p in w if p[1]<=min(ys)+1]
a0=(sum(lo)/len(lo),max(ys)+1); b0=(sum(hi)/len(hi),min(ys)); ANG=math.atan2(b0[1]-a0[1],b0[0]-a0[0])
sx,sy=round((a0[0]+b0[0])/2+cos(ANG)*7),round((a0[1]+b0[1])/2+sin(ANG)*7)
BAG=['.lllllll.','lllllllbk','bbbbbbbbk','bbbggbbbk','bkkggkkbk','bbbbbbbbk','.kkkkkkk.']; BP={'k':'#3a2218','b':'#8a5430','l':'#b5773f','g':'#f0c24a'}
hx,hy=round(d['hip'][0]),round(d['hip'][1])
for y,r in enumerate(BAG):
    for x,c in enumerate(r):
        if c!='.' and body.get((hx-8+x,hy-3+y),'#16151f')=='#16151f': body[(hx-8+x,hy-3+y)]=BP[c]
J=tempfile.mktemp('.json')
subprocess.run(['node','--experimental-strip-types','--no-warnings',P+'pecas.ts',J,str(ANG)],check=True)
PART=json.load(open(J)); os.remove(J)

# ---------------------------------------------------------------- tela
class Room:
    """Cores de um lado, o que brilha sozinho do outro; a luz entra no fim, em degraus."""
    def __init__(s,base):
        s.im=Image.new('RGB',(W,H),base); s.em=Image.new('L',(W,H),0); s.q=ImageDraw.Draw(s.im); s.e=ImageDraw.Draw(s.em); s.L=[]
    def both(s,f,shape,c,glow,**k):
        getattr(s.q,f)(shape,fill=c,**k); getattr(s.e,f)(shape,fill=255 if glow else 0,**k)
    def rect(s,x,y,w,h,c,glow=False):
        if w>0 and h>0: s.both('rectangle',(round(x),round(y),round(x)+round(w)-1,round(y)+round(h)-1),c,glow)
    def poly(s,p,c,glow=False): s.both('polygon',[(round(x),round(y)) for x,y in p],c,glow)
    def oval(s,x,y,rx,ry,c,glow=False): s.both('ellipse',(round(x-rx),round(y-ry),round(x+rx),round(y+ry)),c,glow)
    def line(s,p,c,w=1,glow=False): s.both('line',[(round(x),round(y)) for x,y in p],c,glow,width=w)
    def px(s,x,y,c,glow=False):
        x,y=round(x),round(y)
        if 0<=x<W and 0<=y<H: s.im.putpixel((x,y),H3(c) if isinstance(c,str) else c); s.em.putpixel((x,y),255 if glow else 0)
    def art(s,rows,x,y,pal,glow=False):
        for j,r in enumerate(rows):
            for i,c in enumerate(r):
                if c in pal: s.px(x+i,y+j,pal[c],glow)
    def cells(s,cells,x,y,glow=True):
        for i,j,c in cells: s.px(x+i,y+j,c,glow)
    def light(s,x,y,r,k,squash=1): s.L.append((x,y,r,k,squash))
    def finish(s,dark,lit,ambient,steps=7,veil=None):
        A=np.asarray(s.im).astype(float); yy,xx=np.mgrid[0:H,0:W]; l=np.full((H,W),float(ambient)) if np.isscalar(ambient) else ambient.copy()
        for x,y,r,k,q in s.L: l+=k*np.clip(1-np.hypot(xx-x,(yy-y)*q)/r,0,1)
        b=np.tile(BAYER,(H//4+1,W//4+1))[:H,:W]
        l=np.floor(np.clip(l,0,1)*steps+b*.75)/steps; l=np.clip(l,0,1)[...,None]
        R=A*(np.array(dark)*(1-l)+np.array(lit)*l); m=np.asarray(s.em)[...,None]>0
        return Image.fromarray(np.clip(np.where(m,A,R),0,255).astype('uint8'))

def bricks(R,ramp,seed,bw=18,bh=9,y0=0,y1=G,holes=.05):
    rnd=random.Random(seed); hi,lo=ramp[-1],ramp[0]
    for j,y in enumerate(range(y0,y1,bh)):
        x=-(j%2)*bw//2
        while x<W:
            w=bw+rnd.choice((-4,0,0,4)); c=ramp[1+rnd.randrange(len(ramp)-2)]
            R.rect(x,y,w,bh,lo); R.rect(x,y,w-1,bh-1,c)
            R.rect(x,y,w-1,1,ramp[min(len(ramp)-1,ramp.index(c)+1)])
            if rnd.random()<holes*2:
                k=x+rnd.randrange(3,max(4,w-6))
                for v in range(1,rnd.randrange(4,bh)): R.px(k,y+v,lo); k+=rnd.choice((0,1,1,-1))
            x+=w
def floor(R,top,mid,low,seed):
    rnd=random.Random(seed); R.rect(0,G,W,H-G,mid); R.rect(0,G,W,1,top); R.rect(0,G+6,W,1,low); x=0
    while x<W: R.rect(x,G+1,1,5,low); x+=rnd.randrange(16,30)
    x=-8
    while x<W: R.rect(x,G+7,1,H,low); x+=rnd.randrange(22,40)
def pedestal(R,x,y,c,w=16,mark=None,glow='#fff'):
    """Coluna baixa, com o sinal da peça que vai nela; `y` é o tampo."""
    hi,md,lo,dk=c
    R.rect(x-w/2,y,w,3,md); R.rect(x-w/2,y,w,1,hi); R.rect(x+w/2-2,y+1,2,2,lo)
    R.rect(x-w/2+2,y+3,w-4,G-y-6,md); R.rect(x-w/2+2,y+3,2,G-y-6,hi); R.rect(x+w/2-5,y+3,3,G-y-6,lo); R.rect(x-w/2+2,y+3,w-4,1,dk)
    R.rect(x-w/2,G-3,w,3,md); R.rect(x-w/2,G-3,w,1,hi); R.rect(x+w/2-3,G-2,3,2,lo)
    if mark: R.art(MARK[mark],x-3,y+6,{'#':glow},True)
MARK={'cabo':['.....#','....#.','...#..','..#...','.#....','#.....'],'ponta':['..#...','.###..','.###..','.###..','..#...','..#...'],'alma':['..#...','..##..','.###..','##.##.','##.##.','.###..']}
def piece(R,kind,x,y,f,key=None):
    """O que está posto no pedestal, flutuando um palmo acima dele."""
    b=round(sin(f/N*2*pi+x))
    if kind=='alma':
        c=key; t=f/N*2*pi
        R.oval(x,y-10+b,4,4,c[2],True); R.oval(x,y-9+b,2,2,c[1],True); R.px(x-1,y-10+b,c[0],True); R.px(x,y-10+b,c[0],True)
        for i in range(5): u=(f/N+i/5)%1; R.px(x+sin(t+i*2.2)*(3-2*u),y-14+b-u*9,c[2] if u>.5 else c[1],True)
        R.light(x,y-10,24,.4); return
    p=PART[key][kind][f]; m=max(q[1] for q in p); R.cells(p,x,y-4-m+b)
def penguin(R,x,spear=None,f=0):
    if spear: R.cells([q for q in PART[spear]['hand'][f] if q[1]+sy<0],x+sx,G+sy)
    R.cells([(a,b,c) for (a,b),c in body.items()],x,G)
DIG={'0':['.##.','#..#','#..#','#..#','#..#','#..#','.##.'],'1':['.#..','##..','.#..','.#..','.#..','.#..','###.'],'2':['.##.','#..#','...#','..#.','.#..','#...','####'],'3':['###.','...#','...#','.##.','...#','...#','###.'],'4':['#..#','#..#','#..#','####','...#','...#','...#'],'5':['####','#...','###.','...#','...#','#..#','.##.'],'6':['.##.','#...','#...','###.','#..#','#..#','.##.'],'7':['####','...#','..#.','..#.','.#..','.#..','.#..'],'8':['.##.','#..#','#..#','.##.','#..#','#..#','.##.'],'9':['.##.','#..#','#..#','.###','...#','...#','.##.'],',':['..','..','..','..','..','.#','#.']}
ICON={'peso':['..###..','..#.#..','.#####.','.#####.','#######','#######','#######'],'dano':['#..#..#','.#.#.#.','..###..','###.###','..###..','.#.#.#.','#..#..#'],'tempo':['#######','.#####.','..###..','...#...','..#.#..','.#.#.#.','#######']}
def number(R,x,y,v,c):
    for ch in f'{v:.2f}'.replace('.',','):
        R.art(DIG[ch],x,y,{'#':c},True); x+=len(DIG[ch][0])+1
def specs(R,x,y,key,c,ic,gap=11):
    """Densidade, dano e espera entre espetos: ícone e número, o único lugar do jogo com números."""
    k=PART[key]['density']
    for i,(n,v) in enumerate((('peso',k),('dano',k),('tempo',k/2))):
        R.art(ICON[n],x,y+i*gap,{'#':ic},True); number(R,x+11,y+i*gap,v,c)
def dust(R,n,seed,f,c,box,up=1,glow=True):
    rnd=random.Random(seed); x0,y0,x1,y1=box
    for i in range(n):
        a,b,p=rnd.uniform(x0,x1),rnd.random(),rnd.random(); u=(b+up*f/N)%1
        R.px(a+sin((p+f/N)*2*pi)*2,y1-u*(y1-y0),c[i%len(c)],glow)

# ---------------------------------------------------------------- 1. o último fogo
def flame(R,x,y,h,w,f,ramp,seed=0):
    """Labareda em camadas, que se fecha em N quadros; `y` é a base."""
    t=f/N*2*pi
    for k,c in enumerate(ramp):
        z=1-k*.23; hh,ww=h*z,w*z
        for j in range(int(hh)):
            u=j/hh; half=ww*(1-u)**.75*(.72+.5*sin(min(1,u*2.4)*pi/1.55))*(1+.16*sin(u*9-t*2+seed))
            off=sin(u*5-t+seed)*u*w*.34+sin(u*11-2*t+k)*u*1.6
            if half>=.4: R.rect(round(x+off-half),y-j,max(1,round(half*2)),1,c,True)
    for i in range(6):
        u=(f/N+i/6+.07*seed)%1; R.px(x+sin(i*2.4+u*4)*w*.8,y-h*.7-u*h*.6,ramp[1 if u<.5 else 0],True)
FIRE=['#d8401c','#ff8420','#ffc23c','#fff0a8']
def fire(f,use):
    R=Room('#8d5a4c'); bricks(R,['#7d4c44','#a56a54','#b0745a','#bb7f62','#d29c78'],3)
    # O friso: uma procissão de pinguins levando lanças ao fogo.
    R.rect(0,50,W,24,'#8a5248'); R.rect(0,50,W,1,'#603a3c'); R.rect(0,73,W,1,'#dcaa84'); 
    fig=['...#....#','..###...#','..####..#','..###...#','.#####..#','.#######.','.####...#','.####...#','.####...#','..###...#','..#.#...#','.##.##..#']
    for i in range(9):
        for side in (1,-1):
            x=CX-side*(70+i*14)-4; rows=fig if side>0 else [r[::-1] for r in fig]
            for dx,c in ((1,'#6a3e3c'),(0,'#d8a47c')): R.art(rows,x+dx,57+(i%2)+dx,{'#':c})
    # Janelas altas, com a noite do lado de fora.
    for x in (24,94,248,318):
        R.rect(x-8,10,16,32,'#5d3639'); R.oval(x,11,8,8,'#5d3639'); R.rect(x-6,12,12,29,'#38304f'); R.oval(x,12,6,6,'#38304f'); R.rect(x,6,1,35,'#5d3639'); R.rect(x-6,24,12,1,'#5d3639'); R.rect(x-9,42,18,2,'#d29c78')
        R.px(x-3,15,'#cdbfe8',True); R.px(x+3,20 if x%4 else 29,'#8f82b8',True)
    # O sol de pedra, com a boca do fogo.
    for i in range(24):
        a=i/24*2*pi; long=(66,58)[i%2]
        if i in (15,16): long=52
        R.poly([(CX+cos(a-.07)*46,72+sin(a-.07)*46),(CX+cos(a)*long,72+sin(a)*long),(CX+cos(a+.07)*46,72+sin(a+.07)*46)],'#d9a566' if i%2 else '#b87a48')
    for r,c in ((51,'#5e3536'),(50,'#e2b173'),(47,'#b87a48'),(41,'#7a4638'),(39,'#40222b')): R.oval(CX,72,r,r,c)
    for i in range(16):
        a=(i+.5)/16*2*pi; R.oval(CX+cos(a)*44,72+sin(a)*44,1.5,1.5,'#f2cd8c')
    # Colunas com fogareiros apagados: só um fogo restou.
    for x in (6,114,226,334):
        R.rect(x-7,14,14,G-14,'#a06650'); R.rect(x-7,14,3,G-14,'#d29c78'); R.rect(x+3,14,4,G-14,'#6f4240'); R.rect(x-1,18,1,G-24,'#7d4c44')
        R.rect(x-10,8,20,7,'#b87c60'); R.rect(x-10,8,20,1,'#e6b88e'); R.rect(x-10,14,20,1,'#5a3437'); R.rect(x-10,G-6,20,6,'#b0745a'); R.rect(x-10,G-6,20,1,'#e6b88e')
    for x in (59,):
        R.line([(x,0),(x,26)],'#4d2f36'); R.line([(x-7,34),(x,26),(x+7,34)],'#4d2f36'); R.poly([(x-9,34),(x+9,34),(x+5,40),(x-5,40)],'#5b3a3c'); R.rect(x-9,34,19,1,'#a87860')
        for i in range(5): u=(i/5+f/N)%1; R.px(x+sin(u*6)*2,33-u*8,'#8b6f78')
    floor(R,'#d29c78','#4a2c36','#2e1b28',4)
    # Degraus, a bacia e a chama.
    for i,(w,y) in enumerate(((112,G-4),(88,G-8))): R.rect(CX-w/2,y,w,4,'#8a5448'); R.rect(CX-w/2,y,w,1,'#f0c08c'); R.rect(CX-w/2,y+3,w,1,'#4a2c36')
    flame(R,CX,G-37,56,15,f,FIRE)
    R.poly([(CX-24,G-40),(CX+24,G-40),(CX+16,G-29),(CX-16,G-29)],'#6e3f34'); R.rect(CX-25,G-41,51,3,'#c98a3c'); R.rect(CX-25,G-41,51,1,'#ffe08c'); R.rect(CX-10,G-34,20,1,'#c98a3c')
    R.rect(CX-7,G-29,14,6,'#5a3230')
    # Bigorna, no pé do fogo.
    R.art(['..####################','#######################','.######################','....###############....','.......#########.......','.......#########.......','.....#############.....','....###############....'],CX-11,G-16,{'#':'#5c566e'})
    R.rect(CX-8,G-8,15,1,'#9a7a78'); R.rect(CX+3,G-13,4,7,'#3a3444'); R.rect(CX-9,G-16,20,1,'#fff0a8'); R.rect(CX-9,G-15,20,1,'#ffb060'); R.rect(CX-11,G-15,3,1,'#ffcf8a'); R.rect(CX-4,G-12,1,3,'#7a5a5c')
    st=('#f0c08c','#a86e56','#6f4240','#4a2c36')
    pedestal(R,CX-38,G-26,st,16,'cabo','#ffc23c'); pedestal(R,CX+38,G-26,st,16,'ponta','#ffc23c')
    piece(R,'shaft',CX-38,G-26,f,'ferro'); piece(R,'head',CX+38,G-26,f,'obsidiana')
    # A alma vai suspensa em cima da chama.
    piece(R,'alma',CX,27,f,('#ffffff','#bff4ff','#4fc0e8')); R.line([(CX-8,10),(CX-8,24),(CX-5,27)],'#c98a3c'); R.line([(CX+8,10),(CX+8,24),(CX+5,27)],'#c98a3c'); R.rect(CX-5,27,11,2,'#e2a94c')
    # A balança: a lança de um lado, os pesos do outro.
    tilt=5 if use else -3; y=G-46; B=('#ffe08c','#c98a3c','#7a4c2c')
    R.rect(EX-1,y,3,46,B[1]); R.rect(EX-1,y,1,46,B[0]); R.rect(EX-8,G-4,17,4,B[1]); R.rect(EX-8,G-4,17,1,B[0]); R.oval(EX,y-1,3,3,B[1]); R.px(EX-1,y-2,B[0])
    ly,ry=y+tilt,y-tilt; R.line([(EX-26,ly),(EX,y),(EX+27,ry)],B[1],2); R.line([(EX-26,ly-1),(EX,y-1),(EX+27,ry-1)],B[0])
    for x,yy in ((EX-26,ly),(EX+27,ry)):
        pl=yy+(24 if x<EX else 20); R.line([(x,yy),(x-8,pl)],B[2]); R.line([(x,yy),(x+8,pl)],B[2])
        R.rect(x-10,pl,21,2,B[1]); R.rect(x-10,pl,21,1,B[0]); R.rect(x-7,pl+2,15,1,B[2])
        if x>EX:
            for i,(a,b) in enumerate(((-7,6),(0,7))): R.rect(x+a,pl-b,6,b,'#5b566c'); R.rect(x+a,pl-b,6,1,'#a7a0ba'); R.rect(x+a+2,pl-b-1,2,1,'#a7a0ba')
        elif use: R.cells(PART['ferro']['flat'][f],x+2,pl-4)
    # A laje onde os números se acendem.
    for x in (EX-16,EX+16): R.rect(x,0,1,31,'#4d2f36'); [R.px(x-1+(y%4)//2*2,y,'#7a5358') for y in range(0,31,2)]
    R.rect(EX-22,31,45,44,'#4a2c36'); R.rect(EX-21,32,43,42,'#6b4142'); R.rect(EX-21,32,43,1,'#e6b88e'); R.rect(EX-21,32,1,42,'#c08a6c')
    if use: specs(R,EX-15,39,'ferro','#fff0a8','#ff9a30')
    else:
        for i in range(3): R.rect(EX-16,41+i*11,3,1,'#4a2c36'); R.rect(EX-9,41+i*11,20-i*3,1,'#4a2c36')
    if use: R.light(EX,52,50,.55)
    penguin(R,EX-68 if use else 44,None if use else 'madeira',f)
    dust(R,16,5,f,['#ff8420','#ffc23c'],(100,6,240,110))
    k=.05*sin(f/N*2*pi*2); R.light(CX,72,190,.95+k); R.light(CX,85,70,.5)
    return R.finish((.40,.30,.46),(1.16,1.0,.86),.22)

# ---------------------------------------------------------------- 2. o templo afundado
def tide(f,use):
    t=f/N*2*pi
    R=Room('#4c8c94'); bricks(R,['#2f6470','#4a8a92','#54969b','#60a2a4','#86c4bd'],8,20,10)
    # Três arcos abertos para o mar.
    for x,w,top in ((CX,40,14),(58,22,34),(CX+112,26,0)):
        if top==0: continue
        for r,c in ((5,'#2a5866'),(4,'#9ed4c8'),(1,'#3f7a84')): R.rect(x-w-r,top+w,2*(w+r)+1,G-top-w,c); R.oval(x,top+w,w+r,w+r,c)
        R.rect(x-w,top+w,2*w+1,G-top-w,'#8fdcd8',True); R.oval(x,top+w,w,w,'#8fdcd8',True)
        for i,c in enumerate(('#7ccfd0','#66bcc4','#55aab8','#4797aa')): 
            y0=top+18+i*22; R.rect(x-w,max(y0,top+w),2*w+1,G-max(y0,top+w),c,True)
        pass
    M=[(CX,40,14),(58,22,34)]
    inside=lambda x,y:any((abs(x-a)<=w and y>=b+w) or math.hypot(x-a,y-b-w)<=w for a,w,b in M)
    # Ruínas e peixes do lado de fora.
    def out(x,y,c):
        if inside(x,y) and y<G: R.px(x,y,c,True)
    for x0,w,h in ((138,6,40),(148,6,58),(186,8,50),(199,5,30),(44,5,30),(66,6,44)):
        for y in range(G-h,G):
            for x in range(x0,x0+w): out(x,y,'#3f8b9f' if (x-x0)<w-2 else '#3a7f95')
        for x in range(x0-1,x0+w+1): out(x,G-h,'#4b9aac')
    for i,(y,s,n) in enumerate(((44,1,3),(66,-1,2),(82,1,2))):
        for k in range(n):
            x=CX+s*(((f/N)*16+i*23+k*15)%96-48); yy=y+k*3+sin(t+k)
            for a,b in ((0,0),(1,0),(2,0),(3,0),(1,-1),(2,-1),(1,1),(-1,-1),(-1,1)): out(round(x+s*a),round(yy+b),'#2d6e86')
    # Feixes de luz do alto.
    for x0,w in ((132,14),(160,22),(196,10)):
        for y in range(0,G):
            for x in range(int(x0-y*.28),int(x0-y*.28+w)):
                if 0<=x<W and (x+y*2+int(f/3))%3==0 : 
                    a=R.im.getpixel((x,y)); R.im.putpixel((x,y),tuple(min(255,int(v+(255-v)*.24)) for v in a))
    # Colunas com cracas e corais.
    for x in (6,102,238,334):
        R.rect(x-7,12,14,G-12,'#5fa19f'); R.rect(x-7,12,3,G-12,'#a6dccb'); R.rect(x+3,12,4,G-12,'#356f7a'); R.rect(x-1,16,1,G-20,'#3f7f88')
        for y in (12,G-6): R.rect(x-10,y-(4 if y==12 else 0),20,6,'#6fb0aa'); R.rect(x-10,y-(4 if y==12 else 0),20,1,'#c8f0dc'); R.rect(x-10,y+(1 if y==12 else 5),20,1,'#2a5866')
        rnd=random.Random(x)
        for i in range(9): y=rnd.randrange(70,G-8); a=rnd.randrange(-7,6); R.rect(x+a,y,2,2,'#d8e6d0'); R.px(x+a+1,y+1,'#2a5866')
    def branch(x,y,h,c,lean=0,k=0):
        for j in range(h): R.rect(x+lean*j/h*5+sin(t+j*.3)*.0,y-j,2 if j<h*.7 else 1,1,c[1] if j<h*.8 else c[0])
        if h>7:
            branch(x+lean*2,y-int(h*.45),int(h*.55),c,lean-1.4); branch(x+lean*2,y-int(h*.35),int(h*.55),c,lean+1.4)
    for x,h,c in ((87,17,('#ffc4ae','#e8705f')),(14,22,('#ffb0cc','#c94f86')),(250,13,('#ffe49a','#e0a040')),(328,20,('#ffc4ae','#e8705f'))): branch(x,G,h,c)
    # Algas que descem do teto e sentem a corrente.
    for x,n in ((26,34),(33,22),(84,30),(90,18),(252,20),(258,34),(320,30),(118,16),(222,12)):
        for y in range(n):
            o=round(sin(t+y*.22+x)*y/12); R.rect(x+o,y,2,1,'#2f7d5c' if y%5 else '#5fb878'); 
            if y%6==3: R.px(x+o+(2 if y%12==3 else -1),y,'#5fb878')
    floor(R,'#bfeedd','#2c5f6e','#1c4153',9)
    # A concha gigante: a forja.
    y=G-14; fx=[]
    for i in range(-6,7):
        a=-pi/2+i*.215; r=43-abs(i)*.8; fx.append((CX+cos(a)*r,y+sin(a)*r))
    R.poly([(CX-9,y)]+[(CX+(px-CX)*1.05,y+(py-y)*1.05) for px,py in fx]+[(CX+9,y)],'#7d4a7c')
    R.poly([(CX-8,y)]+fx+[(CX+8,y)],'#e79ab4')
    for i,(px,py) in enumerate(fx):
        R.line([(CX+(i-6)*1.2,y),(px,py)],'#fff0e6' if i%2==0 else '#b9628e',2 if i%2==0 else 1); R.oval(px,py,3,3,'#f7bccb'); R.px(px-1,py-2,'#ffffff')
    for r,c in ((9,'#8ee8e0'),(7,'#d8fff6'),(4,'#ffffff')): R.oval(CX,y-23+round(sin(t)),r,r,c,True)
    R.px(CX+3,y-20+round(sin(t)),'#b8c8f8',True); R.light(CX,y-23,80,.5)
    # Metade de baixo da concha, cheia, e a laje de bater em cima dela.
    R.poly([(CX-32,y+1),(CX+32,y+1),(CX+24,G),(CX-24,G)],'#c9769c')
    for i in range(-5,6): R.line([(CX+i*5.6,y+2),(CX+i*4,G-1)],'#f3b6c6' if i%2==0 else '#8f4d80')
    R.rect(CX-34,y,69,3,'#f7d6d6'); R.rect(CX-34,y,69,1,'#ffffff')
    R.rect(CX-12,y-6,25,6,'#3d5a74'); R.rect(CX-14,y-7,29,3,'#5d7f98'); R.rect(CX-14,y-7,29,1,'#d8fff6')
    st=('#c8f0dc','#6fb0aa','#3d7d86','#25505f')
    pedestal(R,CX-53,G-24,st,15,'cabo','#d8fff6'); pedestal(R,CX+53,G-24,st,15,'ponta','#d8fff6')
    piece(R,'shaft',CX-53,G-24,f,'coral'); piece(R,'head',CX+53,G-24,f,'concha')
    # A alma vai num pedestal alto, atrás, no topo da concha.
    piece(R,'alma',CX,y-44,f,('#ffffff','#ffe9b0','#ffb24a')); R.rect(CX-5,y-47,11,3,'#fff0e6'); R.rect(CX-3,y-44,7,2,'#b9628e')
    # O tanque: a leve boia, a pesada afunda.
    x0,x1,ty=EX-27,EX+27,G-50
    R.rect(x0-4,ty-2,x1-x0+9,G-ty+2,'#3d7d86'); R.rect(x0,ty,x1-x0+1,G-ty-5,'#2f7fa0',True)
    for y in range(ty+4,G-5):
        k=(y-ty)/(G-ty); R.rect(x0,y,x1-x0+1,1,('#58c8d4','#48b4c8','#3a9cba','#3088ac','#28749c')[min(4,int(k*5.2))],True)
    for x in range(x0,x1+1):
        wy=ty+4+round(sin(x*.35+t)*.8); R.rect(x,ty,1,wy-ty,'#7cc6c4',True); R.px(x,wy,'#eafff8',True)
    for i in range(5): yy=ty+9+i*8; R.rect(x1-(6 if i%2==0 else 4),yy,7 if i%2==0 else 5,1,'#d8fff6',True)
    if use:
        k=PART['bambu']['density']; yy=ty+7+(k-.7)/.8*30+round(sin(t)*.9); R.cells(PART['bambu']['flat'][f],EX-1,yy)
    dust(R,9,3,f,['#d8fff6','#9fe8ec'],(x0+4,ty+8,x1-9,G-7))
    for x in (x0-5,x1+1): R.rect(x,ty-4,5,G-ty+4,'#6fb0aa'); R.rect(x,ty-4,1,G-ty+4,'#c8f0dc'); R.rect(x+4,ty-3,1,G-ty+3,'#2a5866')
    R.rect(x0-6,G-5,x1-x0+13,5,'#6fb0aa'); R.rect(x0-6,G-5,x1-x0+13,1,'#c8f0dc'); R.line([(x0+3,ty+8),(x0+3,ty+24)],'#c8f8f4',1,True); R.line([(x0+5,ty+8),(x0+5,ty+14)],'#c8f8f4',1,True)
    # O espelho de água na parede, onde os números aparecem.
    R.rect(EX-23,26,47,46,'#2a5866'); R.rect(EX-22,27,45,44,'#9ed4c8'); R.rect(EX-20,29,41,40,'#1f5a70',use)
    for i in range(4):
        R.line([(EX-19+i*11+round(sin(t+i)*2),34+i*8),(EX-12+i*9+round(sin(t+i)*2),34+i*8)],'#2f7488',1,use)
    if use: specs(R,EX-15,34,'bambu','#eafff8','#5fe0d8'); R.light(EX,50,48,.4)
    penguin(R,EX-62 if use else 40,None if use else 'madeira',f)
    # Um dedo de água no chão.
    im=R.im.copy()
    for y in range(G+1,G+7):
        for x in range(W):
            o=round(sin(x*.2+y*1.3+t)*1.2); a=im.getpixel((min(W-1,max(0,x+o)),max(0,G-(y-G)*2))); b=(74,158,170); R.im.putpixel((x,y),tuple(int(p*.45+q*.55) for p,q in zip(a,b)))
    for i in range(15): x=(i*23+round(sin(t+i)*2))%W; R.line([(x,G+1+(i*3)%5),(x+5+i%4,G+1+(i*3)%5)],'#d8fff6')
    dust(R,14,6,f,['#d8fff6','#a8ece4'],(100,10,240,G-6))
    R.light(CX,40,170,.7); R.light(CX,G-20,90,.2); R.light(58,80,80,.3)
    return R.finish((.42,.50,.68),(1.06,1.08,1.04),.42)

# ---------------------------------------------------------------- 3. o gigante adormecido
HEART=['#1f7f68','#3fd6a0','#8ff5cc','#f0fff8']
def giant(f,use):
    t=f/N*2*pi; beat=max(0,sin(t))**3; breath=round(sin(t)*.9)
    R=Room('#a79fb6'); yy=np.mgrid[0:H,0:W][0]
    for i,c in enumerate(('#b9b0c8','#aea5bf','#a39ab5','#988fab')): R.rect(0,i*32,W,H,c)
    rnd=random.Random(2)
    # Caverna: o vão claro do teto e as pedras penduradas.
    R.poly([(118,0),(222,0),(262,G),(78,G)],'#c9c1d6')
    for x in list(range(0,120,9))+list(range(222,W,9)):
        h=rnd.randrange(8,34); R.poly([(x-7,0),(x+8,0),(x+1,h)],'#6f6784'); R.line([(x-6,0),(x,h)],'#8d85a2')
    ROCK=('#d9d5e2','#a8a2b6','#8a839b','#655e78','#463f58'); hi,md,lo,dk,ink=ROCK
    # Ombros, braços e tronco.
    b=breath
    R.poly([(60,G),(54,96+b),(68,66+b),(104,50+b),(236,50+b),(272,66+b),(286,96+b),(280,G)],dk)
    R.poly([(62,G),(57,96+b),(70,68+b),(105,52+b),(170,48+b),(170,G)],lo); R.poly([(170,48+b),(235,52+b),(268,68+b),(280,96+b),(276,G),(170,G)],'#7c748e')
    R.line([(57,96+b),(70,68+b),(105,52+b)],hi,2); R.line([(235,52+b),(268,68+b),(281,96+b)],md)
    for p in (((92,60),(98,74),(92,86),(99,104)),((236,58),(230,76),(238,92)),((74,84),(82,94),(78,112))): R.line([(x,y+b) for x,y in p],dk)
    for x,w in ((66,20),(88,16),(108,12),(232,18),(256,18)):
        y=(74 if x<80 else 58 if x<100 else 51 if x<120 else 52 if x<240 else 62)+b
        for i in range(w): h=2+(i*7+x)%4; R.rect(x+i,y-1+abs(i-w/2)*.2,1,h,'#6f9a54' if i%3 else '#a4c86a')
    # A cabeça, caída de sono.
    hd=b
    R.poly([(126,16+hd),(138,5+hd),(202,5+hd),(214,16+hd),(218,46+hd),(208,68+hd),(190,78+hd),(150,78+hd),(132,68+hd),(122,46+hd)],ink)
    R.poly([(128,17+hd),(139,7+hd),(201,7+hd),(212,17+hd),(216,46+hd),(206,66+hd),(189,76+hd),(151,76+hd),(134,66+hd),(124,46+hd)],md)
    R.poly([(128,17+hd),(139,7+hd),(165,7+hd),(150,22+hd),(140,46+hd),(144,70+hd),(134,66+hd),(124,46+hd)],'#bdb7c9'); R.poly([(201,7+hd),(212,17+hd),(216,46+hd),(206,66+hd),(189,76+hd),(200,50+hd),(198,24+hd)],lo)
    R.line([(128,17+hd),(139,7+hd),(200,7+hd)],hi,2)
    R.poly([(134,32+hd),(162,35+hd),(164,40+hd),(134,38+hd)],lo); R.poly([(206,32+hd),(178,35+hd),(176,40+hd),(206,38+hd)],dk); R.line([(134,32+hd),(162,35+hd)],hi); R.line([(178,35+hd),(206,32+hd)],'#bdb7c9')
    for x,s in ((149,1),(191,-1)):
        R.oval(x,45+hd,9,4,dk)
        if use:
            R.oval(x,45+hd,8,3.5,'#14352f'); R.oval(x+2,45+hd,4,3,HEART[1],True); R.oval(x+2,45+hd,2,2,HEART[3],True); R.rect(x-9,41+hd,19,1,ink)
        else: R.oval(x,43+hd,9,4,md if s>0 else lo); R.line([(x-8,45+hd),(x-4,48+hd),(x+4,48+hd),(x+8,45+hd)],ink)
    R.poly([(166,38+hd),(174,38+hd),(179,58+hd),(161,58+hd)],'#b3adc0'); R.poly([(172,38+hd),(174,38+hd),(179,58+hd),(172,58+hd)],lo); R.line([(161,59+hd),(179,59+hd)],dk)
    R.line([(154,68+hd),(162,66+hd),(178,66+hd),(186,68+hd)],ink)
    for p in (((184,8),(180,16),(186,23),(182,30)),((131,50),(137,55),(134,62))): R.line([(x,y+hd) for x,y in p],dk)
    for i in range(50): x=130+i*1.4; h=[3,5,2,7,4,3,6][i%7]; R.rect(x,6+hd-(i%3==0),2,h if i<34 else 3,'#7fae5c' if i%3 else '#b4d67a')
    for i in range(20): x=150+i*2; n=round((3+(i*5)%7)*(1-abs(i-9.5)/16)); [R.rect(x+round(sin(t+j*.4)*j/9),76+hd+j,2,1,'#a4c86a' if j==n-1 or (i+j)%5==0 else '#6f9a54') for j in range(n)]
    # Um arbusto e um passarinho que moram nele.
    R.art(['..##.','.###o','####.','.##..','.#...'],190,0+hd,{'#':'#d8343c','o':'#f0c24a'},False)
    # O peito aberto, com o coração.
    for r,c in ((25,ink),(23,'#241f34')): R.oval(CX,101+b,r,r*.62,c)
    r=9+beat*2
    for k,c in enumerate(HEART): R.oval(CX,100+b,r-k*2.6,r*.9-k*2.4,c,True)
    for a in range(8):
        q=a/8*2*pi+.2; R.line([(CX+cos(q)*(r+1),100+b+sin(q)*(r*.9)),(CX+cos(q+.12)*20,101+b+sin(q+.12)*12)],HEART[1] if beat>.4 else HEART[0],1,True)
    floor(R,'#d9d5e2','#4d4660','#322c44',12)
    # As duas mãos em concha seguram a pedra de bater.
    for s in (-1,1):
        X=lambda v:CX+s*v
        R.poly([(X(76),G),(X(80),110),(X(66),100),(X(46),108),(X(30),118),(X(30),G)],ink); R.poly([(X(75),G),(X(78),111),(X(66),102),(X(47),110),(X(31),119),(X(31),G)],md if s<0 else lo)
        R.line([(X(78),111),(X(66),102),(X(47),110)],hi if s<0 else md)
        for i in range(4): y=113+i*4; R.rect(min(X(15),X(36)),y,22,4,ink); R.rect(min(X(16),X(36)),y,21,3,('#bdb7c9','#a8a2b6','#9a93aa','#8a839b')[i] if s<0 else ('#a8a2b6','#9a93aa','#8a839b','#7c748e')[i]); R.px(X(17),y,hi)
        for i in range(9): R.rect(X(58)+i*s-(s<0),103+i*.6,1,3+i%3,'#7fae5c' if i%3 else '#b4d67a')
    R.rect(CX-17,G-19,35,19,ink); R.rect(CX-18,G-21,37,5,'#5b566c'); R.rect(CX-18,G-21,37,1,HEART[2]); R.rect(CX-14,G-16,29,16,'#3a3450')
    R.art(MARK['alma'],CX-3,G-11,{'#':HEART[1] if beat>.3 else HEART[0]},True)
    st=(hi,md,lo,ink)
    pedestal(R,CX-90,G-27,st,15,'cabo',HEART[1]); pedestal(R,CX+76,G-27,st,15,'ponta',HEART[1])
    piece(R,'shaft',CX-90,G-27,f,'osso'); piece(R,'head',CX+76,G-27,f,'ametista')
    # A alma não tem pedestal: vai no peito dele e vira o coração.
    # A outra mão, de palma para cima: sente o peso e afunda.
    dip=4 if use else 0; hx0=EX+8; y=G-15+dip
    for i,(x,h) in enumerate(((-15,11),(-6,14),(3,13),(12,9))):
        R.rect(hx0+x,y-h,9,h+4,ink); R.rect(hx0+x+1,y-h-1,7,1,ink); R.rect(hx0+x+1,y-h,7,h+4,'#9a93aa'); R.rect(hx0+x+1,y-h,2,h+4,'#c4bed0'); R.rect(hx0+x+6,y-h+1,2,h+3,lo); R.rect(hx0+x+1,y-h//2,7,1,dk)
    R.poly([(hx0-20,y+9),(hx0-29,y-2),(hx0-28,y-7),(hx0-23,y-7),(hx0-15,y+3)],ink); R.poly([(hx0-19,y+7),(hx0-27,y-2),(hx0-27,y-5),(hx0-24,y-5),(hx0-15,y+4)],'#bdb7c9')
    R.poly([(hx0-21,y+3),(hx0-15,y),(hx0+17,y),(hx0+23,y+3),(hx0+17,G-1),(hx0-14,G-1)],ink); R.poly([(hx0-19,y+4),(hx0-14,y+1),(hx0+16,y+1),(hx0+21,y+4),(hx0+16,G-1),(hx0-13,G-1)],md); R.poly([(hx0+7,y+1),(hx0+16,y+1),(hx0+21,y+4),(hx0+16,G-1),(hx0+9,G-1)],lo)
    R.line([(hx0-19,y+4),(hx0-14,y+1),(hx0+16,y+1)],hi); R.line([(hx0-9,y+4),(hx0-2,y+7),(hx0+8,y+5)],dk)
    if use: 
        R.cells(PART['meteorito']['flat'][f],hx0-1,y-20+round(sin(t)))
        for i in range(12): u=(i/12+f/N)%1; R.px(hx0-20+i*3.6,y-3-u*13,HEART[1 if u<.5 else 0],True)
    # A pedra das marcas.
    sy0=34; R.poly([(hx0-24,sy0+46),(hx0-23,sy0+3),(hx0-15,sy0-3),(hx0+17,sy0-5),(hx0+24,sy0+4),(hx0+23,sy0+45),(hx0+8,sy0+49)],ink); R.poly([(hx0-22,sy0+45),(hx0-21,sy0+4),(hx0-14,sy0-1),(hx0+16,sy0-3),(hx0+22,sy0+5),(hx0+21,sy0+44),(hx0+7,sy0+47)],'#5a536e'); R.line([(hx0-21,sy0+4),(hx0-14,sy0-1),(hx0+16,sy0-3)],hi)
    for i in range(12): R.rect(hx0-19+i,sy0+2-(i>5)*2,1,3+i%3,'#7fae5c' if i%3 else '#b4d67a')
    if use: specs(R,hx0-14,sy0+7,'meteorito',HEART[3],HEART[1]); R.light(hx0,60,46,.5)
    else:
        for i in range(3): R.art(['.#.#.##.#','##..#..##','.#.##.#..'],hx0-10,sy0+12+i*11,{'#':dk})
    penguin(R,EX-50 if use else 34,None if use else 'madeira',f)
    dust(R,18,7,f,['#eef8e0','#b8f0cc'],(60,10,300,G-4))
    R.light(CX,0,190,.55); R.light(CX,101,60+beat*14,.4+beat*.25)
    return R.finish((.50,.46,.66),(1.06,1.06,1.04),.42)

# ---------------------------------------------------------------- folhas
SCENES=(fire,tide,giant)
if __name__=='__main__':
    for i,s in enumerate(SCENES,1):
        a=s(3,False).resize((W*4,H*4),0); b=s(3,True).crop((W//2,8,W,H-4)).resize((1360,1104),0)
        I=Image.new('RGB',(1360,600+16+1104),(24,18,30)); I.paste(a,(0,0)); I.paste(b,(0,616)); I.save(OUT+f'templo-{i}.png')
    # Os três vivos: primeiro vazios, depois com a lança sendo examinada.
    frames=[]
    for use in (False,True):
        for f in range(N*2):
            I=Image.new('RGB',(W*3,H*9+16),(24,18,30))
            for i,s in enumerate(SCENES): I.paste(s(f%N,use).resize((W*3,H*3),0),(0,i*(H*3+8)))
            frames.append(I)
    pal=Image.new('RGB',(W*3,(H*9+16)*2)); pal.paste(frames[3],(0,0)); pal.paste(frames[-3],(0,H*9+16)); pal=pal.quantize(256,method=0,dither=0)
    q=[x.quantize(palette=pal,dither=0) for x in frames]
    q[0].save(OUT+'templos.gif',save_all=True,append_images=q[1:],duration=130,loop=0)
