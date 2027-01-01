const fs=require('fs');const load=(f,seed)=>{const s=fs.readFileSync(f,'utf8').replace(/const SEED = .*?;/,'const SEED = '+seed+';');const m={exports:{}};new Function('module',s)(m);return new m.exports.Component({})};
const three=h=>h.some(i=>i%40===0),find=(f,ok)=>{for(let s=1;s<4000;s++){let c;try{c=load(f,s)}catch(e){continue}if(ok(c))return s}return null};
const out={bid:find('r3/t-Main-bid.js',c=>three(c.g.hands[3])&&c.g.bid>=170&&c.g.bidder!==3&&c.g.out.filter(Boolean).length<=1),
 trump:find('r3/t-Main-trump.js',c=>c.g.bidder===3&&c.g.bid>=185&&c.suitLen(c.g.hands[3]).every(n=>n)),
 play:find('r3/t-Main-desktop.js',c=>{const g=c.g,h=g.hands[3];if(!(three(h)&&g.revealed&&g.turn===3&&g.trick.length===3&&g.count===4&&g.bidder!==3&&h.length===6))return false;const l=c.legal(3).length,t=c.teamPoints(),a=g.won.reduce((x,y)=>x+y,0);return l>1&&l<5&&t>30&&a-t>=20&&!g.trick.some(t=>t.id===0)}),
 six:find('r3/t-Main-six.js',c=>c.g.revealed&&c.g.turn===5&&c.g.trick.length===5&&c.legal(5).length<8&&c.g.hands[5].length>7)};
fs.writeFileSync('r3/seeds.json',JSON.stringify(out));console.log(out);
