import json, math, sys
from PIL import Image, ImageDraw, ImageFont
S=__file__.rsplit('/',1)[0]+'/'  # conceitos das lanças: python3 plano/lancas.py
SKY=(173,177,188); SH=(150,154,167); GR=(31,22,38); ED=(58,48,68)
H=lambda c:tuple(int(c[i:i+2],16) for i in (1,3,5))
# cabo: (linha de cima, linha de baixo, enfeites (linha, coluna, texto)); ponta: 6 linhas de 9. Eixo entre as linhas 2 e 3.
# o=escuro a=sombra b=meio c=claro w=brilho x,y=detalhe
M=[
('0,70','Bambu','#33502b #55793a #7fa34a #a9c766 #dceba0 #4d8a3a #8cc152',
 'bccccwo','abbbbco',[(1,7,'x'),(0,8,'yx'),(4,15,'x'),(5,14,'yx')],
 ['.........','.........','ccwww....','abbbcww..','......bcw','.........']),
('0,75','Pena de fênix','#7a1f1c #b8321f #ea6a22 #f8a72c #ffe489 #f04a26 #ffcf4a',
 'cccw','bbbc',[(1,1,'a.b.a.b'),(0,0,'a.a.a'),(4,0,'aabab.a'),(5,0,'a.a'),(1,20,'x.y'),(4,21,'x.y')],
 ['..x.b....','.xbbcb...','xbccwccb.','abbccwwcy','.abbcb...','..x.a....']),
('0,80','Espinha de peixe','#6d6a78 #9b97a0 #cfcabb #ece7d6 #ffffff #b9b3a6 #8b8791',
 'cwcb','babo',[(1,4,'c...c...c...c...c...c'),(0,3,'x...x...x...x...x...x'),(4,4,'x...x...x...x...x...x'),(5,3,'y...y...y...y...y...y')],
 ['...c.....','.x..c....','cccccww..','bbbbbcccw','.y..x....','...y.....']),
('0,85','Cristal de gelo','#3f74a6 #5fa0cc #93cfe8 #c6eef8 #ffffff #4b8abb #e4fbff',
 'ccwcccbw','abbbaabb',[(1,6,'c'),(1,15,'cw'),(4,10,'a'),(4,20,'ab')],
 ['..c......','.cwc.....','cbwwcc...','abbcwwccw','.abbbc...','...a.....']),
('0,90','Osso','#75654f #a8957a #d8c9a8 #f0e6cc #fffdf2 #8d7b62 #c1b08e',
 'cccccccccccwcccccccccccccc','abbbbbbbbbbbbbbbbbbbbbbbba',[(1,0,'cc'),(4,0,'aa'),(1,12,'cc'),(4,12,'aa'),(1,23,'ccc'),(4,23,'aaa')],
 ['.........','cc.......','ccccww...','abbbccccw','.ab......','.........']),
('0,95','Chifre','#38261c #5e4029 #8f6840 #c09a66 #e8d2a2 #4a3222 #f6ead0',
 'bcbbo','aabao',[(1,2,'b....b....b....b....b')],
 ['......cw.','....ccw..','bbbccy...','aabbc....','.aa......','.........']),
('1,00','Madeira','#4a2c1e #6b4329 #a8744a #c9955f #f0d2a0 #cfa068 #f0d2a0',
 'bbbbbbbcbbbbbbbbbcbbbbbbbb','aaaaaaaaaaoaaaaaaaaaoaaaaa',[(1,6,'b')],
 ['.........','.........','bwwwwww..','axxxxxxx.','.........','.........']),
('1,05','Ametista','#3a1f5c #5f3591 #8d57c4 #bd8de6 #f0d8ff #4c2876 #d9b3f5',
 'bbcwbb','aabbao',[(1,3,'c'),(1,14,'cw'),(4,8,'a'),(4,18,'ab')],
 ['.cw......','.bcw.c...','bbccwcc..','aabbbccww','.oabab...','..o......']),
('1,10','Coral','#7c2338 #b03a48 #e2605a #f5907c #ffd0bc #94293e #ffb49e',
 'bcbbcb','abaaba',[(1,3,'b'),(0,2,'c'),(1,10,'b.b'),(0,11,'c'),(4,7,'a'),(5,6,'b'),(4,17,'a'),(5,18,'b'),(1,20,'b'),(0,21,'c')],
 ['..c..c...','...b.b...','bcccccw..','abbbbbccw','..a..a...','.b..b....']),
('1,15','Concha','#7a5a72 #a87f97 #dcb0ba #f3d6d2 #ffffff #8a6a9a #a8d8d0',
 'cywcc','bbabx',[(1,12,'cc'),(4,12,'aa')],
 ['.cc......','ccbcc....','cwbcwbc..','bcabcbcbw','aabaab...','.aa......']),
('1,20','Pedra','#3e3c44 #5e5b63 #85818a #aaa6ab #d2cfcf #7a4f30 #b5834f',
 'cbbcbbbcb','abaabaoab',[(1,22,'xyx'),(2,22,'yxy'),(3,22,'xyx'),(4,22,'xxx')],
 ['..bc.....','.bccc....','bbcccwc..','aabbbbccw','.aabab...','..oa.....']),
('1,25','Pyro ore','#241a1c #43292a #6b3a30 #ff7a1c #ffe27a #d43c14 #ffb02e',
 'bbcwcbbx','aaaxaoac',[(1,3,'b'),(4,12,'a'),(1,18,'bb')],
 ['...a.....','.abxb....','bbxccx...','aacwwcxcw','.oaxb....','...o.....']),
('1,30','Obsidiana','#0f0c18 #1f1a2e #37304e #6a5f8c #d5ccf2 #2a2340 #9a8cc4',
 'bbbcwbbb','aoaaaaoa',[(4,6,'o'),(1,16,'b')],
 ['.b.......','.bcb.c...','bbccwcb..','aabbbccyw','.oa.oa...','.........']),
('1,35','Diamante','#4e7f9c #86b8cc #bfe6ee #e6fbff #ffffff #6a9db8 #ffd9f0',
 'dwdcdb'.replace('d','c'),'abbabx',[(1,11,'cwc'),(4,11,'aba')],
 ['...cw....','..cwwc...','ccwwycc..','aabbcbbcw','..abba...','...xa....']),
('1,40','Ferro','#2c313c #4b5361 #747e8d #a3adb9 #e8eef2 #3a404d #c9d2da',
 'cccccccccwcccccccccwcccccc','aaaaaaaaaaaaaaaaaaaaaaaaaa',[(1,0,'bb'),(4,0,'oo'),(1,23,'bcb'),(4,23,'oao')],
 ['.........','.ccccc...','cwwwwwwc.','aaaaaaabw','.oaaaa...','.........']),
('1,45','Ouro','#6e4312 #a8701c #dca32c #f7cf4e #fff3b0 #b22c3a #ffdf7a',
 'ccwccccb','abbbbaab',[(1,8,'cc'),(4,8,'aa'),(1,22,'cbc'),(2,23,'x'),(4,22,'aoa')],
 ['c........','bcc.c....','bccwwcc..','abbxbbccw','aab.a....','a........']),
('1,50','Meteorito','#17151f #2f2b3a #4e485c #7d768c #c8ffe4 #3fd6a0 #8ff5cc',
 'bcbbxbbb','aoaabaoa',[(1,1,'bb'),(4,5,'aa'),(1,11,'bb'),(4,15,'aa'),(1,20,'bbb'),(4,21,'aa')],
 ['.bbc.....','bcbbbc...','bbxybbcc.','aabxyxbbc','oaoaab...','.oa......']),
]
def rows(shaft,tip):
    _,_,_,t,b,deco,_=shaft
    g=[['.']*35 for _ in range(6)]
    ps=dict(zip('oabcwxy',shaft[2].split())); pt=dict(zip('oabcwxy',tip[2].split()))
    for i in range(26): g[2][i]=ps[t[i%len(t)]]; g[3][i]=ps[b[i%len(b)]]
    for r,c,s in deco:
        for i,ch in enumerate(s):
            if ch!='.' and c+i<26: g[r][c+i]=ps[ch]
    for r,s in enumerate(tip[6]):
        assert len(s)==9,(tip[1],r,s)
        for i,ch in enumerate(s):
            if ch!='.': g[r][26+i]=pt[ch]
    return g
def spear(g,ang):
    dx,dy=math.cos(ang),math.sin(ang); out={}; up=1 if dx>-1e-6 else -1
    for y in range(-22,23):
        for x in range(-22,23):
            px,py=x+.5,y+.5; al=px*dx+py*dy; sd=(py*dx-px*dy)*up
            r,c=math.floor(sd+3),math.floor(al+17)
            if 0<=r<6 and 0<=c<35 and g[r][c]!='.': out[(x,y)]=g[r][c]
    return out
if __name__=='__main__':
    ft=ImageFont.truetype('/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf',26); fb=ImageFont.truetype('/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf',30)
    Z=12; cw,ch=39,10; cols=3; R=6; pad=10; cell=(cw*Z+pad, ch*Z+44)
    W=Image.new('RGB',(cols*cell[0]+pad,R*cell[1]+pad),(24,18,30)); D=ImageDraw.Draw(W)
    for i,m in enumerate(M):
        X=pad+(i%cols)*cell[0]; Y=(i//cols)*cell[1]
        D.text((X+4,Y+6),m[0]+'  '+m[1],font=ft,fill=(246,244,239))
        I=Image.new('RGB',(cw,ch),SKY); s=rows(m,m)
        for off,col in ((1,SH),(0,None)):
            for r in range(6):
                for c in range(35):
                    if s[r][c]!='.': I.putpixel((2+c+off,2+r+off),col or H(s[r][c]))
        W.paste(I.resize((cw*Z,ch*Z),0),(X,Y+40))
    W.save(S+'lancas.png')
    # na mão, com misturas
    d=json.load(open(S+'pinguim.json'))['parado']; wood={'#a8744a','#c9955f','#6b4329','#4a2c1e','#f0d2a0','#cfa068'}
    body={(x,y):k for x,y,k in d['f']}; w=[p for p,k in body.items() if k in wood]
    for p in w: del body[p]
    ys=[p[1] for p in w]; lo=[p[0] for p in w if p[1]>=max(ys)-1]; hi=[p[0] for p in w if p[1]<=min(ys)+1]
    a=(sum(lo)/len(lo),max(ys)+.5); b=(sum(hi)/len(hi),min(ys)); ang=math.atan2(b[1]-a[1],b[0]-a[0])
    cx,cy=round((a[0]+b[0])/2+.5),round((a[1]+b[1])/2+.5)
    BAG=(['.lllllll.','lllllllbk','bbbbbbbbk','bbbggbbbk','bkkggkkbk','bbbbbbbbk','.kkkkkkk.']); BP={'k':'#3a2218','b':'#8a5430','l':'#b5773f','g':'#f0c24a'}
    hx,hy=round(d['hip'][0]),round(d['hip'][1])
    n={m[1]:m for m in M}
    mix=[('Bambu','Pena de fênix'),('Osso','Obsidiana'),('Madeira','Cristal de gelo'),('Ferro','Pyro ore'),('Obsidiana','Ouro'),('Meteorito','Diamante')]
    Z=7; w0,h0=35,46; W=Image.new('RGB',(6*(w0*Z+8)+8,h0*Z+76),(24,18,30)); D=ImageDraw.Draw(W); fs=ImageFont.truetype('/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf',22)
    for i,(s,t) in enumerate(mix):
        I=Image.new('RGB',(w0,h0),SKY); q=ImageDraw.Draw(I); g=h0-5; q.rectangle((0,g,w0,h0),fill=GR); q.line((0,g+2,w0,g+2),fill=ED)
        al={(x+cx,y+cy):k for (x,y),k in spear(rows(n[s],n[t]),ang).items() if y+cy<0}
        al.update(body)
        for y,r in enumerate(BAG):
            for x,c in enumerate(r):
                if c!='.' and body.get((hx-8+x,hy-3+y),'#16151f')=='#16151f': al[(hx-8+x,hy-3+y)]=BP[c]
        for off in (2,0):
            for (x,y),k in al.items():
                p=(16+x+off,g+y+off)
                if 0<=p[0]<w0 and 0<=p[1]<(g if off else h0): I.putpixel(p,SH if off else H(k))
        X=8+i*(w0*Z+8); W.paste(I.resize((w0*Z,h0*Z),0),(X,72)); D.text((X+2,8),s,font=fs,fill=(246,244,239)); D.text((X+2,38),'+ '+t,font=fs,fill=(200,196,210))
    W.save(S+'misturas.png')
