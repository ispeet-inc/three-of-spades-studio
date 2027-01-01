import json
PIPS=["M12 1.5C9.5 6 3 9.6 3 14.4c0 2.7 2 4.6 4.4 4.6 1.5 0 2.8-.7 3.6-1.9-.2 2.3-1 4-2.6 5.4h7.2c-1.600-1.400-2.400-3.100-2.600-5.400.8 1.200 2.100 1.900 3.600 1.900 2.400 0 4.400-1.900 4.400-4.600C21 9.600 14.500 6 12 1.500z",
"M12 21.500C8.500 17.600 2.500 13.700 2.500 8.600 2.500 5.600 4.700 3.500 7.400 3.500c2 0 3.700 1.100 4.600 3 .9-1.900 2.600-3 4.600-3 2.700 0 4.900 2.100 4.900 5.100 0 5.100-6 9-9.500 12.900z",
"M12 1.800a4.700 4.700 0 0 0-3.900 7.300A4.700 4.700 0 1 0 11 16.800c-.2 2.400-1 4.200-2.600 5.700h7.200c-1.600-1.500-2.400-3.300-2.600-5.700a4.700 4.700 0 1 0 2.900-7.700A4.700 4.700 0 0 0 12 1.800z",
"M12 1.500C14.200 5.400 17 9 20 12c-3 3-5.800 6.600-8 10.500C9.800 18.600 7 15 4 12c3-3 5.800-6.600 8-10.500z"]
FR="font-family:Fraunces,Georgia,serif"; MO="font-family:'IBM Plex Mono',ui-monospace,monospace"
def pip(d,ink,s): return f'<svg aria-hidden="true" viewBox="0 0 24 24" width="{s}" height="{s}" style="display:block;flex:none"><path d="{{{{{d}}}}}" fill="{{{{{ink}}}}}"></path></svg>'
def cards(W,H,back,line,rank):
  return f'''<sc-for list="{{{{cards}}}}" as="c" hint-placeholder-count="10">
<button type="button" aria-label="{{{{c.label}}}}" disabled="{{{{c.off}}}}" aria-disabled="{{{{c.no}}}}" onClick="{{{{c.tap}}}}" onPointerDown="{{{{c.down}}}}" onPointerMove="{{{{c.move}}}}" onPointerUp="{{{{c.up}}}}" onPointerCancel="{{{{c.cancel}}}}" style="position:absolute;left:0;top:0;width:{W}px;height:{H}px;margin:0;padding:0;border:0;background:none;touch-action:none;user-select:none;-webkit-user-select:none;cursor:{{{{c.cur}}}};transform:{{{{c.tf}}}};transition:{{{{c.tr}}}};z-index:{{{{c.z}}}};opacity:{{{{c.op}}}}">
<span style="position:absolute;inset:0;display:block;transform-style:preserve-3d;transform:{{{{c.flip}}}};transition:{{{{c.trf}}}}">
<span style="position:absolute;inset:0;display:block;border-radius:3px;overflow:hidden;background:{{{{c.paper}}}};color:{{{{c.ink}}}};box-shadow:0 1px 2px rgba(0,0,0,.28),0 7px 16px rgba(0,0,0,.2);backface-visibility:hidden;-webkit-backface-visibility:hidden">
<span style="position:absolute;left:7px;top:6px;display:flex;flex-direction:column;align-items:center;gap:5px;min-width:18px"><span style="{FR};font-weight:600;font-size:{rank}px;line-height:.9;letter-spacing:-.04em">{{{{c.rank}}}}</span>{pip('c.pip','c.ink',14)}</span>
<span style="position:absolute;right:7px;bottom:8px">{pip('c.pip','c.ink',round(W*.45))}</span>
<span style="position:absolute;inset:0;background:{back};opacity:{{{{c.dim}}}};transition:{{{{c.trd}}}}"></span>
</span>
<span style="position:absolute;inset:0;display:block;border-radius:3px;background:{back};box-shadow:inset 0 0 0 1px {line},inset 0 0 0 5px {back},inset 0 0 0 6px {line},0 1px 3px rgba(0,0,0,.3);transform:rotateY(180deg);backface-visibility:hidden;-webkit-backface-visibility:hidden"></span>
</span></button>
</sc-for>'''
def seat(p,style,ac,al='flex-start',soft='inherit'):
  return f'''<div style="position:absolute;{style};display:flex;flex-direction:column;align-items:{al};gap:1px">
<div style="display:flex;align-items:center;gap:7px"><span style="font-size:15px;font-weight:600;line-height:20px">{{{{{p}.name}}}}</span><sc-if value="{{{{{p}.mate}}}}" hint-placeholder-val="{{{{false}}}}"><span style="font-size:12px;font-weight:600;line-height:18px;color:{ac}">Teammate</span></sc-if></div>
<span style="{MO};font-size:13px;line-height:17px;color:{soft}">{{{{{p}.pts}}}}</span>
<span aria-hidden="true" style="width:28px;height:2px;margin-top:3px;background:{ac};opacity:{{{{{p}.on}}}}"></span></div>'''
def btn(style,col,line): return f'<button type="button" onClick="{{{{deal}}}}" style="position:absolute;{style};height:44px;padding:0;border:0;background:none;color:{col};font:500 14px/44px \'DM Sans\',system-ui,sans-serif;text-decoration:underline;text-decoration-color:{line};text-underline-offset:5px;cursor:pointer;z-index:95">New deal</button>'
def chip(label,inner): return f'<div style="display:flex;align-items:center;gap:8px;height:24px"><span style="font-size:13px;width:{{w}}px">{label}</span>{inner}</div>'
def contract(style,soft,ink,w=70):
  t=f'<span role="img" aria-label="{{{{trumpName}}}}">{pip("trumpPip","trumpInk",17)}</span>'
  m=f'<span role="img" aria-label="{{{{mateLabel}}}}" style="display:flex;align-items:center;gap:5px"><span style="{FR};font-size:18px;font-weight:600;line-height:20px;color:{ink}">{{{{mateRank}}}}</span>{pip("matePip","mateInk",15)}</span>'
  return f'<div style="position:absolute;{style};color:{soft}">'+(chip('Trump',t)+chip('Teammate',m)).replace('{w}',str(w))+'</div>'
def note(style): return f'<div role="status" style="position:absolute;{style};font-size:14px;font-weight:500;line-height:20px;pointer-events:none">{{{{note}}}}</div>'
def score(style,big,track,ac,al,w,soft):
  return f'''<div style="position:absolute;{style};width:{w}px"><div style="display:flex;align-items:baseline;justify-content:{al};gap:8px"><span style="{FR};font-weight:500;font-size:{big}px;line-height:1;letter-spacing:-.03em;font-variant-numeric:lining-nums tabular-nums">{{{{points}}}}</span><span style="{MO};font-size:13px;color:{soft}">of 185</span></div>
<div aria-hidden="true" style="height:2px;margin-top:9px;background:{track}"><div style="height:2px;background:{ac};transform-origin:left;transform:{{{{bar}}}};transition:{{{{barTr}}}}"></div></div></div>'''

A=dict(file='Main',title='Club table',W=68,H=100,red='#f08d7c',black='#f4ebdd',ac='#d9bf85',
 root='background:radial-gradient(120% 130% at 50% 25%,#1b4e3d 0%,#143f31 45%,#0f3227 100%);color:#f4ebdd',
 lay='''{ showBacks: true, lift: 24, score: { x: 730, y: 50 },
  deck: (i) => ({ x: 422 + i * 0.1, y: 145 - i * 0.12, r: 0, s: 0.84 }),
  hand: (i, n) => ({ x: 422 + (i - (n - 1) / 2) * 64, y: 312, r: 0 }),
  seat: (p, i, n) => [{ x: 71 + i * 6, y: 172 }, { x: 436 + i * 6, y: 36 }, { x: 773 - (n - 1 - i) * 6, y: 172 }][p] && ({ ...[{ x: 71 + i * 6, y: 172 }, { x: 436 + i * 6, y: 36 }, { x: 773 - (n - 1 - i) * 6, y: 172 }][p], s: 0.42 }),
  trick: (p) => ({ ...[{ x: 346, y: 148 }, { x: 422, y: 114 }, { x: 498, y: 148 }, { x: 422, y: 186 }][p], r: 0, s: 0.84 }) }''')
A['body']=('<div aria-hidden="true" style="position:absolute;left:0;right:0;bottom:0;height:98px;background:#0a251c;border-top:1px solid rgba(217,191,133,.38)"></div>'
 +contract('left:56px;top:20px','#c4d0c4','#f4ebdd')+score('right:56px;top:16px',34,'rgba(244,235,221,.2)','#d9bf85','flex-end',120,'#c4d0c4')
 +seat('p0','left:56px;top:102px','#d9bf85','flex-start','#c4d0c4')+seat('p1','right:436px;top:15px','#d9bf85','flex-end','#c4d0c4')+seat('p2','right:56px;top:102px','#d9bf85','flex-end','#c4d0c4')
 +btn('left:56px;top:210px','#f4ebdd','rgba(217,191,133,.7)')+note('right:56px;top:222px;text-align:right;color:#f4ebdd')+cards(68,100,'#0a251c','rgba(217,191,133,.75)',24))
B=dict(file='Fan',title='Open fan',W=84,H=122,red='#ff9d8a',black='#f7ece0',ac='#f2c9a4',
 root='background:radial-gradient(90% 120% at 64% 30%,#6e2826 0%,#571d1d 48%,#421516 100%);color:#f7ece0',
 lay='''{ showBacks: false, lift: 34, score: { x: 110, y: 60 },
  deck: (i) => ({ x: 540 + i * 0.1, y: 135 - i * 0.12, r: 0, s: 0.86 }),
  hand: (i, n) => { const d = i - (n - 1) / 2; return { x: 540 + d * 49, y: 350 + d * d * 2.1, r: d * 3.3 }; },
  seat: (p) => ({ ...[{ x: 330, y: 140 }, { x: 540, y: -70 }, { x: 750, y: 140 }][p], s: 0.6 }),
  trick: (p) => ({ ...[{ x: 482, y: 142, r: -7 }, { x: 528, y: 116, r: 3 }, { x: 598, y: 136, r: 8 }, { x: 552, y: 170, r: -2 }][p], s: 0.86 }) }''')
B['body']=(score('left:56px;top:22px',76,'rgba(247,236,224,.22)','#f2c9a4','flex-start',176,'#e2c3b6')+contract('left:56px;top:134px','#e2c3b6','#f7ece0')
 +note('left:56px;top:204px;color:#f7ece0;width:200px')+btn('left:56px;bottom:26px','#f7ece0','rgba(242,201,164,.7)')
 +seat('p0','right:430px;top:112px','#f2c9a4','flex-end','#e2c3b6')+seat('p1','left:566px;top:14px','#f2c9a4','flex-start','#e2c3b6')+seat('p2','left:668px;top:112px','#f2c9a4','flex-start','#e2c3b6')
 +cards(84,122,'#35100f','rgba(242,201,164,.45)',29))
C=dict(file='Row',title='Daylight row',W=66,H=96,red='#a02f2b',black='#10332a',ac='#a02f2b',
 root='background:linear-gradient(180deg,#d3dccd 0%,#c3cfbf 100%);color:#10332a',
 lay='''{ showBacks: false, lift: 22, score: { x: 730, y: 50 },
  deck: (i) => ({ x: 422 + i * 0.1, y: 92 - i * 0.12, r: 0, s: 1.24 }),
  hand: (i, n) => ({ x: 422 + (i - (n - 1) / 2) * 70, y: 320, r: 0 }),
  seat: (p) => ({ x: 248 + p * 116, y: 92, s: 1.24 }),
  trick: (p) => ({ x: 248 + p * 116, y: 92, r: 0, s: 1.24 }) }''')
slots=''.join(f'<div aria-hidden="true" style="position:absolute;left:{248+i*116-41}px;top:33px;width:82px;height:118px;box-sizing:border-box;border:1px solid rgba(16,51,42,.28);border-radius:3px"></div>' for i in range(4))
C['body']=('<div aria-hidden="true" style="position:absolute;left:0;right:0;bottom:0;height:134px;background:#143f31"></div>'+slots
 +contract('left:56px;top:28px','#29493f','#10332a')+score('right:56px;top:24px',40,'rgba(16,51,42,.22)','#10332a','flex-end',118,'#29493f')
 +''.join(seat(f'p{i}',f'left:{248+i*116-41}px;top:161px','#a02f2b','flex-start','#29493f') for i in range(4))
 +btn('left:56px;top:204px','#10332a','rgba(16,51,42,.5)')+note('right:56px;top:216px;text-align:right')+cards(66,96,'#0d2f24','rgba(211,220,205,.5)',24))
src=open('logic.js').read()
for D in (A,B,C):
  s=src
  consts=f"const W = {D['W']}, H = {D['H']}, BID = 185, SEED = 28, RED = '{D['red']}', BLACK = '{D['black']}';\nconst NAMES = ['Asha', 'Rohan', 'Meera', 'You'], SUITS = ['spades', 'hearts', 'clubs', 'diamonds'];\nconst PIPS = {json.dumps(PIPS)};\nconst LAYOUT = {D['lay']};\n"
  D['js']=consts+s
  html=f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>{D['title']}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600&family=Fraunces:opsz,wght@9..144,500;9..144,600&family=IBM+Plex+Mono:wght@400;500&display=swap">
<style>
body{{margin:0}}
button:focus-visible{{outline:2px solid {D['ac']};outline-offset:3px}}
</style>
</helmet>
<main style="position:relative;width:844px;height:390px;overflow:hidden;font-family:'DM Sans',system-ui,sans-serif;{D['root']}">
<h1 style="position:absolute;width:1px;height:1px;margin:0;overflow:hidden;clip-path:inset(50%)">Three of Spades table</h1>
{D['body']}
</main>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":844,"height":390}}}}'>
{D['js']}</script>
</body>
</html>
'''
  open(f"project/{D['file']}.dc.html",'w').write(html)
boards={D['file']+'.dc.html':dict(x=i*924,y=0,w=844,h=390,title=D['title'],is_interactive=True) for i,D in enumerate((A,B,C))}
json.dump(dict(v=3,createdOnFiles=dict(v=1,at='2026-12-23T12:15:00Z'),title='Three of Spades table directions',launch=dict(view='canvas'),pages=[],boards=boards,order=list(boards),notes={},designSystems=[]),open('project/canvas.json','w'))
open('t.js','w').write('class DCLogic{constructor(p){this.props=p}}\n'+A['js']+'''
module.exports=Component''')
