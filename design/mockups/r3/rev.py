import json,subprocess
src=open('build.py').read(); exec(src[:src.index("def cards(")])   # PIPS, pip, FR
LOGIC=open('r3/logic.js').read().replace('g.revealed && g.count >= STOP','!g.revealed && g.count >= 1 && g.hands[ME].includes(g.mateCard) && this.legal(ME).includes(g.mateCard)'); OUT='r3/rev/'
SANS="'DM Sans',system-ui,sans-serif"
T=dict(ink='#f2ecdf',soft='#b9c8bc',mute='#8aa093',plate='#0f3126',line='rgba(217,191,133,.34)',on='#e0c68c',onInk='#10281f',red='#f0968a',blue='#94c3e6',cardRed='#a8322d',cardBlack='#1f211e',veil='#06150f')
def svg(d,s,ink,fill=False,vb=24): return f'<svg aria-hidden="true" viewBox="0 0 {vb} {vb}" width="{s}" height="{s}" style="display:block;flex:none"><path d="{d}" fill="{ink if fill else "none"}" stroke="{ink}" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"></path></svg>'
CROWN="M3 7l4.500 4L12 4.500 16.500 11 21 7l-2 11H5z"; STAR="M12 3l2.700 5.700 6.300.8-4.600 4.300 1.200 6.200L12 17l-5.600 3 1.200-6.200L3 9.500l6.300-.8z"
def If(v,inner,hint='false'): return f'<sc-if value="{{{{{v}}}}}" hint-placeholder-val="{{{{{hint}}}}}">{inner}</sc-if>'
def box(style,inner='',attr=''): return f'<div{attr} style="{style}">{inner}</div>'
def at(style,inner='',attr=''): return box('position:absolute;'+style,inner,attr)
def btn(label,click,style,primary=False,extra=''):
  c=f'background:{T["on"]};color:{T["onInk"]};border:1px solid {T["on"]}' if primary else f'background:rgba(6,21,15,.28);color:{T["ink"]};border:1px solid {T["line"]}'
  return f'<button type="button" class="b" onClick="{{{{{click}}}}}" {extra} style="box-sizing:border-box;border-radius:4px;padding:0 14px;cursor:pointer;font-family:{SANS};font-weight:600;white-space:nowrap;{c};{style}">{label}</button>'
def plate(p,x,y,d):
  f,s=(16,13) if d else (14,12)
  return at(f'left:{x}px;top:{y}px;transform:translate(-50%,-50%);z-index:15',box(f'box-sizing:border-box;min-width:{124 if d else 88}px;height:{52 if d else 40}px;padding:0 {14 if d else 9}px;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:{2 if d else 0}px;background:{T["plate"]};border:1px solid {{{{{p}.line}}}};border-radius:4px;animation:{{{{{p}.pulse}}}};transition:border-color 300ms ease;white-space:nowrap',
   box(f'display:flex;align-items:center;gap:6px;font-size:{f}px;line-height:{f+4}px;font-weight:600;color:{{{{{p}.ink}}}};transition:color 300ms ease',f'<span>{{{{{p}.name}}}}</span>'+If(p+'.crown',svg(CROWN,f-1,T['on'])))
   +box(f'display:flex;align-items:center;gap:8px;font-size:{s}px;line-height:{s+4}px;font-weight:500',f'<sc-if value="{{{{{p}.team}}}}" hint-placeholder-val="{{{{false}}}}"><span style="color:{{{{{p}.teamInk}}}}">{{{{{p}.team}}}}</span></sc-if><span style="color:{{{{{p}.subInk}}}};font-variant-numeric:tabular-nums">{{{{{p}.sub}}}}</span>'+If(p+'.mate',f'<span role="img" aria-label="Your teammate" title="Teammate">{svg(STAR,s,"#9fd6a8",True)}</span>'))))
def contract(x,y,d):
  f,h,w,l=(14,28,176,84) if d else (12,20,128,70); r=lambda a,b:box(f'display:flex;align-items:center;height:{h}px;font-size:{f}px',f'<span style="width:{l}px;color:{T["soft"]}">{a}</span>{b}')
  num=f'font-weight:600;font-variant-numeric:tabular-nums'
  bar=box(f'height:2px;margin:{5 if d else 2}px 0 {8 if d else 4}px;background:rgba(217,191,133,.2)',box(f'height:2px;background:{T["on"]};transform-origin:left;transform:{{{{along}}}}'))
  return at(f'left:{x}px;top:{y}px;width:{w}px',r('Series:',f'<span style="{num}">{{{{series}}}}</span>')+bar
   +If('notSet',box(f'font-size:{f}px;line-height:{h-4}px;color:{T["soft"]};white-space:nowrap','Starting Player:'+(' ' if d else '<br>')+'<span style="font-weight:600;color:%s">{{opener}}</span>'%T['ink']))
   +If('set',r('Trump:',f'<span role="img" aria-label="{{{{trumpName}}}}">{pip("trumpPip","trumpInk",f+3)}</span>')+r('Teammate:',f'<span role="img" aria-label="{{{{mateLabel}}}}" style="display:flex;align-items:center;gap:5px"><span style="{FR};font-size:{f+4}px;font-weight:600;line-height:1">{{{{mateRank}}}}</span>{pip("matePip","mateInk",f)}</span>')+r('Bid:',f'<span style="{num}">{{{{bid}}}}</span>'),'true'))
def scores(x,y,d):
  b,l,ic=(30,13,40) if d else (21,12,36)
  one=lambda v,n,c:box('text-align:center;min-width:%dpx'%(56 if d else 40),box(f'{FR};font-weight:600;font-size:{b}px;line-height:{b+2}px;font-variant-numeric:lining-nums tabular-nums;color:{c};animation:{{{{popped}}}}',f'{{{{{v}}}}}')+box(f'font-size:{l}px;line-height:{l+5}px;color:{T["soft"]}',n))
  icon='<svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" style="display:block"><path d="M5 20v-7M12 20V4M19 20v-11" stroke="{{boardInk}}" stroke-width="2.400" stroke-linecap="round" fill="none"></path></svg>'
  head=at(f'right:{x}px;top:{y}px;display:flex;align-items:flex-start;gap:{16 if d else 10}px;z-index:30',If('show',box(f'display:flex;gap:{12 if d else 6}px;animation:rise 500ms ease-out',one('team1','Team 1',T['on'])+one('team2','Team 2',T['blue']),' aria-live="polite"'),'true')
   +f'<button type="button" class="b" onClick="{{{{toggle}}}}" aria-expanded="{{{{open}}}}" aria-label="{{{{boardTip}}}}" title="{{{{boardTip}}}}" style="width:{ic}px;height:{ic}px;padding:0;display:flex;align-items:center;justify-content:center;border:1px solid {{{{boardLine}}}};border-radius:4px;background:rgba(6,21,15,.28);cursor:pointer">{icon}</button>')
  w,f=(260,14) if d else (220,13)
  rows=f'<sc-for list="{{{{ranks}}}}" as="q" hint-placeholder-count="4">'+box(f'display:flex;justify-content:space-between;font-size:{f}px;line-height:{30 if d else 25}px;color:{{{{q.ink}}}}','<span>{{q.name}}</span><span style="font-variant-numeric:tabular-nums;font-weight:600">{{q.pts}}</span>')+'</sc-for>'
  return head+at(f'right:{x}px;top:{y+ic+8}px;width:{w}px;box-sizing:border-box;padding:{14 if d else 10}px 16px;background:{T["plate"]};border:1px solid {T["line"]};border-radius:4px;box-shadow:0 12px 32px rgba(0,0,0,.35);z-index:80;opacity:{{{{boardOp}}}};transform:{{{{boardTf}}}};visibility:{{{{boardVis}}}};transition:{{{{boardTr}}}}',box(f'font-size:{f+1}px;font-weight:600;line-height:20px','Series Scoreboard')+box(f'font-size:12px;line-height:18px;color:{T["soft"]};margin-bottom:6px','{{done}}')+rows)
def bidpanel(x,y,d):
  big,f,h,w=(68,14,42,400) if d else (38,12,40,330); rs=52 if d else 38
  sq=f'width:{h}px;height:{h}px;padding:0;font-size:{f+5}px'; H=f'height:{h}px;font-size:{f+1}px;min-width:{76 if d else 62}px'
  ring=box(f'position:relative;width:{rs}px;height:{rs}px',f'<svg aria-hidden="true" viewBox="0 0 50 50" width="{rs}" height="{rs}" style="display:block;transform:rotate(-90deg)"><circle cx="25" cy="25" r="22" fill="none" stroke="rgba(217,191,133,.2)" stroke-width="2.500"></circle><circle cx="25" cy="25" r="22" fill="none" stroke="{{{{ringInk}}}}" stroke-width="2.500" stroke-dasharray="138.200" stroke-dashoffset="{{{{ring}}}}" style="transition:{{{{ringTr}}}}"></circle></svg>'+at(f'inset:0;display:flex;align-items:center;justify-content:center;font-size:{f}px;font-weight:600;font-variant-numeric:tabular-nums','{{left}}'))
  lab=box(f'font-size:{f-1 if d else 12}px;line-height:18px;color:{T["soft"]}','Current Bid'); num=box(f'{FR};font-weight:500;font-size:{big}px;line-height:{big}px;letter-spacing:-.02em;font-variant-numeric:lining-nums','{{bid}}'); by=box(f'font-size:{f+1}px;line-height:20px;color:{T["ink"]};white-space:nowrap','{{holder}}')
  head=box('display:flex;flex-direction:column;align-items:center;gap:4px',lab+num+by+box('margin-top:10px',ring),' aria-live="polite"') if d else box('display:flex;align-items:center;justify-content:center;gap:16px;height:80px',box('text-align:center',lab+num+by)+ring)
  simple=If('simple',box(f'display:flex;justify-content:center;gap:{10 if d else 8}px;opacity:{{{{idleOp}}}};transition:opacity 200ms ease',btn('{{plus}}','raise',H,True,'aria-label="Raise by {{plus}}" disabled="{{full}}"')+btn('Custom Bid','openCustom',H,False,'disabled="{{full}}"')+btn('Pass','pass',H+f';color:{T["red"]};border-color:rgba(240,150,138,.45)',False,'disabled="{{idle}}"')),'true')
  inp=f'<input type="text" inputmode="numeric" aria-label="Custom Bid" value="{{{{amount}}}}" onChange="{{{{typed}}}}" onKeyDown="{{{{keyed}}}}" {"" if d else "readonly"} style="box-sizing:border-box;width:{72 if d else 60}px;height:{h}px;text-align:center;background:rgba(6,21,15,.4);border:1px solid {{{{boxLine}}}};border-radius:4px;color:{T["ink"]};font:600 {f+4}px {SANS};font-variant-numeric:tabular-nums">'
  custom=If('custom',box(f'display:flex;justify-content:center;gap:{8 if d else 6}px',btn('Cancel','closeCustom',f'height:{h}px;font-size:{f+1}px;margin-right:{8 if d else 2}px')+btn('&minus;','less',sq,False,'aria-label="Lower"')+inp+btn('+','more',sq,False,'aria-label="Higher"')+btn('Bid','sendCustom',f'height:{h}px;font-size:{f+1}px;min-width:{64 if d else 56}px;margin-left:{8 if d else 2}px',True))+box(f'margin-top:{8 if d else 4}px;font-size:{13 if d else 12}px;line-height:16px;white-space:nowrap;color:{{{{hintInk}}}}','{{hint}}',' role="status"'))
  ended=If('ended',at(f'left:{x-w/2:g}px;top:{y+(52 if d else 18)}px;width:{w}px;text-align:center;z-index:70;animation:rise 400ms ease-out',box(f'font-size:{f}px;line-height:20px;color:{T["soft"]}','Bidding Complete!')+box(f'{FR};font-weight:500;font-size:{34 if d else 22}px;line-height:{46 if d else 30}px;white-space:nowrap','{{setsTrump}}')+box(f'font-size:{f+2}px;line-height:24px;color:{T["on"]}','Final Bid: {{bid}}')+box(f'font-size:{f}px;line-height:22px;color:{T["soft"]}','Get ready to play!'),' role="status"'))
  return If('bidding',at(f'left:{x-w/2:g}px;top:{y}px;width:{w}px;text-align:center;z-index:70',head+box(f'margin-top:{18 if d else 8}px',simple+custom)))+ended
def mini(d):
  w,h=(46,66) if d else (42,58)
  return f'<sc-for list="{{{{choices}}}}" as="r" hint-placeholder-count="8"><button type="button" class="m" aria-label="{{{{r.label}}}}" aria-pressed="{{{{r.on}}}}" onClick="{{{{r.tap}}}}" style="width:{w}px;height:{h}px;flex:none;padding:0;border:0;border-radius:4px;background:#fbf7ee;color:{{{{r.ink}}}};box-shadow:{{{{r.ring}}}},0 2px 6px rgba(0,0,0,.25);transform:{{{{r.tf}}}};cursor:pointer;transition:transform 200ms ease,box-shadow 200ms ease;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px"><span style="{FR};font-weight:600;font-size:{22 if d else 19}px;line-height:1">{{{{r.rank}}}}</span>{pip("r.pip","r.ink",15 if d else 13)}</button></sc-for>'
def trump(x,y,d):
  w,p=(560,24) if d else (560,14); f,h=(14,42) if d else (13,40)
  opts=lambda l,k:box(f'display:flex;gap:8px;flex:1',f'<sc-for list="{{{{{l}}}}}" as="{k}" hint-placeholder-count="4"><button type="button" class="b" aria-pressed="{{{{{k}.on}}}}" onClick="{{{{{k}.tap}}}}" style="flex:1;height:{h}px;padding:0 6px;display:flex;align-items:center;justify-content:center;gap:8px;border-radius:4px;background:rgba(6,21,15,.28);border:1px solid {{{{{k}.line}}}};color:{{{{{k}.fg}}}};font:600 {f}px {SANS};cursor:pointer">{pip(k+".pip",k+".ink",f+3)}<span>{{{{{k}.label}}}}</span></button></sc-for>')
  sub=btn('Submit','submit',(f'width:100%;height:46px;font-size:16px;margin-top:20px' if d else f'height:36px;font-size:14px')+';opacity:{{readyOp}}',True,'disabled="{{unready}}"')
  title=f'<span style="{FR};font-weight:600;font-size:{24 if d else 18}px;line-height:{32 if d else 36}px">Choose Trump &amp; Teammate Card</span>'; L=lambda t,m:box(f'font-size:{f}px;font-weight:600;line-height:20px;margin:{m}px 0 8px',t)
  row=lambda t,o,m:box(f'display:flex;align-items:center;margin-top:{m}px',box(f'width:78px;font-size:12px;line-height:15px;font-weight:600',t)+o)
  cards=box(f'display:flex;justify-content:center;gap:{8 if d else 10}px;height:{74 if d else 64}px;align-items:flex-end;margin-top:{12 if d else 6}px',mini(d))
  body=box('text-align:center',title)+L('Trump Suite',16)+opts('trumps','u')+L('Choose Teammate Card',20)+opts('suits','v')+cards+sub if d else box('display:flex;justify-content:space-between;align-items:center',title+sub)+row('Trump Suite',opts('trumps','u'),6)+row('Teammate Card',opts('suits','v'),6)+cards
  return If('choosing',at(f'left:{x-w/2:g}px;top:{y}px;width:{w}px;box-sizing:border-box;padding:{p}px;background:{T["plate"]};border:1px solid {T["line"]};border-radius:6px;box-shadow:0 20px 50px rgba(0,0,0,.4);z-index:92;animation:rise 300ms ease-out',body,' role="dialog" aria-label="Choose Trump &amp; Teammate Card"'))
PANEL=f'box-sizing:border-box;background:{T["plate"]};border:1px solid {T["line"]};border-radius:6px;box-shadow:0 20px 50px rgba(0,0,0,.4);z-index:92;animation:rise 300ms ease-out;text-align:center'
def result(x,y,d):
  w,p=(360,24) if d else (330,14); f=14 if d else 13
  cell=lambda a,b:box(f'flex:1;padding:{12 if d else 6}px;border:1px solid {T["line"]};border-radius:4px',box(f'font-size:13px;line-height:18px;color:{T["soft"]}',a)+box('height:30px;display:flex;align-items:center;justify-content:center;gap:6px',b))
  return If('result',at(f'left:{x-w/2:g}px;top:{y}px;width:{w}px;padding:{p}px;{PANEL}',box(f'font-size:{f}px;line-height:20px;color:{T["soft"]}','Bidding Complete!')
   +box(f'display:flex;align-items:center;justify-content:center;gap:10px;margin-top:{6 if d else 0}px;{FR};font-weight:600;font-size:{28 if d else 21}px;line-height:{38 if d else 28}px',svg(CROWN,18,T['on'])+'<span>{{winnerName}}</span>'+svg(CROWN,18,T['on']))
   +box(f'font-size:{f+1}px;line-height:22px;color:{T["on"]}','Winning bid: {{bid}}')+box(f'display:flex;gap:10px;margin:{18 if d else 8}px 0',cell('Trump Suite',f'<span role="img" aria-label="{{{{trumpName}}}}">{pip("trumpPip","trumpInk",22)}</span>')+cell('Teammate Card',f'<span style="{FR};font-weight:600;font-size:22px;line-height:1">{{{{mateRank}}}}</span>'+pip('matePip','mateInk',18)))
   +btn('Let&rsquo;s Begin!','begin',f'width:100%;height:{46 if d else 40}px;font-size:{16 if d else 14}px',True),' role="dialog" aria-label="Bidding Complete!"'))
def summary(x,y,d,n):
  w,p=(440,16) if d else (600,14)
  rows=f'<sc-for list="{{{{rows}}}}" as="q" hint-placeholder-count="4">'+box(f'margin-top:{10 if d and n<5 else 8}px;text-align:left',box(f'display:flex;align-items:baseline;gap:8px;font-size:{15 if d else 13}px;line-height:{22 if d else 18}px;color:{{{{q.ink}}}}','<span style="font-weight:600">{{q.name}}</span><span style="font-size:%dpx;color:%s">{{q.plus}}</span><span style="margin-left:auto;font-weight:600;font-variant-numeric:tabular-nums">{{q.pts}}</span>'%(13 if d else 12,T['on']))
    +box(f'display:flex;height:4px;margin-top:3px;border-radius:2px;overflow:hidden;background:rgba(217,191,133,.14)',f'<span style="width:{{{{q.was}}}};background:{T["blue"]}"></span><span style="width:{{{{q.now}}}};background:{T["on"]};transform-origin:left;animation:grow 900ms ease-out 300ms both"></span>'))+'</sc-for>'
  title=box(f'{FR};font-weight:600;font-size:{30 if d else 21}px;line-height:{40 if d else 28}px','{{sumTitle}}'); head=box(f'font-size:13px;line-height:18px;color:{T["soft"]}','{{sumHead}}')
  nxt=If('going',box(f'font-size:13px;line-height:18px;color:{T["soft"]}','Next Game Starting Soon')+box(f'{FR};font-weight:600;font-size:{30 if d else 28}px;line-height:40px;font-variant-numeric:lining-nums tabular-nums;color:{T["on"]}','{{left}}')+box('font-size:13px;line-height:18px;color:'+T['ink'],'{{starts}}')+btn('Start now','nextGame','height:38px;font-size:14px;margin-top:8px'))+If('over',box(f'font-size:14px;line-height:20px;margin-bottom:10px;color:{T["soft"]}','Ready for Another Series?')+box('display:flex;gap:10px;justify-content:center',btn('Play Again','nextGame','height:42px;font-size:14px',True)+btn('Main Menu','nextGame','height:42px;font-size:14px')))
  body=title+head+rows+box(f'margin-top:16px;padding-top:12px;border-top:1px solid {T["line"]}',nxt) if d else box('display:flex;gap:24px;align-items:center',box('flex:1',title+head+rows)+box(f'width:190px;padding-left:20px;border-left:1px solid {T["line"]}',nxt))
  return If('summary',at(f'left:{x-w/2:g}px;top:{y}px;width:{w}px;padding:{p}px {p+4}px;{PANEL}',body,' role="dialog" aria-label="{{sumTitle}}"'))
def cardface(W,H,rank,ix,iy,small,bigp,br,bb,three=None,v=None):
  # The big suit sits fully under the next card, so an overlap never cuts through it
  k='c' if v is None else v
  gold=f'<span style="position:absolute;left:{ix}px;top:{iy+round(rank*.95)+round(rank*.14)+small+3}px;width:{round(rank*.95)}px;text-align:center;font:600 {12 if rank<30 else 13}px/16px DM Sans,system-ui,sans-serif;color:#94691b;opacity:{{{{{k}.three}}}}">30</span>' if three is None else three
  return f'{gold}<span style="position:absolute;left:{ix}px;top:{iy}px;width:{round(rank*.95)}px;display:flex;flex-direction:column;align-items:center;gap:{round(rank*.14)}px"><span style="{FR};font-weight:600;font-size:{rank}px;line-height:.95;letter-spacing:-.06em">{{{{{k}.rank}}}}</span>{pip(k+".pip",k+".ink",small)}</span><span style="position:absolute;right:{br}px;bottom:{bb}px">{pip(k+".pip",k+".ink",bigp)}</span>'
def cardset(W,H,d):
  R=5 if d else 4; face=cardface(W,H,30,8,9,15,35,8,10) if d else cardface(W,H,27,7,8,14,21,6,8)
  bk='#1c5140'
  return f'''<sc-for list="{{{{cards}}}}" as="c" hint-placeholder-count="10">
<button type="button" class="c" aria-label="{{{{c.label}}}}" disabled="{{{{c.off}}}}" aria-disabled="{{{{c.no}}}}" onClick="{{{{c.tap}}}}" onPointerEnter="{{{{c.enter}}}}" onPointerLeave="{{{{c.leave}}}}" onPointerDown="{{{{c.down}}}}" onPointerMove="{{{{c.move}}}}" onPointerUp="{{{{c.up}}}}" onPointerCancel="{{{{c.cancel}}}}" style="position:absolute;left:0;top:0;width:{W}px;height:{H}px;margin:0;padding:0;border:0;background:none;touch-action:none;user-select:none;-webkit-user-select:none;cursor:{{{{c.cur}}}};transform:{{{{c.tf}}}};transition:{{{{c.tr}}}};z-index:{{{{c.z}}}};opacity:{{{{c.op}}}}">
<span style="position:absolute;inset:0;display:block;transform-style:preserve-3d;transform:{{{{c.flip}}}};transition:{{{{c.trf}}}}">
<span style="position:absolute;inset:0;display:block;border-radius:{R}px;overflow:hidden;background:#fbf7ee;color:{{{{c.ink}}}};box-shadow:0 0 0 1px rgba(31,33,30,.16),-3px 2px 8px rgba(6,21,15,.22),0 6px 14px rgba(6,21,15,.2);backface-visibility:hidden;-webkit-backface-visibility:hidden">{face}
<span style="position:absolute;inset:0;background:#3a3a30;opacity:{{{{c.dim}}}};transition:opacity 250ms ease"></span><span style="position:absolute;inset:0;border-radius:{R}px;background:rgba(224,198,140,.14);box-shadow:inset 0 0 0 2px #d2a951;opacity:{{{{c.glow}}}};transition:opacity 300ms ease"></span></span>
<span style="position:absolute;inset:0;display:block;border-radius:{R+3}px;background:{bk};box-shadow:0 0 0 2px #0f3126,inset 0 0 0 6px {bk},inset 0 0 0 9px rgba(224,198,140,.5),0 4px 10px rgba(0,0,0,.25);transform:rotateY(180deg);backface-visibility:hidden;-webkit-backface-visibility:hidden"></span>
</span></button>
</sc-for>'''
def felt(x,y,w,h): return at(f'left:{x}px;top:{y}px;width:{w}px;height:{h}px;box-sizing:border-box;background:radial-gradient(100% 110% at 50% 40%,#20573f 0%,#194937 60%,#143d2f 100%);border:1px solid rgba(217,191,133,.4);border-radius:6px;box-shadow:0 0 0 9px #0e2e23,0 0 0 10px rgba(217,191,133,.2),0 20px 50px rgba(0,0,0,.28)','',' aria-hidden="true"')
HELMET='''<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600&family=Fraunces:opsz,wght@9..144,500;9..144,600&display=swap">
<style>
body{margin:0}
@keyframes turn{0%,100%{box-shadow:0 0 0 0 rgba(224,198,140,.0)}50%{box-shadow:0 0 0 4px rgba(224,198,140,.22)}}
@keyframes rise{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
@keyframes pop{0%,100%{transform:scale(1)}50%{transform:scale(1.15)}}
@keyframes grow{from{transform:scaleX(0)}to{transform:none}}
.b{transition:background 200ms ease,border-color 200ms ease,transform 150ms ease,filter 200ms ease}
.b:not(:disabled):hover{filter:brightness(1.12);border-color:#e0c68c}
.b:not(:disabled):active{transform:scale(.96)}
.b:disabled{cursor:default}
.m:hover{transform:translateY(-3px)}
button:focus-visible,input:focus-visible{outline:2px solid #e0c68c;outline-offset:3px}
@media (prefers-reduced-motion:reduce){*{animation-duration:1ms!important}}
</style>'''
def layout(d,n):
  six=n==6; b=''; names=['Dumbledore','Skanda','Amy Santiago','Natasha','Chandler Bing','You'] if six else ['Dumbledore','Amy Santiago','Chandler Bing','You']
  if d:
    W,H,VW,VH=88,128,1440,900; s=.82; cx,cy=720,352
    if six: F=(260,112,920,480); P=[(260,420),(440,112),(720,112),(1000,112),(1180,420),(720,592)]; K=[(560,398),(618,290),(720,262),(822,290),(880,398),(720,440)]; R=[-10,-6,0,6,10,-2]; s=.74; cy=350; g=8
    else: F=(320,112,800,480); P=[(320,352),(720,112),(1120,352),(720,592)]; K=[(620,350),(720,288),(820,350),(720,414)]; R=[-8,2,8,-3]; g=10
    b+=felt(*F)+contract(48,36,True)+scores(48,36,True)
    backs=[dict(x=x,y=y-52,s=.36,gap=g) for x,y in P[:-1]]+[None]
    hand=dict(x=720,y=726,gap=44); b+=bidpanel(720,186,True)+trump(720,150,True)+result(720,190,True)+summary(720,150 if not six else 60,True,n); ny=520; nf=16
  else:
    W,H,VW,VH=72,104,844,390; s=.72; cx,cy=422,132; P=[(196,132),(422,30),(648,132),(422,238)]; K=[(362,132),(422,104),(482,132),(422,160)]; R=[-8,2,8,-3]
    b+=felt(196,30,452,208)+contract(52,12,False)+scores(52,12,False)
    backs=[dict(x=196,y=92,s=.32,gap=6),dict(x=524,y=30,s=.28,gap=5),dict(x=648,y=92,s=.32,gap=6),None]
    hand=dict(x=422,y=322,gap=44); b+=bidpanel(422,62,False)+trump(422,8,False)+result(422,22,False)+summary(422,40,False,n); ny=0; nf=13
  L=dict(c=dict(x=cx,y=cy),plate=[dict(x=x,y=y) for x,y in P],trick=[dict(x=x,y=y,r=r,s=s) for (x,y),r in zip(K,R)],backs=backs,hand=hand)
  b+=''.join(plate(f'p{i}',x,y,d) for i,(x,y) in enumerate(P))+cardset(W,H,d)
  note='<span style="font-weight:600">{{note}}</span><span style="color:%s;font-weight:600;font-variant-numeric:tabular-nums">{{gain}}</span>'%T['on']
  b+=at((f'left:{cx-220}px;width:440px;top:{ny}px;justify-content:center' if d else 'left:52px;top:252px;width:230px;flex-direction:column;justify-content:flex-start')+f';display:flex;gap:{10 if d else 0}px;font-size:{nf}px;line-height:{nf+6}px;opacity:{{{{noteOp}}}};transition:{{{{noteTr}}}};z-index:75;pointer-events:none',note,' role="status"')
  b+=at(f'inset:0;background:{T["veil"]};opacity:{{{{veil}}}};transition:{{{{veilTr}}}};pointer-events:none;z-index:18','',' aria-hidden="true"')
  return L,b,W,H,VW,VH,names
def page(fn,title,VW,VH,body,js,inter=True):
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
{HELMET}
</helmet>
{body}
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":{VW},"height":{VH}}}}}'>
{js}</script>
</body>
</html>
'''
  open(OUT+fn+'.dc.html','w').write(html); e=dict(w=VW,h=VH,title=title)
  if inter: e['is_interactive']=True
  return e
ROOT=f'font-family:{SANS};background:#0b251c;color:{T["ink"]}'
def board(fn,title,d,n,start,seed,stop=4):
  L,b,W,H,VW,VH,names=layout(d,n)
  C=dict(N=n,ME=n-1,DECKS=2 if n>4 else 1,HAND=13 if n>4 else 10,TOP=490 if n>4 else 250,START=start,STOP=stop,DESK=d,W=W,H=H,DIM=.2,VEIL=.35 if d else .9,SEED=seed,NAMES=names,SUITS=['Spades','Hearts','Clubs','Diamonds'],PIPS=PIPS,THEME=T,LAYOUT=L)
  js=''.join(f'const {k} = {json.dumps(v)};\n' for k,v in C.items())+LOGIC
  open(f'r3/rev/t-{fn}.js','w').write('class DCLogic{constructor(p){this.props=p}}\n'+js+'\nmodule.exports={Component,LAYOUT,W,H,N,ME}')
  return page(fn,title,VW,VH,f'<main onPointerMove="{{{{wake}}}}" onPointerDown="{{{{wake}}}}" style="position:relative;width:{VW}px;height:{VH}px;overflow:hidden;{ROOT}">\n<h1 style="position:absolute;width:1px;height:1px;margin:0;overflow:hidden;clip-path:inset(50%)">Three of Spades table</h1>\n{b}\n</main>',js)
REV=int(__import__('sys').argv[1])
SEEDS=json.load(open('r3/seeds.json')) if __import__('os').path.exists('r3/seeds.json') else {}
def threes():
  opts=[('B','Fine gold frame','<span style="position:absolute;inset:4px;border:1.5px solid #bd9140;border-radius:3px"></span>',None),('A','A small 30, used above','<span style="position:absolute;left:8px;top:62px;width:28px;text-align:center;font:600 13px/16px '+SANS.replace("'",'')+';color:#94691b">30</span>',None),('C','Gold spades','','#a9781f'),('D','No mark','',None)]
  opts=[opts[1],opts[0],*opts[2:]]
  fan=lambda i,extra,ink:''.join(box(f'position:absolute;left:{k*44}px;top:0;width:88px;height:128px;border-radius:5px;background:#fbf7ee;color:#1f211e;box-shadow:0 0 0 1px rgba(31,33,30,.16),-3px 2px 8px rgba(6,21,15,.22)',(extra if k==1 else '')+cardface(88,128,30,8,9,15,35,8,10,'','k%d%d'%(i,k))) for k in range(3))
  vals={}
  for i,(l,t,e,ink) in enumerate(opts):
    for k,(r,s) in enumerate((('K',1),('3',0),('5',0))): vals[f'k{i}{k}']=dict(rank=r,pip=PIPS[s],ink='#a8322d' if s else (ink if ink and k==1 else '#1f211e'))
  body=f'<main style="box-sizing:border-box;width:1440px;height:300px;padding:44px 64px;{ROOT}"><div style="display:grid;grid-template-columns:repeat(4, minmax(0, 1fr));gap:48px">'+''.join(box('display:flex;flex-direction:column;gap:22px',box('position:relative;height:128px',fan(i,e,ink))+box('font-size:16px;line-height:24px;font-weight:600',f'{l}. {t}')) for i,(l,t,e,ink) in enumerate(opts))+'</div></main>'
  return page('Main-three','Marking the 3 of Spades',1440,300,body,'class Component extends DCLogic { renderVals() { return '+json.dumps(vals)+'; } }\n',False)
B={}
def add(fn,x,y,e): B[fn+'.dc.html']=dict(x=x,y=y,page='r3',**e)
S=lambda k:SEEDS.get(k,2)
add('Main-bid',0,0,board('Main-bid','Club table, bidding',True,4,'bid',S('bid')))
add('Main-trump',1520,0,board('Main-trump','Club table, you won the bid',True,4,'trump',S('trump')))
add('Main-desktop',0,1020,board('Main-desktop','Club table, your turn',True,4,'play',REV))
add('Main-summary',1520,1020,board('Main-summary','Club table, end of a game',True,4,'summary',REV))
add('Main-three',0,2040,threes())
add('Main-bid-phone',0,2460,board('Main-bid-phone','Club table, phone bidding',False,4,'bid',S('bid')))
add('Main',924,2460,board('Main','Club table, phone',False,4,'play',REV))
add('Main-trump-phone',1848,2460,board('Main-trump-phone','Club table, phone, you won the bid',False,4,'trump',S('trump')))
add('Main-six',0,2970,board('Main-six','Club table, 6 players',True,6,'play',S('six'),3))
old=json.load(open('r2/project/canvas.json')); cv=dict(old); cv['pages']=[dict(id='r3',name='Round 3, Club table'),dict(id='r2',name='Round 2')]
for f,e in old['boards'].items():
  if not f.startswith('Main'): B[f]=dict(e,page='r2',y=e['y'] if f.startswith('Mix') else e['y']-1060)
cv['boards']=B; cv['order']=list(B); json.dump(cv,open(OUT+'canvas.json','w'))
