// Board coordinates are measured in cells. All durations are seconds.
const COLS=8, ROWS=7, N=COLS*ROWS, TYPES=6, CLEAR=.78, SWAP=.105, GRACE=.8;
const adjacent=(a,b)=>a>=0&&b>=0&&a<N&&b<N&&
 Math.abs(a%COLS-b%COLS)+Math.abs((a>>3)-(b>>3))===1;
const cell=(type,offset=0)=>({type,offset,clear:0,dx:0,dy:0,anim:0,bounce:false});
const stable=t=>t&&t.offset===0&&!t.clear;
class Puzzle{
 constructor(random=Math.random){
  this.random=random;
  this.combo=0;this.grace=0;this.shuffle=0;this.version=0;this.generate();
 }
 generate(){
  do{
   this.board=[];
   for(let i=0;i<N;i++){
    const allowed=[];
    for(let n=0;n<TYPES;n++){
     const same=j=>this.board[j]?.type===n;
     if(i%8>=2&&same(i-1)&&same(i-2)||same(i-8)&&same(i-16))continue;
     allowed.push(n);
    }
    this.board.push(cell(allowed[Math.floor(this.random()*allowed.length)]));
   }
  }while(!this.hasMove());
  this.version++;this.active=false;
 }
 match(i){
  const b=this.board,t=b[i];
  if(!stable(t))return false;
  const same=j=>stable(b[j])&&b[j].type===t.type;
  for(const step of [1,8]){
   const x=step===1?i%8:i>>3,max=step===1?7:6;
   if(x>=2&&same(i-step)&&same(i-step*2)||
      x>=1&&x<max&&same(i-step)&&same(i+step)||
      x<=max-2&&same(i+step)&&same(i+step*2))return true;
  }
  return false;
 }
 legal(i,j){
  const b=this.board,a=b[i],d=b[j];
  if(!adjacent(i,j)||!stable(a)||!stable(d)||a.type===d.type)return false;
  b[i]=d;b[j]=a;
  const ok=this.match(i)||this.match(j);
  b[i]=a;b[j]=d;return ok;
 }
 hasMove(){
  for(let i=0;i<N;i++)if(this.legal(i,i+1)||this.legal(i,i+8))return true;
  return false;
 }
 selectable(i){const t=this.board[i];return !this.shuffle&&stable(t)&&!t.anim}
 swap(i,j){
  if(!adjacent(i,j)||!this.selectable(i)||!this.selectable(j))return false;
  const b=this.board,ok=this.legal(i,j);
  const a=b[i],d=b[j];
  if(ok){b[i]=d;b[j]=a}
  a.dx=j%8-i%8;a.dy=(j>>3)-(i>>3);d.dx=-a.dx;d.dy=-a.dy;
  a.anim=d.anim=SWAP;a.bounce=d.bounce=!ok;
  this.active=true;
  if(ok)this.mark();
  return ok;
 }
 mark(){
  const hit=[];
  for(let i=0;i<N;i++)if(this.match(i))hit.push(i);
  if(!hit.length)return;
  for(const i of hit)this.board[i].clear=CLEAR;
  this.combo++;this.grace=GRACE;this.onMatch?.(this.combo,hit);
 }
 // Never overwrite a pending clear. Other columns remain playable.
 compact(x){
  const b=this.board;
  for(let i=x;i<N;i+=8)if(b[i]&&(!stable(b[i])||b[i].anim))return;
  let dest=x+48;
  for(let i=dest;i>=x;i-=8){
   if(!b[i])continue;
   if(i!==dest){
    b[dest]=b[i];b[i]=null;b[dest].offset=(i-dest)/8;
   }
   dest-=8;
  }
  const holes=(dest-x)/8+1;
  for(let i=x;i<=dest;i+=8)b[i]=cell(Math.floor(this.random()*TYPES),-holes);
 }
 step(dt){
  if(this.shuffle){
   this.shuffle=Math.max(0,this.shuffle-dt);
   if(!this.shuffle)this.generate();
   return;
  }
  if(!this.active)return;
  let holes=0,landed=false;
  for(let i=0;i<N;i++){
   const t=this.board[i];
   if(!t){holes|=1<<(i%8);continue}
   t.anim=Math.max(0,t.anim-dt);
   if(t.clear){
    t.clear=Math.max(0,t.clear-dt);
    if(!t.clear){this.board[i]=null;holes|=1<<(i%8)}
   }else if(t.offset){
    t.offset=Math.min(0,t.offset+dt*8);
    if(!t.offset)landed=true;
   }
  }
  for(let x=0;x<8;x++)if(holes&(1<<x))this.compact(x);
  if(landed)this.mark();
  const busy=this.board.some(t=>!stable(t));
  if(busy)return;
  if(this.combo){
   this.grace=Math.max(0,this.grace-dt);
   if(this.grace>1e-9)return;
   this.grace=0;
   const finalCount=this.combo;
   this.combo=0;
   this.onChainEnd?.(finalCount);
  }
  if(this.board.some(t=>t.anim))return;
  this.active=false;
  if(!this.hasMove())this.shuffle=.95;
 }
}
if(typeof module!=='undefined')module.exports=Puzzle;
