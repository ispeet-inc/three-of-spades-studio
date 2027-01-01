// plays each board's own logic with a fake clock
const files=process.argv.slice(2);let bad=0;
for(const f of files){let now=0,q=[];global.setTimeout=(fn,ms)=>{const t={at:now+ms,fn};q.push(t);return t};global.clearTimeout=t=>{q=q.filter(x=>x!==t)};
 const {Component,N}=require(f);let made=0,mine=0,games=0;
 for(let round=0;round<6;round++){const c=new Component({});c.setState=o=>Object.assign(c.state,o);c.forceUpdate=()=>{};
  if(round)c.deal();let steps=0,saw=new Set();
  while(steps++<4000){const v=c.renderVals();saw.add(c.state.phase);
   if(v.over)break;
   if(v.yours&&!q.length){Math.random()<.7&&v.canBid&&c.g.bid<200?v.doBid():v.doPass();continue}
   if(v.choosing&&!q.length){v.ranks.find(r=>!r.off).tap();c.renderVals().confirm();continue}
   if(c.state.phase==='play'&&c.g.turn===N-1&&!q.length){const o=v.cards.filter(k=>!k.no&&k.label!=='Face-down card');if(!o.length)throw f+' stuck';o[0].tap();if(c.state.sel!==null)c.renderVals().cards.filter(k=>!k.no)[0].tap();continue}
   if(!q.length)throw f+' nothing to do in '+c.state.phase+' '+c.g.turn;
   q.sort((a,b)=>a.at-b.at);const t=q.shift();now=t.at;t.fn()}
  const tot=c.g.won.reduce((a,b)=>a+b,0),v=c.renderVals();if(!v.over){bad++;console.log(f,'not over',c.state.phase)}
  games++;if(v.result==='Bid made')made++;if(c.g.bidder===N-1)mine++;if(N===4&&tot!==250){bad++;console.log(f,'points',tot)}q=[]}
 console.log(f.split('/').pop(),games,'games, made',made,'mine',mine)}
console.log(bad?'BAD':'ok')
