from PIL import Image, ImageDraw
import math
S=2400; im=Image.new('RGB',(S,S)); d=ImageDraw.Draw(im)
for r in range(S//2*14//10,0,-6):
    k=r/(S*0.7); d.ellipse([S/2-r,S/2-r,S/2+r,S/2+r],fill=(int(255-60*k),int(214-70*k),int(120-60*k)))
ray=Image.new('L',(S,S),0); rd=ImageDraw.Draw(ray)
for i in range(16):
    a=i/16*2*math.pi; b=a+math.pi/16
    rd.polygon([(S/2,S/2),(S/2+S*math.cos(a),S/2+S*math.sin(a)),(S/2+S*math.cos(b),S/2+S*math.sin(b))],fill=40)
im.paste((255,240,190),mask=ray); d=ImageDraw.Draw(im)
INK=(30,22,20); W=36; cx=S/2
d.ellipse([cx-760,1720,cx+760,3500],fill=(38,70,160),outline=INK,width=W)
for y in (2050,2250): d.ellipse([cx-40,y-40,cx+40,y+40],fill=(255,205,60),outline=INK,width=14)
hx0,hy0,hx1,hy1=cx-640,560,cx+640,1900
d.ellipse([hx0,hy0,hx1,hy1],fill=(236,170,100))
sh=Image.new('L',(S,S),0); sd=ImageDraw.Draw(sh); sd.ellipse([hx0,hy0,hx1,hy1],fill=255); sd.ellipse([hx0-140,hy0-60,hx1-170,hy1-110],fill=0)
im.paste((205,138,78),mask=sh); d=ImageDraw.Draw(im); d.ellipse([hx0,hy0,hx1,hy1],outline=INK,width=W)
d.ellipse([cx-460,760,cx-300,880],fill=(255,222,170))
for x in (cx-430,cx+300): d.ellipse([x,1420,x+150,1510],fill=(240,120,110))
for x in (cx-300,cx+120):
    d.ellipse([x,1050,x+190,1300],fill='white',outline=INK,width=22)
    d.ellipse([x+60,1120,x+170,1270],fill=INK); d.ellipse([x+80,1140,x+120,1185],fill='white')
d.line([(cx-320,990),(cx-120,960)],fill=INK,width=34); d.line([(cx+120,960),(cx+330,990)],fill=INK,width=34)
d.chord([cx-230,1380,cx+200,1680],start=0,end=180,fill=(120,30,40),outline=INK,width=22)
d.chord([cx-160,1500,cx+130,1680],start=20,end=160,fill=(240,110,120))
d.chord([cx-760,180,cx+760,1080],start=180,end=360,fill=(28,28,40),outline=INK,width=W)
d.line([(cx-690,600),(cx+690,600)],fill=(255,205,60),width=40)
d.ellipse([cx+250,330,cx+430,510],fill=(200,40,50),outline=INK,width=18); d.ellipse([cx+300,380,cx+380,460],fill='white')
im.resize((800,800),Image.LANCZOS).save('pfp.png')
