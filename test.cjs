const Puzzle=require('./puzzle.js'),assert=require('node:assert/strict');
let seed=13;
const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
const g=new Puzzle(rand);
const reset=()=>g.board.forEach((t,i)=>Object.assign(t,{type:((i>>3)+i%8)%6,clear:0,offset:0}));
reset();assert(!g.hasMove());
g.active=true;g.combo=1;g.grace=.8;
for(let i=0;i<96;i++)g.step(1/120);
assert(g.shuffle>0);
for(let i=0;i<120;i++)g.step(1/120);
assert(g.hasMove());
reset();for(const i of [0,1,10])g.board[i].type=5;
g.board[0].clear=.3;assert(!g.legal(2,10));
g.board[0].clear=0;g.board[0].offset=-1;assert(!g.legal(2,10));
g.board[0].offset=0;assert(g.swap(2,10));
const old=g.board[0];g.board[8].clear=.12;
for(let i=0;i<32;i++)g.step(1/120);
assert(old.clear>0&&g.board[0]===old&&g.board[8]===null);
function settle(){
 for(let i=0;i<12000&&(g.active||g.shuffle);i++)g.step(1/120);
 assert(!g.active&&!g.shuffle&&g.hasMove());
 assert(g.board.every((t,i)=>t&&!t.clear&&!t.offset&&!g.match(i)));
 assert.equal(new Set(g.board).size,56)
}
settle();
let swaps=0;
for(let trial=0;trial<500;trial++){
 g.generate();
 for(let turn=0;turn<20;turn++){
  const start=Math.floor(rand()*56);
  for(let j=0;j<56;j++){
   const i=(start+j)%56;
   if(g.swap(i,i+1)||g.swap(i,i+8)){swaps++;break}
  }
  const ticks=1+Math.floor(rand()*72);
  for(let k=0;k<ticks;k++)g.step(1/120)
 }
 settle()
}
console.log('OK',swaps,'active swaps');
// The next move joins the chain up to the final tick of the 800 ms window.
for(const ticks of [95,96]){
 reset();
 for(const i of [0,1,10])g.board[i].type=5;
 g.combo=1;g.active=true;g.grace=.8;
 for(let i=0;i<ticks;i++)g.step(1/120);
 assert(g.swap(2,10));
 assert.equal(g.combo,ticks===95?2:1);
 assert.equal(g.grace,.8);
 settle()
}
// A chain must finish once, even if the following frames are idle.
const finished=[];
g.onChainEnd=n=>finished.push(n);
g.combo=8;g.active=true;g.grace=.8;
for(let i=0;i<95;i++)g.step(1/120);
assert.deepEqual(finished,[]);
for(let i=0;i<150;i++)g.step(1/120);
assert.deepEqual(finished,[8]);
