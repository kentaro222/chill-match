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
let clock=0,chain=0,endedAt=-10,finalCount=0,shineEnd=0;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const labelTime=1.25;
game.onMatch=n=>{
 chain=n;shineEnd=clock+.65;
};
game.onChainEnd=n=>{
 if(n<2)return;
 finalCount=n;endedAt=clock;
 if(reduced)return;
 const level=n>=15?15:n>=10?10:n>=8?8:n;
 queue.push({level,effect:drawReward(level),ready:clock+labelTime})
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
 horizon=h;
 box(c,0,h,W,H-h,gradient(c,h,H-h,'#37104c','#090821'));
 for(let j=0;j<9;j++)box(c,0,h+(H-h)*(j/9)**2,W,1,'#f25cce85');
 backdrop=c.canvas;s.imageSmoothingEnabled=false;dirty=true;
 layers.clear();blend=surface(W,h);nextSky=0
}

const layers=new Map();
let horizon,blend,nextSky=0,distance=0,stopAt=35,resumeAt=0;
const areaSeconds=300,transition=12;
// Only the scenery scrolls. Build reusable strips once per viewport size.
function strip(c,key,factor,paint){
 let img=layers.get(key);
 if(!img){
  const buffer=surface(960,horizon);
  paint(buffer,960,horizon);
  img=buffer.canvas;layers.set(key,img)
 }
 for(let x=-Math.round(distance*factor)%img.width;x<W;x+=img.width)c.drawImage(img,x,0)
}
function ridge(c,z,coast){
 strip(c,(coast?'cape':'ridge')+z,z ? .19:.07,(b,w,h)=>{
  const peak=i=>h-H*(coast ? .075:.24)*(z ? .6:1)*(.23+.77*rand((i%15)+31*z+10));
  for(let i=0;i<15;i++){
   const x=i*64,a=peak(i),d=peak(i+1),m=(a+d)/2+H*(coast ? .014:.052);
   polygon(b,[[x,h],[x,a],[x+19,a+6],[x+33,m],[x+48,m-4],[x+64,d],[x+64,h]],z?'#251044':'#6e216f');
   polygon(b,[[x,a],[x+19,a+6],[x+33,m],[x+18,a+9]],'#ff74aa65')
  }
 })
}
function city(c,z){
 strip(c,'city'+z,z ? .28:.09,(b,w,h)=>{
  for(let x=0,i=0;x<w;i++){
   const width=8+Math.floor(rand(i+z)*15),v=h-Math.floor((.07+rand(i+400+z)*.23)*(z ? .7:1)*H);
   const ink=z?'#180e38':'#581b68';
   box(b,x,v,width,h-v,ink);box(b,x+2,v-3,width/2,4,ink);
   box(b,x,v,1,h-v,z?'#da4bb7':'#fb5994');
   if(i%4===0){box(b,x+2,v-10,1,10,ink);box(b,x+2,v-10,1,1,'#ffda92')}
   for(let j=v+3;j<h;j+=4)for(let k=2;k<width-2;k+=4)
    if(rand(j*x+k)>.52)box(b,x+k,j,2,1,i%3?'#ff82ba':'#6bf9fe');
   x+=width+1
  }
 })
}
function landscape(c,id){
 const h=horizon;
 if(id===2){
  city(c,0);city(c,1);
  const y=h-10;
  box(c,0,y,W,3,'#0c0828');box(c,0,y,W,1,'#ff72dd');
  for(let x=-Math.floor(distance*.44)%70;x<W;x+=70)box(c,x,y,3,10,'#100724');
  const train=(clock%32)/14*(W+125)-105;
  for(let i=0;i<4;i++){
   const x=train+i*25;
   box(c,x,y-7,24,7,'#ab5fb8');box(c,x,y-5,24,3,'#261047');
   for(let j=0;j<5;j++)box(c,x+2+j*4,y-5,3,2,'#6bfcff')
  }
 }else{
  ridge(c,0,id===1);ridge(c,1,id===1);
  if(id===1){
   const depth=Math.round(.105*H);
   box(c,0,h-depth,W,depth,gradient(c,h-depth,depth,'#e44689','#391658'));
   for(let j=0;j<55;j++){
    const y=rand(j+18);
    box(c,W/2+(rand(j)-.5)*H*.4+Math.sin(j+clock*2)*4-6,h-depth+y*(depth-1),4+rand(j+1)*17,1,j%3?'#ffc286aa':'#ff809eba')
   }
   strip(c,'palms',.68,(b,w,y)=>{
    for(const [x,k] of [[43,.37],[100,.22],[340,.28],[558,.31],[608,.23],[844,.36]])
     palm(b,x,y,H*k,x%3?-1:1)
   })
  }else{
   strip(c,'road',.68,(b,w,y)=>{
    for(let x=32;x<w;x+=320){
     box(b,x,y-26,2,26,'#130a31');box(b,x-12,y-28,27,12,'#63efff');
     box(b,x-11,y-27,25,10,'#201040');
     for(let i=-1;i<=1;i++)polygon(b,[[x+i*7-2,y-25],[x+i*7+3,y-22],[x+i*7-2,y-19]],'#ff5bbd')
    }
   })
  }
 }
}
function landscapeFrame(){
 const id=Math.floor(clock/areaSeconds)%3;
 const fade=clamp(1-(areaSeconds-clock%areaSeconds)/transition);
 landscape(s,id);
 if(fade){
  // Composite the next view on an opaque sky so old silhouettes disappear.
  blend.drawImage(backdrop,0,0);
  if((effect==='planet'||effect==='eclipse'))planet(blend);
  landscape(blend,(id+1)%3);
  s.globalAlpha=fade;s.drawImage(blend.canvas,0,0);s.globalAlpha=1
 }
 box(s,0,horizon,W,1,'#ffbaf0');
 const pitch=Math.min(72,H*.22);
 for(let x=-pitch-distance%pitch;x<W+pitch;x+=pitch){
  const top=W/2+(x-W/2)*.29;
  polygon(s,[[top,horizon],[top+.7,horizon],[x+1.6,ground],[x,ground]],'#de4cffb0')
 }
 box(s,0,ground,W,9,'#090620');box(s,0,ground,W,1,'#60eeff')
}
// One reward per finished chain. Shorten playback if more rewards arrive.
// Pick once per completed chain. Exclude both the last global draw and
// this tier's previous draw, even when multiple rewards are waiting.
const pools={
 2:['wave','sparkles','fireflies'],
 3:['star','fireflies','comet'],
 4:['shower','comet','fireworks'],
 5:['aurora','lanterns','fireworks'],
 6:['rocket','lanterns','ufo'],
 7:['ship','ufo','airship'],
 8:['whale','manta','airship'],
 10:['rail','manta','phoenix'],
 15:['planet','eclipse','phoenix']
};
const lengths={wave:1.25,sparkles:1.6,fireflies:2,star:.85,shower:3,comet:2.4,
 fireworks:3.5,aurora:5,lanterns:4,rocket:4,ufo:4.5,ship:6,airship:6,
 whale:7,manta:7,rail:9,planet:10,eclipse:9,phoenix:8};
const lastDraw={},queue=[];
let previous='',effect='',show=0,age=0;
function drawReward(level){
 const options=pools[level].filter(v=>v!==previous&&v!==lastDraw[level]);
 return previous=lastDraw[level]=options[Math.floor(Math.random()*options.length)]
}
function advanceWalk(dt){
 if(show){
  age+=dt*(1+queue.length);
  if(age>=lengths[effect]){show=0;effect=''}
 }
 if(!show&&queue.length&&clock>=queue[0].ready){
  const entry=queue.shift();show=entry.level;effect=entry.effect;age=0
 }
 if(clock>=stopAt){
  resumeAt=clock+3+Math.random()*4;
  stopAt=resumeAt+32+Math.random()*35
 }
 if(!reduced&&show<6&&clock>=resumeAt)distance+=dt*17
}
function rewards(){
 if(reduced)return;
 if(!show||(effect==='planet'||effect==='eclipse'))return;
 const progress=age/lengths[effect];
 if(effect==='wave'){
  s.save();s.globalAlpha=.6*Math.sin(pi*progress);
  const x=progress*W;
  glow(s,x,ground,H*.23,'#9dffffaa');
  box(s,x-26,ground,52,2,'white');s.restore();return
 }
 if(effect==='aurora'){
  const t=age;
  s.globalAlpha=Math.sin(progress*pi);
  const curtain=gradient(s,0,H*.46,'#58ffd600','#58ffd673','#bb48ff00');
  for(let u=0;u<W;u+=5)box(s,u,0,5,H*(.25+.09*Math.sin(u*.04+t)+.06*Math.cos(u*.02-t)),curtain);
  s.globalAlpha=1
 }
 const meteorCount=effect==='star'?1:effect==='shower'?14:0;
 for(let i=0;i<meteorCount;i++){
  const q=(age-i*.155)/.8;
  if(q<0||q>1)continue;
  const x=(.24+rand(i+5)*.84-.32*q)*W,y=H*(.13+rand(i+96)*.16+.36*q);
  for(let k=0;k<22;k++){
   s.globalAlpha=(1-k/22)*Math.sin(q*pi);box(s,x+k,y-k*.58,2,1,'#fff7dd')
  }
  s.globalAlpha=1
 }
 if(meteorCount||effect==='aurora')return;
 if(!['rocket','rail','ship','whale'].includes(effect))return extra(progress);
 const q=progress;
 const scale=Math.min(1.5,H/172,W/295);
 s.save();s.globalAlpha=clamp(Math.min(q,1-q)*8);
 if(effect==='rocket'){
  const x=W*(.31+.2*q*q),y=H*(.76-.84*q*q);
  s.translate(x,y);s.rotate(.22);s.scale(scale,scale);
  for(let i=0;i<54;i++)box(s,Math.sin(i+q*32)*i*.05,i,2,2,'#ffddbf83');
  glow(s,0,5,16,'#ff924cff');box(s,-1,1,3,9,'#fff5a3');
  box(s,-2,-11,5,13,'white');polygon(s,[[-3,-10],[0,-17],[3,-10]],'#ff3f70')
 }else if(effect==='rail'){
  // A steam train flying without rails, ahead of a trail of stardust.
  const x=W+40*scale-q*(W+300*scale),y=H*(.48-.24*q);
  s.translate(x,y);s.rotate(Math.atan2(H*.24,W+300*scale));s.scale(scale,scale);
  for(let i=0;i<36;i++)box(s,201+rand(i)*63,Math.sin(i+q*20)*9,1,1,'#ffe8ab');
  for(let i=5;i>=0;i--){
   const a=i*38;
   box(s,a-19,-3,38,3,'#211039');
   if(i){
    box(s,a-17,-16,34,14,'#1a1032');box(s,a-16,-17,32,1,'#6de6ff');
    box(s,a-17,-6,34,1,'#fe54af');
    for(let k=0;k<6;k++)box(s,a-14+k*5,-13,3,5,k%3?'#ffe69b':'#ff9453')
   }else{
    box(s,-17,-13,32,11,'#160d30');box(s,-12,-21,5,10,'#211031');
    box(s,-14,-21,9,2,'#ffbb70');box(s,4,-19,12,13,'#150b2b');
    box(s,7,-17,6,5,'#ffe097');box(s,2,-20,16,1,'#96fcff');
    glow(s,-17,-8,14,'#ffef99d0');box(s,-18,-10,2,3,'white');
    for(let k=0;k<9;k++){
     const u=(k/9+q*6)%1;
     box(s,-11+42*u,-24-14*u+Math.sin(10*u)*2,3+u*5,3+u*4,'#faccff76')
    }
   }
   for(const d of [-13,-8,8,13])box(s,a+d,-1,3,3,'#ffac7a')
  }
 }else{
  s.translate(W+100*scale-q*(W+200*scale),H*(.33+.04*Math.sin(q*7)));
  s.scale(scale,scale);
  if(effect==='ship'){
   glow(s,0,0,77,'#78e4ff62');
   polygon(s,[[-86,0],[-42,-13],[61,-13],[87,1],[50,10],[-48,8]],'#180f36');
   box(s,-62,2,130,1,'#fc4fa7');
   for(let j=-5;j<=5;j++)box(s,j*11,-6,5,2,'#6cffff')
  }else{
   const tail=12*Math.sin(q*14);
   polygon(s,[[-65,-3],[-52,-17],[-13,-21],[8,-16],[17,-24],[20,-14],[54,tail],[71,tail-10],[68,tail],[76,tail+10],[55,tail+5],[10,14],[-37,17],[-60,10]],'#171135');
   polygon(s,[[-61,7],[-35,11],[19,10],[-11,17],[-38,17]],'#8e7dec');
   polygon(s,[[-23,6],[6,27],[14,26],[1,8]],'#2e1955');
   box(s,-46,0,2,2,'#bfffff');
   for(let j=0;j<28;j++)box(s,rand(j)*123-49,rand(j+71)*48-22+Math.sin(q*10+j)*4,1,1,'#a9ffff')
  }
 }
 s.restore()
}
// Eclipse the sun with a ringed planet, behind the skyline.
function planet(s){
 const q=age/lengths[effect],r=Math.min(W*.208,H*.217);
 s.save();
 s.globalAlpha=Math.min(1,q*5,(1-q)*5);
 s.translate(W*.5,H*(.375-.045*Math.sin(pi*q)));s.rotate(-.33);
 if(effect==='eclipse'){
  glow(s,0,0,r*2,'#ffd78cdd');
  for(let i=0;i<88;i++){
   s.rotate(pi/44);
   box(s,0,r,1,r*(.04+.34*rand(i)*(.7+.3*Math.sin(i+q*12))),'#ffc98496')
  }
  s.fillStyle='#fff2b2';s.beginPath();s.arc(0,0,r,0,2*pi);s.fill();
  s.fillStyle='#120a2a';s.beginPath();s.arc((q-.5)*r*.23,0,r*.956,0,2*pi);s.fill();
  s.restore();return
 }
 glow(s,0,0,r*1.7,'#78f8ff80');
 function rings(end){
  for(const [k,color,width] of [[1.32,'#bd91ed',.09],[1.46,'#ffeea9',.035],[1.62,'#9efcff',.024]]){
   s.beginPath();s.strokeStyle=color;s.lineWidth=r*width;
   s.ellipse(0,0,k*r,k*r*.19,0,0,end);s.stroke()
  }
 }
 rings(2*pi);
 s.save();s.beginPath();s.arc(0,0,r,0,pi*2);
 s.fillStyle=gradient(s,-r,r*2,'#9fffff','#518bcc','#7543ae','#281048','#100827');
 s.fill();s.clip();
 for(let j=0;j<17;j++)box(s,-r,(rand(j)*2-1)*r,2*r,1+rand(j+8)*4,'#ffe1ff22');
 s.restore();rings(pi);s.restore()
}
function extra(q){
 const k=Math.min(1.5,H/172,W/295);
 s.save();s.globalAlpha=clamp(Math.min(q,1-q)*7);
 if(effect==='sparkles'||effect==='fireflies'||effect==='lanterns'){
  for(let i=0;i<22;i++){
   const x=W*rand(i+54)+Math.sin(q*5+i)*8;
   const y=effect==='lanterns'?H*(.81-q*(.44+rand(i)*.45)-rand(i)*.2):
    H*(.78-rand(i)*.28-q*.24)+Math.cos(i+q*7)*6;
   const r=1+rand(i+13)*2,lantern=effect==='lanterns';
   glow(s,x,y,r*4,lantern?'#ff763ea9':'#94ffd986');
   if(lantern){
    box(s,x-r,y-r,2*r,3*r,'#ff8b45');box(s,x-r,y+r,2*r,r,'#fff6ac')
   }else if(effect==='sparkles'){
    box(s,x-3,y,7,1,'white');box(s,x,y-3,1,7,'#97ffff')
   }else box(s,x,y,r,r,'#fffea2')
  }
 }else if(effect==='comet'){
  s.translate(W+18-q*(W+155),H*(.17+q*.43));
  for(let j=0;j<100;j++)box(s,j,-j*.23,2,2+j*.05,'rgba(121,252,255,'+(1-j/100)+')');
  glow(s,0,0,20,'#87ffffcc');box(s,-2,-2,5,5,'#fffddd')
 }else if(effect==='fireworks'){
  for(let i=0;i<4;i++){
   const t=(q-i*.18)*2.2;if(t<0||t>1)continue;
   const r=H*.17*(1-(1-t)**3),x=W*[.24,.71,.46,.81][i],y=H*(.24+i%2*.14+t*t*.13);
   s.globalAlpha=1-t*t;
   for(let j=0;j<32;j++){
    const a=j*pi/16;
    box(s,x+Math.cos(a)*r,y+Math.sin(a)*r,2,2,['#76ffff','#ffdc76','#ffc3ed','#eeefff'][i]);
    box(s,x+Math.cos(a)*r*.83,y+Math.sin(a)*r*.83,1,1,'white')
   }
  }
 }else{
  const x=W+96*k-q*(W+192*k);
  s.translate(x,H*(.32+.04*Math.sin(q*pi*3)));s.scale(k,k);
  const flap=Math.sin(pi*q*6);
  if(effect==='ufo'){
   glow(s,0,3,43,'#85fffba0');
   polygon(s,[[-9,5],[9,5],[26,48],[-26,48]],'#79ffef47');
   s.fillStyle='#94fffc';s.beginPath();s.arc(0,0,12,pi,2*pi);s.fill();
   polygon(s,[[-30,0],[-15,-5],[15,-5],[30,0],[18,7],[-18,7]],'#301543');
   for(let i=-3;i<=3;i++)box(s,i*6,1,3,2,'#ffe7a1')
  }else if(effect==='airship'){
   const ink='#240f45';
   polygon(s,[[34,-7],[58,-22],[56,18],[32,9]],ink);
   for(let i=0;i<3;i++){
    s.fillStyle=[ink,'#a7459b','#ffaf6b'][i];s.beginPath();
    s.ellipse(-5,0,50-i*2,21-i*8,0,0,pi*2);s.fill()
   }
   box(s,-20,20,30,8,ink);
   for(let i=0;i<5;i++)box(s,-17+5*i,22,3,3,'#ffe39b')
  }else if(effect==='manta'){
   const y=34+flap*15;
   glow(s,-12,0,55,'#67edfda6');
   polygon(s,[[8,0],[49,3],[86,flap*8],[48,6],[8,5]],'#22184c');
   polygon(s,[[-44,-7],[-30,-12],[4,-y],[0,-20],[25,0],[2,19],[6,y],[-29,13],[-44,8],[-37,0]],'#131743');
   polygon(s,[[-39,7],[-12,10],[6,y],[-29,13]],'#6df6ff');
   for(let i=0;i<15;i++)box(s,-25+rand(i+20)*37,rand(i)*15-8,2,1,'#b7faff')
  }else if(effect==='phoenix'){
   glow(s,0,0,70,'#ff6a33c9');
   for(let i=-2;i<=2;i++){
    const y=i*7+flap*8;
    polygon(s,[[0,-6],[42,y-5],[90-Math.abs(i)*10,y*1.5],[45,y+3],[0,6]],i%2?'#ff5862':'#ffad47')
   }
   for(let i=0;i<6;i++){
    const x=-23+i*6,y=-(50-i*5)*(1+.32*flap);
    polygon(s,[[x,-2],[x+4,y*.65],[x+28,y],[x+16,y*.47],[x+10,3]],i%2?'#ff9037':'#ffe977')
   }
   polygon(s,[[-49,0],[-34,-10],[-21,-6],[24,0],[0,9],[-29,2]],'#fff69d');
   box(s,-34,-6,3,2,'#8b214a')
  }
 }
 s.restore()
}
function resultLabel(){
 const t=(clock-endedAt)/labelTime;
 if(finalCount<2||t<0||t>=1)return;
 s.save();
 s.globalAlpha=reduced?1:clamp(Math.min(t*10,(1-t)*5));
 const h=Math.min(H*.29,W*.15,94);
 s.translate(W/2,H*.47);
 s.textAlign='center';s.textBaseline='middle';s.lineJoin='round';
 const ink=finalCount>=5?'#ffe885':'#9dfaff';
 for(const [text,size,y] of [[String(finalCount),h,-h*.12],['COMBO',h*.36,h*.54]]){
  s.font='italic 900 '+size+'px sans-serif';
  s.strokeStyle='#1a0b39';s.lineWidth=Math.max(3,size*.14);
  s.strokeText(text,0,y);s.fillStyle='#ed328b';s.fillText(text,0,y+size*.05);
  s.fillStyle=gradient(s,y-size*.25,size*.55,'#ffffff',ink);s.fillText(text,0,y)
 }
 s.restore()
}
function header(){
 s.drawImage(backdrop,0,0);
 const pulse=reduced?0:clamp((shineEnd-clock)/.65)*.48+.52*clamp(game.combo/10);
 if(pulse)glow(s,W/2,H*.65,H*.6,'#ff80b4'+Math.round(80*pulse).toString(16).padStart(2,'0'));
 if(!reduced){
  const t=Math.floor(clock*5)/5;
  for(let i=0;i<20;i++){
   s.globalAlpha=.5+.48*Math.sin(t*2+i);
   box(s,rand(88+i)*W,rand(128+i)*H*.32,1,1,'#ffffff')
  }
  s.globalAlpha=1
 }
 if((effect==='planet'||effect==='eclipse'))planet(s);
 landscapeFrame();rewards();
 const size=H<165||W<240?32:48;
 const x=Math.round(Math.max(size*1.5,W*.27));
 const walking=show<6&&clock>=resumeAt&&!reduced;
 function sprite(img,at,index){
  if(!img.naturalWidth)return;
  s.save();s.translate(at,ground);if(img===dog||index<4)s.scale(-1,1);
  s.drawImage(img,index*48,0,48,48,-size/2,-size,size,size);s.restore()
 }
 const wag=reduced?0:Math.floor(clock*3)%2;
 sprite(dog,x-Math.round(size*.84),walking?Math.floor(distance/6)%2:(show>=6?4:2)+wag);
 sprite(man,x,walking?Math.floor(distance/8)%2:show>=6?5:2);
 resultLabel();
 if(chain>1&&game.combo){
  const font=Math.min((W-26)/18,21,Math.max(12,H*.073));
  s.font="italic 900 "+font+"px sans-serif";s.textBaseline="top";
  s.textAlign='right';s.fillStyle=chain>=5?'#ffeb80':'#83fffa';
  s.fillText(chain+' COMBO',W-12,12);s.textAlign='left'
 }
 if(game.combo)box(s,0,H-6,W*game.grace/GRACE,2,game.combo>=5?'#ffe589':'#ff73cf')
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
  game.step(1/120);clock+=1/120;advanceWalk(1/120);acc-=1/120
 }
 if(seen!==game.version){seen=game.version;selected=drag=null}
 if(selected&&(!stable(selected)||selected.offset||!game.board.includes(selected)))selected=null;
 if(drag&&(!stable(drag.t)||game.board[drag.i]!==drag.t))drag=null;
 if(dirty){drawBoard();dirty=false}
 if(now>=nextSky){header();nextSky=now+1000/30-.5}
 raf=0;
 if(game.active)raf=requestAnimationFrame(frame);
 else timer=setTimeout(wake,34)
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
