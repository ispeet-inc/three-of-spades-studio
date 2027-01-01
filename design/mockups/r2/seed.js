const fs=require('fs');
for(const [f,k] of [['Main-six','play'],['Main-bid','bid']]){
 const src=fs.readFileSync(`r2/t-${f}.js`,'utf8');let hit=[];
 for(let s=1;s<900&&hit.length<3;s++){const m={};new Function('module',src.replace(/const SEED = \d+/,'const SEED = '+s))(m);const {Component,N}=m.exports;const c=new Component({}),g=c.g,l=c.legal(N-1);
  if(k==='play'){const pts=g.trick.reduce((a,t)=>a+c.card(t.id).pts,0);if(g.count===3&&g.turn===N-1&&g.trick.length>=N-2&&l.length>=2&&l.length<=5&&!g.revealed&&c.state.shown>=40&&pts>=10)hit.push([s,c.state.shown,l.length])}
  else {const h=c.suitLen(g.hands[3]);if(g.bid>=170&&g.out.filter(Boolean).length===1&&Math.min(...h)>0)hit.push([s,g.bid,g.calls])}}
 console.log(f,JSON.stringify(hit))}
