'use strict';
const game=new Puzzle(),board=document.querySelector('#board'),sky=document.querySelector('#sky');
const ctx=board.getContext('2d'),s=sky.getContext('2d'),pi=Math.PI;
const clamp=x=>Math.min(1,Math.max(0,x));
function surface(w,h){
 const c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d')
}
function gradient(c,y,h,...colors){
 const g=c.createLinearGradient(0,y,0,y+h);
 colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));return g
}
function box(c,x,y,w,h,color){
 c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))
}
function polygon(c,points,color){
 c.fillStyle=color;c.beginPath();for(const [x,y] of points)c.lineTo(x,y);c.closePath();c.fill()
}
function glow(c,x,y,r,color){
 const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
 box(c,x-r,y-r,r*2,r*2,g)
}
const palette=[
 ['#ff77ac','#ef267e','#82144d'],['#66faff','#00a9e4','#115195'],
 ['#fff184','#ffae22','#a54b1b'],['#8affac','#17c586','#03625f'],
 ['#df99ff','#9a54ff','#4a229e'],['#ffae68','#ff602e','#a02b3f']
];
// Pixel silhouettes are baked once at board resolution.
const icons=[
 '01100110/11111111/11111111/11111111/01111110/00111100/00011000',
 '00011000/00111100/01100110/11000011/11000011/01100110/00111100/00011000',
 '00011000/00011000/00111100/11111111/01111110/00111100/01100110/01000010',
 '00000011/00011111/00111111/01111011/01110111/01101110/00111100/01000000',
 '00111000/01110000/11100000/11100000/11110001/01111111/00111110/00011100',
 '00001110/00011100/00111000/01111110/00111100/00011000/00110000/01100000'
];
const faces=icons.map((icon,i)=>{
 const c=surface(80,80),[top,mid,base]=palette[i];
 function panel(m,y,b,color){
  const l=m,r=80-m;
  polygon(c,[[l+9,y],[r-9,y],[r,y+9],[r,b-9],[r-9,b],[l+9,b],[l,b-9],[l,y+9]],color)
 }
 panel(3,4,78,base);panel(3,3,73,top);panel(5,6,71,gradient(c,6,65,top,mid,base));
 panel(8,9,68,gradient(c,9,59,mid,base));panel(10,11,66,gradient(c,11,55,base,mid));
 box(c,14,5,22,2,'#ffffffa0');box(c,58,65,6,2,top);
 const rows=icon.split('/');
 for(const dy of [3,0])rows.forEach((row,r)=>[...row].forEach((v,k)=>{
  if(v==='1')box(c,20+k*5,38-rows.length*2.5+r*5+dy,5,5,dy?base:'#fffcec')
 }));
 return c.canvas
});
let selected=null,drag=null,cursor=-1,seen=game.version,dirty=true;
let clock=0,chain=0,labelEnd=0,shineEnd=0,shower=-10,aurora=-12,comet=-12;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
game.onMatch=n=>{
 chain=n;labelEnd=clock+2.2;shineEnd=clock+.65;
 if(n===3)shower=clock;
 if(n===5)aurora=clock;
 if(n>=8&&n%4===0)comet=clock;
};
function drawBoard(){
 ctx.clearRect(0,0,640,560);
 for(let i=0;i<N;i++){
  const t=game.board[i];if(!t)continue;
  let x=i%8*80+40,y=(i>>3)*80+40+t.offset*80;
  if(t.anim){
   const u=t.anim/SWAP,k=t.bounce ? .18*Math.sin(pi*u):-u*u;
   x+=t.dx*k*80;y+=t.dy*k*80;
  }
  const q=t.clear?1-t.clear/CLEAR:0;
  const scale=q?1+.06*Math.sin(q*pi*2)-clamp((q-.38)/.62)**2:selected===t?1.035:1;
  const w=Math.max(0,Math.round(80*scale));
  if(q||t===selected)glow(ctx,x,y,53,palette[t.type][0]+'ab');
  if(w)ctx.drawImage(faces[t.type],Math.round(x-w/2),Math.round(y-w/2),w,w);
  if(q&&!reduced){
   ctx.globalAlpha=Math.sin(q*pi);
   for(let j=0;j<6;j++){
    const a=j*pi/3+i;
    box(ctx,x+Math.cos(a)*q*46,y+Math.sin(a)*q*46,4,4,'white')
   }
   ctx.globalAlpha=1
  }
  if(t===selected||cursor===i){
   ctx.strokeStyle=t===selected?'white':'#ffffffaa';ctx.lineWidth=t===selected?4:2;
   ctx.beginPath();ctx.roundRect(x-37,y-37,74,74,11);ctx.stroke()
  }
 }
 if(game.shuffle){
  box(ctx,0,243,640,74,'#0c0727ee');ctx.fillStyle='white';ctx.font='bold 22px sans-serif';
  ctx.textAlign='center';ctx.fillText('並べ替え中…',320,288)
 }
}
const man=new Image(),dog=new Image();man.src='mascot48.png';dog.src='dog48.png';
const rand=n=>{const v=Math.sin(n*135.65)*43758;return v-Math.floor(v)};
let backdrop,W,H,ground;
function palm(c,x,y,h,flip){
 const ink='#10092b';
 c.save();c.translate(x,y);c.scale(flip*h/90,h/90);
 polygon(c,[[-4,0],[1,-51],[13,-90],[16,-90],[7,-50],[5,0]],ink);
 c.translate(14,-89);
 for(const d of [-1,1])for(let i=0;i<4;i++){
  const point=u=>[d*u*(53-i*9),-Math.sin(u*pi)*(10+i*3)+(32-i*17)*u];
  for(let j=0;j<15;j++){
   const a=point(j/15),b=point((j+1)/15);
   polygon(c,[a,b,[b[0]-d*4,b[1]+3+(j%3+6)*Math.sin(j*pi/15)],[a[0],a[1]+3]],ink)
  }
 }
 c.restore()
}
function resize(){
 const r=sky.getBoundingClientRect();
 H=sky.height=Math.min(400,Math.max(136,Math.round(r.height*.76)));
 W=sky.width=Math.max(1,Math.round(H*r.width/r.height));
 ground=H-9;
 const c=surface(W,H),h=Math.round(H*.74),radius=Math.min(W*.235,H*.263),x=W/2,y=h-radius*.83;
 box(c,0,0,W,H,gradient(c,0,h,'#0c0827','#321051','#9e2588','#ff6475'));
 for(let j=0;j<W*H/680;j++){
  const u=rand(j)*W,v=rand(j+46)*y;
  box(c,u,v,1,1,'#ffe5ffad');
  if(j%17===2){box(c,u-2,v,5,1,'#ffdeb7');box(c,u,v-2,1,5,'#fff1c2')}
 }
 glow(c,x,y,radius*1.8,'#ff5d4999');
 const sun=gradient(c,y-radius,radius*2,'#fff6a3','#ffac50','#ff4978','#fc2292');
 for(let j=-Math.floor(radius);j<=radius;j++){
  if(j>-.24*radius&&(j+Math.round(radius))%Math.ceil(radius*.155)<(j/radius+.45)*radius*.065)continue;
  const a=Math.sqrt(radius**2-j**2);box(c,x-a,y+j,a*2,1,sun)
 }
 for(let i=0;i<24;i++)box(c,rand(i+38)*W,h*(.55+.36*rand(i)),10+rand(i+98)*68,1,'#ffd7bf39');
 for(let layer=0;layer<2;layer++){
  for(let u=0,i=0;u<W;i++){
   const w=4+Math.floor(rand(i+layer)*12),v=h-Math.floor((.03+rand(i+400+layer)*(.1+.18*Math.abs(u/W-.5)))*(layer ? .64:1)*H);
   const ink=layer?'#221040':'#66216e';
   box(c,u,v,w,h-v,ink);box(c,u+2,v-3,w/2,4,ink);
   if(i%5===0){box(c,u+2,v-10,1,10,ink);box(c,u+2,v-10,1,1,'#ffa692')}
   for(let j=v+3;j<h;j+=4)if(rand(j*u)>.54)box(c,u+1,j,w/2,1,i%3?'#ff6dab':'#6bf9fe');
   u+=w+1
  }
 }
 box(c,0,h,W,H-h,gradient(c,h,H-h,'#31104a','#090821'));
 for(let i=-24;i<=24;i++)polygon(c,[[x+i*W/42,h],[x+i*W/42+.6,h],[x+i*W/11+1,H],[x+i*W/11,H]],'#be44db83');
 for(let j=0;j<9;j++)box(c,0,h+(H-h)*(j/9)**2,W,1,'#f25cce85');
 box(c,0,h,W,1,'#ffbaf0');
 for(const d of [-1,1]){
  palm(c,x+d*W*.42,h,H*.38,-d);palm(c,x+d*W*.32,h,H*.22,-d)
 }
 box(c,0,ground,W,9,'#090620');box(c,0,ground,W,1,'#60eeff');
 backdrop=c.canvas;s.imageSmoothingEnabled=false;dirty=true
}
function header(){
 s.drawImage(backdrop,0,0);
 const pulse=clamp((shineEnd-clock)/.65);
 if(pulse)glow(s,W/2,H*.65,H*.6,'#ff80b4'+Math.round(80*pulse).toString(16).padStart(2,'0'));
 if(!reduced){
  const t=clock-aurora;
  if(t>=0&&t<7){
   s.globalAlpha=Math.sin(t*pi/7);
   const curtain=gradient(s,0,H*.46,'#58ffd600','#58ffd673','#bb48ff00');
   for(let u=0;u<W;u+=4)box(s,u,0,4,H*(.25+.09*Math.sin(u*.04+t)+.06*Math.cos(u*.02-t)),curtain);
   s.globalAlpha=1
  }
  for(let i=0;i<14;i++){
   const q=(clock-shower-i*.165)/.7;
   if(q<0||q>1)continue;
   const x=(.24+rand(i)*.84-.32*q)*W,y=H*(.06+rand(i+96)*.19+.34*q);
   for(let k=0;k<21;k++){
    s.globalAlpha=(1-k/21)*Math.sin(q*pi);box(s,x+k,y-k*.58,2,1,'#fff7dd')
   }
   s.globalAlpha=1
  }
  const q=(clock-comet)/5;
  if(q>=0&&q<1){
   const x=W+50-q*(W+210),y=H*(.21+q*.26);
   for(let j=0;j<100;j++){
    s.globalAlpha=1-j/100;box(s,x+j,y-j*.16+Math.sin(j*.1)*j*.026,2,2,'#9bfff9')
   }
   s.globalAlpha=1;glow(s,x,y,26,'#5cffffdc');box(s,x-2,y-2,5,5,'white')
  }
 }
 const size=H<165?32:48;
 const route=Math.max(1,W-size*4),period=route/17,phase=clock%(2*period+8);
 const right=phase<period+4,leg=right?phase:phase-period-4,walking=leg<period;
 const x=Math.round(size*2+(right?1:-1)*Math.min(leg,period)*17+(right?0:route));
 const watch=clock-aurora<5||clock-comet<4;
 function sprite(img,at,index,faceRight=right,lift=0){
  if(!img.naturalWidth)return;
  s.save();s.translate(at,ground-lift);if(faceRight)s.scale(-1,1);
  s.drawImage(img,index*48,0,48,48,-size/2,-size,size,size);s.restore()
 }
 const crossing=clamp((leg-period-1)/2);
 const alongside=crossing>0&&crossing<1;
 const dogX=x+Math.round((right?-1:1)*size*.84*Math.cos(pi*crossing));
 const watching=!walking&&watch;
 sprite(dog,dogX,walking||alongside?Math.floor(clock*4)%2:(watching?4:2)+Math.floor(clock*3)%2,
        crossing===1?!right:right,Math.round(Math.sin(pi*crossing)*size*.24));
 sprite(man,x,walking?Math.floor(clock*3)%2:watching?5:2);
 const font=Math.min(W/18,21,Math.max(12,H*.073));
 s.font='italic 900 '+font+'px sans-serif';s.textBaseline='top';
 s.fillStyle='#fe4a9d';s.fillText('SYNTH-ZOOO',12,14);
 s.fillStyle='#fff4dc';s.fillText('SYNTH-ZOOO',12,12);
 if(chain>1&&clock<labelEnd){
  s.textAlign='right';s.fillStyle=chain>=5?'#ffeb80':'#83fffa';
  s.fillText(chain+' COMBO',W-12,12);s.textAlign='left'
 }
 if(game.combo)box(s,0,H-6,W*game.grace/GRACE,2,'#ff73cf')
}
function indexAt(e){
 const r=board.getBoundingClientRect(),x=Math.floor(8*(e.clientX-r.left)/r.width),y=Math.floor(7*(e.clientY-r.top)/r.height);
 return x>=0&&x<8&&y>=0&&y<7?y*8+x:-1
}
function choose(i){
 const a=game.board.indexOf(selected);
 if(!game.selectable(i)||a===i)selected=null;
 else if(a>=0&&adjacent(a,i)){game.swap(a,i);selected=null}
 else selected=game.board[i];
 dirty=true
}
board.onpointerdown=e=>{
 if(drag||e.button!==0)return;
 cursor=-1;dirty=true;
 const i=indexAt(e);
 if(!game.selectable(i)){selected=null;return}
 board.setPointerCapture(e.pointerId);
 drag={i,t:game.board[i],x:e.clientX,y:e.clientY,id:e.pointerId}
};
board.onpointerup=e=>{
 if(!drag||drag.id!==e.pointerId)return;
 const {i,t,x,y}=drag;drag=null;
 if(game.board[i]!==t||!game.selectable(i))return;
 const dx=e.clientX-x,dy=e.clientY-y;
 if(Math.max(Math.abs(dx),Math.abs(dy))<Math.max(6,board.clientWidth*.028)){
  if(indexAt(e)===i)choose(i)
 }else{
  const d=Math.abs(dx)>Math.abs(dy)?Math.sign(dx):Math.sign(dy)*8;
  game.swap(i,i+d);selected=null;dirty=true
 }
};
board.onlostpointercapture=board.onpointercancel=e=>{if(e.pointerId===drag?.id)drag=null};
board.onkeydown=e=>{
 const d={ArrowDown:8,ArrowUp:-8,ArrowLeft:-1,ArrowRight:1}[e.key];
 if(cursor<0)cursor=0;
 if(d){if(adjacent(cursor,cursor+d))cursor+=d}
 else if(e.key==='Enter'||e.key===' ')choose(cursor);
 else if(e.key==='Escape'){cursor=-1;selected=null}
 else return;
 e.preventDefault();dirty=true
};
let last=0,acc=0,raf,timer;
function frame(now){
 if(document.hidden)return;
 const dt=last?Math.min(.1,(now-last)/1000):0;last=now;
 acc+=dt;
 while(acc>=1/120){
  if(game.active||game.shuffle)dirty=true;
  game.step(1/120);clock+=1/120;acc-=1/120
 }
 if(seen!==game.version){seen=game.version;selected=drag=null}
 if(selected&&(!stable(selected)||selected.offset||!game.board.includes(selected)))selected=null;
 if(drag&&(!stable(drag.t)||game.board[drag.i]!==drag.t))drag=null;
 if(dirty){drawBoard();dirty=false}
 header();
 raf=0;
 if(game.active||clock-shower<3||clock-comet<5)raf=requestAnimationFrame(frame);
 else timer=setTimeout(wake,46)
}
function wake(){
 clearTimeout(timer);
 if(!raf&&!document.hidden)raf=requestAnimationFrame(frame)
}
for(const event of ['pointerdown','pointerup','keydown'])board.addEventListener(event,wake);
document.onvisibilitychange=()=>{
 clearTimeout(timer);cancelAnimationFrame(raf);last=raf=0;drag=null;wake()
};
window.onresize=()=>{drag=null;resize();wake()};
resize();wake()
