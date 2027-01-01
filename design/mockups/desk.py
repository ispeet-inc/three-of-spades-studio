exec(open('build.py').read())   # phone boards, unchanged
VW,VH=1440,900
BODY="'DM Sans',system-ui,sans-serif"
def dcards(W,H,back,line):
  s=cards(W,H,back,line,round(W*.36)).replace('left:7px;top:6px','left:11px;top:10px').replace('gap:5px;min-width:18px','gap:7px;min-width:28px')
  s=s.replace('width="14" height="14"','width="22" height="22"').replace('right:7px;bottom:8px','right:12px;bottom:13px')
  s=s.replace('onPointerDown=','onPointerEnter="{{c.enter}}" onPointerLeave="{{c.leave}}" onPointerDown=')
  return s
def dseat(p,style,ac,al,soft):
  return f'''<div style="position:absolute;{style};display:flex;flex-direction:column;align-items:{al};gap:2px">
<div style="display:flex;align-items:baseline;gap:10px"><span style="font-size:20px;font-weight:600;line-height:26px">{{{{{p}.name}}}}</span><sc-if value="{{{{{p}.mate}}}}" hint-placeholder-val="{{{{false}}}}"><span style="font-size:15px;font-weight:600;line-height:22px;color:{ac}">Teammate</span></sc-if></div>
<span style="{MO};font-size:16px;line-height:22px;color:{soft}">{{{{{p}.pts}}}} points</span>
<span aria-hidden="true" style="width:40px;height:3px;margin-top:5px;background:{ac};opacity:{{{{{p}.on}}}}"></span></div>'''
def dbtn(style,col,line): return btn(style,col,line).replace('500 14px/44px','500 16px/44px')
def dcontract(style,soft,ink):
  s=contract(style,soft,ink,96)
  return (s.replace('height:24px','height:34px').replace('gap:8px;height','gap:10px;height').replace('font-size:13px','font-size:16px')
    .replace('font-size:18px;font-weight:600;line-height:20px','font-size:24px;font-weight:600;line-height:28px')
    .replace('width="17" height="17"','width="23" height="23"').replace('width="15" height="15"','width="20" height="20"'))
def dnote(style): return note(style).replace('font-size:14px;font-weight:500;line-height:20px','font-size:18px;font-weight:500;line-height:26px')
def dscore(style,big,track,ac,al,w,soft): return score(style,big,track,ac,al,w,soft).replace('font-size:13px','font-size:17px').replace('height:2px','height:3px').replace('margin-top:9px','margin-top:14px')
def series(style,ink,soft,rule):
  rows=''.join(f'<div style="display:flex;justify-content:space-between;line-height:28px;font-size:16px"><span>{n}</span><span style="{MO};color:{soft}">{v}</span></div>' for n,v in [('You',210),('Meera',190),('Asha',0),('Rohan',0)])
  return f'<div style="position:absolute;{style};width:176px;color:{ink}"><div style="font-size:14px;line-height:20px;color:{soft};padding-bottom:7px;margin-bottom:6px;border-bottom:1px solid {rule}">Series, game 2 of 4</div>{rows}</div>'

A2=dict(A,file='Main-desktop',title='Club table, desktop',W=114,H=166,
 lay='''{ showBacks: true, lift: 28, score: { x: 1290, y: 80 },
  deck: (i) => ({ x: 720 + i * 0.15, y: 400 - i * 0.18, r: 0, s: 1 }),
  hand: (i, n) => ({ x: 720 + (i - (n - 1) / 2) * 120, y: 772, r: 0 }),
  seat: (p, i, n) => ({ ...[{ x: 101 + i * 13, y: 474 }, { x: 716 + i * 13, y: 92 }, { x: 1339 - (n - 1 - i) * 13, y: 474 }][p], s: 0.5 }),
  trick: (p) => ({ ...[{ x: 594, y: 400 }, { x: 720, y: 344 }, { x: 846, y: 400 }, { x: 720, y: 456 }][p], r: 0, s: 1 }) }''')
g='#c4d0c4'
A2['body']=('<div aria-hidden="true" style="position:absolute;left:0;right:0;bottom:0;height:164px;background:#0a251c;border-top:1px solid rgba(217,191,133,.38)"></div>'
 '<div aria-hidden="true" style="position:absolute;left:460px;top:222px;width:520px;height:356px;box-sizing:border-box;border:1px solid rgba(217,191,133,.26);border-radius:3px"></div>'
 +dcontract('left:72px;top:48px',g,'#f4ebdd')+dscore('right:72px;top:44px',64,'rgba(244,235,221,.2)','#d9bf85','flex-end',190,g)
 +dseat('p0','left:72px;top:352px','#d9bf85','flex-start',g)+dseat('p1','right:772px;top:58px','#d9bf85','flex-end',g)+dseat('p2','right:72px;top:352px','#d9bf85','flex-end',g)
 +series('left:72px;top:142px','#f4ebdd',g,'rgba(217,191,133,.38)')+dbtn('right:72px;top:634px','#f4ebdd','rgba(217,191,133,.7)')
 +dnote('left:460px;width:520px;top:606px;text-align:center;color:#f4ebdd')+dcards(114,166,'#0a251c','rgba(217,191,133,.75)'))
B2=dict(B,file='Fan-desktop',title='Open fan, desktop',W=138,H=200,
 lay='''{ showBacks: false, lift: 44, score: { x: 180, y: 140 },
  deck: (i) => ({ x: 890 + i * 0.15, y: 340 - i * 0.18, r: 0, s: 0.94 }),
  hand: (i, n) => { const d = i - (n - 1) / 2; return { x: 890 + d * 86, y: 748 + d * d * 3, r: d * 3 }; },
  seat: (p) => ({ ...[{ x: 560, y: 340 }, { x: 890, y: -110 }, { x: 1220, y: 340 }][p], s: 0.6 }),
  trick: (p) => ({ ...[{ x: 800, y: 336, r: -7 }, { x: 872, y: 306, r: 3 }, { x: 984, y: 328, r: 8 }, { x: 912, y: 384, r: -2 }][p], s: 0.94 }) }''')
f='#e2c3b6'
B2['body']=(dscore('left:80px;top:56px',148,'rgba(247,236,224,.22)','#f2c9a4','flex-start',330,f)+dcontract('left:80px;top:268px',f,'#f7ece0')
 +series('left:80px;top:392px','#f7ece0',f,'rgba(242,201,164,.4)')+dbtn('left:80px;bottom:52px','#f7ece0','rgba(242,201,164,.7)')
 +dnote('left:690px;width:400px;top:548px;text-align:center;color:#f7ece0')
 +dseat('p0','right:770px;top:300px','#f2c9a4','flex-end',f)+dseat('p1','left:790px;width:200px;top:52px','#f2c9a4','center',f)+dseat('p2','left:1130px;top:300px','#f2c9a4','flex-start',f)
 +dcards(138,200,'#35100f','rgba(242,201,164,.45)'))
C2=dict(C,file='Row-desktop',title='Daylight row, desktop',W=114,H=166,
 lay='''{ showBacks: false, lift: 28, score: { x: 1290, y: 80 },
  deck: (i) => ({ x: 720 + i * 0.15, y: 300 - i * 0.18, r: 0, s: 1.45 }),
  hand: (i, n) => ({ x: 720 + (i - (n - 1) / 2) * 122, y: 762, r: 0 }),
  seat: (p) => ({ x: 417 + p * 202, y: 300, s: 1.45 }),
  trick: (p) => ({ x: 417 + p * 202, y: 300, r: 0, s: 1.45 }) }''')
X=[417+i*202-89 for i in range(4)]; h='#29493f'
C2['body']=('<div aria-hidden="true" style="position:absolute;left:0;right:0;bottom:0;height:252px;background:#143f31"></div>'
 +''.join(f'<div aria-hidden="true" style="position:absolute;left:{x}px;top:173px;width:178px;height:254px;box-sizing:border-box;border:1px solid rgba(16,51,42,.28);border-radius:4px"></div>' for x in X)
 +dcontract('left:72px;top:48px',h,'#10332a')+dscore('right:72px;top:44px',72,'rgba(16,51,42,.22)','#10332a','flex-end',190,h)
 +''.join(dseat(f'p{i}',f'left:{x}px;top:443px','#a02f2b','flex-start',h) for i,x in enumerate(X))
 +series('left:72px;top:173px','#10332a',h,'rgba(16,51,42,.28)')+dbtn('left:72px;top:588px','#10332a','rgba(16,51,42,.5)')
 +dnote('left:460px;width:520px;top:592px;text-align:center')+dcards(114,166,'#0d2f24','rgba(211,220,205,.5)'))
# mouse: hover lifts a card, one click plays it
def rep(s,a,b):
  assert s.count(a)==1,(s.count(a),a); return s.replace(a,b)
src2=open('logic.js').read()
src2=rep(src2,'if (this.state.sel === id) this.play(3, id); else this.setState({ sel: id });','this.play(3, id);')
src2=rep(src2,"this.setState({ sel: null, drag: null, note: reveal","this.setState({ hov: null, sel: null, drag: null, note: reveal")
src2=rep(src2,"phase: 'deck', sel: null","phase: 'deck', hov: null, sel: null")
src2=rep(src2,"three = id === 0;","three = id === 0, up = st.hov === id && this.can(id) && !st.drag;")
src2=rep(src2,"flip: `perspective(900px)","flip: `translateY(${up ? -LAYOUT.lift : 0}px) perspective(1400px)")
src2=rep(src2,"trf: calm ? 'none' : `transform 420ms ease ${a.wait || 0}ms`","trf: calm ? 'none' : `transform ${a.mine && st.phase === 'play' ? 170 : 420}ms ease ${a.wait || 0}ms`")
src2=rep(src2,"cur: this.can(id) ? 'grab' : 'default',","cur: this.can(id) ? 'pointer' : 'default',\n        enter: () => this.setState({ hov: id }), leave: () => { if (this.state.hov === id) this.setState({ hov: null }); },")
src2=rep(src2,"(st.sel !== null ? 'Tap again to play' : 'Your turn')","'Your turn'")
src2=rep(src2,"${st.sel === id ? ', lifted, tap to play' : ''}","")
for D in (A2,B2,C2):
  p=open(f"project/{D['file'].replace('-desktop','')}.dc.html").read()
  base={'Main-desktop':A,'Fan-desktop':B,'Row-desktop':C}[D['file']]
  consts=base['js'][:base['js'].index('class Component')].replace(base['lay'],D['lay']).replace(f"const W = {base['W']}, H = {base['H']}",f"const W = {D['W']}, H = {D['H']}")
  p=rep(p,base['js'],consts+src2); p=rep(p,base['body'],D['body']); p=rep(p,'width:844px;height:390px','width:1440px;height:900px'); p=rep(p,'"width":844,"height":390','"width":1440,"height":900'); p=rep(p,f"<title>{base['title']}</title>",f"<title>{D['title']}</title>")
  open(f"project/{D['file']}.dc.html",'w').write(p); D['js']=consts+src2
boards={}
for i,(D2,D) in enumerate(((A2,A),(B2,B),(C2,C))):
  boards[D2['file']+'.dc.html']=dict(x=0,y=i*1020,w=VW,h=VH,title=D2['title'],is_interactive=True)
  boards[D['file']+'.dc.html']=dict(x=1560,y=i*1020,w=844,h=390,title=D['title']+', phone',is_interactive=True)
cv=json.load(open('project/canvas.json')); cv['boards']=boards; cv['order']=list(boards); json.dump(cv,open('project/canvas.json','w'))
open('td.js','w').write('class DCLogic{constructor(p){this.props=p}}\n'+A2['js']+'\nmodule.exports=Component')
