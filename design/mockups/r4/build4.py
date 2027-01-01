import json,os
s=open('r3/build3.py').read(); exec(s[:s.index("SEEDS=json")])
OUT='r4/project/'; SEEDS=json.load(open('r4/seeds.json')) if os.path.exists('r4/seeds.json') else {}
L3=open('r3/logic.js').read()
def sub(a,b):
  global L3
  assert L3.count(a)==1,(L3.count(a),a); L3=L3.replace(a,b)
sub("  renderVals() {","  baseVals() {"); sub("if (START === 'play' && g.revealed && g.count >= STOP &&","if (START === 'play' && !g.revealed && g.count >= STOP && g.hands[ME].includes(g.mateCard) && this.legal(ME).includes(g.mateCard) &&")
sub("return { r: ((id * 37) % 9) - 4, dx: ((id * 53) % 9) - 4, dy: ((id * 29) % 7) - 3 };","return { r: 0, dx: 0, dy: 0 };"); sub("  // A thrown card never lands quite straight, but always the same way for the same card\n","")
sub("won: phase === 'win' && w.id === id","won: w.id === id")   # the card that is winning keeps its gold edge, as in round 2
sub('else this.put(g.turn, this.botPick(g.turn));','else { const o = this.legal(ME).filter((i) => i !== g.mateCard); this.put(g.turn, g.turn === ME && g.hands[ME].includes(g.mateCard) && o.length ? o[0] : this.botPick(g.turn)); }')
LOGIC=L3.rstrip()[:-1].rstrip()+open('r4/extra.js').read()
def plate4(p,x,y,wd=150):
  return at(f'left:{x}px;top:{y}px;transform:translate(-50%,-50%);z-index:15',box(f'box-sizing:border-box;min-width:{wd}px;height:54px;padding:0 14px;display:flex;flex-direction:column;justify-content:center;gap:1px;background:{{{{{p}.bg}}}};border:1px solid {{{{{p}.line}}}};border-radius:3px;animation:{{{{{p}.pulse}}}};transition:background 300ms ease,border-color 300ms ease;white-space:nowrap',
   box(f'display:flex;align-items:center;gap:7px;font-size:17px;line-height:22px;font-weight:600;color:{{{{{p}.ink}}}};transition:color 300ms ease',f'<span>{{{{{p}.name}}}}</span>'+If(p+'.crown',svg(CROWN,15,'{{%s.crownInk}}'%p)))
   +box('display:flex;align-items:center;gap:8px;font-size:13px;line-height:17px;font-weight:500',f'<sc-if value="{{{{{p}.team}}}}" hint-placeholder-val="{{{{false}}}}"><span style="color:{{{{{p}.teamInk}}}}">{{{{{p}.team}}}}</span></sc-if><span style="color:{{{{{p}.subInk}}}};font-variant-numeric:tabular-nums">{{{{{p}.sub}}}}</span>'+If(p+'.mate',f'<span role="img" aria-label="Your teammate" title="Teammate">{svg(STAR,13,"#9fd6a8",True)}</span>'))))
def small(x,y,rows):
  r=lambda a,b:box('display:flex;align-items:center;height:28px;font-size:14px',f'<span style="width:84px;color:{T["soft"]}">{a}</span>{b}'); num='font-weight:600;font-variant-numeric:tabular-nums'
  bar=box('height:2px;margin:5px 0 8px;background:rgba(217,191,133,.2)',box(f'height:2px;background:{T["on"]};transform-origin:left;transform:{{{{along}}}}'))
  allr=dict(t=r('Trump:',f'<span role="img" aria-label="{{{{trumpName}}}}">{pip("trumpPip","trumpInk",17)}</span>'),m=r('Teammate:',f'<span role="img" aria-label="{{{{mateLabel}}}}" style="display:flex;align-items:center;gap:5px"><span style="{FR};font-size:18px;font-weight:600;line-height:1">{{{{mateRank}}}}</span>{pip("matePip","mateInk",14)}</span>'),b=r('Bid:',f'<span style="{num}">{{{{bid}}}}</span>'))
  return at(f'left:{x}px;top:{y}px;width:176px',r('Series:',f'<span style="{num}">{{{{series}}}}</span>')+bar+If('notSet',box(f'font-size:14px;line-height:24px;color:{T["soft"]};white-space:nowrap',f'Starting Player: <span style="font-weight:600;color:{T["ink"]}">{{{{opener}}}}</span>'))+If('set',''.join(allr[k] for k in rows),'true'))
def scale(x,y):
  w=560; ring=box('position:relative;width:46px;height:46px',f'<svg aria-hidden="true" viewBox="0 0 50 50" width="46" height="46" style="display:block;transform:rotate(-90deg)"><circle cx="25" cy="25" r="22" fill="none" stroke="rgba(217,191,133,.2)" stroke-width="2.500"></circle><circle cx="25" cy="25" r="22" fill="none" stroke="{{{{ringInk}}}}" stroke-width="2.500" stroke-dasharray="138.200" stroke-dashoffset="{{{{ring}}}}" style="transition:{{{{ringTr}}}}"></circle></svg>'+at('inset:0;display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:600;font-variant-numeric:tabular-nums','{{left}}'))
  head=box(f'font-size:13px;line-height:18px;color:{T["soft"]}','Current Bid')+box(f'{FR};font-weight:500;font-size:76px;line-height:78px;letter-spacing:-.02em;font-variant-numeric:lining-nums','{{bid}}')+box('font-size:15px;line-height:20px;white-space:nowrap','{{holder}}')
  dots=f'<sc-for list="{{{{scale}}}}" as="k" hint-placeholder-count="13"><button type="button" class="k" disabled="{{{{k.off}}}}" aria-label="{{{{k.label}}}}" onClick="{{{{k.tap}}}}" style="position:absolute;left:{{{{k.x}}}};top:0;width:46px;height:58px;margin-left:-23px;padding:0;border:0;background:none;cursor:{{{{k.cur}}}};font-family:{SANS}"><span class="dot" style="position:absolute;left:14px;top:9px;width:18px;height:18px;border-radius:50%;background:{{{{k.fill}}}};transform:{{{{k.dot}}}};transition:transform 250ms ease,background 250ms ease"></span><span style="position:absolute;left:0;right:0;top:36px;text-align:center;font-size:14px;line-height:18px;font-weight:{{{{k.wt}}}};color:{{{{k.ink}}}};font-variant-numeric:tabular-nums">{{{{k.n}}}}</span></button></sc-for>'
  line=lambda v,c:at(f'left:0;right:0;top:17px;height:2px;background:{c};transform-origin:left;transform:{{{{{v}}}}};transition:{{{{slide}}}}','')
  track=box(f'position:relative;width:{w}px;height:58px;margin:24px auto 0',at('left:0;right:0;top:17px;height:2px;background:rgba(217,191,133,.2)','')+line('reach','rgba(224,198,140,.45)')+line('taken',T['on'])+dots,' role="group" aria-label="Bid amounts"')
  row=box('display:flex;justify-content:center;align-items:center;gap:12px;margin-top:20px;opacity:{{idleOp}};transition:opacity 200ms ease',btn('Pass','pass',f'height:46px;font-size:15px;min-width:96px;color:{T["red"]}',False,'disabled="{{idle}}"')+btn('{{bidText}}','sendAim','height:46px;font-size:16px;min-width:150px',True,'disabled="{{full}}"')+ring)
  ended=If('ended',at(f'left:{x-300}px;top:{y+60}px;width:600px;text-align:center;z-index:70;animation:rise 400ms ease-out',box(f'font-size:14px;line-height:20px;color:{T["soft"]}','Bidding Complete!')+box(f'{FR};font-weight:500;font-size:36px;line-height:48px','{{setsTrump}}')+box(f'font-size:16px;line-height:24px;color:{T["on"]}','Final Bid: {{bid}}')+box(f'font-size:14px;line-height:22px;color:{T["soft"]}','Get ready to play!'),' role="status"'))
  return If('bidding',at(f'left:{x-w/2-20:g}px;top:{y}px;width:{w+40}px;text-align:center;z-index:70',head+track+row))+ended
HELMET=HELMET.replace("</style>",".k:not(:disabled):hover .dot{transform:scale(.8)!important;background:#e0c68c!important}\n</style>")
def corner(num):   # scoreboard button, with or without team scores
  t=scores(48,36,True)
  return t if num else t.replace('value="{{show}}"','value="{{never}}"').replace('hint-placeholder-val="{{true}}"','hint-placeholder-val="{{false}}"',1)
def rail(F):
  x,y,w,h=F; W2,H2=w+12,h+12; X,Y=x-6,y-6; r=12; m=W2/2
  cw=f'M{m} {H2-3}H{3+r}Q3 {H2-3} 3 {H2-3-r}V{3+r}Q3 3 {3+r} 3H{W2-3-r}Q{W2-3} 3 {W2-3} {3+r}V{H2-3-r}Q{W2-3} {H2-3} {W2-3-r} {H2-3}H{m}'
  ccw=f'M{m} {H2-3}H{W2-3-r}Q{W2-3} {H2-3} {W2-3} {H2-3-r}V{3+r}Q{W2-3} 3 {W2-3-r} 3H{3+r}Q3 3 3 {3+r}V{H2-3-r}Q3 {H2-3} {3+r} {H2-3}H{m}'
  p=lambda d,st,ex:f'<path d="{d}" pathLength="250" fill="none" {ex} style="{st}"></path>'
  s=at(f'left:{X}px;top:{Y}px;z-index:2',f'<svg aria-hidden="true" width="{W2}" height="{H2}" viewBox="0 0 {W2} {H2}" style="display:block;overflow:visible">'
    +p(ccw,'transition:{{railTr}}','stroke="{{railInk}}" stroke-width="6" stroke-dasharray="{{railB}}"')+p(cw,'transition:{{railTr}}',f'stroke="{T["on"]}" stroke-width="6" stroke-dasharray="{{{{railA}}}}"')
    +f'<g style="opacity:{{{{goalOp}}}};transition:opacity 600ms ease">'+f'<path d="{cw}" pathLength="250" fill="none" stroke="#f2ecdf" stroke-width="22" stroke-dasharray="1 1000" stroke-dashoffset="{{{{goalAt}}}}"></path></g></svg>')
  t=lambda tf,op,ink,txt,fs=26:at(f'left:0;top:0;transform:{{{{{tf}}}}};opacity:{{{{{op}}}}};transition:{{{{tipTr}}}};{FR};font-weight:600;font-size:{fs}px;line-height:1;font-variant-numeric:lining-nums tabular-nums;color:{ink};z-index:3',txt)
  goal=at('left:0;top:0;transform:{{goal}};opacity:{{goalText}};transition:opacity 300ms ease;z-index:3',box('opacity:{{goalOp}};white-space:nowrap;font-size:14px;font-weight:600;font-variant-numeric:tabular-nums;transform:{{goalPush}}','Bid {{bid}}'))
  return s+t('tipA','tipAOp',T['on'],'{{ours}}')+t('tipB','tipBOp','{{restInk}}','{{rest}}')+goal
def board4(fn,title,mode,start,seed,stop=3):
  VW,VH,W,H=1440,900,88,128; names=['Dumbledore','Amy Santiago','Chandler Bing','You']; b=''
  if mode=='rail': F=(330,112,780,446); P=[(222,335),(720,58),(1218,335),(720,612)]; backs=[dict(x=222,y=283,s=.36,gap=10),dict(x=868,y=58,s=.36,gap=8),dict(x=1218,y=283,s=.36,gap=10),None]
  else: F=(320,112,800,470); P=[(320,347),(720,112),(1120,347),(720,582)]; backs=[dict(x=x,y=y-53,s=.36,gap=10) for x,y in P[:-1]]+[None]
  x,y,w,h=F; cx,cy=x+w//2,y+h//2; K=[(cx-124,cy),(cx,cy-74),(cx+124,cy),(cx,cy+74)]
  b+=felt(*F)
  if mode=='lamp':
    g=lambda v:at(f'left:-360px;top:-300px;width:720px;height:600px;transform:{{{{{v}}}}};transition:{{{{lampTr}}}};background:radial-gradient(closest-side,rgba(133,196,142,.42),rgba(96,170,122,.2) 50%,rgba(96,170,122,0))','')
    b=at(f'left:{x}px;top:{y}px;width:{w}px;height:{h}px;box-sizing:border-box;border-radius:6px;overflow:hidden;background:#123a2c;border:1px solid rgba(217,191,133,.3);box-shadow:0 0 0 9px #0c281e,0 0 0 10px rgba(217,191,133,.16),0 20px 50px rgba(0,0,0,.3)',at('inset:0;background:#06150f;opacity:{{nightOp}};transition:{{nightTr}}','')+at(f'left:{-x}px;top:{-y}px;width:0;height:0',g('lampA')+g('lampB')),' aria-hidden="true"')
  if mode=='cards':
    b+=at(f'left:{cx-140}px;top:{cy-140}px;opacity:{{{{markOp}}}};transition:{{{{markTr}}}};z-index:1',pip('trumpPip','markInk',280),' role="img" aria-label="Trump: {{trumpName}}"')
    b+=f'<sc-for list="{{{{piles}}}}" as="z" hint-placeholder-count="4"><div aria-hidden="true" style="position:absolute;left:0;top:0;width:30px;height:43px;border-radius:3px;background:#1c5140;box-shadow:0 0 0 1px #0f3126,inset 0 0 0 2px #1c5140,inset 0 0 0 3px rgba(224,198,140,.5),0 2px 5px rgba(0,0,0,.25);transform:{{{{z.tf}}}};animation:show 500ms ease both;z-index:3"></div></sc-for>'
    b+=at('left:0;top:0;opacity:{{mateOp}};transform:{{mateTf}};transition:{{mateTr}};z-index:12;display:flex;align-items:center;gap:10px',box(f'position:relative;width:46px;height:66px;border-radius:4px;background:#fbf7ee;color:{{{{mateCardInk}}}};box-shadow:0 0 0 2px {T["on"]},0 4px 12px rgba(0,0,0,.3);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px',f'<span style="{FR};font-weight:600;font-size:23px;line-height:1">{{{{mateRank}}}}</span>'+pip('matePip','mateCardInk',15))+box('font-size:13px;line-height:17px;font-weight:600','Teammate'),' role="img" aria-label="Teammate card: {{mateLabel}}"')
  if mode=='rail': b+=rail(F)
  b+=small(48,36,{'rail':'tm','cards':'b','lamp':'tmb'}[mode])+corner(mode!='rail')
  top=y+(46 if mode=='rail' else 60); b+=scale(cx,top)+trump(cx,y+(24 if mode=='rail' else 38),True)+result(cx,y+80,True)+summary(cx,y+(14 if mode=='rail' else 38),True,4)
  hand=dict(x=720,y=730,gap=44)
  L=dict(c=dict(x=cx,y=cy),plate=[dict(x=a,y=c) for a,c in P],trick=[dict(x=a,y=c,r=0,s=.82) for a,c in K],backs=backs,hand=hand)
  b+=''.join(plate4(f'p{i}',a,c) for i,(a,c) in enumerate(P))+cardset(W,H,True).replace('rgba(224,198,140,.14)','rgba(224,198,140,.05)')
  note='<span style="font-weight:600">{{note}}</span><span style="color:%s;font-weight:600;font-variant-numeric:tabular-nums">{{gain}}</span>'%T['on']
  b+=at(f'left:{cx-220}px;width:440px;top:{y+h-64 if mode=="rail" else y+h-102 if mode=='cards' else y+h-70}px;justify-content:center;display:flex;gap:10px;font-size:17px;line-height:22px;opacity:{{{{noteOp}}}};transition:{{{{noteTr}}}};z-index:75;pointer-events:none',note,' role="status"')
  b+=at(f'inset:0;background:{T["veil"]};opacity:{{{{veil}}}};transition:{{{{veilTr}}}};pointer-events:none;z-index:18','',' aria-hidden="true"')
  C=dict(N=4,ME=3,DECKS=1,HAND=10,TOP=250,START=start,STOP=stop,DESK=True,W=W,H=H,DIM=.2,VEIL=.35,SEED=seed,NAMES=names,SUITS=['Spades','Hearts','Clubs','Diamonds'],PIPS=PIPS,THEME=T,LAYOUT=L,FELT=dict(x=x,y=y,w=w,h=h),
    SPOTS=[dict(x=346,y=cy+42),dict(x=862,y=y+14),dict(x=970,y=cy+42),dict(x=862,y=y+h-80)],PILES=[dict(x=346,y=cy+130),dict(x=536,y=y+14),dict(x=1000,y=cy+130),dict(x=536,y=y+h-57)])
  js=''.join(f'const {k} = {json.dumps(v)};\n' for k,v in C.items())+LOGIC
  open(f'r4/t-{fn}.js','w').write('class DCLogic{constructor(p){this.props=p}}\n'+js+'\nmodule.exports={Component,LAYOUT,W,H,N,ME}')
  return page(fn,title,VW,VH,f'<main onPointerMove="{{{{wake}}}}" onPointerDown="{{{{wake}}}}" style="position:relative;width:{VW}px;height:{VH}px;overflow:hidden;{ROOT}">\n<h1 style="position:absolute;width:1px;height:1px;margin:0;overflow:hidden;clip-path:inset(50%)">Three of Spades table</h1>\n{b}\n</main>',js)
HELMET=HELMET.replace("@keyframes rise","@keyframes show{from{opacity:0}to{opacity:1}}\n@keyframes rise")
B={}
def add(fn,x,y,page_,e): B[fn+'.dc.html']=dict(x=x,y=y,page=page_,**e)
S=lambda k:SEEDS.get(k,2)
add('New-rail',0,0,'r4',board4('New-rail','A. The edge keeps score','rail','play',S('play')))
add('New-cards',1520,0,'r4',board4('New-cards','B. Everything lives on the table','cards','play',S('play')))
add('New-lamp',0,1020,'r4',board4('New-lamp','C. The lamp follows the turn','lamp','play',S('play')))
add('New-bid',1520,1020,'r4',board4('New-bid','D. Bid on a scale','cards','bid',S('bid')))
# older rounds, kept as they were. Round 2 keeps its file names, so comments stay on the boards they were made on
import shutil
r3=json.load(open('r3/project/canvas.json')); r2=json.load(open('r2/project/canvas.json')); r1=json.load(open('project/canvas.json'))
for f,e in r3['boards'].items():
  if e['page']=='r3': n='Round3-'+f.replace('Main-','').replace('Main.','phone.'); B[n]=e; shutil.copy('r3/project/'+f,OUT+n)
for f,e in r2['boards'].items(): B[f]=dict(e,page='r2'); shutil.copy('r2/project/'+f,OUT+f)
for f,e in r1['boards'].items(): B['Round1-'+f]=dict(e,page='r1'); shutil.copy('project/'+f,OUT+'Round1-'+f)
cv=dict(r2); cv['pages']=[dict(id='r4',name='Round 4, new ideas'),dict(id='r3',name='Round 3'),dict(id='r2',name='Round 2'),dict(id='r1',name='Round 1')]; cv['boards']=B; cv['order']=list(B)
json.dump(cv,open(OUT+'canvas.json','w')); print(len(B))
