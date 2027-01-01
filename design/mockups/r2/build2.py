import json,re
src=open('build.py').read(); exec(src[:src.index("A=dict(file='Main'")])   # PIPS, pip, cards
LOGIC=open('r2/logic.js').read(); OUT='r2/project/'
SANS="'DM Sans',system-ui,sans-serif"
T={ # colours
 'club':dict(root='background:#0b241b;color:#f4ebdd',felt='radial-gradient(110% 120% at 50% 30%,#23604b 0%,#1a4c3b 55%,#143f31 100%)',ink='#f4ebdd',soft='#c4d0c4',plate='#0d2c21',line='rgba(217,191,133,.5)',on='#d9bf85',onInk='#10281f',red='#f08d7c',black='#f4ebdd',back='#1d5443',backline='rgba(217,191,133,.9)',mute='#829b8d',veil='#06150f'),
 'fan':dict(root='background:radial-gradient(90% 120% at 62% 34%,#742b28 0%,#571d1d 48%,#3d1313 100%);color:#f7ece0',felt=None,ink='#f7ece0',soft='#e8cbbf',plate='#3a1211',line='rgba(242,201,164,.42)',on='#f2c9a4',onInk='#3a1211',red='#ff9d8a',black='#f7ece0',mute='#b08d84',back='#35100f',backline='rgba(242,201,164,.45)',veil='#1d0707')}
T['mix']=T['club']
def el(style,inner='',tag='div',attr=''): return f'<{tag}{attr} style="position:absolute;{style}">{inner}</{tag}>'
def plate(p,x,y,w,h,desk):
  a,b=(22,16) if desk else (15,12)
  return f'''<div style="position:absolute;left:{x-w/2:g}px;top:{y-h/2:g}px;width:{w}px;height:{h}px;box-sizing:border-box;padding:0 {14 if desk else 9}px;display:flex;flex-direction:column;justify-content:center;background:{{{{{p}.bg}}}};border:1px solid {{{{{p}.line}}}};border-radius:3px;color:{{{{{p}.fg}}}};transition:background 240ms ease,color 240ms ease;z-index:15">
<div style="display:flex;align-items:baseline;justify-content:space-between;gap:8px"><span style="font-size:{a}px;font-weight:600;line-height:{a+(6 if desk else 3)}px;white-space:nowrap">{{{{{p}.name}}}}</span><span style="font-size:{b}px;font-weight:600;line-height:{a}px;color:{{{{{p}.tag}}}}">{{{{{p}.mark}}}}</span></div>
<span style="font-size:{b}px;line-height:{b+(6 if desk else 3)}px;color:{{{{{p}.soft}}}};font-variant-numeric:tabular-nums;white-space:nowrap">{{{{{p}.sub}}}}</span></div>'''
def score(x,y,big,lab,w,t,right):
  return el(f'{"right" if right else "left"}:{x}px;top:{y}px;width:{w}px;text-align:{"right" if right else "left"}',
   f'<div style="font-size:{lab}px;font-weight:600;line-height:{lab+6}px;color:{t["soft"]}">{{{{team}}}}</div><div style="display:flex;align-items:baseline;justify-content:{"flex-end" if right else "flex-start"};gap:{big//8}px;height:{big}px"><span style="{FR};font-weight:500;font-size:{big}px;line-height:{big}px;letter-spacing:-.03em;font-variant-numeric:lining-nums tabular-nums">{{{{points}}}}</span><span style="font-size:{lab+2}px;color:{t["soft"]};white-space:nowrap">{{{{goal}}}}</span></div><div aria-hidden="true" style="height:3px;margin-top:{max(6,big//9)}px;background:{t["line"]}"><div style="height:3px;background:{t["on"]};transform-origin:left;transform:{{{{bar}}}};transition:{{{{barTr}}}}"></div></div>')
def contract(x,y,t,desk,right=False):
  f,h,pw,lw=(18,38,24,104) if desk else (13,25,16,72)
  row=lambda l,i:f'<div style="display:flex;align-items:center;height:{h}px;font-size:{f}px"><span style="width:{lw}px;color:{t["soft"]}">{l}</span>{i}</div>'
  tr=f'<span role="img" aria-label="{{{{trumpName}}}}">{pip("trumpPip","trumpInk",pw)}</span>'
  mt=f'<span role="img" aria-label="{{{{mateLabel}}}}" style="display:flex;align-items:center;gap:6px"><span style="{FR};font-size:{round(f*1.5)}px;font-weight:600;line-height:{h}px">{{{{mateRank}}}}</span>{pip("matePip","mateInk",round(pw*.85))}</span>'
  return f'<sc-if value="{{{{set}}}}" hint-placeholder-val="{{{{true}}}}">'+el(f'left:{x}px;top:{y}px',row('Trump',tr)+row('Teammate',mt))+'</sc-if>'
def series(style,t,names):
  v=dict(zip(names,[0,0,190,0,0,210] if len(names)>4 else [0,0,190,210]))
  o=sorted(names,key=lambda n:-v[n])
  return el(f'{style};width:176px',f'<div style="font-size:16px;line-height:24px;color:{t["soft"]};padding-bottom:7px;margin-bottom:6px;border-bottom:1px solid {t["line"]}">{{{{seriesHead}}}}</div>'+''.join(f'<div style="display:flex;justify-content:space-between;line-height:30px;font-size:18px"><span>{n}</span><span style="font-variant-numeric:tabular-nums">{v[n]}</span></div>' for n in o))
def button(label,click,style,t,primary=False,extra=''):
  c=f'background:{t["on"]};color:{t["onInk"]};border:1px solid {t["on"]}' if primary else f'background:transparent;color:{t["ink"]};border:1px solid {t["line"]}'
  return f'<button type="button" onClick="{{{{{click}}}}}" {extra} style="box-sizing:border-box;border-radius:3px;padding:0 18px;cursor:pointer;font-family:{SANS};font-weight:600;white-space:nowrap;{c};{style}">{label}</button>'
def bidpanel(x,y,t,desk):
  big,f,h=(132,20,56) if desk else (62,14,44); w=460 if desk else 330
  sq=f'width:{h}px;height:{h}px;padding:0;font-size:{f+6}px'
  return f'<sc-if value="{{{{bidding}}}}" hint-placeholder-val="{{{{false}}}}">'+el(f'left:{x-w/2:g}px;top:{y}px;width:{w}px;text-align:center;z-index:70',
   f'<div aria-live="polite"><div style="{FR};font-weight:500;font-size:{big}px;line-height:{big}px;letter-spacing:-.03em;font-variant-numeric:lining-nums">{{{{bid}}}}</div><div style="font-size:{f}px;line-height:{f+8}px;color:{t["soft"]};margin-top:{10 if desk else 2}px">{{{{by}}}}</div></div>'
   f'<div style="height:{h}px;margin-top:{26 if desk else 10}px;display:flex;justify-content:center;align-items:center;gap:{12 if desk else 8}px"><sc-if value="{{{{yours}}}}" hint-placeholder-val="{{{{false}}}}">'
   +button('Pass','doPass',f'height:{h}px;font-size:{f}px',t)+f'<sc-if value="{{{{canBid}}}}" hint-placeholder-val="{{{{true}}}}">'
   +button('&minus;','less',sq+';opacity:{{lowOp}}',t,extra='aria-label="Lower my bid" disabled="{{atLow}}"')
   +button('Bid {{my}}','doBid',f'height:{h}px;font-size:{f}px;min-width:{136 if desk else 96}px',t,True)
   +button('+','more',sq+';opacity:{{topOp}}',t,extra='aria-label="Raise my bid" disabled="{{atTop}}"')
   +f'</sc-if></sc-if><span style="font-size:{f}px;color:{t["soft"]}">{{{{waiting}}}}</span></div>')+'</sc-if>'
def trumppanel(x,y,t,desk):
  w,s,f,p=(640,54,20,28) if desk else (560,44,14,20); g=10 if desk else 7
  def opts(l,inner,k): return f'<sc-for list="{{{{{l}}}}}" as="{k}" hint-placeholder-count="4"><button type="button" aria-label="{{{{{k}.label}}}}" aria-pressed="{{{{{k}.on}}}}" disabled="{{{{{k}.off}}}}" onClick="{{{{{k}.tap}}}}" style="box-sizing:border-box;width:{s}px;height:{s}px;padding:0;display:flex;align-items:center;justify-content:center;border-radius:3px;cursor:pointer;background:{{{{{k}.bg}}}};color:{{{{{k}.fg}}}};border:1px solid {{{{{k}.line}}}};opacity:{{{{{k}.op}}}}">{inner}</button></sc-for>'
  pi=lambda k:pip(k+'.pip',k+'.ink',round(s*.5))
  row=lambda l,i,mt:f'<div style="display:flex;align-items:center;gap:{g}px;margin-top:{mt}px"><span style="width:{120 if desk else 84}px;font-size:{f}px;font-weight:600">{l}</span>{i}</div>'
  rk=f'<div style="display:flex;gap:{(w-2*p-10*s)//9}px;margin-top:{g}px">'+opts('ranks',f'<span style="{FR};font-weight:600;font-size:{round(s*.46)}px;line-height:1">{{{{r.rank}}}}</span>','r')+'</div>'
  head=f'<div style="display:flex;align-items:center;justify-content:space-between"><span style="{FR};font-weight:600;font-size:{34 if desk else 22}px;line-height:{44 if desk else 44}px">You won at {{{{bid}}}}</span>'+button('Start','confirm',f'height:{52 if desk else 44}px;font-size:{f}px;min-width:{120 if desk else 96}px;opacity:{{{{readyOp}}}}',t,True,'disabled="{{unready}}"')+'</div>'
  return f'<sc-if value="{{{{choosing}}}}" hint-placeholder-val="{{{{false}}}}">'+el(f'left:{x-w/2:g}px;top:{y}px;width:{w}px;box-sizing:border-box;padding:{p}px;padding-top:{20 if desk else 10}px;padding-bottom:{p if desk else 12}px;background:{t["plate"]};border:1px solid {t["on"]};border-radius:4px;z-index:92',
    head+row('Trump',opts('trumps',pi('u'),'u'),18 if desk else 6)+row('Teammate',opts('suits',pi('v'),'v'),g)+rk)+'</sc-if>'
def overlays(x,y,t,desk,VW,VH):
  f=54 if desk else 30
  return (el(f'inset:0;background:{t["veil"]};opacity:{{{{veil}}}};transition:{{{{veilTr}}}};pointer-events:none;z-index:96','','div',' aria-hidden="true"')
   +el(f'left:{x-450 if desk else x-280}px;width:{900 if desk else 560}px;top:{y}px;text-align:center;opacity:{{{{sayOp}}}};transition:{{{{veilTr}}}};pointer-events:none;z-index:99;{FR};font-weight:500;font-size:{f}px;line-height:{round(f*1.15)}px;letter-spacing:-.02em','{{say}}','div',' role="status"')
   +'<sc-if value="{{over}}" hint-placeholder-val="{{false}}">'+el(f'left:0;right:0;top:{VH*.3:g}px;text-align:center;z-index:99',f'<div style="{FR};font-weight:500;font-size:{96 if desk else 52}px;line-height:1.1;letter-spacing:-.03em">{{{{result}}}}</div><div style="font-size:{22 if desk else 16}px;line-height:32px;margin:{14 if desk else 4}px 0 {26 if desk else 12}px">{{{{detail}}}}</div>'+button('Deal again','deal',f'height:{56 if desk else 44}px;font-size:{20 if desk else 15}px',t,True))+'</sc-if>')
def cardset(W,H,t,desk):
  s=cards(W,H,t['back'],t['backline'],round(W*(.36 if desk else .35)))
  s=s.replace('onPointerDown=','onPointerEnter="{{c.enter}}" onPointerLeave="{{c.leave}}" onPointerDown=')
  if desk:
    s=s.replace('left:7px;top:6px','left:11px;top:10px').replace('gap:5px;min-width:18px','gap:7px;min-width:28px').replace('width="14" height="14"','width="24" height="24"').replace('right:7px;bottom:8px','right:12px;bottom:13px')
  k='</span>\n<span style="position:absolute;inset:0;display:block;border-radius:3px;background:'
  assert s.count(k)==1
  return s.replace(k,f'<span style="position:absolute;inset:0;border-radius:3px;box-shadow:inset 0 0 0 {4 if desk else 3}px #c8963c;opacity:{{{{c.ring}}}};transition:opacity 200ms ease"></span>'+k)
def newdeal(style,t,desk): return f'<button type="button" onClick="{{{{deal}}}}" style="position:absolute;{style};height:44px;padding:0;border:0;background:none;color:{t["ink"]};font:500 {18 if desk else 14}px/44px {SANS};text-decoration:underline;text-decoration-color:{t["line"]};text-underline-offset:5px;cursor:pointer;z-index:88">New deal</button>'
def felt(x,y,w,h,t): return el(f'left:{x}px;top:{y}px;width:{w}px;height:{h}px;box-sizing:border-box;background:{t["felt"]};border:1px solid {t["line"]};border-radius:4px;box-shadow:0 0 0 10px #0f2f24,0 0 0 11px rgba(217,191,133,.28),0 24px 60px rgba(0,0,0,.35)','','div',' aria-hidden="true"')

# ---- layouts. Seats go clockwise from the player on your left; you are last
def cfg(kind,desk,n):
  t=T[kind]; six=n==6; L={}; b=''
  names=['Asha','Kabir','Rohan','Divya','Meera','You'] if six else ['Asha','Rohan','Meera','You']
  if desk:
    W,H=(138,200) if kind!='club' else (124,180); pw,ph=200,66
    if kind=='club':
      cx=720; b+=felt(290,118,860,514,t); s=.95
      if six: P=[(290,470),(470,118),(720,118),(970,118),(1150,470),(720,632)]; K=[(480,392),(572,262),(720,240),(868,262),(960,392),(720,470)]; s=.72
      else: P=[(290,430),(720,118),(1150,430),(720,632)]; K=[(560,380),(720,272),(880,380),(720,498)]
      R=[0]*n; hand=dict(x=720,y=784,gap=126,max=1240,bow=0,turn=0,lift=28)
      b+=score(64,40,84,18,176,t,True)+contract(64,40,t,True)+series('left:64px;top:140px',t,names)+newdeal('right:64px;top:586px',t,True)
      L.update(score=dict(x=1270,y=110)); panel=(720,206); tp=(720,196); say=496
    else:
      cx=890; s=.92
      if kind=='mix': b+=felt(470,112,840,478,t)
      if six:
        P=[(524,420),(650,150),(890,72),(1130,150),(1256,420),(890,590)] if kind=='fan' else [(470,430),(640,112),(890,112),(1140,112),(1310,430),(890,590)]
        K=[(694,412),(768,268),(890,222),(1012,268),(1086,412),(890,456)]; R=[-10,-6,1,6,10,-1]; s=.66
      else:
        P=[(536,350),(890,96),(1244,350),(890,590)] if kind=='fan' else [(470,360),(890,112),(1310,360),(890,590)]
        K=[(736,350),(890,250),(1044,350),(890,440)]; R=[-9,2,8,-2]; s=.86
      hand=dict(x=890,y=754,gap=92,max=830,bow=2.8,turn=3,lift=44)
      b+=score(72,44,150,20,270,t,False)+contract(72,262,t,True)+newdeal('left:72px;bottom:40px',t,True)
      b+=series('right:56px;top:44px' if kind=='fan' and not six else 'left:72px;top:368px',t,names)
      L.update(score=dict(x=180,y=140)); panel=(890,196 if kind=='mix' else 176); tp=(890,180); say=496
    backs=[None]*n
    if kind!='fan':
      for i,(x,y) in enumerate(P[:-1]):
        top=y<200; backs[i]=dict(x=x,y=y-(66 if top else 78),s=.44,gap=11)
    revS=1.55; cy=330
    b+=''.join(plate(f'p{i}',x,y,pw,ph,True) for i,(x,y) in enumerate(P))
    VW,VH=1440,900
  else:
    VW,VH=844,390; pw,ph=112,40
    if kind=='club':
      W,H=68,100; cx=422; b+=felt(190,42,464,214,t); P=[(190,150),(422,34),(654,150),(422,256)]; K=[(336,146),(422,104),(508,146),(422,186)]; R=[0]*4; s=.72
      hand=dict(x=422,y=334,gap=66,max=600,bow=0,turn=0,lift=20)
      b+=score(56,12,34,12,112,t,True)+contract(56,8,t,False)+newdeal('right:56px;top:204px',t,False)
      L.update(score=dict(x=740,y=50)); panel=(422,62); backs=[dict(x=190,y=104,s=.4,gap=5),dict(x=520,y=34,s=.36,gap=5),dict(x=654,y=104,s=.4,gap=5),None]
    else:
      W,H=84,122; cx=540; s=.62; P=[(372,130),(540,30),(708,130),(540,240)] if kind=='mix' else [(350,130),(540,30),(730,130),(540,240)]; K=[(468,132),(540,96),(612,132),(540,172)]; R=[-9,2,8,-2]
      if kind=='mix': b+=felt(372,30,336,210,t)
      hand=dict(x=540,y=344,gap=50,max=450,bow=2.1,turn=3.3,lift=30)
      b+=score(56,14,76,13,176,t,False)+contract(56,130,t,False)+newdeal('left:56px;bottom:22px',t,False)
      L.update(score=dict(x=110,y=60)); panel=(540,58); backs=[None]*4
    tp=(422,14); say=300; revS=1.5; cy=170
    b+=''.join(plate(f'p{i}',x,y,pw,ph,False) for i,(x,y) in enumerate(P))
  L.update(deck=dict(x=cx,y=cy,s=s),c=dict(x=cx,y=cy),revS=revS,hand=hand,trick=[dict(x=x,y=y,r=r,s=s) for (x,y),r in zip(K,R)],plate=[dict(x=x,y=y) for x,y in P],backs=backs)
  b+=cardset(W,H,t,desk)+bidpanel(*panel,t,desk)+trumppanel(*tp,t,desk)+overlays(cx,say,t,desk,VW,VH)
  if six: b+=el('left:72px;bottom:92px;width:200px;font-size:16px;line-height:22px;color:'+t['soft'],'Layout test. The rules are placeholders.') if kind!='club' else el('right:64px;top:180px;width:170px;text-align:right;font-size:16px;line-height:22px;color:'+t['soft'],'Layout test. The rules are placeholders.')
  return t,L,b,W,H,VW,VH,names
def board(fn,title,kind,desk,n,start):
  t,L,b,W,H,VW,VH,names=cfg(kind,desk,n)
  th={k:t[k] for k in('ink','soft','plate','line','on','onInk','red','black','mute')}
  C=dict(N=n,ME=n-1,DECKS=2 if n>4 else 1,HAND=13 if n>4 else 10,TOP=490 if n>4 else 250,BID=370 if n>4 else 185,START=start,DESK=desk,W=W,H=H,SEED=2 if start=='bid' else 23 if n>4 else 802,NAMES=names,SUITS=['spades','hearts','clubs','diamonds'],PIPS=PIPS,THEME=th,LAYOUT=L)
  js=''.join(f'const {k} = {json.dumps(v)};\n' for k,v in C.items())+LOGIC
  html=f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>{title}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600&family=Fraunces:opsz,wght@9..144,500;9..144,600&display=swap">
<style>
body{{margin:0}}
button:focus-visible{{outline:2px solid {t['on']};outline-offset:3px}}
</style>
</helmet>
<main style="position:relative;width:{VW}px;height:{VH}px;overflow:hidden;font-family:{SANS};{t['root']}">
<h1 style="position:absolute;width:1px;height:1px;margin:0;overflow:hidden;clip-path:inset(50%)">Three of Spades table</h1>
{b}
</main>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":{VW},"height":{VH}}}}}'>
{js}</script>
</body>
</html>
'''
  open(OUT+fn+'.dc.html','w').write(html)
  open(f'r2/t-{fn}.js','w').write('class DCLogic{constructor(p){this.props=p}}\n'+js+'\nmodule.exports={Component,LAYOUT,W,H,N}')
  return dict(w=VW,h=VH,title=title,is_interactive=True)
boards={}
for i,(k,fn,nm) in enumerate((('mix','Mix','Mix'),('club','Main','Club table'),('fan','Fan','Open fan'))):
  y=i*1060
  for f,ti,d,n,st,x,dy in ((fn+'-desktop',nm,True,4,'play',0,0),(fn+'-bid',nm+', bidding',True,4,'bid',1560,0),(fn+'-six',nm+', 6 players',True,6,'play',3120,0),(fn,nm+', phone',False,4,'play',4680,0),(fn+'-bid-phone',nm+', phone bidding',False,4,'bid',4680,510)):
    boards[f+'.dc.html']=dict(x=x,y=y+dy,**board(f,ti,k,d,n,st))
cv=json.load(open('project/canvas.json')); cv['boards']=boards; cv['order']=list(boards); json.dump(cv,open(OUT+'canvas.json','w'))
