import json,os,shutil
s=open('r4/build4.py').read(); s=s[:s.index("B={}\ndef add")]
s=s.replace("OUT='r4/project/'","OUT='r5/project/'").replace("open(f'r4/t-","open(f'r5/t-")
def one(a,b):
  global s
  assert s.count(a)==1,(s.count(a),a); s=s.replace(a,b)
one("LOGIC=L3.rstrip()[:-1].rstrip()+open('r4/extra.js').read()","""X=open('r4/extra.js').read(); assert X.count('return { ...v, ...out };')==1
X=X.replace('return { ...v, ...out };','return { ...v, ...out, ...this.more(v, now) };').rstrip()[:-1].rstrip()+'\\n'+open('r5/more.js').read()
LOGIC=L3.rstrip()[:-1].rstrip()+X""")
one("if mode=='lamp':","if mode in('lamp','both'):")
one("  if mode=='cards':\n    b+=at(f'left:{cx-140}","  b+=extra5(mode,F,P)\n  if mode=='evening': b=sky()+b\n  if mode=='cards':\n    b+=at(f'left:{cx-140}")
one("{'rail':'tm','cards':'b','lamp':'tmb'}[mode]","{'rail':'tm','cards':'b'}.get(mode,'tmb')")
one("C=dict(N=4,","C=dict(PAIRS=PAIRS,N=4,")
one('.replace("@keyframes rise","@keyframes show','.replace("@keyframes rise","@keyframes ripple{from{transform:scale(.06);opacity:0}12%{opacity:.9}to{transform:scale(1);opacity:0}}\\n@keyframes show')
PAIRS=[[0,1],[1,2],[2,3],[3,0],[0,2],[1,3]]
def clip(F,inner):
  x,y,w,h=F; return at(f'left:{x}px;top:{y}px;width:{w}px;height:{h}px;border-radius:6px;overflow:hidden;z-index:1;pointer-events:none',at(f'left:{-x}px;top:{-y}px;width:0;height:0',inner),' aria-hidden="true"')
def threads(P):
  (ax,ay),(bx,by),(cx_,cy_),(dx,dy)=P
  # Each lies on the felt like a real thread: a loose curve, never a straight line
  D=[f'M{ax} {ay}C{ax+120} {ay-60} {ax+90} {ay-170} {ax+220} {ay-165}S{bx-130} {by+30} {bx} {by}',f'M{bx} {by}C{bx+130} {by+30} {cx_-230} {cy_-195} {cx_-180} {cy_-130}S{cx_-110} {cy_-20} {cx_} {cy_}',
     f'M{cx_} {cy_}C{cx_-120} {cy_+60} {cx_-90} {cy_+190} {cx_-200} {cy_+195}S{dx+130} {dy-12} {dx+50} {dy}',f'M{dx-50} {dy}C{dx-130} {dy-12} {ax+230} {ay+215} {ax+190} {ay+140}S{ax+120} {ay+50} {ax} {ay}',
     f'M{ax} {ay}C{ax+170} {ay+36} {ax+250} {ay-50} {ax+400} {ay+6}S{cx_-170} {cy_+50} {cx_} {cy_}',f'M{bx} {by}C{bx+40} {by+110} {bx+250} {by+110} {bx+235} {by+260}S{dx+190} {dy-20} {dx+50} {dy}']
  p=lambda i,d,st,ex:f'<path d="{d}" pathLength="100" fill="none" stroke-linecap="butt" stroke-dasharray="{{{{th{i}}}}}" {ex} style="opacity:{{{{thOp{i}}}}};transition:{{{{thTr}}}};{st}"></path>'
  return at('left:0;top:0;z-index:2;pointer-events:none','<svg aria-hidden="true" width="1440" height="900" viewBox="0 0 1440 900" style="display:block">'+''.join(p(i,d,'transform:translate(0,4px)','stroke="rgba(0,0,0,.35)" stroke-width="4"')+p(i,d,'',f'stroke="{{{{thInk{i}}}}}" stroke-width="3"') for i,d in enumerate(D))+'</svg>')
def panes(tf,op,c):
  return at(f'left:330px;top:112px;width:330px;height:470px;transform-origin:50% 0;transform:{{{{{tf}}}}};opacity:{{{{{op}}}}};transition:{{{{skyTr}}}}',''.join(at(f'left:{i*116}px;top:{26+j*216}px;width:100px;height:200px;background:{c}','') for i in range(3) for j in range(2)))
def tint3(a,bb,c): return ''.join(at(f'left:0;top:0;width:1440px;height:900px;opacity:{{{{{k}}}}};transition:{{{{skyTr}}}};background:{v}','') for k,v in zip(('day','dusk','night'),(a,bb,c)))
def sky(): return at('inset:0;pointer-events:none',tint3('linear-gradient(200deg,rgba(232,178,92,.26),rgba(232,178,92,0) 70%)','linear-gradient(200deg,rgba(214,104,72,.3),rgba(120,50,70,.12) 75%)','linear-gradient(200deg,rgba(8,16,40,.72),rgba(6,12,30,.6))'),' aria-hidden="true"')
def extra5(mode,F,P):
  x,y,w,h=F; cx,cy=x+w//2,y+h//2
  if mode in('thread','both'): return threads(P)
  if mode=='glow':
    R=330; o=''
    for i,(a,c) in enumerate(P):
      l=lambda k,col:at(f'inset:0;opacity:{{{{{k}{i}}}}};transition:{{{{glowTr}}}};background:radial-gradient(closest-side,rgba({col},.62),rgba({col},.3) 42%,rgba({col},0))','')
      o+=at(f'left:{a-R}px;top:{c-R}px;width:{2*R}px;height:{2*R}px;transform:{{{{glowTf{i}}}}};transition:{{{{glowTr}}}}',l('glowN','206,234,190')+l('glowA','224,186,104')+l('glowB','112,170,226'))
    return clip(F,at(f'left:{x}px;top:{y}px;width:{w}px;height:{h}px;background:rgba(6,21,15,.5)','')+o)
  if mode=='evening':
    lamp=at(f'left:{cx-430}px;top:{cy-330}px;width:860px;height:660px;opacity:{{{{night}}}};transition:{{{{skyTr}}}};background:radial-gradient(closest-side,rgba(240,196,116,.3),rgba(240,196,116,.1) 55%,rgba(240,196,116,0))','')
    return clip(F,tint3('rgba(236,190,104,.10)','rgba(200,92,66,.16)','rgba(6,14,40,.58)')+panes('sunTf','sunOp','rgba(255,206,122,.30)')+panes('moonTf','night','rgba(150,186,236,.10)')+lamp)
  if mode=='ripple':
    return clip(F,'<sc-for list="{{rings}}" as="o" hint-placeholder-count="4"><div style="position:absolute;box-sizing:border-box;left:{{o.x}};top:{{o.y}};width:{{o.d}};height:{{o.d}};border-radius:50%;border:{{o.w}} solid {{o.ink}};box-shadow:0 0 34px {{o.ink}},inset 0 0 34px {{o.ink}};opacity:0;animation:{{o.an}}"></div></sc-for>')
  return ''
exec(s)
def strip():
  o=''
  for i,(n,e) in enumerate([('First trick',0),('Trick 4',.33),('Trick 7',.67),('Last trick',1)]):
    day,dusk,night,sun=max(0,1-e*2),1-abs(e-.5)*2,max(0,e*2-1),max(0,min(1,1.5-e*2)); L=lambda op,c:at(f'inset:0;opacity:{op:.2f};background:{c}','')
    pn=lambda tf,op,c:at(f'left:4px;top:0;width:132px;height:188px;transform-origin:50% 0;transform:{tf};opacity:{op:.2f}',''.join(at(f'left:{a*46}px;top:{10+j*86}px;width:40px;height:80px;background:{c}','') for a in range(3) for j in range(2)))
    cards=''.join(at(f'left:{160+a-14}px;top:{94+c-20}px;width:28px;height:41px;border-radius:3px;background:#fbf7ee;box-shadow:0 2px 5px rgba(0,0,0,.3)','') for a,c in((-50,0),(0,-29),(50,0),(0,29)))
    t=at('inset:0;border-radius:5px;overflow:hidden;background:#1a4a39',L(day,'rgba(236,190,104,.10)')+L(dusk,'rgba(200,92,66,.16)')+L(night,'rgba(6,14,40,.58)')+pn(f'translate({16+e*224:.0f}px,0) skewX({-18-e*34:.0f}deg)',sun,'rgba(255,206,122,.30)')+pn(f'translate({248-e*192:.0f}px,0) skewX(24deg)',night,'rgba(150,186,236,.10)')+at(f'left:-12px;top:-38px;width:344px;height:264px;opacity:{night:.2f};background:radial-gradient(closest-side,rgba(240,196,116,.3),rgba(240,196,116,.1) 55%,rgba(240,196,116,0))','')+cards)
    o+=at(f'left:{44+i*344}px;top:36px;width:320px;height:188px;border-radius:5px;box-shadow:0 0 0 1px rgba(217,191,133,.3)',t)+at(f'left:{44+i*344}px;top:238px;width:320px;text-align:center;font-size:16px;line-height:22px;font-weight:600',n)
  return page('More-evening-strip','The evening, trick by trick',1440,300,f'<main style="position:relative;width:1440px;height:300px;overflow:hidden;{ROOT}">\n<h1 style="position:absolute;width:1px;height:1px;margin:0;overflow:hidden;clip-path:inset(50%)">The evening, trick by trick</h1>\n{o}\n</main>','class Component extends DCLogic { renderVals() { return {}; } }\n')
B={}
def add(fn,x,y,e): B[fn+'.dc.html']=dict(x=x,y=y,page='r5',**e)
SD=json.load(open('r4/seeds.json'))['play']
for fn,x,y,t,m in [('More-thread',0,0,'E. A thread ties the teammates','thread'),('More-both',1520,0,'F. The lamp and the thread together','both'),('More-glow',0,1020,'G. Points are light','glow'),('More-ripple',1520,1020,'H. Big cards shake the table','ripple'),('More-evening',0,2040,'I. The evening passes','evening')]: add(fn,x,y,board4(fn,t,m,'play',SD))
add('More-evening-strip',0,3060,strip())
cv=json.load(open('r4/project/canvas.json')); cv['pages'].insert(0,dict(id='r5',name='Round 5, more like the lamp')); cv['boards']={**B,**cv['boards']}; cv['order']=list(B)+cv['order']
json.dump(cv,open('r5/project/canvas.json','w')); print(len(B),len(cv['boards']))
