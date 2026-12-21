// Kickflip City: endless downhill run on timber boards and concrete. Pure canvas 2D, mobile first.
const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const fmt=n=>Math.round(n).toLocaleString('en-US');
function track(n,p){try{if(typeof gtag==='function')gtag('event',n,p||{});}catch(e){}}
const cv=$('game'),g=cv.getContext('2d');
let W=0,H=0,U=45,AX=0,AY=0,dpr=1;
// iso axes (screen units per world unit): lateral R, forward F
const RX=.8,RY=-.4,FX=.42,FY=.78,ZS=.9,LW=1.3,HALF=2.2,WB=1.6,WH=2.0;
function resize(){dpr=Math.min(2,devicePixelRatio||1);W=innerWidth;H=innerHeight;cv.width=W*dpr;cv.height=H*dpr;
 U=Math.max(30,Math.min(W*.115,H*.058));AX=W*(W>H?.4:.32);AY=H*(W>H?.22:.23);}
addEventListener('resize',resize);resize();
let camX=0,camY=0,camTh=0,shake=0,SHX=0,SHY=0,cwx=0,cwy=0,ccs=1,csn=0;
const DESC=.13;
const RDS=.25;let CXa=[0],CYa=[0],NXa=[1],NYa=[0],THa=[0],Ka=[0],segK=0,segT=0,segLeft=40,lastSign=1,ex=0,ey=0,eth=0;
function roadReset(){CXa=[0];CYa=[0];NXa=[1];NYa=[0];THa=[0];Ka=[0];segK=0;segT=0;segLeft=40;lastSign=Math.random()<.5?-1:1;ex=0;ey=0;eth=0}
function nextSeg(s){
 const lvl=clamp(s/1100,0,1),r=Math.random();let k=0,len=20;
 if(s<70){k=0;len=rnd(25,40)}
 else if(r<.12+.42*lvl){lastSign=-lastSign;const ang=rnd(2.2,3.1),kk=rnd(.15,.17+.1*lvl);k=lastSign*kk;len=ang/kk}
 else if(r<.3+.3*lvl){k=0;len=rnd(8,16)}
 else{k=pick([-1,1])*rnd(.02,.05);len=rnd(18,36)}
 segT=k;segLeft=len;
}
function roadExtend(to){
 while(Ka.length*RDS<to){
  const sNow=Ka.length*RDS;if(segLeft<=0)nextSeg(sNow);
  segK+=clamp(segT-segK,-RDS*.04,RDS*.04);segLeft-=RDS;
  eth+=segK*RDS;ex+=Math.sin(eth)*RDS;ey+=Math.cos(eth)*RDS;
  CXa.push(ex);CYa.push(ey);NXa.push(Math.cos(eth));NYa.push(-Math.sin(eth));THa.push(eth);Ka.push(segK);
 }
}
function kapAt(s){if(s<=0)return 0;return Ka[Math.min(Ka.length-1,(s/RDS)|0)]}
function thAt(s){if(s<=0)return 0;return THa[Math.min(THa.length-1,(s/RDS)|0)]}
let PSX=0,PSY=0;
function proj(x,s,z,ns){
 let X,Y;
 if(s<=0){X=x;Y=s}else{const f=s/RDS,i=f|0,t=f-i,j=i+1;if(j>=CXa.length)roadExtend(s+40);
  X=CXa[i]+(CXa[j]-CXa[i])*t+x*(NXa[i]+(NXa[j]-NXa[i])*t);Y=CYa[i]+(CYa[j]-CYa[i])*t+x*(NYa[i]+(NYa[j]-NYa[i])*t)}
 const dx=X-cwx,dy=Y-cwy,u=dx*ccs-dy*csn,w=dx*csn+dy*ccs;
 PSX=AX+(u*RX+w*FX)*U+(ns?0:SHX);PSY=AY+(u*RY+w*FY)*U+(s-camY)*DESC*ZS*U-z*U*ZS+(ns?0:SHY);
}
function sx(x,y,z){proj(x,y,z);return PSX}
function sy(x,y,z){proj(x,y,z);return PSY}
function gy(x,y,z){proj(x,y,z,1);return PSY}
function camUpdate(){
 const s=camY;roadExtend(s+60);
 if(s<=0){cwx=camX;cwy=s}else{const f=s/RDS,i=f|0,t=f-i,j=i+1;cwx=CXa[i]+(CXa[j]-CXa[i])*t+camX*(NXa[i]+(NXa[j]-NXa[i])*t);cwy=CYa[i]+(CYa[j]-CYa[i])*t+camX*(NYa[i]+(NYa[j]-NYa[i])*t)}
 ccs=Math.cos(camTh);csn=Math.sin(camTh)}
const angDiff=(a,b)=>{let d=a-b;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;return d};
const rgb=(c,f)=>`rgb(${Math.min(255,c[0]*f|0)},${Math.min(255,c[1]*f|0)},${Math.min(255,c[2]*f|0)})`;
function poly(p,fill,stroke){g.beginPath();g.moveTo(p[0][0],p[0][1]);for(let i=1;i<p.length;i++)g.lineTo(p[i][0],p[i][1]);g.closePath();if(fill){g.fillStyle=fill;g.fill();}if(stroke){g.strokeStyle=stroke;g.lineWidth=2;g.stroke();}}
const P=(x,y,z)=>{proj(x,y,z);return [PSX,PSY]};
function box(x0,x1,y0,y1,z0,z1,c,line){
 const F=[[[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],1.08],[[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[x1,y0,z1],.62],[[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],.62],[[x1,y1,z0],[x0,y1,z0],[x0,y1,z1],[x1,y1,z1],.82],[[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1],.82]];
 const ar=p=>(p[1][0]-p[0][0])*(p[2][1]-p[0][1])-(p[1][1]-p[0][1])*(p[2][0]-p[0][0]);
 let ref=0;
 for(let i=0;i<5;i++){const p=F[i].slice(0,4).map(q=>P(q[0],q[1],q[2]));if(i===0)ref=ar(p);if(i===0||ar(p)*ref>0)poly(p,rgb(c,F[i][4]),line)}
}
const INK='#120a24',PINK='#ff4fb0',CYAN='#3fe0ff',GOLD='#ffd23f',GREEN='#7dff9a';
// ---------- state ----------
const STAGE_LEN=420;
const TH=[
 {name:'TIMBER BOARDWALK',wood:1,sky:['#6fa8c8','#f1d5a0','#ffe8c0'],pk:['#9bbba6','#6a9a80','#456f58'],sun:['#fff3c4',.78,.2],f:[[176,124,70],[160,110,62]],bank:[200,150,92],deck:[96,66,40],walls:[[92,62,38],[84,56,34],[100,70,44]]},
 {name:'CONCRETE SPILLWAY',sky:['#8e9aa8','#c4ccd4','#e6e4de'],pk:['#a6b0bc','#8793a2','#66727f'],snow:1,sun:['#f4f4ee',.22,.2],f:[[150,152,158],[138,140,146]],bank:[182,184,190],deck:[86,88,96],walls:[[116,118,124],[108,110,116],[124,126,132]]},
 {name:'CANYON TRESTLE',wood:1,sky:['#4a3a78','#e0604a','#ffb36b'],pk:['#9a5a66','#7a4258','#52304a'],sun:['#ffd78a',.3,.3],f:[[150,100,58],[136,90,52]],bank:[178,124,76],deck:[70,46,34],walls:[[110,60,48],[100,54,44],[120,68,52]]},
 {name:'MIDNIGHT DAM',night:1,sky:['#04061a','#0d1838','#233466'],pk:['#1c2850','#141e40','#0e1630'],stars:1,sun:['#e8ecff',.75,.14],f:[[98,106,128],[88,96,118]],bank:[126,136,160],deck:[44,50,72],walls:[[70,78,102],[62,70,94],[78,86,110]]}];
const stageAt=y=>(Math.floor(Math.max(0,y)/STAGE_LEN))%4;
let state='title',t=0,dist=0,score=0,hearts=3,combo=0,best=+localStorage.getItem('kfc-best')||0,runs=+localStorage.getItem('kfc-runs')||0;
let sk,objs=[],terr=[],genY=0,parts=[],pops=[],slow=0,inv=0,hint='',deadT=0,newBest=false,coins=0,demoY=0;
const G=24;
const LS=(k,d)=>{try{const v=localStorage.getItem(k);return v===null?d:JSON.parse(v)}catch(e){return d}};
let bank=+LS('kfc-bank',0)||0,bestY=+LS('kfc-besty',0)||0,own=LS('kfc-own',['b0','t0']),eq=LS('kfc-eq',{b:'b0',t:'t0'}),ms=LS('kfc-ms',null),passedBest=0,lastEarn=0,prevBestY=0,prevBest=0;
function save(){try{localStorage.setItem('kfc-bank',JSON.stringify(bank));localStorage.setItem('kfc-besty',JSON.stringify(Math.round(bestY)));localStorage.setItem('kfc-own',JSON.stringify(own));localStorage.setItem('kfc-eq',JSON.stringify(eq));localStorage.setItem('kfc-ms',JSON.stringify(ms))}catch(e){}}
const BOARDS=[{id:'b0',n:'Hot Pink',c:'#ff4fb0',p:0},{id:'b1',n:'Cyan',c:'#3fe0ff',p:150},{id:'b2',n:'Lime',c:'#7dff9a',p:300},{id:'b3',n:'Gold',c:'#ffd23f',p:500},{id:'b4',n:'Rainbow',c:'rb',p:1000}];
const TRAILS=[{id:'t0',n:'No trail',c:'',p:0},{id:'t1',n:'Cyan sparks',c:'#3fe0ff',p:200},{id:'t2',n:'Fire',c:'#ff7a3a',p:400},{id:'t3',n:'Rainbow',c:'rb',p:800}];
const rbw=()=>`hsl(${(performance.now()*.3)%360|0},100%,62%)`;
const boardCol=()=>{const b=BOARDS.find(x=>x.id===eq.b)||BOARDS[0];return b.c==='rb'?rbw():b.c};
const trailCol=()=>{const b=TRAILS.find(x=>x.id===eq.t)||TRAILS[0];return b.c==='rb'?rbw():b.c};
const MT={grind:['Grind %n rails',[3,5,8]],trick:['Land %n tricks',[6,12,20]],coin:['Collect %n coins',[40,80,150]],air:['Land %n BIG AIRs',[2,4,6]],wall:['Wall ride %n times',[2,3,5]],chasm:['Jump %n chasms',[3,6,10]],drop:['Ride down %n steep drops',[4,8,14]],dist:['Skate %n m in total',[300,600,1200]],power:['Grab %n power-ups',[2,4,6]],st1:['Reach the CONCRETE SPILLWAY',[1]]};
function newMission(skip){
 const ks=Object.keys(MT).filter(k=>!skip.includes(k)),k=pick(ks),tiers=MT[k][1],i=Math.random()*tiers.length|0;
 return{k,n:tiers[i],p:0,r:k==='st1'?150:[60,120,200][i],txt:MT[k][0],done:0};
}
function fixMissions(){
 if(!Array.isArray(ms)||ms.length!==3||ms.some(m=>!m||!MT[m.k]))ms=[];
 const keep=ms.filter(m=>!m.done);ms=keep.slice();
 while(ms.length<3)ms.push(newMission(ms.map(m=>m.k)));
 save();
}
function mp(k,a){
 if(state==='title')return;let ch=0;
 for(const m of ms){if(m.k!==k||m.done)continue;m.p=Math.min(m.n,m.p+(a||1));if(m.p>=m.n){m.done=1;bank+=m.r;ch=1;pop('MISSION COMPLETE +'+m.r+' coins',GOLD,1);snd.power()}}
 if(ch)save();
}
function missionHTML(){
 return `<div class="how"><b>MISSIONS</b>${ms.map(m=>`<div class="ms${m.done?' dn':''}"><span>${m.done?'\u2713 ':''}${m.txt.replace('%n',fmt(m.n))}</span><span class="rw">+${m.r} \ud83e\ude99</span><div class="bar"><i style="width:${Math.round(100*m.p/m.n)}%"></i></div></div>`).join('')}</div>`;
}
function nextUnlock(){let b=null;for(const it of BOARDS.concat(TRAILS))if(!own.includes(it.id)&&(!b||it.p<b.p))b=it;return b}
function unlockHTML(){const u=nextUnlock();if(!u)return '<div class="sub">Everything unlocked!</div>';return `<div class="how"><b>NEXT UNLOCK</b> ${u.n} <span class="rw">${fmt(Math.min(bank,u.p))}/${fmt(u.p)} \ud83e\ude99</span><div class="bar"><i style="width:${Math.min(100,Math.round(100*bank/u.p))}%"></i></div></div>`}
function lane(i){return i*LW}
function reset(){
 sk={x:0,y:0,z:0,vz:0,gvz:0,v:5,vx:0,air:false,grind:null,tricks:0,spin:0,spinT:0,buf:0,sq:0,lean:0,gscore:0,trickNames:[],at:0,onRamp:0,pt:.5,pa:0,kick:1,sm:1,yaw:0,psi:0,st:0,boost:0,magnet:0,shield:false,wr:0,wscore:0,stage:0,spd:7,cg:null};
 objs=[];terr=[];decY=-12;genY=9;parts=[];pops=[];score=0;hearts=3;combo=0;t=0;dist=0;passedBest=0;slow=0;inv=0;deadT=0;newBest=false;coins=0;
 roadReset();roadExtend(140);camX=0;camY=0;camTh=0;shake=0;camUpdate();while(genY<camY+34)spawn();updHud();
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
  else if(o.k==='drop'){z-=o.a*(u<.4?sm(u/.4):1-sm((u-.4)/.6))}
  else if(o.k==='bowl'){const s=sm(u/.3)*sm((1-u)/.3),q=xc/HALF;z+=o.a*s*q*q}
  else if(ramps&&o.k==='ramp'&&Math.abs(x-o.x)<o.w+.05)z+=o.h*u;
 }
 return z;
}
function blocker(l,y,kind){
 const k=kind||pick(['box','cone','bar']);
 if(k==='box')add({t:'obs',x:lane(l),y,len:.9,w:.9,h:.6,c:[176,118,62],crate:1});
 else if(k==='cone')add({t:'obs',x:lane(l),y,len:.6,w:.6,h:.5,c:[255,100,70],cone:1});
 else add({t:'obs',x:lane(l),y,len:.5,w:1.15,h:.85,c:[210,170,96],stripe:1});
}
function coinLine(l,y,n,z){for(let i=0;i<n;i++)add({t:'coin',x:lane(l),y:y+i*.9,z:z||.55,got:0})}
function coinArc(l,y,n,hh){for(let i=0;i<n;i++){const u=i/(n-1);add({t:'coin',x:lane(l),y:y+i*.9,z:.5+Math.sin(u*Math.PI)*hh,got:0})}}
function gapLen(){return clamp(2.6+sk.v*.28,3.4,6)}
function chasm(y0,l){const gl=gapLen();addT({t:'ramp',k:'ramp',x:0,y:y0,len:2.4,h:1.2,w:HALF});addT({t:'gap',k:'gap',y:y0+2.4,len:gl});coinArc(l,y0+1.8,5,1.5);return 2.4+gl}
function spawn(){
 const d=dist,y0=genY,hard=clamp(d/900,0,1);
 let pool=['blocks','coins','roller','dip'];
 if(d>40)pool.push('drop','drop');
 if(d>60)pool.push('rail','gap');
 if(d>140)pool.push('ramprail','slalom','dropgap');
 if(d>220)pool.push('gap','rail2','chasm2','drop');
 if(d<40)pool=['blocks','coins','roller','blocks'];
 const k=pick(pool);let len=10;
 if(k==='blocks'){len=9+Math.random()*2;const rows=2+(hard>.4?1:0);for(let r=0;r<rows;r++){const yy=y0+2+r*3.4;const n=Math.random()<.35+hard*.5?2:1;const ls=lanes().sort(()=>Math.random()-.5).slice(0,n);ls.forEach(l=>blocker(l,yy));const free=lanes().find(l=>!ls.includes(l));coinLine(free,yy-.4,2)}len=rows*3.4+4}
 else if(k==='roller'){addT({t:'terr',k:'roller',y:y0+1,len:11,a:.4,n:2});const l=pick(lanes());for(let i=0;i<11;i++){const yy=y0+1.5+i*.9;add({t:'coin',x:lane(l),y:yy,z:th(lane(l),yy,0)+.6,got:0})}len=13}
 else if(k==='dip'){addT({t:'terr',k:'dip',y:y0+1,len:7,a:.8});const l=pick(lanes());for(let i=0;i<7;i++){const yy=y0+1.5+i*.9;add({t:'coin',x:lane(l),y:yy,z:th(lane(l),yy,0)+.6,got:0})}if(Math.random()<.5)blocker(pick(lanes()),y0+10);len=11}
 else if(k==='drop'){const a=2.2+hard*1.2;addT({t:'terr',k:'drop',y:y0+1,len:14,a,pd:0});const l=pick(lanes());for(let i=0;i<13;i++){const yy=y0+1.6+i;add({t:'coin',x:lane(l),y:yy,z:th(lane(l),yy,0)+.6,got:0})}if(hard>.3&&Math.random()<.6)lanes().filter(i=>i!==l).forEach(i=>blocker(i,y0+13,'box'));len=16}
 else if(k==='dropgap'){addT({t:'terr',k:'drop',y:y0+1,len:12,a:2.6,pd:0});len=12.5+chasm(y0+13.5,pick(lanes()))}
 else if(k==='chasm2'){const a=chasm(y0+2,pick(lanes()));len=2+a+5+chasm(y0+2+a+5,pick(lanes()))}
 else if(k==='gap'){len=2+chasm(y0+2,pick(lanes()))+3}
else if(k==='coins'){const l=pick(lanes());coinLine(l,y0+1,5);const l2=pick(lanes());coinLine(l2,y0+6,4);len=11}
 else if(k==='rail'){const l=pick(lanes());add({t:'rail',x:lane(l),y:y0+3,len:7.5,h:.38});coinLine(l,y0+3.6,6,1.05);lanes().filter(i=>i!==l).forEach(i=>{if(Math.random()<.6)blocker(i,y0+2+Math.random()*3)});len=13}
 else if(k==='rail2'){const a=pick([-1,0]);add({t:'rail',x:lane(a),y:y0+3,len:6,h:.38});add({t:'rail',x:lane(a+1+(Math.random()<.5?1:0)>1?1:a+1),y:y0+7.5,len:6,h:.38});len=15}
 else if(k==='ramprail'){const l=pick(lanes());addT({t:'ramp',k:'ramp',x:lane(l),y:y0+2,len:2.4,h:1,w:.62});add({t:'rail',x:lane(l),y:y0+7.4,len:7,h:.38});coinArc(l,y0+4.6,3,.9);lanes().filter(i=>i!==l).forEach(i=>blocker(i,y0+2.5+Math.random()*2,'cone'));len=16}
 else if(k==='slalom'){let f=pick(lanes());for(let r=0;r<4;r++){const yy=y0+2+r*3.4;lanes().filter(i=>i!==f).forEach(i=>blocker(i,yy,r%2?'cone':'box'));coinLine(f,yy-.2,1);f=clamp(f+pick([-1,1]),-1,1)}len=17}
 if(d>25&&Math.random()<.22){const l=pick(lanes()),yy=y0+len*.5;add({t:'pow',k:(hearts<3&&d>60&&Math.random()<.3)?'heart':pick(['boost','magnet','shield','shield']),x:lane(l),y:yy,z:th(lane(l),yy,0)+.75,got:0})}
 genY=y0+len+(hard>.5?1:2.4);
}
function decorTo(){
 while(decY<camY+34){
  const y=decY,L=4.2,st=stageAt(y),T=TH[st];decY+=L;
  if(Math.abs(kapAt(y))>=.06)continue;
  const wx=-WB-HALF-3.4;
  add({t:'wall',st,x:wx,w:.5,y,len:L,z0:th(wx,y,0),h:T.wood?3.4:6,c:pick(T.walls),dec:1,seed:Math.random()});
  if(T.wood){for(let n=0;n<4;n++){const side=Math.random()<.5?-1:1,tx=side*(WB+HALF+.6+Math.random()*(side<0?2.4:3.4)),ty=y+Math.random()*L;add({t:'pine',x:tx,y:ty,z0:th(tx,ty,0),h:rnd(2,3.6),dec:1})}}
  else if(Math.random()<.6){const side=Math.random()<.5?-1:1,tx=side*(WB+HALF+.8+Math.random()*2.4),ty=y+Math.random()*L;add({t:'low',x:tx,w:rnd(.8,1.5),y:ty,len:rnd(.8,1.5),z0:th(tx,ty,0),h:rnd(.4,1.1),c:pick([[128,130,138],[112,114,122]]),dec:1})}
  if(T.night&&Math.floor(y/8.4)!==Math.floor((y-L)/8.4)){const lx=WB+HALF+.4;add({t:'lamp',x:lx,y,z0:th(lx,y,0),dec:1});const lx2=-WB-HALF-.4;add({t:'lamp',x:lx2,y:y+2,z0:th(lx2,y,0),dec:1})}
 }
}
// ---------- physics helpers ----------
function groundH(x,y){
 if(Math.abs(x)<=HALF+.01)for(const o of terr)if(o.k==='gap'&&y>o.y&&y<o.y+o.len)return -99;
 return th(x,y,true);
}
const snd=(()=>{
 let a=null,mg=null,nb=null,mute=localStorage.getItem('kfc-mute')==='1',musOn=false,step=0,nextT=0,timer=0,mood=0,spd=7,gN=null;
 const MOODS=[{root:55,sc:[0,3,7,10,12,15],bpm:108,prog:[0,0,5,3]},{root:73.4,sc:[0,2,4,7,9,12],bpm:116,prog:[0,5,3,7]},{root:82.4,sc:[0,3,5,7,10,12],bpm:100,prog:[0,3,0,5]},{root:65.4,sc:[0,2,4,7,9,12],bpm:112,prog:[0,7,5,3]}];
 const hz=(r,n)=>r*Math.pow(2,n/12);
 function tone(f,t0,d,ty,v,lp){if(!a)return;const o=a.createOscillator(),gn=a.createGain();o.type=ty;o.frequency.value=f;gn.gain.setValueAtTime(v,t0);gn.gain.exponentialRampToValueAtTime(.001,t0+d);let n=o;if(lp){const fl=a.createBiquadFilter();fl.type='lowpass';fl.frequency.value=lp;o.connect(fl);n=fl}n.connect(gn).connect(mg);o.start(t0);o.stop(t0+d+.02)}
 function nz(t0,d,f,v,ty){if(!a||!nb)return;const s=a.createBufferSource();s.buffer=nb;const fl=a.createBiquadFilter();fl.type=ty||'bandpass';fl.frequency.value=f;const gn=a.createGain();gn.gain.setValueAtTime(v,t0);gn.gain.exponentialRampToValueAtTime(.001,t0+d);s.connect(fl).connect(gn).connect(mg);s.start(t0,Math.random());s.stop(t0+d+.02)}
 function play(st,t0){
  const M=MOODS[mood],bar=(st>>4)&3,sp=Math.min(1,(spd-6)/6);
  if(st%4===0){const o=a.createOscillator(),gn=a.createGain();o.frequency.setValueAtTime(150,t0);o.frequency.exponentialRampToValueAtTime(40,t0+.12);gn.gain.setValueAtTime(.32,t0);gn.gain.exponentialRampToValueAtTime(.001,t0+.16);o.connect(gn).connect(mg);o.start(t0);o.stop(t0+.18)}
  if(st%8===4)nz(t0,.12,1800,.12,'highpass');
  if(st%4===2||(sp>.5&&st%2===1))nz(t0,.04,7000,.05,'highpass');
  if(st%2===0){const n=M.prog[bar]+((st%16===6||st%16===14)?12:0);tone(hz(M.root,n),t0,.2,'sawtooth',.11,500+sp*600)}
  if(st%2===1||sp>.4){const d=M.sc[(st*3+bar)%M.sc.length];tone(hz(M.root*4,d+M.prog[bar]),t0,.14,'triangle',.045+sp*.02)}
 }
 function sched(){if(!a||!musOn)return;const bpm=MOODS[mood].bpm*(1+Math.min(.3,(spd-6)/16));while(nextT<a.currentTime+.14){play(step,nextT);nextT+=60/bpm/4;step++}}
 return{
  init(){try{if(!a){a=new (window.AudioContext||window.webkitAudioContext)();mg=a.createGain();mg.gain.value=mute?0:.6;mg.connect(a.destination);nb=a.createBuffer(1,a.sampleRate*2,a.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}if(a.state==='suspended')a.resume()}catch(e){}},
  get muted(){return mute},
  toggle(){mute=!mute;localStorage.setItem('kfc-mute',mute?'1':'0');if(mg)mg.gain.value=mute?0:.6;return mute},
  beep(f,d,ty,sl,v){if(!a)return;try{const o=a.createOscillator(),gn=a.createGain();o.type=ty||'square';o.frequency.setValueAtTime(f,a.currentTime);if(sl)o.frequency.exponentialRampToValueAtTime(Math.max(30,f*sl),a.currentTime+d);gn.gain.setValueAtTime(v||.06,a.currentTime);gn.gain.exponentialRampToValueAtTime(.001,a.currentTime+d);o.connect(gn).connect(mg);o.start();o.stop(a.currentTime+d)}catch(e){}},
  coin(n){if(!a)return;const t0=a.currentTime,f=880*Math.pow(2,(n%8)/12*2);tone(f,t0,.08,'square',.05);tone(f*1.5,t0+.06,.1,'square',.05)},
  power(){if(!a)return;const t0=a.currentTime;[0,4,7,12].forEach((n,i)=>tone(hz(523,n),t0+i*.05,.14,'triangle',.08))},
  pop(){if(!a)return;nz(a.currentTime,.25,2500,.15);this.beep(900,.2,'sine',.4,.08)},
  land(big){if(!a)return;const t0=a.currentTime;nz(t0,.14,400,big?.22:.12,'lowpass');this.beep(110,.14,'sine',.5,big?.2:.1)},
  trick(){if(!a)return;nz(a.currentTime,.16,3200,.07,'highpass');this.beep(520+Math.random()*200,.1,'triangle',1.5)},
  crash(){if(!a)return;const t0=a.currentTime;nz(t0,.45,700,.28,'lowpass');this.beep(200,.4,'sawtooth',.3,.12)},
  boost(){if(!a)return;const t0=a.currentTime;nz(t0,.5,1200,.14,'bandpass');this.beep(200,.5,'sawtooth',4,.08)},
  honk(){this.beep(220,.18,'square',.95,.09);setTimeout(()=>this.beep(220,.25,'square',.95,.09),230)},
  bell(){this.beep(2400,.1,'sine',1,.07);setTimeout(()=>this.beep(2400,.14,'sine',1,.07),140)},
  over(){if(!a)return;const t0=a.currentTime;[0,-3,-7,-12].forEach((n,i)=>tone(hz(330,n),t0+i*.18,.3,'square',.07))},
  grind(on){if(!a)return;if(on&&!gN){const s=a.createBufferSource();s.buffer=nb;s.loop=true;const fl=a.createBiquadFilter();fl.type='bandpass';fl.frequency.value=2200;fl.Q.value=1.2;const gn=a.createGain();gn.gain.value=.07;s.connect(fl).connect(gn).connect(mg);s.start();gN={s,gn}}else if(!on&&gN){try{gN.gn.gain.setTargetAtTime(0,a.currentTime,.03);gN.s.stop(a.currentTime+.15)}catch(e){}gN=null}},
  musicStart(){if(!a)return;musOn=true;step=0;nextT=a.currentTime+.1;if(!timer)timer=setInterval(sched,30)},
  musicStop(){musOn=false;this.grind(false);if(timer){clearInterval(timer);timer=0}},
  set(m,sp){mood=m;spd=sp}
 }})();
const mult=()=>Math.min(10,1+combo);
function pop(txt,col,big){pops.push({txt,col:col||'#fff',t:0,big})}
function spark(x,y,z,n,col){for(let i=0;i<n;i++)parts.push({x,y,z,vx:rnd(-1.5,1.5),vy:rnd(-1,2),vz:rnd(1,3.5),l:rnd(.25,.5),a:0,c:col||GOLD})}
// ---------- input ----------
let kL=0,kR=0,dragDir=0,tiltRaw=0,tiltBase=null,tiltOn=localStorage.getItem('kfc-tilt')==='1',tiltBound=false;const btnDir={};
function tiltRead(e){const ang=(screen.orientation&&screen.orientation.angle)||window.orientation||0;const v=ang===90?-(e.beta||0):(ang===270||ang===-90)?(e.beta||0):(e.gamma||0);if(tiltBase===null)tiltBase=v;tiltRaw=v}
async function enableTilt(){try{if(typeof DeviceOrientationEvent!=='undefined'&&DeviceOrientationEvent.requestPermission){const r=await DeviceOrientationEvent.requestPermission();if(r!=='granted'){tiltOn=false;localStorage.setItem('kfc-tilt','0');return false}}if(!tiltBound){addEventListener('deviceorientation',tiltRead);tiltBound=true}tiltBase=null;return true}catch(e){return false}}
let steerOv=null;
function steerDir(){if(steerOv!==null)return steerOv;let v=kL*-1+kR+dragDir;for(const k in btnDir)v+=btnDir[k];if(tiltOn&&tiltBase!==null){const d=(tiltRaw-tiltBase)/20;v+=Math.abs(d)<.07?0:clamp(d,-1,1)}return clamp(v,-1,1)}
function doJump(){
 if(state!=='play')return;
 if(sk.grind){sk.grind.rider=0;sk.vz=7+0;endGrind(true);return}
 if(!sk.air){sk.vz=7.6+Math.max(0,sk.gvz);sk.air=true;sk.at=0;sk.tricks=0;sk.trickNames=[];sk.sq=.12;snd.beep(300,.14,'sine',2.2,.1);return}
 if(sk.vz<0&&sk.z<.5){sk.buf=.16;return}
 if(sk.tricks<3){const names=['Kickflip','Heelflip','Shove-it','360 Flip','Impossible'];sk.trickNames.push(names[(Math.random()*names.length)|0]);sk.tricks++;sk.spin=0;sk.spinT=.5;snd.trick();}
}
const ctl=$('ctl');const ptr={};
ctl.addEventListener('pointerdown',e=>{snd.init();const b=e.target.closest('[data-d]');
 if(b){btnDir[e.pointerId]=+b.dataset.d;b.classList.add('on');ptr[e.pointerId]={b};try{ctl.setPointerCapture(e.pointerId)}catch(_){}return}
 if(e.clientX>innerWidth*.5){doJump();ptr[e.pointerId]={j:1};$('bJ').classList.add('on')}else ptr[e.pointerId]={x:e.clientX,drag:1};
 try{ctl.setPointerCapture(e.pointerId)}catch(_){}});
ctl.addEventListener('pointermove',e=>{const p=ptr[e.pointerId];if(p&&p.drag)dragDir=clamp((e.clientX-p.x)/45,-1,1)});
const up=e=>{const p=ptr[e.pointerId];if(p){if(p.b)p.b.classList.remove('on');if(p.j)$('bJ').classList.remove('on');if(p.drag)dragDir=0}delete btnDir[e.pointerId];delete ptr[e.pointerId]};
ctl.addEventListener('pointerup',up);ctl.addEventListener('pointercancel',up);
addEventListener('keydown',e=>{if(e.repeat)return;const k=e.key;
 if(k==='ArrowLeft'||k==='a'||k==='A')kL=1;else if(k==='ArrowRight'||k==='d'||k==='D')kR=1;
 else if(k===' '||k==='ArrowUp'||k==='w'||k==='W'){e.preventDefault();snd.init();if(state==='title'||state==='over')start();else doJump()}
 else if(k==='p'||k==='Escape')togglePause();});
addEventListener('keyup',e=>{const k=e.key;if(k==='ArrowLeft'||k==='a'||k==='A')kL=0;else if(k==='ArrowRight'||k==='d'||k==='D')kR=0});
addEventListener('contextmenu',e=>e.preventDefault());
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(state==='play')togglePause();save()}});
$('pauseBtn').addEventListener('click',()=>togglePause());
function muteLabel(){const m=snd.muted;$('muteBtn').textContent=m?'🔇':'🔊'}
$('muteBtn').addEventListener('click',()=>{snd.init();snd.toggle();muteLabel()});muteLabel();
// ---------- gameplay ----------
function hurt(why){
 if(inv>0||state!=='play'||sk.boost>0)return;
 if(sk.shield){sk.shield=false;inv=.9;shake=.3;pop('SHIELD BLOCKED','#3fe0ff',1);spark(sk.x,sk.y,sk.z+.5,16,'#3fe0ff');snd.pop();return}
 hearts--;combo=0;slow=1;sk.v=Math.max(3.5,sk.v*.55);inv=1.5;shake=.5;sk.tricks=0;sk.trickNames=[];sk.grind&&endGrind(false);
 navigator.vibrate&&navigator.vibrate(why==='fall'?60:90);snd.crash();spark(sk.x,sk.y,sk.z+.4,14,'#ff6a6a');
 pop(why==='fall'?'OUCH!':'WIPEOUT!','#ff6a6a',1);updHud();
 if(hearts<=0){state='dying';deadT=0;snd.musicStop();snd.over();track('run_end',{score:Math.round(score),dist:Math.round(dist)})}
}
function endGrind(jumped){
 const r=sk.grind;sk.grind=null;sk.air=true;sk.at=0;sk.vz=jumped?6.6:3.4;sk.tricks=0;
 if(sk.gscore>0){combo++;pop(`GRIND +${fmt(sk.gscore)}  x${mult()}`,GOLD);sk.gscore=0;updHud()}
 if(r){snd.grind(false);snd.beep(600,.1,'triangle',1.6)}
}
function land(){
 sk.air=false;sk.vz=0;sk.sq=.15;
 if(sk.tricks>0){const pts=sk.tricks*150*mult();score+=pts;mp('trick',sk.tricks);combo++;pop(`${sk.trickNames[sk.trickNames.length-1].toUpperCase()}${sk.tricks>1?' x'+sk.tricks:''} +${fmt(pts)}`,CYAN);updHud();snd.land(true)}else snd.land(false);
 if(sk.at>.9){const pts=Math.round(sk.at*200)*mult();score+=pts;combo++;mp('air');pop(`BIG AIR +${fmt(pts)}`,GREEN);updHud()}
 if(sk.cg){const pts=500*mult();score+=pts;combo++;mp('chasm');pop(`CHASM CLEARED +${fmt(pts)}`,GOLD,1);updHud();sk.cg=null}
 sk.tricks=0;sk.trickNames=[];sk.gvz=0;spark(sk.x,sk.y,sk.z,5,'#cfc6ff');
 if(sk.buf>0){sk.buf=0;doJump()}
}

function update(dt){
 t+=dt;const play=state==='play';
 if(shake>0)shake=Math.max(0,shake-dt*1.6);
 if(slow>0)slow=Math.max(0,slow-dt);if(inv>0)inv=Math.max(0,inv-dt);
 if(!sk.air&&!sk.grind&&state!=='dying'){sk.pt+=dt;if(sk.pt>.85){sk.pt=0;sk.pa=.5;if(sk.v<9)sk.v+=.7;if(state==='play')spark(sk.x,sk.y-.3,sk.z,3,'#cfc6ff')}}
 if(sk.pa>0)sk.pa-=dt;
 if(play)for(const o of terr){if(o.k==='drop'&&!o.pd&&sk.y>o.y+o.len*.4){o.pd=1;const p=100*mult();score+=p;mp('drop');pop(`DROP IN +${p}`,CYAN);snd.beep(260,.3,'sawtooth',2.2,.07)}}
 const kapN=Math.abs(kapAt(sk.y)),DESCP=.12+Math.min(.07,dist/8000);
 let acc=0;if(!sk.air){const dz=(th(sk.x,sk.y+.3,true)-th(sk.x,sk.y-.3,true))/.6;acc=9*(DESCP-dz)}
 acc-=.01*sk.v*sk.v;if(!sk.air)acc-=clamp(kapN-.04,0,1)*.25*sk.v*sk.v;
 if(state==='title')sk.v=4.8;else if(state==='dying')sk.v*=Math.exp(-dt*3.5);else sk.v=clamp(sk.v+acc*dt,2.8,16);
 let sp=sk.v*(sk.boost>0?1.32:1);
 sk.buf=Math.max(0,sk.buf-dt);if(sk.sq>0)sk.sq-=dt;if(sk.spinT>0){sk.spinT-=dt;sk.spin=1-sk.spinT/.5}
 if(sk.grind){sk.vx=0;sk.psi=0;sk.x=sk.grind.x}else{
  const kap=kapAt(sk.y);
  const stIn=play?steerDir():(state==='title'?clamp((-.5*sk.x-sk.psi)*1.2+kap*sp/2.6,-1,1):0);
  sk.st+=(stIn-sk.st)*Math.min(1,dt*9);
  sk.psi+=(sk.st*2.6*(sk.air?.55:1)-kap*sp*Math.cos(sk.psi)-(sk.air?0:1.5*sk.psi))*dt;
  sk.psi=clamp(sk.psi,-1.35,1.35);
  sk.vx=sp*Math.sin(sk.psi);sk.x+=sk.vx*dt;
  if(Math.abs(sk.x)>3.4){
   if(play){const dir=Math.sign(sk.x);hurt('wall');sk.x=dir*2.3;sk.psi=0;sk.vx=0}
   else{sk.x=clamp(sk.x,-3.4,3.4);sk.psi=0}
  }
 }
 sk.lean+=(sk.vx*.28-sk.lean)*Math.min(1,dt*10);
 sk.yaw+=(-clamp(sk.psi,-1,1)*1.1-sk.yaw)*Math.min(1,dt*12);
 const py=sk.y;sk.y+=sp*dt*Math.cos(sk.psi);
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
     mp('grind');sk.grind=o;sk.air=false;sk.z=o.h;sk.vz=0;sk.x=o.x;sk.vx=0;sk.gscore=0;
     if(sk.tricks>0){const pts=sk.tricks*150*mult();score+=pts;sk.gscore+=pts}
     sk.tricks=0;snd.grind(true);snd.beep(900,.08,'square',.8);break}}
  }
  if(!sk.grind){
   if(gh<-50){if(play&&sk.z>-.5)sk.cg=terr.find(o=>o.k==='gap'&&sk.y>o.y&&sk.y<o.y+o.len)||sk.cg;if(sk.z<-.8){fallRecover()}}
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
   else if(o.t==='rail'&&!sk.grind){if(Math.abs(o.x-sk.x)<.42&&sk.y+.1>o.y&&sk.y<o.y+o.len&&sk.z<o.h-.14&&o.h<.6){hurt('hit');break}}
  }
 }
 // coins
 if(play)for(const o of objs){
  if(o.t==='coin'&&!o.got){
   if(sk.magnet>0){const dx=sk.x-o.x,dy=sk.y-o.y,dz=sk.z+.5-o.z,d=Math.hypot(dx,dy,dz);if(d<3.6&&d>.05){const m=Math.min(d,(9+sp)*dt);o.x+=dx/d*m;o.y+=dy/d*m;o.z+=dz/d*m}}
   if(Math.abs(o.x-sk.x)<.6&&Math.abs(o.y-sk.y)<.6&&Math.abs(o.z-sk.z-.45)<.9){o.got=1;coins++;mp('coin');score+=25*mult();snd.coin(coins)}
  }else if(o.t==='pow'&&!o.got&&Math.abs(o.x-sk.x)<.8&&Math.abs(o.y-sk.y)<.8&&Math.abs(o.z-sk.z-.5)<1.2){
   o.got=1;snd.power();
   if(o.k==='boost'){sk.boost=4;inv=Math.max(inv,.3);pop('BOOST!',GOLD,1);snd.boost()}
   else if(o.k==='magnet'){sk.magnet=9;pop('MAGNET!',PINK,1)}
   else if(o.k==='heart'){if(hearts<3){hearts++;pop('+1 HEART','#ff4a6a',1)}else{score+=500*mult();pop('+500',GOLD,1)}}
   else{sk.shield=true;pop('SHIELD!',CYAN,1)}
   track('powerup',{k:o.k});mp('power');updHud();
  }
 }
 if(play&&trailCol()&&Math.random()<.7)spark(sk.x,sk.y-.5,sk.z+.1,1,trailCol());
 if(play&&!passedBest&&bestY>40&&sk.y>bestY){passedBest=1;pop('NEW BEST DISTANCE!',GOLD,1);snd.power()}
 if(sk.boost>0){sk.boost-=dt;if(Math.random()<.7)spark(sk.x,sk.y-.4,sk.z+.2,1,GOLD)}
 if(sk.magnet>0)sk.magnet-=dt;
 sk.spd=sp;
 // wall rides on the steep part of bowls
 if(play&&!sk.air&&!sk.grind&&Math.abs(sk.x)>HALF+.15&&th(sk.x,sk.y,false)>.4){sk.wr+=dt;const pts=60*mult()*dt;sk.wscore+=pts;score+=pts;if(Math.random()<.35)spark(sk.x,sk.y,sk.z,1,GREEN)}
 else if(sk.wr>0){if(sk.wr>.5&&play){mp('wall');combo++;pop(`WALL RIDE +${fmt(sk.wscore)}`,GREEN);updHud()}sk.wr=0;sk.wscore=0}
 // stage banner + music mood
 const stg=stageAt(sk.y);if(stg!==sk.stage&&play){sk.stage=stg;pop(`STAGE: ${TH[stg].name}`,'#fff',1);if(stg===1)mp('st1');track('stage',{stage:stg})}
 snd.set(stageAt(sk.y),sp);
 // gen / cull
 camY=sk.y;camX+=(sk.x*.5-camX)*Math.min(1,dt*6);roadExtend(camY+80);camTh+=angDiff(thAt(camY+3),camTh)*Math.min(1,dt*5);
 while(genY<camY+34)spawn();decorTo();
 if(objs.length>300){const lim=camY-12;objs=objs.filter(o=>o.y+(o.len||0)>lim);terr=terr.filter(o=>o.y+o.len>lim)}
 // particles
 for(const p of parts){p.l-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vz-=14*dt;p.z+=p.vz*dt}
 parts=parts.filter(p=>p.l>0&&p.z>-1);
 for(const p of pops)p.t+=dt;pops=pops.filter(p=>p.t<1.1);
 if(state==='dying'){deadT+=dt;if(deadT>1)gameOver()}
 // hints
 if(play&&runs<3){hint=t<.4?'':t<3.6?'Steer into the turns or you will hit the wall!':t<7?'Tap the right side to JUMP':t<11?'Jump chasms! Tap again in the air for TRICKS':t<15?'Steep drops make you fast. Land big for BIG AIR':'';}else hint='';
 if(play)updHud();
}
function fallRecover(){
 const gp=terr.find(o=>o.k==='gap'&&sk.y>o.y-1&&sk.y<o.y+o.len+1);
 if(state==='title'){sk.air=false;sk.z=0;return}
 sk.cg=null;hurt('fall');sk.y=gp?gp.y+gp.len+.7:sk.y;sk.z=0;sk.vz=0;sk.air=false;
}
function gameOver(){
 mp('dist',Math.round(sk.y));
 state='over';runs++;localStorage.setItem('kfc-runs',runs);
 prevBest=best;prevBestY=bestY;lastEarn=coins;bank+=coins;if(sk.y>bestY)bestY=Math.floor(sk.y);save();
 if(Math.round(score)>best){best=Math.round(score);newBest=true;localStorage.setItem('kfc-best',best)}
 showOver();
}
// ---------- rendering ----------
const hash=k=>Math.abs(Math.sin(k*127.1+311.7)*43758.5453)%1;
function skyline(col,par,top,hmax,lit){
 const base=H*top;let P0=0;const ws=[];for(let k=0;k<26;k++){const w=26+hash(k+par*9)*46;ws.push(w);P0+=w}
 const off=(camY*U*par+camTh*W*.5)%P0;
 for(let rep=-1;rep<3;rep++){let x=-off+rep*P0;
  for(let k=0;k<ws.length;k++){const w=ws[k],h=hmax*(.25+hash(k*3+par*7)*.75);
   if(x+w>0&&x<W){g.fillStyle=col;g.fillRect(x,base-h,w+1,h+H);
    if(lit){g.fillStyle='rgba(255,207,112,.75)';for(let yy=base-h+8;yy<base-6;yy+=11)for(let xx=x+5;xx<x+w-6;xx+=9){if(hash(k*31+xx*.7+yy*1.3)>.62)g.fillRect(xx,yy,3,4)}}}
   x+=w}}
}
function peaks(col,snow,par,top,hmax){
 const base=H*top;let P0=0;const ws=[];for(let k=0;k<14;k++){const w=70+hash(k+par*5)*120;ws.push(w);P0+=w}
 const off=(camY*U*par+camTh*W*.5)%P0;
 for(let rep=-1;rep<3;rep++){let x=-off+rep*P0;
  for(let k=0;k<ws.length;k++){const w=ws[k],h=hmax*(.45+hash(k*3+par*7)*.55);
   if(x+w>0&&x-w<W){g.fillStyle=col;g.beginPath();g.moveTo(x-w*.1,base+H);g.lineTo(x-w*.1,base);g.lineTo(x+w/2,base-h);g.lineTo(x+w*1.1,base);g.lineTo(x+w*1.1,base+H);g.fill();
    if(snow){g.fillStyle='rgba(255,255,255,.9)';g.beginPath();g.moveTo(x+w/2,base-h);g.lineTo(x+w/2-w*.14,base-h*.78);g.lineTo(x+w/2-w*.04,base-h*.82);g.lineTo(x+w/2+w*.05,base-h*.76);g.lineTo(x+w/2+w*.14,base-h*.78);g.closePath();g.fill()}}
   x+=w}}
}
function skyOne(i){
 const T=TH[i],gr=g.createLinearGradient(0,0,0,H);gr.addColorStop(0,T.sky[0]);gr.addColorStop(.55,T.sky[1]);gr.addColorStop(1,T.sky[2]);
 g.fillStyle=gr;g.fillRect(0,0,W,H);
 if(T.stars){g.fillStyle='rgba(255,255,255,.8)';for(let k=0;k<40;k++)g.fillRect(hash(k)*W,hash(k+50)*H*.4,1.6,1.6)}
 g.fillStyle=T.sun[0];g.beginPath();g.arc(W*T.sun[1],H*T.sun[2],Math.min(W,H)*.08,0,7);g.fill();
 peaks(T.pk[0],!!T.snow,.03,.5,H*.3);peaks(T.pk[1],false,.06,.55,H*.24);peaks(T.pk[2],false,.1,.6,H*.18);
}
function sky(){
 const y=camY+10,i=stageAt(y),bd=(Math.floor(y/STAGE_LEN)+1)*STAGE_LEN-y;
 skyOne(i);if(bd<30){g.globalAlpha=1-bd/30;skyOne((i+1)%4);g.globalAlpha=1}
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
 const yTop=Math.ceil((camY+20)*2)/2,yBot=Math.floor((camY-5)*2)/2;
 const nx=XS.length;
 const rowPts=y=>{const r=[];for(let i=0;i<nx;i++){const z=th(XS[i],y,false);proj(XS[i],y,z);r.push([PSX,PSY,z])}return r};
 let cur=rowPts(yBot);
 for(let y=yBot;y<=yTop;y+=.5){
  const nxt=rowPts(y+.5),ig=inGap(y+.25),kapN=Math.abs(kapAt(y));
  if(ig&&!inGap(y-.25)){ // pit wall facing the camera and lip glow
   for(const o of gaps)if(Math.abs(o.y-y)<.26){const ye=o.y;
    poly([P(-HALF,ye,0),P(HALF,ye,0),P(HALF,ye,-1.4),P(-HALF,ye,-1.4)],'#241408');
    g.save();g.globalCompositeOperation='lighter';g.strokeStyle='rgba(255,190,60,.9)';g.lineWidth=U*.09;g.beginPath();let p=P(-HALF,ye,0);g.moveTo(p[0],p[1]);p=P(HALF,ye,0);g.lineTo(p[0],p[1]);g.stroke();
    g.strokeStyle='rgba(255,190,60,.3)';g.lineWidth=U*.28;g.stroke();p=P(-HALF,o.y,0);g.beginPath();g.moveTo(p[0],p[1]);p=P(HALF,o.y,0);g.lineTo(p[0],p[1]);g.strokeStyle='rgba(255,190,60,.9)';g.lineWidth=U*.09;g.stroke();g.restore()}
  }
  if(ig){poly([P(-HALF,y,0),P(-HALF,y+.5,0),P(-HALF,y+.5,-1.4),P(-HALF,y,-1.4)],'#160c04');poly([P(HALF,y,0),P(HALF,y+.5,0),P(HALF,y+.5,-1.4),P(HALF,y,-1.4)],'#160c04')}
  const alt=(Math.floor(y*2)&1);
  for(let i=0;i<nx-1;i++){
   const a=cur[i],b=cur[i+1],c=nxt[i+1],d=nxt[i];
   const mnx=Math.min(a[0],b[0],c[0],d[0]),mxx=Math.max(a[0],b[0],c[0],d[0]),mny=Math.min(a[1],b[1],c[1],d[1]),mxy=Math.max(a[1],b[1],c[1],d[1]);
   if(mxx<-40||mnx>W+40||mxy<-40||mny>H+60)continue;
   const xm=(XS[i]+XS[i+1])/2,ax=Math.abs(xm);if(ax>3.8&&kapN>.07)continue;
   if(ig&&ax<HALF){const p0=P(XS[i],y,-1.4),p1=P(XS[i+1],y,-1.4),p2=P(XS[i+1],y+.5,-1.4),p3=P(XS[i],y+.5,-1.4);poly([p0,p1,p2,p3],'#060302');continue}
   const dy=((c[2]+d[2])-(a[2]+b[2]))/2/.5,dx=((b[2]+c[2])-(a[2]+d[2]))/2/(XS[i+1]-XS[i]);
   const f=1+clamp(dy*.36-dx*.24,-.4,.4);
   const T=TH[stageAt(y)],slab=(Math.floor(y/4)&1);let col=ax<HALF?(T.wood?T.f[alt]:T.f[slab]):ax<3.8?T.bank:T.deck,ff=f;
   if(T.wood&&ax<3.8)ff*=.92+.16*hash(Math.floor(y*2)*3.7+(ax<HALF?0:9));
   g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.lineTo(c[0],c[1]);g.lineTo(d[0],d[1]);g.closePath();g.fillStyle=rgb(col,ff);g.fill();g.strokeStyle=g.fillStyle;g.lineWidth=1;g.stroke();
   if(ax<3.8){const jt=T.wood||Math.abs(y/4-Math.round(y/4))<.01;if(jt){g.strokeStyle=T.wood?'rgba(30,16,6,.5)':'rgba(30,32,40,.55)';g.lineWidth=T.wood?1.5:2;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke()}}
   if(!T.wood&&XS[i]===0&&ax<HALF){g.strokeStyle='rgba(30,32,40,.4)';g.lineWidth=1.5;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(d[0],d[1]);g.stroke()}
   if(i===IR||i===IL){g.strokeStyle='rgba(20,12,6,.55)';g.lineWidth=2.5;g.beginPath();if(i===IR){g.moveTo(b[0],b[1]);g.lineTo(c[0],c[1])}else{g.moveTo(a[0],a[1]);g.lineTo(d[0],d[1])}g.stroke()}
  }
  cur=nxt;
 }
 // floor glow under hanging lamps
 g.save();g.globalCompositeOperation='lighter';
 for(const o of objs){if(o.t!=='lamp'||o.y<camY-8||o.y>camY+24)continue;const p=P(o.x,o.y,th(o.x,o.y,false));const cl=o.t==='lamp'?'170,205,255':'255,220,150';const rg=g.createRadialGradient(p[0],p[1],0,p[0],p[1],U*2.4);rg.addColorStop(0,`rgba(${cl},.28)`);rg.addColorStop(1,`rgba(${cl},0)`);g.fillStyle=rg;g.save();g.translate(p[0],p[1]);g.scale(1,.55);g.translate(-p[0],-p[1]);g.beginPath();g.arc(p[0],p[1],U*2.4,0,7);g.fill();g.restore()}
 g.restore();
 for(const o of gaps)if(o.y+o.len>camY-4&&o.y-10<camY+24)chevrons(o);
 for(const o of terr)if(o.k==='drop'&&o.y+o.len*.4>camY-2&&o.y<camY+24)dropMark(o);
}
function dropMark(o){
 const y=o.y+o.len*.34,a=P(-HALF,y,th(-HALF,y,false)),b=P(HALF,y,th(HALF,y,false));
 g.save();g.lineCap='butt';g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.lineWidth=U*.22;g.strokeStyle='#1c1208';g.stroke();g.setLineDash([U*.3,U*.3]);g.strokeStyle='#ffc83a';g.stroke();g.restore();
}
function drawWall(o){
 const z0=o.z0-.1,zt=o.z0+o.h,T=TH[o.st||0],x1=o.x;
 box(o.x-o.w,o.x,o.y,o.y+o.len,z0,zt,o.c,null);
 g.strokeStyle='rgba(20,14,8,.4)';g.lineWidth=1.5;g.beginPath();
 if(T.wood){for(let yy=.7;yy<o.len;yy+=.7){let p=P(x1+.01,o.y+yy,z0);g.moveTo(p[0],p[1]);p=P(x1+.01,o.y+yy,zt);g.lineTo(p[0],p[1])}}
 else{for(let zz=1.5;zz<o.h;zz+=1.5){let p=P(x1+.01,o.y,o.z0+zz);g.moveTo(p[0],p[1]);p=P(x1+.01,o.y+o.len,o.z0+zz);g.lineTo(p[0],p[1])}let p=P(x1+.01,o.y+o.len/2,z0);g.moveTo(p[0],p[1]);p=P(x1+.01,o.y+o.len/2,zt);g.lineTo(p[0],p[1])}
 g.stroke();
}
function drawPine(o){
 const b=P(o.x,o.y,o.z0),s=U/48,h=o.h*U*ZS;
 g.fillStyle='#6b4a2f';g.strokeStyle=INK;g.lineWidth=2;g.fillRect(b[0]-3*s,b[1]-h*.25,6*s,h*.25);
 for(let k=0;k<3;k++){const w=(24-k*5)*s*(o.h/3),yb=b[1]-h*(.18+k*.24),yt=yb-h*.42;g.fillStyle=k===1?'#2f8a4a':k===2?'#3aa05a':'#26753e';g.beginPath();g.moveTo(b[0]-w,yb);g.lineTo(b[0]+w,yb);g.lineTo(b[0],yt);g.closePath();g.fill();g.stroke()}
}
function drawObj(o){
 if(o.t==='pine'){drawPine(o);return}
 if(o.t==='pow')drawPow(o);
 else if(o.t==='low')box(o.x-o.w/2,o.x+o.w/2,o.y,o.y+o.len,o.z0||0,(o.z0||0)+o.h,o.c,INK);
 else if(o.t==='lamp'){const z0=o.z0||0,p0=P(o.x,o.y,z0),p1=P(o.x,o.y,z0+3.3);g.strokeStyle='#8c93b8';g.lineWidth=3;g.beginPath();g.moveTo(p0[0],p0[1]);g.lineTo(p1[0],p1[1]);g.stroke();g.save();g.globalCompositeOperation='lighter';const rg=g.createRadialGradient(p1[0],p1[1],0,p1[0],p1[1],U*.9);rg.addColorStop(0,'rgba(190,220,255,.8)');rg.addColorStop(1,'rgba(190,220,255,0)');g.fillStyle=rg;g.beginPath();g.arc(p1[0],p1[1],U*.9,0,7);g.fill();g.restore();g.fillStyle='#eaf2ff';g.beginPath();g.arc(p1[0],p1[1],4*U/45,0,7);g.fill()}
 else if(o.t==='obs'){
  const hw=o.w/2;
  if(o.cone){const b=P(o.x,o.y+o.len/2,0),tp=P(o.x,o.y+o.len/2,o.h);g.fillStyle='#ff6a3a';g.strokeStyle=INK;g.lineWidth=2;g.beginPath();g.moveTo(b[0]-hw*U*.55,b[1]+3);g.lineTo(b[0]+hw*U*.55,b[1]+3);g.lineTo(tp[0],tp[1]);g.closePath();g.fill();g.stroke();g.fillStyle='#fff';g.fillRect(b[0]-hw*U*.3,b[1]-U*.2,hw*U*.6,4)}
  else{box(o.x-hw,o.x+hw,o.y,o.y+o.len,0,o.h,o.c,INK);if(o.crate){const a=P(o.x-hw,o.y,o.h*.5),b=P(o.x+hw,o.y,o.h*.5);g.strokeStyle='rgba(30,16,6,.6)';g.lineWidth=2;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke()}if(o.stripe){const a=P(o.x-hw,o.y,o.h*.5),b=P(o.x+hw,o.y,o.h*.5);g.strokeStyle='#fff';g.lineWidth=3;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke()}}
 }
 else if(o.t==='coin'&&!o.got){const p=P(o.x,o.y,o.z+.3),w=Math.abs(Math.cos(t*5+o.y))*7*U/45+1.5,r=8*U/45;g.fillStyle=GOLD;g.strokeStyle=INK;g.lineWidth=2;g.beginPath();g.ellipse(p[0],p[1],w,r,0,0,7);g.fill();g.stroke()}
}
function drawPow(o){
 const p=P(o.x,o.y,o.z+Math.sin(t*4+o.x)*.1),r=14*U/45;
 const col=o.k==='boost'?'255,210,63':o.k==='magnet'?'255,79,176':o.k==='heart'?'255,74,106':'63,224,255',c='rgb('+col+')';
 g.save();g.globalCompositeOperation='lighter';const rg=g.createRadialGradient(p[0],p[1],0,p[0],p[1],r*2.6);rg.addColorStop(0,`rgba(${col},.55)`);rg.addColorStop(1,`rgba(${col},0)`);g.fillStyle=rg;g.beginPath();g.arc(p[0],p[1],r*2.6,0,7);g.fill();g.restore();
 g.fillStyle='#1b1033';g.strokeStyle=c;g.lineWidth=3;g.beginPath();g.arc(p[0],p[1],r,0,7);g.fill();g.stroke();
 g.save();g.translate(p[0],p[1]);g.scale(r/10,r/10);g.fillStyle=c;g.strokeStyle=c;g.lineWidth=2.4;g.lineCap='round';
 if(o.k==='boost'){g.beginPath();g.moveTo(2,-7);g.lineTo(-4,1);g.lineTo(0,1);g.lineTo(-2,7);g.lineTo(4,-1);g.lineTo(0,-1);g.closePath();g.fill()}
 else if(o.k==='magnet'){g.beginPath();g.arc(0,0,5,Math.PI,0);g.lineTo(5,5);g.moveTo(-5,0);g.lineTo(-5,5);g.stroke();g.fillStyle='#fff';g.fillRect(-7,3,4,3);g.fillRect(3,3,4,3)}
 else if(o.k==='heart'){g.beginPath();g.moveTo(0,6);g.bezierCurveTo(-9,-1,-6,-8,0,-3);g.bezierCurveTo(6,-8,9,-1,0,6);g.fill()}
 else{g.beginPath();g.moveTo(0,-7);g.lineTo(6,-4);g.lineTo(5,2);g.lineTo(0,7);g.lineTo(-5,2);g.lineTo(-6,-4);g.closePath();g.fill()}
 g.restore();
}

function drawGround(o){
 if(o.t==='rail'){const h=o.h,x=o.x;
  for(let y=o.y+.4;y<o.y+o.len;y+=1.6){const a=P(x,y,th(x,y,false)),b=P(x,y,h);g.strokeStyle='#8a7fb0';g.lineWidth=3;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke()}
  {const ys=[];for(let y=o.y;y<o.y+o.len;y+=1.2)ys.push(y);ys.push(o.y+o.len);poly(ys.map(y=>P(x-.06,y,h)).concat(ys.map(y=>P(x+.06,y,h)).reverse()),o.hi?'#aaf4ff':'#e8e2ff',INK)}
 }else if(o.t==='ramp'){const x0=o.x-o.w,x1=o.x+o.w,y0=o.y,y1=o.y+o.len,h=o.h;
  const area=p=>(p[1][0]-p[0][0])*(p[2][1]-p[0][1])-(p[1][1]-p[0][1])*(p[2][0]-p[0][0]);
  const ref=area([P(x0,y0,0),P(x1,y0,0),P(x1,y1,0)]);
  const face=(pts,fill)=>{if(area(pts)*ref>0)poly(pts,fill,INK)};
  face([P(x1,y0,0),P(x1,y1,0),P(x1,y1,h)],rgb([90,60,170],.62));
  face([P(x0,y0,0),P(x0,y1,h),P(x0,y1,0)],rgb([90,60,170],.62));
  face([P(x1,y1,0),P(x0,y1,0),P(x0,y1,h),P(x1,y1,h)],rgb([200,150,30],.75));
  face([P(x0,y0,0),P(x1,y0,0),P(x1,y1,h),P(x0,y1,h)],rgb([255,210,63],1));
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
 ang+=sk.grind?0:sk.yaw;const ca=Math.cos(ang),sa=Math.sin(ang),bw=.15*wf,bl=.55;
 const bp=[[-bw,-bl],[bw,-bl],[bw,bl],[-bw,bl]].map(([a,b])=>P(cx+a*ca-b*sa,cy+a*sa+b*ca,bz));
 if(dead){bp.forEach(p=>{p[0]+=deadT*60;p[1]-=Math.sin(deadT*3)*30})}
 poly(bp,boardCol(),INK);
 const wa=P(cx+.38*sa,cy-.38*ca,bz-.04),wb=P(cx-.38*sa,cy+.38*ca,bz-.04);g.fillStyle=GOLD;[wa,wb].forEach(w=>{g.beginPath();g.arc(w[0],w[1]+3*s,3*s,0,7);g.fill()});
 // body
 const bp0=P(cx,cy,sk.z+.1);let bx=bp0[0],by=bp0[1];
 g.save();g.translate(bx,by);
 if(dead){g.rotate(Math.min(1.5,deadT*4));g.translate(0,Math.min(10,deadT*30))}
 else if(!sk.air&&!sk.grind){const dhx=(th(sk.x+.25,sk.y,false)-th(sk.x-.25,sk.y,false))/.5;g.rotate(clamp(-dhx*.32,-.6,.6))}
 if(sk.boost>0){g.save();g.globalCompositeOperation='lighter';for(let k=0;k<4;k++){g.strokeStyle=`rgba(255,${150+k*25},60,${.5-k*.1})`;g.lineWidth=5*s;g.beginPath();g.moveTo(-8*s,-10*s-k*7*s);g.lineTo(-30*s-k*8*s,6*s-k*7*s);g.stroke()}g.restore()}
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
 if(sk.shield||sk.magnet>0){const c=P(sk.x,sk.y,sk.z+.6);g.save();if(sk.shield){g.fillStyle='rgba(63,224,255,.14)';g.strokeStyle='rgba(63,224,255,.85)';g.lineWidth=2.5;g.beginPath();g.ellipse(c[0],c[1],26*s,32*s,0,0,7);g.fill();g.stroke()}if(sk.magnet>0){g.strokeStyle=`rgba(255,79,176,${.3+.3*Math.sin(t*10)})`;g.lineWidth=2;g.beginPath();g.ellipse(c[0],c[1],(34+Math.sin(t*10)*5)*s,(34+Math.sin(t*10)*5)*s*.7,0,0,7);g.stroke()}g.restore()}
}
function drawFx(){
 for(const p of parts){const q=P(p.x,p.y,p.z);g.fillStyle=p.c;g.fillRect(q[0]-2,q[1]-2,4,4)}
 const b=P(sk.x,sk.y,sk.z);let yy=b[1]-U*1.6;
 for(const p of pops){const a=1-p.t/1.1;g.globalAlpha=Math.max(0,Math.min(1,a*2));g.font=`italic 700 ${p.big?26:16}px "Chakra Petch",system-ui,sans-serif`;g.textAlign='center';g.lineWidth=4;g.strokeStyle=INK;g.fillStyle=p.col;const px=clamp(b[0]+20,90,W-90),py=yy-p.t*34;g.strokeText(p.txt,px,py);g.fillText(p.txt,px,py);}
 g.globalAlpha=1;
 if(hint){g.font='italic 700 17px "Chakra Petch",system-ui,sans-serif';g.textAlign='center';g.lineWidth=5;g.strokeStyle=INK;g.fillStyle='#fff';const lines=hint.length>30?[hint.slice(0,hint.lastIndexOf(' ',28)),hint.slice(hint.lastIndexOf(' ',28)+1)]:[hint];lines.forEach((l,i)=>{g.strokeText(l,W/2,H*.5+i*24);g.fillText(l,W/2,H*.5+i*24)})}
}
function drawBestLine(){
 if(!bestY||state==='title'||state==='over'||bestY<camY-6||bestY>camY+36)return;
 const y=bestY,pts=[];for(let x=-HALF-1.2;x<=HALF+1.2;x+=.55)pts.push(P(x,y,th(x,y,false)));
 const pu=.6+.4*Math.sin(t*6);
 g.save();g.globalCompositeOperation='lighter';g.lineCap='round';g.beginPath();pts.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));
 g.strokeStyle=`rgba(255,210,63,${.25*pu})`;g.lineWidth=U*.45;g.stroke();g.strokeStyle='rgba(255,230,120,.95)';g.lineWidth=U*.12;g.stroke();g.restore();
 const lb=P(0,y,1.9);g.font='italic 700 15px "Chakra Petch",system-ui,sans-serif';g.textAlign='center';g.lineWidth=4;g.strokeStyle=INK;g.fillStyle=GOLD;g.strokeText('YOUR BEST',lb[0],lb[1]);g.fillText('YOUR BEST',lb[0],lb[1]);
 const a=P(-HALF-1.2,y,th(-HALF-1.2,y,false)),b=P(-HALF-1.2,y,2.2),c=P(HALF+1.2,y,th(HALF+1.2,y,false)),d=P(HALF+1.2,y,2.2);
 g.strokeStyle='rgba(255,230,120,.8)';g.lineWidth=3;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.moveTo(c[0],c[1]);g.lineTo(d[0],d[1]);g.stroke();
}
function render(){
 g.setTransform(dpr,0,0,dpr,0,0);camUpdate();SHX=shake?(Math.random()-.5)*shake*14:0;SHY=shake?(Math.random()-.5)*shake*14:0;sky();
 const lo=camY-10,hi=camY+36;
 const vis=objs.filter(o=>o.y+(o.len||0)>=lo&&o.y<=hi);
 const key=o=>gy(o.x||0,o.y+(o.len||0)/2,o.z0||0);
 vis.filter(o=>o.t==='wall').sort((a,b)=>key(a)-key(b)).forEach(drawWall);
 road();drawBestLine();
 vis.filter(o=>o.t==='rail'||o.t==='ramp').sort((a,b)=>key(a)-key(b)).forEach(drawGround);
 const items=vis.filter(o=>(o.t==='obs'||o.t==='coin'||o.t==='low'||o.t==='lamp'||(o.t==='pow'&&!o.got)||o.t==='pine'));
 items.push({sk:1,x:sk.x,y:sk.y+.15,len:0});for(const o of items)o._k=key(o);
 items.sort((a,b)=>a._k-b._k).forEach(o=>o.sk?drawSkater():drawObj(o));
 drawFx();
}
// ---------- UI ----------
const ov=$('ov');
let pwKey='';
function updHud(){
 const pk=(sk.boost>0?'B'+Math.ceil(sk.boost):'')+(sk.magnet>0?'M'+Math.ceil(sk.magnet):'')+(sk.shield?'S':'');
 if(pk!==pwKey){pwKey=pk;$('pw').innerHTML=(sk.boost>0?`<span style="background:#ffd23f">⚡ ${Math.ceil(sk.boost)}s</span>`:'')+(sk.magnet>0?`<span style="background:#ff4fb0">🧲 ${Math.ceil(sk.magnet)}s</span>`:'')+(sk.shield?'<span style="background:#3fe0ff">🛡</span>':'')}
 $('sc').textContent=fmt(score);const m=mult();$('mul').textContent=combo>0?'x'+m+' combo':'';
 $('hearts').textContent='♥'.repeat(Math.max(0,hearts))+'♡'.repeat(Math.max(0,3-hearts));
}
const links=`<div class="links"><a class="badge" href="https://30products30days.com" target="_blank" rel="noopener">Part of 30 Products 30 Days</a> <a class="badge coffee" href="https://buy.stripe.com/28E28jfGF1lH4gUdGYaAw0h" target="_blank" rel="noopener">☕ Buy me a coffee $5</a> <a class="badge" href="/privacy">Privacy</a></div>`;
function showTitle(){
 ov.innerHTML=`<div class="panel"><h1>KICKFLIP<br>CITY</h1><div class="sub">Endless downhill. Timber, concrete, gravity.</div>
 <button class="btn" id="go">SKATE!</button><button class="btn alt" id="tiltBtn" style="min-height:48px;font-size:16px"></button><button class="btn alt" id="gar" style="min-height:48px;font-size:16px">\ud83d\udee0 GARAGE &middot; \ud83e\ude99 ${fmt(bank)}</button>${missionHTML()}
 <div class="how"><b>Downhill run:</b> gravity does the work. Steer with <b>◀ ▶</b>, drag on the left, or tilt your phone. Turn into every bend or you will hit the wall<br><b>Right side</b> tap to jump. Tap again in the air for a trick<br><b>Steep drops</b> make you fast. <b>Chasms:</b> hit the ramp and jump (follow the chevrons) or you fall<br><b>Rails:</b> land on one to grind. <b>Pickups:</b> ⚡ boost, 🧲 magnet, 🛡 shield. You have 3 hearts</div>
 ${best?`<div class="best">BEST ${fmt(best)}</div>`:''}${links}</div>`;
 const tb=$('tiltBtn');const tl=()=>{tb.textContent='STEERING: '+(tiltOn?'TILT 📱':'TOUCH 👆')};tl();tb.onclick=async()=>{tiltOn=!tiltOn;localStorage.setItem('kfc-tilt',tiltOn?'1':'0');if(tiltOn&&!(await enableTilt()))tiltOn=false;tl()};
 ov.classList.add('show');$('go').onclick=start;$('gar').onclick=()=>showGarage(showTitle);$('hudwrap').style.display='none';$('ctl').style.display='none';
}
function showGarage(back){
 const row=(c,it)=>{const o=own.includes(it.id),on=eq[c]===it.id,sw=it.c==='rb'?'linear-gradient(90deg,#f44,#fd4,#4f6,#4cf,#c4f)':(it.c||'#444');
  return `<button class="it${on?' on':''}" data-c="${c}" data-i="${it.id}"><i style="background:${sw}"></i><span>${it.n}</span><em>${on?'EQUIPPED':o?'EQUIP':(bank>=it.p?'BUY ':'\ud83d\udd12 ')+fmt(it.p)+' \ud83e\ude99'}</em></button>`};
 ov.innerHTML=`<div class="panel"><h1 style="font-size:36px">GARAGE</h1><div class="sub">\ud83e\ude99 ${fmt(bank)} coins. Coins from every run are banked.</div>
 <div class="how"><b>BOARDS</b>${BOARDS.map(i=>row('b',i)).join('')}</div><div class="how" style="margin-top:12px"><b>TRAILS</b>${TRAILS.map(i=>row('t',i)).join('')}</div>
 <button class="btn" id="back">BACK</button></div>`;
 ov.classList.add('show');ov.scrollTop=0;
 ov.querySelectorAll('.it').forEach(b=>b.onclick=()=>{const c=b.dataset.c,id=b.dataset.i,it=(c==='b'?BOARDS:TRAILS).find(x=>x.id===id);
  if(!own.includes(id)){if(bank<it.p){snd.beep(150,.12,'square',.8,.06);return}bank-=it.p;own.push(id);snd.power();track('unlock',{id})}
  eq[c]=id;save();showGarage(back)});
 $('back').onclick=()=>back();
}
function showOver(){
 $('ctl').style.display='none';
 ov.innerHTML=`<div class="panel"><h1 style="font-size:40px;color:#ff6a6a">WIPED OUT</h1><div class="big">${fmt(score)}</div>${newBest?'<div class="sub" style="color:#7dff9a">NEW BEST!</div>':`<div class="sub">Best ${fmt(best)} &middot; <b style="color:#ffd23f">${fmt(best-Math.round(score))}</b> short</div>`}
 <div class="how">Distance <b>${fmt(dist)}m</b>${prevBestY>0&&bestY>prevBestY?' <b style="color:#7dff9a">NEW BEST DISTANCE</b>':prevBestY>sk.y?` &middot; <b>${fmt(prevBestY-sk.y)}m</b> short of your best`:''} &nbsp; Coins <b>${coins}</b> (banked, ${fmt(bank)} total)</div>
 <button class="btn" id="go">SKATE AGAIN</button>${missionHTML()}${unlockHTML()}<button class="btn alt" id="gar" style="min-height:48px;font-size:18px">\ud83d\udee0 GARAGE</button>${links}</div>`;
 ov.classList.add('show');$('go').onclick=start;$('gar').onclick=()=>showGarage(showOver);
}
function start(){
 snd.init();fixMissions();reset();tiltBase=null;if(tiltOn)enableTilt();state='play';snd.musicStart();ov.classList.remove('show');$('hudwrap').style.display='';$('ctl').style.display='';track('run_start');
}
function togglePause(){
 if(state==='play'){state='pause';snd.musicStop();ov.innerHTML=`<div class="panel"><h1 style="font-size:40px">PAUSED</h1><button class="btn" id="go">RESUME</button><button class="btn alt" id="quit">QUIT</button></div>`;ov.classList.add('show');
  $('go').onclick=togglePause;$('quit').onclick=()=>{bank+=coins;coins=0;save();state='title';reset();sk.y=0;showTitle()}}
 else if(state==='pause'){state='play';ov.classList.remove('show');snd.musicStart()}
}
// ---------- loop ----------
let last=performance.now();
function frame(now){
 const dt=Math.min(.033,(now-last)/1000);last=now;
 if(state==='play'||state==='dying'||state==='title')update(dt);else if(state==='over'){t+=dt;deadT+=dt;for(const p of parts){p.l-=dt}}
 render();requestAnimationFrame(frame);
}
if(/[?&]thanks=1/.test(location.search)){history.replaceState(null,'','/');track('coffee_thanks')}
fixMissions();reset();state='title';showTitle();requestAnimationFrame(frame);
window.__kc={kap:kapAt,steer:v=>{steerOv=v},dbg:d=>{dist=d},terr:()=>terr,get state(){return state},sk:()=>sk,objs:()=>objs,start,doJump,get score(){return score},get hearts(){return hearts},update};
