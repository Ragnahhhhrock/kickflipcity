// Kickflip City: endless isometric road skater. Pure canvas 2D, mobile first.
const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const fmt=n=>Math.round(n).toLocaleString('en-US');
function track(n,p){try{if(typeof gtag==='function')gtag('event',n,p||{});}catch(e){}}
const cv=$('game'),g=cv.getContext('2d');
let W=0,H=0,U=45,AX=0,AY=0,dpr=1;
// iso axes (screen units per world unit): lateral R, forward F
const RX=.8,RY=.4,FX=.42,FY=-.78,ZS=.9,LW=1.3,HALF=2.2,WB=1.6,WH=2.0;
function resize(){dpr=Math.min(2,devicePixelRatio||1);W=innerWidth;H=innerHeight;cv.width=W*dpr;cv.height=H*dpr;
 U=Math.max(30,Math.min(W*.115,H*.058));AX=W*(W>H?.4:.32);AY=H*(W>H?.74:.68);}
addEventListener('resize',resize);resize();
let camX=0,camY=0,shake=0;
function sx(x,y,z){return AX+((x-camX)*RX+(y-camY)*FX)*U}
function sy(x,y,z){return AY+((x-camX)*RY+(y-camY)*FY)*U-z*U*ZS+(shake?(Math.random()-.5)*shake*14:0)}
const rgb=(c,f)=>`rgb(${Math.min(255,c[0]*f|0)},${Math.min(255,c[1]*f|0)},${Math.min(255,c[2]*f|0)})`;
function poly(p,fill,stroke){g.beginPath();g.moveTo(p[0][0],p[0][1]);for(let i=1;i<p.length;i++)g.lineTo(p[i][0],p[i][1]);g.closePath();if(fill){g.fillStyle=fill;g.fill();}if(stroke){g.strokeStyle=stroke;g.lineWidth=2;g.stroke();}}
const P=(x,y,z)=>[sx(x,y,z),sy(x,y,z)];
function box(x0,x1,y0,y1,z0,z1,c,line){
 poly([P(x1,y0,z0),P(x1,y1,z0),P(x1,y1,z1),P(x1,y0,z1)],rgb(c,.62),line);
 poly([P(x0,y0,z0),P(x1,y0,z0),P(x1,y0,z1),P(x0,y0,z1)],rgb(c,.82),line);
 poly([P(x0,y0,z1),P(x1,y0,z1),P(x1,y1,z1),P(x0,y1,z1)],rgb(c,1.08),line);
}
const INK='#120a24',PINK='#ff4fb0',CYAN='#3fe0ff',GOLD='#ffd23f',GREEN='#7dff9a';
// ---------- state ----------
let state='title',t=0,dist=0,score=0,hearts=3,combo=0,best=+localStorage.getItem('kfc-best')||0,runs=+localStorage.getItem('kfc-runs')||0;
let sk,objs=[],terr=[],genY=0,parts=[],pops=[],slow=0,inv=0,hint='',deadT=0,newBest=false,coins=0,demoY=0;
const G=24;
function lane(i){return i*LW}
function reset(){
 sk={x:0,y:0,z:0,vz:0,gvz:0,tl:0,air:false,grind:null,tricks:0,spin:0,spinT:0,buf:0,sq:0,lean:0,gscore:0,trickNames:[],at:0,onRamp:0,pt:.5,pa:0,kick:1,sm:1};
 objs=[];terr=[];decY=-12;genY=9;parts=[];pops=[];score=0;hearts=3;combo=0;t=0;dist=0;slow=0;inv=0;deadT=0;newBest=false;coins=0;
 camX=0;camY=0;shake=0;while(genY<camY+34)spawn();updHud();
}
// ---------- world generation ----------
let decY=-12;
function rnd(a,b){return a+Math.random()*(b-a)}
function pick(a){return a[Math.random()*a.length|0]}
function lanes(){return [-1,0,1]}
function add(o){objs.push(o);return o}
function addT(o){objs.push(o);terr.push(o);return o}
const sm=v=>v>=1?1:v<=0?0:v*v*(3-2*v);
function th(x,y,ramps){
 const ax=Math.abs(x);let z=0;
 if(ax>HALF){const u=Math.min(1,(ax-HALF)/WB);z+=WH*u*u}
 const xc=ax>HALF?HALF:ax;
 for(const o of terr){
  if(y<o.y||y>o.y+o.len)continue;const u=(y-o.y)/o.len;
  if(o.k==='roller')z+=o.a*.5*(1-Math.cos(6.2832*o.n*u));
  else if(o.k==='dip')z-=o.a*.5*(1-Math.cos(6.2832*u));
  else if(o.k==='bowl'){const s=sm(u/.3)*sm((1-u)/.3),q=xc/HALF;z+=o.a*s*q*q}
  else if(ramps&&o.k==='ramp'&&Math.abs(x-o.x)<o.w+.05)z+=o.h*u;
 }
 return z;
}
function blocker(l,y,kind){
 const k=kind||pick(['box','cone','bar']);
 if(k==='box')add({t:'obs',x:lane(l),y,len:.9,w:.9,h:.6,c:[255,150,60]});
 else if(k==='cone')add({t:'obs',x:lane(l),y,len:.6,w:.6,h:.5,c:[255,100,70],cone:1});
 else add({t:'obs',x:lane(l),y,len:.5,w:1.15,h:.85,c:[255,79,176],stripe:1});
}
function coinLine(l,y,n,z){for(let i=0;i<n;i++)add({t:'coin',x:lane(l),y:y+i*.9,z:z||.55,got:0})}
function coinArc(l,y,n,hh){for(let i=0;i<n;i++){const u=i/(n-1);add({t:'coin',x:lane(l),y:y+i*.9,z:.5+Math.sin(u*Math.PI)*hh,got:0})}}
function spawn(){
 const d=dist,y0=genY,hard=clamp(d/900,0,1);
 let pool=['blocks','coins','roller','dip'];
 if(d>60)pool.push('rail','bowl');
 if(d>140)pool.push('ramprail','slalom');
 if(d>220)pool.push('gap','rail2');
 if(d<40)pool=['blocks','coins','roller','blocks'];
 const k=pick(pool);let len=10;
 if(k==='blocks'){len=9+Math.random()*2;const rows=2+(hard>.4?1:0);for(let r=0;r<rows;r++){const yy=y0+2+r*3.4;const n=Math.random()<.35+hard*.5?2:1;const ls=lanes().sort(()=>Math.random()-.5).slice(0,n);ls.forEach(l=>blocker(l,yy));const free=lanes().find(l=>!ls.includes(l));coinLine(free,yy-.4,2)}len=rows*3.4+4}
 else if(k==='roller'){addT({t:'terr',k:'roller',y:y0+1,len:11,a:.4,n:2});const l=pick(lanes());for(let i=0;i<11;i++){const yy=y0+1.5+i*.9;add({t:'coin',x:lane(l),y:yy,z:th(lane(l),yy,0)+.6,got:0})}len=13}
 else if(k==='dip'){addT({t:'terr',k:'dip',y:y0+1,len:7,a:.8});const l=pick(lanes());for(let i=0;i<7;i++){const yy=y0+1.5+i*.9;add({t:'coin',x:lane(l),y:yy,z:th(lane(l),yy,0)+.6,got:0})}if(Math.random()<.5)blocker(pick(lanes()),y0+10);len=11}
 else if(k==='bowl'){addT({t:'terr',k:'bowl',y:y0+1,len:12,a:1.5});let l=pick(lanes());for(let i=0;i<10;i++){const yy=y0+2+i*1.05;if(i%3===0)l=clamp(l+pick([-1,0,1]),-1,1);add({t:'coin',x:lane(l),y:yy,z:th(lane(l),yy,0)+.6,got:0})}const rl=pick(lanes());addT({t:'ramp',k:'ramp',x:lane(rl),y:y0+14,len:2.4,h:1,w:.62});coinArc(rl,y0+16.4,3,.9);len=19}
 else if(k==='coins'){const l=pick(lanes());coinLine(l,y0+1,5);const l2=pick(lanes());coinLine(l2,y0+6,4);len=11}
 else if(k==='rail'){const l=pick(lanes());add({t:'rail',x:lane(l),y:y0+3,len:7.5,h:.38});coinLine(l,y0+3.6,6,1.05);lanes().filter(i=>i!==l).forEach(i=>{if(Math.random()<.6)blocker(i,y0+2+Math.random()*3)});len=13}
 else if(k==='rail2'){const a=pick([-1,0]);add({t:'rail',x:lane(a),y:y0+3,len:6,h:.38});add({t:'rail',x:lane(a+1+(Math.random()<.5?1:0)>1?1:a+1),y:y0+7.5,len:6,h:.38});len=15}
 else if(k==='ramprail'){const l=pick(lanes());addT({t:'ramp',k:'ramp',x:lane(l),y:y0+2,len:2.4,h:1,w:.62});add({t:'rail',x:lane(l),y:y0+7.4,len:7,h:.38});coinArc(l,y0+4.6,3,.9);lanes().filter(i=>i!==l).forEach(i=>blocker(i,y0+2.5+Math.random()*2,'cone'));len=16}
 else if(k==='slalom'){let f=pick(lanes());for(let r=0;r<4;r++){const yy=y0+2+r*3.4;lanes().filter(i=>i!==f).forEach(i=>blocker(i,yy,r%2?'cone':'box'));coinLine(f,yy-.2,1);f=clamp(f+pick([-1,1]),-1,1)}len=17}
 else if(k==='gap'){addT({t:'ramp',k:'ramp',x:0,y:y0+2,len:2.4,h:1,w:HALF});addT({t:'gap',k:'gap',y:y0+4.4,len:3.1});coinArc(pick(lanes()),y0+3.8,5,1.3);len=13}
 genY=y0+len+(hard>.5?1:2.4);
}
function decorTo(){ // warehouse scenery
 while(decY<camY+34){
  const y=decY,L=4.2;decY+=L;
  const wx=-WB-HALF-3.4;
  add({t:'wall',x:wx,w:.5,y,len:L,z0:th(wx,y,0),h:7,c:pick([[70,50,120],[62,44,108],[78,56,130]]),dec:1,seed:Math.random()});
  if(Math.random()<.7){const cx=-WB-HALF-.9-Math.random()*2.2,cyy=y+Math.random()*3;add({t:'low',x:cx,w:rnd(.8,1.4),y:cyy,len:rnd(.8,1.4),z0:th(cx,cyy,0),h:rnd(.5,1.5),c:pick([[255,79,176],[63,224,255],[125,255,154],[255,210,63]]),dec:1})}
  if(Math.random()<.6){const cx=WB+HALF+.8+Math.random()*2.4,cyy=y+Math.random()*3;add({t:'low',x:cx,w:rnd(.8,1.4),y:cyy,len:rnd(.8,1.4),z0:th(cx,cyy,0),h:rnd(.4,1),c:pick([[255,79,176],[63,224,255],[125,255,154],[255,210,63]]),dec:1})}
  if(Math.floor(y/8.4)!==Math.floor((y-L)/8.4))add({t:'hang',x:pick([-1.2,1.2]),y,z:5.6,dec:1});
 }
}
// ---------- physics helpers ----------
function groundH(x,y){
 if(Math.abs(x)<=HALF+.01)for(const o of terr)if(o.k==='gap'&&y>o.y&&y<o.y+o.len)return -99;
 return th(x,y,true);
}
const snd=(()=>{let a=null;return{init(){try{a=a||new (window.AudioContext||window.webkitAudioContext)();if(a.state==='suspended')a.resume()}catch(e){}},
 beep(f,d,ty,sl,v){if(!a)return;try{const o=a.createOscillator(),gn=a.createGain();o.type=ty||'square';o.frequency.setValueAtTime(f,a.currentTime);if(sl)o.frequency.exponentialRampToValueAtTime(Math.max(30,f*sl),a.currentTime+d);gn.gain.setValueAtTime(v||.06,a.currentTime);gn.gain.exponentialRampToValueAtTime(.001,a.currentTime+d);o.connect(gn).connect(a.destination);o.start();o.stop(a.currentTime+d)}catch(e){}}}})();
const mult=()=>Math.min(10,1+combo);
function pop(txt,col,big){pops.push({txt,col:col||'#fff',t:0,big})}
function spark(x,y,z,n,col){for(let i=0;i<n;i++)parts.push({x,y,z,vx:rnd(-1.5,1.5),vy:rnd(-1,2),vz:rnd(1,3.5),l:rnd(.25,.5),a:0,c:col||GOLD})}
// ---------- input ----------
const inp={lane:0,jump:0};
function laneMove(d){if(state==='play'&&!sk.grind)sk.tl=clamp(sk.tl+d,-1,1)}
function doJump(){
 if(state!=='play')return;
 if(sk.grind){sk.grind.rider=0;sk.vz=7+0;endGrind(true);return}
 if(!sk.air){sk.vz=7.6+Math.max(0,sk.gvz);sk.air=true;sk.at=0;sk.tricks=0;sk.trickNames=[];sk.sq=.12;snd.beep(300,.14,'square',2.2);return}
 if(sk.vz<0&&sk.z<.5){sk.buf=.16;return}
 if(sk.tricks<3){const names=['Kickflip','Heelflip','Shove-it','360 Flip','Impossible'];sk.trickNames.push(names[(Math.random()*names.length)|0]);sk.tricks++;sk.spin=0;sk.spinT=.5;snd.beep(520+sk.tricks*120,.1,'triangle',1.5);}
}
const ctl=$('ctl');const ptr={};
ctl.addEventListener('pointerdown',e=>{snd.init();const b=e.target.closest('[data-d]');
 if(b){laneMove(+b.dataset.d);b.classList.add('on');ptr[e.pointerId]={b};return}
 if(e.clientX>innerWidth*.5){doJump();ptr[e.pointerId]={j:1};$('bJ').classList.add('on')}else ptr[e.pointerId]={x:e.clientX,sw:1};
 try{ctl.setPointerCapture(e.pointerId)}catch(_){}});
ctl.addEventListener('pointermove',e=>{const p=ptr[e.pointerId];if(p&&p.sw){const dx=e.clientX-p.x;if(Math.abs(dx)>24){laneMove(dx>0?1:-1);p.x=e.clientX}}});
const up=e=>{const p=ptr[e.pointerId];if(p){if(p.b)p.b.classList.remove('on');if(p.j)$('bJ').classList.remove('on')}delete ptr[e.pointerId]};
ctl.addEventListener('pointerup',up);ctl.addEventListener('pointercancel',up);
addEventListener('keydown',e=>{if(e.repeat)return;const k=e.key;
 if(k==='ArrowLeft'||k==='a'||k==='A')laneMove(-1);else if(k==='ArrowRight'||k==='d'||k==='D')laneMove(1);
 else if(k===' '||k==='ArrowUp'||k==='w'||k==='W'){e.preventDefault();snd.init();if(state==='title'||state==='over')start();else doJump()}
 else if(k==='p'||k==='Escape')togglePause();});
addEventListener('contextmenu',e=>e.preventDefault());
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='play')togglePause()});
$('pauseBtn').addEventListener('click',()=>togglePause());
// ---------- gameplay ----------
function hurt(why){
 if(inv>0||state!=='play')return;
 hearts--;combo=0;slow=1;inv=1.5;shake=.5;sk.tricks=0;sk.trickNames=[];sk.grind&&endGrind(false);
 navigator.vibrate&&navigator.vibrate(why==='fall'?60:90);snd.beep(150,.3,'sawtooth',.4,.1);spark(sk.x,sk.y,sk.z+.4,14,'#ff6a6a');
 pop(why==='fall'?'OUCH!':'WIPEOUT!','#ff6a6a',1);updHud();
 if(hearts<=0){state='dying';deadT=0;track('run_end',{score:Math.round(score),dist:Math.round(dist)})}
}
function endGrind(jumped){
 const r=sk.grind;sk.grind=null;sk.air=true;sk.at=0;sk.vz=jumped?6.6:3.4;sk.tricks=0;
 if(sk.gscore>0){combo++;pop(`GRIND +${fmt(sk.gscore)}  x${mult()}`,GOLD);sk.gscore=0;updHud()}
 if(r)snd.beep(600,.1,'triangle',1.6);
}
function land(){
 sk.air=false;sk.vz=0;sk.sq=.15;
 if(sk.tricks>0){const pts=sk.tricks*150*mult();score+=pts;combo++;pop(`${sk.trickNames[sk.trickNames.length-1].toUpperCase()}${sk.tricks>1?' x'+sk.tricks:''} +${fmt(pts)}`,CYAN);updHud();snd.beep(700,.12,'triangle',1.4)}else snd.beep(120,.06,'square',.7,.04);
 if(sk.at>.9){const pts=Math.round(sk.at*200)*mult();score+=pts;combo++;pop(`BIG AIR +${fmt(pts)}`,GREEN);updHud()}
 sk.tricks=0;sk.trickNames=[];sk.gvz=0;spark(sk.x,sk.y,sk.z,5,'#cfc6ff');
 if(sk.buf>0){sk.buf=0;doJump()}
}
function update(dt){
 t+=dt;const play=state==='play';
 if(shake>0)shake=Math.max(0,shake-dt*1.6);
 if(slow>0)slow=Math.max(0,slow-dt);if(inv>0)inv=Math.max(0,inv-dt);
 const base=Math.min(11,6.2+t*.04);
 if(!sk.air&&!sk.grind&&state!=='dying'){sk.pt+=dt;if(sk.pt>.8){sk.pt=0;sk.pa=.5;sk.kick=1.2;if(state==='play')spark(sk.x,sk.y-.3,sk.z,3,'#cfc6ff')}}
 if(sk.pa>0)sk.pa-=dt;sk.kick*=Math.exp(-dt*2.2);
 const slope=clamp(sk.air?0:sk.gvz/7,-.8,.8);sk.sm+=((1-slope*.3)-sk.sm)*Math.min(1,dt*4);
 let sp=state==='dying'?Math.max(0,3-deadT*5):(base+sk.kick)*sk.sm*(1-.4*slow);
 if(state==='title')sp=4.6+sk.kick*.5;
 sk.buf=Math.max(0,sk.buf-dt);if(sk.sq>0)sk.sq-=dt;if(sk.spinT>0){sk.spinT-=dt;sk.spin=1-sk.spinT/.5}
 sk.x+=(lane(sk.tl)-sk.x)*Math.min(1,dt*13);sk.lean+=((lane(sk.tl)-sk.x)*1.6-sk.lean)*Math.min(1,dt*10);
 const py=sk.y;sk.y+=sp*dt;
 if(play){dist+=sp*dt;score+=sp*dt*2}
 const gh=groundH(sk.x,sk.y);
 if(sk.grind){
  const r=sk.grind;sk.z=r.h;const pts=90*mult()*dt;sk.gscore+=pts;score+=pts;
  if(Math.random()<.5)spark(sk.x,sk.y,r.h,1);
  if(sk.y>r.y+r.len)endGrind(false);
 }else if(sk.air){
  sk.at+=dt;sk.vz-=G*dt;sk.z+=sk.vz*dt;
  if(state!=='title'&&sk.vz<=0&&play){
   for(const o of objs){if(o.t==='rail'&&Math.abs(o.x-sk.x)<.5&&sk.y>=o.y&&sk.y<o.y+o.len-.6&&sk.z<=o.h+.05&&sk.z>=o.h-.7){
     sk.grind=o;sk.air=false;sk.z=o.h;sk.vz=0;sk.x=o.x;sk.tl=Math.round(o.x/LW);sk.gscore=0;
     if(sk.tricks>0){const pts=sk.tricks*150*mult();score+=pts;sk.gscore+=pts}
     sk.tricks=0;snd.beep(900,.08,'square',.8);break}}
  }
  if(!sk.grind){
   if(gh<-50){if(sk.z<-.8){fallRecover()}}
   else if(sk.z<=gh){sk.z=gh;if(play||state==='title')land();else sk.air=false}
  }
 }else{
  if(gh<-50){sk.air=true;sk.at=0;sk.vz=Math.max(0,sk.gvz)}
  else if(gh<sk.z+sk.gvz*dt-.5*G*dt*dt-.002){sk.air=true;sk.at=0;sk.vz=sk.gvz+(sk.onRamp?3.2:0);if(state!=='title')snd.beep(400,.12,'sine',1.8)}
  else{sk.gvz=sk.gvz*.4+((gh-sk.z)/Math.max(dt,.001))*.6;sk.z=gh;sk.onRamp=terr.some(o=>o.k==='ramp'&&sk.y>=o.y&&sk.y<=o.y+o.len&&Math.abs(sk.x-o.x)<o.w+.05)?1:0}
 }
 // collisions
 if(play&&inv<=0){
  for(const o of objs){
   if(o.t==='obs'){if(Math.abs(o.x-sk.x)<o.w/2+.22&&sk.y+.2>o.y&&sk.y-.2<o.y+o.len&&sk.z<o.h-.1){hurt('hit');break}}
   else if(o.t==='rail'&&!sk.grind){if(Math.abs(o.x-sk.x)<.42&&sk.y+.1>o.y&&sk.y<o.y+o.len&&sk.z<o.h-.14){hurt('hit');break}}
  }
 }
 // coins
 if(play)for(const o of objs){if(o.t==='coin'&&!o.got&&Math.abs(o.x-sk.x)<.6&&Math.abs(o.y-sk.y)<.6&&Math.abs(o.z-sk.z-.45)<.9){o.got=1;coins++;score+=25*mult();snd.beep(1200+Math.min(8,coins%9)*60,.07,'square',1.3,.04)}}
 // gen / cull
 camY=sk.y;camX+=(sk.x*.5-camX)*Math.min(1,dt*6);
 while(genY<camY+34)spawn();decorTo();
 if(objs.length>300){const lim=camY-12;objs=objs.filter(o=>o.y+(o.len||0)>lim);terr=terr.filter(o=>o.y+o.len>lim)}
 // particles
 for(const p of parts){p.l-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vz-=14*dt;p.z+=p.vz*dt}
 parts=parts.filter(p=>p.l>0&&p.z>-1);
 for(const p of pops)p.t+=dt;pops=pops.filter(p=>p.t<1.1);
 if(state==='dying'){deadT+=dt;if(deadT>1)gameOver()}
 // hints
 if(play&&runs<3){hint=t<.4?'':t<3.6?'You push automatically. Swipe or tap ◀ ▶ to change lane':t<7?'Tap the right side to JUMP':t<11?'Land on rails to GRIND. Tap again in the air for TRICKS':t<15?'Ride the bowls and hills for BIG AIR':'';}else hint='';
 if(play)updHud();
}
function fallRecover(){
 const gp=terr.find(o=>o.k==='gap'&&sk.y>o.y-1&&sk.y<o.y+o.len+1);
 if(state==='title'){sk.air=false;sk.z=0;return}
 hurt('fall');sk.y=gp?gp.y+gp.len+.7:sk.y;sk.z=0;sk.vz=0;sk.air=false;
}
function gameOver(){
 state='over';runs++;localStorage.setItem('kfc-runs',runs);
 if(score>best){best=Math.round(score);newBest=true;localStorage.setItem('kfc-best',best)}
 showOver();
}
// ---------- rendering ----------
function sky(){
 const gr=g.createLinearGradient(0,0,0,H);gr.addColorStop(0,'#120824');gr.addColorStop(.6,'#2d1656');gr.addColorStop(1,'#4a2478');
 g.fillStyle=gr;g.fillRect(0,0,W,H);
 g.globalCompositeOperation='lighter';
 const sc=-(camY*U*.18);
 for(let i=0;i<7;i++){const x=((i*W*.28+sc)%(W*2))-W*.2,w=W*.1;
  g.fillStyle='rgba(255,225,170,.05)';g.beginPath();g.moveTo(x,0);g.lineTo(x+w,0);g.lineTo(x+w-W*.3,H);g.lineTo(x-W*.3,H);g.fill();
  g.fillStyle='rgba(255,240,200,.55)';g.fillRect(x,H*.03,w,H*.012)}
 g.globalCompositeOperation='source-over';
}
const XS=[-7.2,-5.5,-3.8,-3.4,-3.0,-2.6,-2.2,-1.65,-1.1,-.55,0,.55,1.1,1.65,2.2,2.6,3.0,3.4,3.8,5.5,7.0];
const IL=XS.indexOf(-2.2),IR=XS.indexOf(2.2),CL=XS.indexOf(-3.8),CR=XS.indexOf(3.8);
function chevrons(gp){
 const n=9,y0=gp.y-9.2;
 g.save();g.globalCompositeOperation='lighter';g.lineCap='round';g.lineJoin='round';
 for(let i=0;i<n+4;i++){
  const air=i>=n;const yy=air?gp.y+.5+(i-n)*.85:y0+i*1.0;
  if(yy<camY-5||yy>camY+24)continue;
  const ph=Math.max(0,Math.sin(t*8-i*.8));const a=.28+.72*ph;
  const near=i>=n-3&&!air;const col=air?'255,79,176':near?'255,79,176':'63,224,255';
  for(const [w,off] of [[1.85,0],[1.0,.42]]){
   const pts=[[-w,yy-.55-off],[0,yy-off],[w,yy-.55-off]].map(([x,y])=>{const z=air?.9+Math.sin(t*4+i)*.08:th(x,y,true)+.03;return P(x,y,z)});
   g.beginPath();g.moveTo(pts[0][0],pts[0][1]);g.lineTo(pts[1][0],pts[1][1]);g.lineTo(pts[2][0],pts[2][1]);
   g.strokeStyle=`rgba(${col},${a*(air?.6:.28)})`;g.lineWidth=U*.3;g.stroke();
   g.strokeStyle=`rgba(${col},${a*(air?.75:1)})`;g.lineWidth=U*.1;g.stroke();
   g.strokeStyle=`rgba(255,255,255,${a*.8})`;g.lineWidth=U*.035;g.stroke();
  }
 }
 g.restore();
}
function road(){
 const gaps=terr.filter(o=>o.k==='gap');
 const inGap=y=>{for(const o of gaps)if(y>=o.y&&y<o.y+o.len)return true;return false};
 const yTop=Math.ceil((camY+22)*2)/2,yBot=Math.floor((camY-8)*2)/2;
 const nx=XS.length;
 const rowPts=y=>{const r=[];for(let i=0;i<nx;i++){const z=th(XS[i],y,false);r.push([sx(XS[i],y,z),sy(XS[i],y,z),z])}return r};
 let nxt=rowPts(yTop+.5);
 for(let y=yTop;y>=yBot;y-=.5){
  const cur=rowPts(y),ig=inGap(y+.25);
  if(ig&&!inGap(y+.75)){ // far wall of the pit and lip glow
   for(const o of gaps)if(Math.abs(o.y+o.len-(y+.5))<.26){const ye=o.y+o.len;
    poly([P(-HALF,ye,0),P(HALF,ye,0),P(HALF,ye,-1.4),P(-HALF,ye,-1.4)],'#2a1850');
    g.save();g.globalCompositeOperation='lighter';g.strokeStyle='rgba(255,79,176,.9)';g.lineWidth=U*.09;g.beginPath();let p=P(-HALF,ye,0);g.moveTo(p[0],p[1]);p=P(HALF,ye,0);g.lineTo(p[0],p[1]);g.stroke();
    g.strokeStyle='rgba(255,79,176,.3)';g.lineWidth=U*.28;g.stroke();p=P(-HALF,o.y,0);g.beginPath();g.moveTo(p[0],p[1]);p=P(HALF,o.y,0);g.lineTo(p[0],p[1]);g.strokeStyle='rgba(255,79,176,.9)';g.lineWidth=U*.09;g.stroke();g.restore()}
  }
  if(ig)poly([P(-HALF,y,0),P(-HALF,y+.5,0),P(-HALF,y+.5,-1.4),P(-HALF,y,-1.4)],'#1c1038');
  const alt=(Math.floor(y*2)&1);
  for(let i=0;i<nx-1;i++){
   const a=cur[i],b=cur[i+1],c=nxt[i+1],d=nxt[i];
   const mnx=Math.min(a[0],b[0],c[0],d[0]),mxx=Math.max(a[0],b[0],c[0],d[0]),mny=Math.min(a[1],b[1],c[1],d[1]),mxy=Math.max(a[1],b[1],c[1],d[1]);
   if(mxx<-40||mnx>W+40||mxy<-40||mny>H+60)continue;
   const xm=(XS[i]+XS[i+1])/2,ax=Math.abs(xm);
   if(ig&&ax<HALF){const p0=P(XS[i],y,-1.4),p1=P(XS[i+1],y,-1.4),p2=P(XS[i+1],y+.5,-1.4),p3=P(XS[i],y+.5,-1.4);poly([p0,p1,p2,p3],'#0d0618');continue}
   const dy=((c[2]+d[2])-(a[2]+b[2]))/2/.5,dx=((b[2]+c[2])-(a[2]+d[2]))/2/(XS[i+1]-XS[i]);
   const f=1+clamp(dy*.36-dx*.24,-.4,.4);
   let col=ax<HALF?(alt?[74,58,128]:[70,54,122]):ax<3.8?[104,84,160]:[60,50,108];
   g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.lineTo(c[0],c[1]);g.lineTo(d[0],d[1]);g.closePath();g.fillStyle=rgb(col,f);g.fill();g.strokeStyle=g.fillStyle;g.lineWidth=1;g.stroke();
   if(i===CR||i===CL||i===IR||i===IL){const hot=i===CR||i===CL;g.strokeStyle=(i===CR||i===IR)?CYAN:PINK;g.lineWidth=hot?3:2;g.beginPath();
    if(i===CR||i===IR){g.moveTo(b[0],b[1]);g.lineTo(c[0],c[1])}else{g.moveTo(a[0],a[1]);g.lineTo(d[0],d[1])}g.stroke()}
  }
  // lane dashes
  if(!ig&&(Math.floor(y)&1)===0){g.strokeStyle='rgba(255,255,255,.28)';g.lineWidth=2;for(const lx of[-.65,.65]){const z0=th(lx,y+.1,false),z1=th(lx,y+.4,false);const p0=P(lx,y+.1,z0),p1=P(lx,y+.4,z1);g.beginPath();g.moveTo(p0[0],p0[1]);g.lineTo(p1[0],p1[1]);g.stroke()}}
  nxt=cur;
 }
 // floor glow under hanging lamps
 g.save();g.globalCompositeOperation='lighter';
 for(const o of objs){if(o.t!=='hang'||o.y<camY-8||o.y>camY+24)continue;const p=P(o.x,o.y,th(o.x,o.y,false));const rg=g.createRadialGradient(p[0],p[1],0,p[0],p[1],U*2.4);rg.addColorStop(0,'rgba(255,220,150,.28)');rg.addColorStop(1,'rgba(255,220,150,0)');g.fillStyle=rg;g.save();g.translate(p[0],p[1]);g.scale(1,.55);g.translate(-p[0],-p[1]);g.beginPath();g.arc(p[0],p[1],U*2.4,0,7);g.fill();g.restore()}
 g.restore();
 for(const o of gaps)if(o.y+o.len>camY-4&&o.y-10<camY+24)chevrons(o);
}
function drawWall(o){
 const z0=o.z0-.1,zt=o.z0+o.h;
 box(o.x-o.w,o.x,o.y,o.y+o.len,z0,zt,o.c,null);
 const x1=o.x;let r=o.seed*1000;
 for(let zz=1.4;zz<o.h-1.2;zz+=1.6){for(let yy=.4;yy<o.len-.3;yy+=1.4){r=(r*9301+49297)%233280;if(r/233280<.3)continue;
  const zb=o.z0+zz;poly([P(x1+.01,o.y+yy,zb),P(x1+.01,o.y+yy+.9,zb),P(x1+.01,o.y+yy+.9,zb+.8),P(x1+.01,o.y+yy,zb+.8)],r/233280>.85?'#ffd23f':'#8fe9ff')}}
 if(o.seed>.62){const tags=['KFC','720','FLIP','SKATE'],tg=tags[(o.seed*100|0)%4],o0=P(x1+.02,o.y+.3,o.z0+2.4);
  g.save();g.setTransform(dpr*FX*U,dpr*FY*U,0,dpr*ZS*U,dpr*o0[0],dpr*o0[1]);
  g.font='italic 700 1.7px "Chakra Petch",system-ui,sans-serif';g.lineWidth=.14;g.strokeStyle=INK;g.fillStyle=o.seed>.8?PINK:CYAN;g.strokeText(tg,0,0);g.fillText(tg,0,0);g.restore()}
}
function drawObj(o){
 if(o.t==='low')box(o.x-o.w/2,o.x+o.w/2,o.y,o.y+o.len,o.z0||0,(o.z0||0)+o.h,o.c,INK);
 else if(o.t==='lamp'){const p0=P(o.x,o.y,0),p1=P(o.x,o.y,2.1);g.strokeStyle='#cfc6ff';g.lineWidth=3;g.beginPath();g.moveTo(p0[0],p0[1]);g.lineTo(p1[0],p1[1]);g.stroke();g.fillStyle=GOLD;g.beginPath();g.arc(p1[0],p1[1],5*U/45,0,7);g.fill();g.fillStyle='rgba(255,210,63,.15)';g.beginPath();g.arc(p1[0],p1[1],16*U/45,0,7);g.fill()}
 else if(o.t==='obs'){
  const hw=o.w/2;
  if(o.cone){const b=P(o.x,o.y+o.len/2,0),tp=P(o.x,o.y+o.len/2,o.h);g.fillStyle='#ff6a3a';g.strokeStyle=INK;g.lineWidth=2;g.beginPath();g.moveTo(b[0]-hw*U*.55,b[1]+3);g.lineTo(b[0]+hw*U*.55,b[1]+3);g.lineTo(tp[0],tp[1]);g.closePath();g.fill();g.stroke();g.fillStyle='#fff';g.fillRect(b[0]-hw*U*.3,b[1]-U*.2,hw*U*.6,4)}
  else{box(o.x-hw,o.x+hw,o.y,o.y+o.len,0,o.h,o.c,INK);if(o.stripe){const a=P(o.x-hw,o.y,o.h*.5),b=P(o.x+hw,o.y,o.h*.5);g.strokeStyle='#fff';g.lineWidth=3;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke()}}
 }
 else if(o.t==='coin'&&!o.got){const p=P(o.x,o.y,o.z+.3),w=Math.abs(Math.cos(t*5+o.y))*7*U/45+1.5,r=8*U/45;g.fillStyle=GOLD;g.strokeStyle=INK;g.lineWidth=2;g.beginPath();g.ellipse(p[0],p[1],w,r,0,0,7);g.fill();g.stroke()}
}
function drawGround(o){
 if(o.t==='rail'){const h=o.h,x=o.x;
  for(let y=o.y+.4;y<o.y+o.len;y+=1.6){const a=P(x,y,0),b=P(x,y,h);g.strokeStyle='#8a7fb0';g.lineWidth=3;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke()}
  poly([P(x-.06,o.y,h),P(x+.06,o.y,h),P(x+.06,o.y+o.len,h),P(x-.06,o.y+o.len,h)],'#e8e2ff',INK);
 }else if(o.t==='ramp'){const x0=o.x-o.w,x1=o.x+o.w,y0=o.y,y1=o.y+o.len,h=o.h;
  poly([P(x1,y0,0),P(x1,y1,0),P(x1,y1,h)],rgb([90,60,170],.62),INK);
  poly([P(x0,y0,0),P(x1,y0,0),P(x1,y1,h),P(x0,y1,h)],rgb([255,210,63],1),INK);
  poly([P(x0,y1,0),P(x1,y1,0),P(x1,y1,h),P(x0,y1,h)],rgb([200,150,30],.75),INK);
  for(let i=1;i<4;i++){const yy=y0+o.len*i/4,zz=h*i/4;const a=P(x0,yy,zz),b=P(x1,yy,zz);g.strokeStyle='rgba(18,10,36,.45)';g.lineWidth=2;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke()}
 }
}
function drawSkater(){
 if(inv>0&&state==='play'&&Math.floor(inv*14)%2)return;
 const s=U/48,gh=Math.max(-1.4,groundH(sk.x,sk.y));
 // shadow
 const sp0=P(sk.x,sk.y,gh),k=clamp(1-(sk.z-gh)*.25,.4,1);g.fillStyle='rgba(10,5,25,.45)';g.beginPath();g.ellipse(sp0[0],sp0[1],17*s*k,7*s*k,0,0,7);g.fill();
 const dead=state==='dying'||state==='over';
 const crouch=sk.sq>0?3:0;
 const bz=sk.z+.08,cx=sk.x,cy=sk.y;
 // board
 let ang=0,wf=1;if(sk.spinT>0){const n=sk.tricks;if(n%2)wf=Math.cos(sk.spin*Math.PI*2);else ang=sk.spin*Math.PI*2}
 const ca=Math.cos(ang),sa=Math.sin(ang),bw=.15*wf,bl=.55;
 const bp=[[-bw,-bl],[bw,-bl],[bw,bl],[-bw,bl]].map(([a,b])=>P(cx+a*ca-b*sa,cy+a*sa+b*ca,bz));
 if(dead){bp.forEach(p=>{p[0]+=deadT*60;p[1]-=Math.sin(deadT*3)*30})}
 poly(bp,PINK,INK);
 const wa=P(cx,cy-.38,bz-.04),wb=P(cx,cy+.38,bz-.04);g.fillStyle=GOLD;[wa,wb].forEach(w=>{g.beginPath();g.arc(w[0],w[1]+3*s,3*s,0,7);g.fill()});
 // body
 const bp0=P(cx,cy,sk.z+.1);let bx=bp0[0],by=bp0[1];
 g.save();g.translate(bx,by);
 if(dead){g.rotate(Math.min(1.5,deadT*4));g.translate(0,Math.min(10,deadT*30))}
 const lean=clamp(sk.lean*10,-9,9)*s+(sk.grind?-5*s:0);
 const hip=-23*s+crouch*s,sh=-44*s+crouch*2*s;
 g.lineCap='round';g.lineJoin='round';
 const line=(x0,y0,x1,y1,w,c)=>{g.strokeStyle=INK;g.lineWidth=w+4;g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke();g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke()};
 const air=sk.air;
 const ps=(sk.pa>0&&!air&&!sk.grind)?Math.sin((1-sk.pa/.5)*Math.PI):0,px=ps*15*s,py=ps*5*s;
 line(-6*s-px,py,-3*s+lean*.3,hip,7*s,'#3a5bd9');line(6*s,0,3*s+lean*.3,hip,7*s,'#3a5bd9');
 line(-9*s-px,2+py,-5*s-px,py,5*s,GOLD);line(9*s,2,5*s,0,5*s,GOLD);
 line(lean*.3,hip,lean,sh,12*s,CYAN);
 const ay=air?sh-12*s:sh+10*s;
 line(lean,sh+2*s,-15*s+lean,ay,5*s,'#f2b48a');line(lean,sh+2*s,15*s+lean,ay,5*s,'#f2b48a');
 g.fillStyle='#f2b48a';g.strokeStyle=INK;g.lineWidth=2.5;g.beginPath();g.arc(lean+1*s,sh-9*s,8*s,0,7);g.fill();g.stroke();
 g.fillStyle=PINK;g.beginPath();g.arc(lean+1*s,sh-11*s,8.6*s,Math.PI,0);g.fill();g.stroke();g.fillRect(lean+1*s,sh-12*s,10*s,3*s);
 g.restore();
}
function drawFx(){
 for(const p of parts){const q=P(p.x,p.y,p.z);g.fillStyle=p.c;g.fillRect(q[0]-2,q[1]-2,4,4)}
 const b=P(sk.x,sk.y,sk.z);let yy=b[1]-U*1.6;
 for(const p of pops){const a=1-p.t/1.1;g.globalAlpha=Math.max(0,Math.min(1,a*2));g.font=`italic 700 ${p.big?26:16}px "Chakra Petch",system-ui,sans-serif`;g.textAlign='center';g.lineWidth=4;g.strokeStyle=INK;g.fillStyle=p.col;const px=clamp(b[0]+20,90,W-90),py=yy-p.t*34;g.strokeText(p.txt,px,py);g.fillText(p.txt,px,py);}
 g.globalAlpha=1;
 if(hint){g.font='italic 700 17px "Chakra Petch",system-ui,sans-serif';g.textAlign='center';g.lineWidth=5;g.strokeStyle=INK;g.fillStyle='#fff';const lines=hint.length>30?[hint.slice(0,hint.lastIndexOf(' ',28)),hint.slice(hint.lastIndexOf(' ',28)+1)]:[hint];lines.forEach((l,i)=>{g.strokeText(l,W/2,H*.22+i*24);g.fillText(l,W/2,H*.22+i*24)})}
}
function drawHang(o){
 const p=P(o.x,o.y,o.z),q=P(o.x,o.y,o.z+6);
 g.strokeStyle='#5d4a8a';g.lineWidth=2;g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(q[0],q[1]);g.stroke();
 g.fillStyle='#2a1a4d';g.strokeStyle=INK;g.lineWidth=2;g.beginPath();g.moveTo(p[0]-3*U/45,p[1]-4);g.lineTo(p[0]+3*U/45,p[1]-4);g.lineTo(p[0]+10*U/45,p[1]+5);g.lineTo(p[0]-10*U/45,p[1]+5);g.closePath();g.fill();g.stroke();
 g.save();g.globalCompositeOperation='lighter';const rg=g.createRadialGradient(p[0],p[1]+6,0,p[0],p[1]+6,U*.9);rg.addColorStop(0,'rgba(255,230,170,.7)');rg.addColorStop(1,'rgba(255,230,170,0)');g.fillStyle=rg;g.beginPath();g.arc(p[0],p[1]+6,U*.9,0,7);g.fill();g.restore();
}
function render(){
 g.setTransform(dpr,0,0,dpr,0,0);sky();
 const lo=camY-10,hi=camY+36;
 const vis=objs.filter(o=>o.y+(o.len||0)>=lo&&o.y<=hi);
 const key=o=>.4*(o.x||0)-.78*(o.y+(o.len||0)/2)+(o.z0||0)*.05;
 vis.filter(o=>o.t==='wall').sort((a,b)=>key(a)-key(b)).forEach(drawWall);
 road();
 vis.filter(o=>o.t==='rail'||o.t==='ramp').sort((a,b)=>key(a)-key(b)).forEach(drawGround);
 const items=vis.filter(o=>o.t==='obs'||o.t==='coin'||o.t==='low');
 items.push({sk:1,x:sk.x,y:sk.y+.15,len:0});
 items.sort((a,b)=>key(a)-key(b)).forEach(o=>o.sk?drawSkater():drawObj(o));
 vis.filter(o=>o.t==='hang').forEach(drawHang);
 drawFx();
}
// ---------- UI ----------
const ov=$('ov');
function updHud(){
 $('sc').textContent=fmt(score);const m=mult();$('mul').textContent=combo>0?'x'+m+' combo':'';
 $('hearts').textContent='♥'.repeat(Math.max(0,hearts))+'♡'.repeat(Math.max(0,3-hearts));
}
const links=`<div class="links"><a class="badge" href="https://30products30days.com" target="_blank" rel="noopener">Part of 30 Products 30 Days</a> <a class="badge coffee" href="https://buy.stripe.com/28E28jfGF1lH4gUdGYaAw0h" target="_blank" rel="noopener">☕ Buy me a coffee $5</a> <a class="badge" href="/privacy">Privacy</a></div>`;
function showTitle(){
 ov.innerHTML=`<div class="panel"><h1>KICKFLIP<br>CITY</h1><div class="sub">Endless road. Big air. Sick grinds.</div>
 <button class="btn" id="go">SKATE!</button>
 <div class="how"><b>◀ ▶</b> or swipe on the left to change lane<br><b>Right side</b> tap to jump. Tap again in the air for a trick<br><b>Rails:</b> land on one to grind, jump to leave<br><b>Ramps</b> launch you over gaps (follow the neon chevrons). Ride bowls, rollers and dips for speed and BIG AIR. You push automatically and have 3 hearts</div>
 ${best?`<div class="best">BEST ${fmt(best)}</div>`:''}${links}</div>`;
 ov.classList.add('show');$('go').onclick=start;$('hudwrap').style.display='none';$('ctl').style.display='none';
}
function showOver(){
 $('ctl').style.display='none';
 ov.innerHTML=`<div class="panel"><h1 style="font-size:40px;color:#ff6a6a">WIPED OUT</h1><div class="big">${fmt(score)}</div>${newBest?'<div class="sub" style="color:#7dff9a">NEW BEST!</div>':`<div class="sub">Best ${fmt(best)}</div>`}
 <div class="how">Distance <b>${fmt(dist)}m</b> &nbsp; Coins <b>${coins}</b></div>
 <button class="btn" id="go">SKATE AGAIN</button>${links}</div>`;
 ov.classList.add('show');$('go').onclick=start;
}
function start(){
 snd.init();reset();state='play';ov.classList.remove('show');$('hudwrap').style.display='';$('ctl').style.display='';track('run_start');
}
function togglePause(){
 if(state==='play'){state='pause';ov.innerHTML=`<div class="panel"><h1 style="font-size:40px">PAUSED</h1><button class="btn" id="go">RESUME</button><button class="btn alt" id="quit">QUIT</button></div>`;ov.classList.add('show');
  $('go').onclick=togglePause;$('quit').onclick=()=>{state='title';reset();sk.y=0;showTitle()}}
 else if(state==='pause'){state='play';ov.classList.remove('show')}
}
// ---------- loop ----------
let last=performance.now();
function frame(now){
 const dt=Math.min(.033,(now-last)/1000);last=now;
 if(state==='play'||state==='dying'||state==='title')update(dt);else if(state==='over'){t+=dt;deadT+=dt;for(const p of parts){p.l-=dt}}
 render();requestAnimationFrame(frame);
}
if(/[?&]thanks=1/.test(location.search)){history.replaceState(null,'','/');track('coffee_thanks')}
reset();state='title';showTitle();requestAnimationFrame(frame);
window.__kc={dbg:d=>{dist=d},terr:()=>terr,get state(){return state},sk:()=>sk,objs:()=>objs,start,doJump,laneMove,get score(){return score},get hearts(){return hearts},update};
