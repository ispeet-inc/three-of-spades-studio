// plays each board's own logic with a fake clock
const files=process.argv.slice(2);let bad=0;
for(const f of files){let now=0,q=[];global.setTimeout=(fn,ms)=>{const t={at:now+ms,fn};q.push(t);return t};global.clearTimeout=t=>{q=q.filter(x=>x!==t)};
 const {Component,N}=require(f);let made=0,mine=0,games=0;
 for(let round=0;round<6;round++){const c=new Component({});c.setState=o=>Object.assign(c.state,o);c.forceUpdate=()=>{};
  if(round)c.nextGame();let steps=0,saw=new Set();
  while(steps++<4000){const v=c.renderVals();saw.add(c.state.phase);
   if(v.summary)break;
   if(v.bidding&&!v.idle&&!q.length){const can=v.scale.filter(k=>!k.off);if(can.some(k=>!c.valid(k.n))||can.length!==v.scale.filter(k=>k.n>c.g.bid).length)throw 'scale offers a wrong bid';if(can.length&&Math.random()<.5&&c.g.bid<215){const k=can[Math.floor(Math.random()*Math.min(3,can.length))];k.tap();c.renderVals().sendAim();if(c.g.bid<k.n)throw 'scale bid lost';continue}const x=Math.random();if(x<.35&&!v.full)v.raise();else if(x<.8&&!v.full&&c.g.bid<220){v.openCustom();c.renderVals().more();c.renderVals().sendCustom();if(c.state.bad)throw 'bad custom'}else v.pass();continue}
   if(v.choosing&&!q.length){v.trumps[1].tap();v.choices[0].tap();c.renderVals().submit();continue}if(v.result){v.begin();continue}
   if(c.state.phase==='play'&&c.g.turn===N-1&&!q.length){const o=v.cards.filter(k=>!k.no&&k.label.startsWith('Play '));if(!o.length)throw f+' stuck';o[0].tap();continue}
   if(!q.length)throw f+' nothing to do in '+c.state.phase+' '+c.g.turn;
   q.sort((a,b)=>a.at-b.at);const t=q.shift();now=t.at;t.fn()}
  const tot=c.g.won.reduce((a,b)=>a+b,0),v=c.renderVals();if(!v.summary){bad++;console.log(f,'not over',c.state.phase)}
  games++;if(c.teamPoints()>=c.g.bid)made++;if(c.g.bidder===N-1)mine++;if(N===4&&tot!==250){bad++;console.log(f,'points',tot)}{const w=c.g.scores.filter(x=>x>0).length;if(N===4&&w!==2){bad++;console.log(f,'scores',c.g.scores)}}q=[]}
 console.log(f.split('/').pop(),games,'games, made',made,'mine',mine)}
console.log(bad?'BAD':'ok')
