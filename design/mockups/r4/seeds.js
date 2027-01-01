const fs=require('fs');const load=(f,seed)=>{const s=fs.readFileSync(f,'utf8').replace(/const SEED = .*?;/,'const SEED = '+seed+';');const m={exports:{}};new Function('module',s)(m);return new m.exports.Component({})};
const three=h=>h.some(i=>i%40===0),find=(f,ok)=>{for(let s=1;s<4000;s++){let c;try{c=load(f,s)}catch(e){continue}if(ok(c))return s}return null};
const base=(c)=>{const g=c.g;return !g.revealed&&g.turn===3&&g.trick.length>=2&&g.count<=5&&g.bidder!==3&&g.hands[3].some(i=>i%40===g.mateCard)&&c.legal(3).includes(g.mateCard)};
const good=(c)=>{const g=c.g,l=c.legal(3).length;return g.trick.length===3&&l>=2&&l<g.hands[3].length&&g.won[g.bidder]>=20&&g.won.filter(Boolean).length>=2};
let n=0;for(let s=1;s<4000;s++){try{if(base(load('r4/t-New-rail.js',s)))n++}catch(e){}}
const out={bid:5,play:find('r4/t-New-rail.js',c=>base(c)&&good(c)&&three(c.g.hands[3]))||find('r4/t-New-rail.js',c=>base(c)&&good(c))||find('r4/t-New-rail.js',base)};
fs.writeFileSync('r4/seeds.json',JSON.stringify(out));console.log(n,out);
