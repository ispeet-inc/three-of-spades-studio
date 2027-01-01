// run the real timed flow with a fast clock
global.window={matchMedia:()=>({matches:true,addEventListener(){},removeEventListener(){}})};const C=require('./t.js');
const st=setTimeout;global.setTimeout=(f,ms)=>st(f,ms/40);
C.prototype.setState=function(s){Object.assign(this.state,s);this.renderVals()};C.prototype.forceUpdate=function(){this.renderVals()};
const c=new C({});c.componentDidMount();let deals=0;
const t=setInterval(()=>{if(c.state.phase=='over'){const g=c.g;console.log(c.state.note,c.state.shown,g.won,g.revealed);if(c.state.shown!=g.won[3]+(g.mate==3?0:g.won[g.mate])||g.won.reduce((a,b)=>a+b)!=250)throw 'bad';if(++deals==6){clearInterval(t);process.exit()}c.deal();return}
if(c.state.phase=='play'&&c.g.turn==3&&c.g.trick.length<4&&c.g.hands[3].length&&c.can(c.legal(3)[0])){const id=c.legal(3)[0];c.tap(id);c.tap(id)}},5)
