import json
s=open('r4/build4.py').read(); s=s[:s.index("B={}\ndef add")].replace("OUT='r4/project/'","OUT='r6/project/'")
a="LOGIC=L3.rstrip()[:-1].rstrip()+open('r4/extra.js').read()"; assert s.count(a)==1
s=s.replace(a,"""X=open('r4/extra.js').read().replace('return { ...v, ...out };','return { ...v, ...out, ...this.quiet(v) };').rstrip()[:-1].rstrip()+'\\n'+open('r6/table.js').read()
LOGIC=L3.rstrip()[:-1].rstrip()+X""")
s=s.replace("open('r3/build3.py').read()","open('r3/build3.py').read().replace('cardface(W,H,30,8,9,15,35,8,10)','cardface(W,H,35,9,10,18,42,10,12)').replace('cardface(W,H,27,7,8,14,21,6,8)','cardface(W,H,27,7,8,14,17,6,8)').replace(\"big,f,h,w=(68,14,42,400)\",\"big,f,h,w=(104,15,46,420)\")")
exec(s)
def plate6(p,x,y,d):
  w,h,f,g,pd=(184,60,19,14,14) if d else (112,40,14,12,9)
  return at(f'left:{x}px;top:{y}px;transform:translate(-50%,-50%);z-index:15',box(f'box-sizing:border-box;min-width:{w}px;height:{h}px;padding:0 {pd}px;display:flex;flex-direction:column;justify-content:center;background:{{{{{p}.bg}}}};border:1px solid {{{{{p}.line}}}};border-radius:3px;transition:background 300ms ease,border-color 300ms ease;white-space:nowrap',
   box(f'display:flex;align-items:center;gap:7px;font-size:{f}px;line-height:{f+5}px;font-weight:600;color:{{{{{p}.ink}}}};transition:color 300ms ease',f'<span>{{{{{p}.name}}}}</span>'+If(p+'.crown',svg(CROWN,f-3,'{{%s.crownInk}}'%p)))
   +box(f'display:flex;align-items:center;gap:8px;font-size:{g}px;line-height:{g+4}px;font-weight:500',f'<sc-if value="{{{{{p}.team}}}}" hint-placeholder-val="{{{{false}}}}"><span style="color:{{{{{p}.teamInk}}}}">{{{{{p}.team}}}}</span></sc-if><span style="color:{{{{{p}.subInk}}}};font-variant-numeric:tabular-nums">{{{{{p}.sub}}}}</span>'+If(p+'.mate',f'<span role="img" aria-label="Your teammate" title="Teammate">{svg(STAR,g-1,"#9fd6a8",True)}</span>'))))
def contract6(x,y,d):
  f,h,l=(17,34,100) if d else (13,22,74); num='font-weight:600;font-variant-numeric:tabular-nums'
  r=lambda a,b:box(f'display:flex;align-items:center;height:{h}px;font-size:{f}px',f'<span style="width:{l}px;color:{T["soft"]}">{a}</span>{b}')
  return at(f'left:{x}px;top:{y}px',If('set',r('Trump',f'<span role="img" aria-label="{{{{trumpName}}}}">{pip("trumpPip","trumpInk",f+4)}</span>')+r('Teammate',f'<span role="img" aria-label="{{{{mateLabel}}}}" style="display:flex;align-items:center;gap:6px"><span style="{FR};font-size:{round(f*1.4)}px;font-weight:600;line-height:1">{{{{mateRank}}}}</span>{pip("matePip","mateInk",f)}</span>')+r('Bid',f'<span style="{num}">{{{{bid}}}}</span>'),'true')
    +If('notSet',box(f'font-size:{f}px;line-height:{h-6 if d else 18}px;color:{T["soft"]};white-space:nowrap',f'Starting Player<br><span style="font-weight:600;color:{T["ink"]}">{{{{opener}}}}</span>')))
def score6(d):
  x,y,big,lab,w=(64,38,72,16,176) if d else (56,10,32,12,112)
  s=at(f'right:{x}px;top:{y}px;width:{w}px;text-align:right',box(f'font-size:{lab}px;font-weight:600;line-height:{lab+6}px;color:{T["soft"]}','{{label}}')
    +box(f'display:flex;align-items:baseline;justify-content:flex-end;gap:{big//8}px;height:{big}px',f'<span style="{FR};font-weight:500;font-size:{big}px;line-height:{big}px;letter-spacing:-.03em;font-variant-numeric:lining-nums tabular-nums">{{{{big}}}}</span><span style="font-size:{lab+1}px;color:{T["soft"]};white-space:nowrap">{{{{goal}}}}</span>')
    +box(f'height:2px;margin-top:{8 if d else 5}px;background:{T["line"]}',box(f'height:2px;background:{T["on"]};transform-origin:left;transform:{{{{bar}}}};transition:{{{{barTr}}}}'),' aria-hidden="true"')
    +box(f'font-size:{lab-1 if d else 12}px;line-height:{24 if d else 18}px;margin-top:{6 if d else 2}px;color:{T["soft"]};font-variant-numeric:tabular-nums;opacity:{{{{otherOp}}}};transition:opacity 500ms ease','{{other}}'),' aria-live="polite"')
  ic,by=(40,592) if d else (40,212); icon='<svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" style="display:block"><path d="M5 20v-7M12 20V4M19 20v-11" stroke="{{boardInk}}" stroke-width="2.400" stroke-linecap="round" fill="none"></path></svg>'
  b=f'<button type="button" class="b" onClick="{{{{toggle}}}}" aria-expanded="{{{{open}}}}" aria-label="{{{{boardTip}}}}" title="{{{{boardTip}}}}" style="position:absolute;right:{x}px;top:{by}px;width:{ic}px;height:{ic}px;padding:0;display:flex;align-items:center;justify-content:center;border:1px solid {{{{boardLine}}}};border-radius:3px;background:none;cursor:pointer;z-index:30">{icon}</button>'
  pw,f=(260,15) if d else (220,13)
  rows='<sc-for list="{{ranks}}" as="q" hint-placeholder-count="4">'+box(f'display:flex;justify-content:space-between;font-size:{f}px;line-height:{31 if d else 24}px;color:{{{{q.ink}}}}','<span>{{q.name}}</span><span style="font-variant-numeric:tabular-nums;font-weight:600">{{q.pts}}</span>')+'</sc-for>'
  VH=900 if d else 390
  return s+b+at(f'right:{x}px;bottom:{VH-by+8}px;width:{pw}px;box-sizing:border-box;padding:{14 if d else 9}px 16px;background:{T["plate"]};border:1px solid {T["line"]};border-radius:3px;box-shadow:0 12px 32px rgba(0,0,0,.35);z-index:80;opacity:{{{{boardOp}}}};transform:{{{{boardTf}}}};visibility:{{{{boardVis}}}};transition:{{{{boardTr}}}}',box(f'font-size:{f+1}px;font-weight:600;line-height:21px','Series Scoreboard')+box(f'font-size:12px;line-height:18px;color:{T["soft"]};margin-bottom:{6 if d else 2}px','{{done}}')+rows)
def lampfelt(F,lw,lh,rim):
  x,y,w,h=F; g=lambda v:at(f'left:{-lw//2}px;top:{-lh//2}px;width:{lw}px;height:{lh}px;transform:{{{{{v}}}}};transition:{{{{lampTr}}}};background:radial-gradient(closest-side,rgba(133,196,142,.40),rgba(96,170,122,.19) 50%,rgba(96,170,122,0))','')
  return at(f'left:{x}px;top:{y}px;width:{w}px;height:{h}px;box-sizing:border-box;border-radius:4px;overflow:hidden;background:#143e30;border:1px solid rgba(217,191,133,.34);box-shadow:0 0 0 {rim}px #0d2b20,0 0 0 {rim+1}px rgba(217,191,133,.2),0 20px 50px rgba(0,0,0,.3)',at('inset:0;background:#06150f;opacity:{{nightOp}};transition:{{nightTr}}','')+at(f'left:{-x}px;top:{-y}px;width:0;height:0',g('lampA')+g('lampB')),' aria-hidden="true"')
def board6(fn,title,d,start,seed):
  names=['Dumbledore','Amy Santiago','Chandler Bing','You']
  if d:
    VW,VH,W,H=1440,900,104,150; F=(290,118,860,514); cx,cy=720,374; P=[(290,420),(720,118),(1150,420),(720,632)]; K=[(584,374),(720,286),(856,374),(720,462)]; ts=.9
    backs=[dict(x=x,y=y-58,s=.46,gap=11) for x,y in P[:-1]]+[None]; hand=dict(x=720,y=780,gap=52)
    b=lampfelt(F,800,660,9)+contract6(64,40,True)+bidpanel(720,172,True)+trump(720,166,True)+result(720,210,True)+summary(720,150,True,4)
    note=f'left:{cx-240}px;width:480px;top:552px;justify-content:center;gap:10px;font-size:17px;line-height:24px'
  else:
    VW,VH,W,H=844,390,70,100; F=(190,42,464,214); cx,cy=422,145; P=[(190,150),(422,34),(654,150),(422,256)]; K=[(346,145),(422,104),(498,145),(422,186)]; ts=.66
    backs=[dict(x=190,y=106,s=.38,gap=6),dict(x=532,y=34,s=.3,gap=5),dict(x=654,y=106,s=.38,gap=6),None]; hand=dict(x=422,y=334,gap=46)
    b=lampfelt(F,430,300,7)+contract6(56,10,False)+bidpanel(422,62,False)+trump(422,8,False)+result(422,28,False)+summary(422,44,False,4)
    note='left:206px;width:182px;bottom:158px;flex-wrap:wrap;gap:0 6px;font-size:13px;line-height:17px'
  b+=score6(d)+''.join(plate6(f'p{i}',x,y,d) for i,(x,y) in enumerate(P))+cardset(W,H,d).replace('rgba(224,198,140,.14)','rgba(224,198,140,.05)')
  b+=at(note+';display:flex;opacity:{{noteOp}};transition:{{noteTr}};z-index:75;pointer-events:none','<span style="font-weight:600">{{note}}</span><span style="color:%s;font-weight:600;font-variant-numeric:tabular-nums">{{gain}}</span>'%T['on'],' role="status"')
  b+=at(f'inset:0;background:{T["veil"]};opacity:{{{{veil}}}};transition:{{{{veilTr}}}};pointer-events:none;z-index:18','',' aria-hidden="true"')
  L=dict(c=dict(x=cx,y=cy),plate=[dict(x=x,y=y) for x,y in P],trick=[dict(x=x,y=y,r=0,s=ts) for x,y in K],backs=backs,hand=hand)
  x,y,w,h=F; Z=[dict(x=cx,y=cy)]*4
  C=dict(N=4,ME=3,DECKS=1,HAND=10,TOP=250,START=start,STOP=3,DESK=d,W=W,H=H,DIM=.2,VEIL=.35 if d else .8,SEED=seed,NAMES=names,SUITS=['Spades','Hearts','Clubs','Diamonds'],PIPS=PIPS,THEME=T,LAYOUT=L,FELT=dict(x=x,y=y,w=w,h=h),SPOTS=Z,PILES=Z)
  js=''.join(f'const {k} = {json.dumps(v)};\n' for k,v in C.items())+LOGIC
  open(f'r6/t-{fn}.js','w').write('class DCLogic{constructor(p){this.props=p}}\n'+js+'\nmodule.exports={Component,LAYOUT,W,H,N,ME}')
  return page(fn,title,VW,VH,f'<main onPointerMove="{{{{wake}}}}" onPointerDown="{{{{wake}}}}" style="position:relative;width:{VW}px;height:{VH}px;overflow:hidden;{ROOT}">\n<h1 style="position:absolute;width:1px;height:1px;margin:0;overflow:hidden;clip-path:inset(50%)">Three of Spades table</h1>\n{b}\n</main>',js)
B={}; S3=json.load(open('r3/seeds.json')); PL=json.load(open('r4/seeds.json'))['play']
for fn,x,y,t,d,st,sd in [('Lamp-play',0,0,'Club table with the lamp',True,'play',PL),('Lamp-bid',1520,0,'Club table with the lamp, bidding',True,'bid',S3['bid']),('Lamp-trump',0,1020,'Club table with the lamp, you won the bid',True,'trump',S3['trump']),('Lamp-summary',1520,1020,'Club table with the lamp, end of a game',True,'summary',S3['play']),
  ('Lamp-play-phone',0,2040,'Phone, your turn',False,'play',PL),('Lamp-bid-phone',924,2040,'Phone, bidding',False,'bid',S3['bid']),('Lamp-trump-phone',1848,2040,'Phone, you won the bid',False,'trump',S3['trump'])]:
  B[fn+'.dc.html']=dict(x=x,y=y,page='r6',**board6(fn,t,d,st,sd))
cv=json.load(open('r5/project/canvas.json')); cv['pages'].insert(0,dict(id='r6',name='Round 6, Club table with the lamp')); cv['boards']={**B,**cv['boards']}; cv['order']=list(B)+cv['order']
json.dump(cv,open('r6/project/canvas.json','w')); print(len(B),len(cv['boards']))
