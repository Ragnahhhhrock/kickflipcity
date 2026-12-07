// ================= PLAYER STATE =================
const G=24,SPAWN={x:0,z:0,h:-Math.PI/2};
const P={x:0,y:0,z:0,vx:0,vz:0,vy:0,h:-Math.PI/2,s:0,face:-Math.PI/2,st:'ground',charge:0,charging:false,air:null,gr:null,man:null,bailT:0,groundT:9,gvy:0,shopLock:true,flagLock:0,inv:0,bailMax:1.3,crouch:0,lean:0,prevY:0};
let combo={list:[],base:0,grind:0,cnt:{},grinds:0},comp=null,spec=0,specT=0,shake=0,camA=P.h,camShake=0;
const newCombo=()=>({list:[],base:0,grind:0,cnt:{},grinds:0});
// ================= INPUT =================
const inp={jx:0,jy:0,ollieHeld:false,ollieDown:false,ollieUp:false,flipTap:false,grabHeld:false,grabDown:false,manHeld:false};
const keys={};let stickId=null,stickO=null;const sb=$('stickBase'),sk2=$('stickKnob');
$('stickZone').addEventListener('pointerdown',e=>{if(stickId!==null)return;stickId=e.pointerId;stickO=[e.clientX,e.clientY];sb.style.left=(e.clientX-60)+'px';sb.style.top=(e.clientY-60)+'px';sb.style.bottom='auto';sb.style.opacity=1;e.target.setPointerCapture(e.pointerId);e.preventDefault();});
$('stickZone').addEventListener('pointermove',e=>{if(e.pointerId!==stickId)return;let dx=e.clientX-stickO[0],dy=e.clientY-stickO[1];const m=Math.hypot(dx,dy),mx=50;if(m>mx){dx*=mx/m;dy*=mx/m;}inp.jx=dx/mx;inp.jy=dy/mx;sk2.style.transform=`translate(${dx}px,${dy}px)`;});
function stickEnd(e){if(e.pointerId!==stickId)return;stickId=null;inp.jx=inp.jy=0;sk2.style.transform='';sb.style.left='';sb.style.top='';sb.style.bottom='';sb.style.opacity='';}
['pointerup','pointercancel'].forEach(ev=>$('stickZone').addEventListener(ev,stickEnd));
function btn(id,down,up){const b=$(id);b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);b.classList.add('on');down();});const u=()=>{b.classList.remove('on');up&&up();};b.addEventListener('pointerup',u);b.addEventListener('pointercancel',u);b.addEventListener('contextmenu',e=>e.preventDefault());}
btn('bOllie',()=>{inp.ollieHeld=true;inp.ollieDown=true;},()=>{if(inp.ollieHeld)inp.ollieUp=true;inp.ollieHeld=false;});
btn('bFlip',()=>{inp.flipTap=true;});btn('bGrab',()=>{inp.grabHeld=true;inp.grabDown=true;},()=>{inp.grabHeld=false;});btn('bMan',()=>{inp.manHeld=true;},()=>{inp.manHeld=false;});
addEventListener('keydown',e=>{if(e.repeat)return;keys[e.code]=true;
 if(e.code==='Space'){inp.ollieHeld=true;inp.ollieDown=true;e.preventDefault();}
 if(e.code==='KeyJ'||e.code==='KeyZ')inp.flipTap=true;
 if(e.code==='KeyK'||e.code==='KeyX'){inp.grabHeld=true;inp.grabDown=true;}
 if(e.code==='KeyM'||e.code==='ShiftLeft')inp.manHeld=true;
 if(e.code==='Escape'&&state==='play')openMenu('shop');});
addEventListener('keyup',e=>{keys[e.code]=false;if(e.code==='Space'){if(inp.ollieHeld)inp.ollieUp=true;inp.ollieHeld=false;}if(e.code==='KeyK'||e.code==='KeyX')inp.grabHeld=false;if(e.code==='KeyM'||e.code==='ShiftLeft')inp.manHeld=false;});
document.addEventListener('touchmove',e=>{if(!e.target.closest('#ov'))e.preventDefault();},{passive:false});
function readStick(){if(stickId!==null)return[inp.jx,inp.jy];const x=(keys.ArrowRight||keys.KeyD?1:0)-(keys.ArrowLeft||keys.KeyA?1:0),y=(keys.ArrowDown||keys.KeyS?1:0)-(keys.ArrowUp||keys.KeyW?1:0);const m=Math.hypot(x,y);return m?[x/m,y/m]:[0,0];}
function stickName(jx,jy){if(Math.hypot(jx,jy)<.4)return'n';return Math.abs(jx)>Math.abs(jy)?(jx<0?'l':'r'):(jy<0?'u':'d');}
const FLIPS={n:['Kickflip',100,'kick'],l:['Heelflip',100,'heel'],r:['Pop Shove-It',80,'shove'],u:['Varial Flip',150,'varial'],d:['Hardflip',175,'hard']};
const GRABS={n:['Indy',120],l:['Melon',120],r:['Tailgrab',110],u:['Nosegrab',110],d:['Method',160]};
// ================= TRICKS / COMBO / SPECIAL =================
function addTrick(name,pts,grind){
 const n=combo.cnt[name]||0;combo.cnt[name]=n+1;let v=Math.max(10,Math.round(pts/(1+n*.6)/5)*5);if(specT>0)v*=2;
 combo.list.push({name,pts:v});sfx('trick',Math.min(2.2,1+combo.list.length*.12));track('trick_landed',{trick:name,grind:grind?1:0});combo.base+=v;if(grind)combo.grind+=v;
 if(specT<=0){spec=Math.min(100,spec+v/9);if(spec>=100){specT=10;toast('★ SPECIAL! Double points');sfx('win');}}
 showCombo();
}
function bankCombo(){
 const m=combo.list.length,tot=combo.base*m;
 if(tot>0){score+=tot;if(score>save.best)save.best=score;const c=Math.max(1,Math.floor(tot/80));addCash(c);sfx('cash');if(comp){comp.maxCombo=Math.max(comp.maxCombo||0,tot);}
  const add=comp?(comp.rule==='grind'?combo.grind*m:tot):0;if(comp){comp.score+=add;checkGoals();}
  if(mode==='down')dhBank(tot);banner(`+${fmt(tot)}  $${c}`,'#7dff9a');if(tot>=500){shake=.2;spark(P.x,P.y+1,P.z,18,6);}chk('combo',{n:m,total:tot,grinds:combo.grinds});}
 combo=newCombo();showCombo();updHud();
}
function bail(msg){
 if(P.st==='bail')return;P.gr=null;P.man=null;P.st='bail';P.bailT=P.bailMax=item('helmet',save.eq.helmet).rec*.6+.3;P.s=0;P.vy=3;P.air=null;P.charging=false;
 combo=newCombo();showCombo();banner(msg,'#ff4a4a');sfx('bail');shake=.4;spark(P.x,P.y+.6,P.z,14,5);
}
let bnT=0;function banner(t,col){const b=$('banner');b.textContent=t;b.style.color=col;b.style.opacity=1;bnT=1.4;}
function showCombo(){const c=$('comboTxt');if(!combo.list.length){c.style.display='none';return;}c.style.display='block';c.innerHTML=`<div>${(combo.list.length>3?'… + ':'')+combo.list.slice(-3).map(t=>t.name).join(' + ')}</div><div class="cn">${fmt(combo.base)} × ${combo.list.length}</div>`;}
// ================= GOALS / RUNS =================
let goals=[];
function mkGoals(r){return[{t:`Score ${fmt(r.med[0])}`,r:100,f:()=>comp.score>=r.med[0],d:false},{t:'Collect C-I-T-Y',r:150,f:()=>letters.every(l=>l.got)||comp.cityDone,d:false},{t:'3 grinds in one combo',r:100,f:()=>combo.grinds>=3||comp.g3,d:false}];}
function checkGoals(){if(!comp)return;if(combo.grinds>=3)comp.g3=true;for(const g of goals)if(!g.d&&g.f()){g.d=true;track('goal_complete',{goal:g.t.replace(/[0-9,]+/,'N')});addCash(g.r);toast(`GOAL: ${g.t} <span class="gr">+$${g.r}</span>`);sfx('win');}renderGoals();}
function renderGoals(){const e=$('goals');if(!comp){e.innerHTML='';return;}e.innerHTML=goals.map(g=>`<div class="${g.d?'gd':''}">${g.d?'✓ ':'○ '}${g.t}</div>`).join('');}
function startRun(id){const r=RUNS.find(q=>q.id===id);comp={id,r,rule:r.rule,t:r.time,score:0,g3:false,cityDone:false};P.inv=2;track('run_start',{run:id});track('competition_entered',{run:id});goals=mkGoals(r);for(const l of letters)l.m.visible=true,l.got=false;hideOv();toast(`${r.name}: GO!`);sfx('win');renderGoals();}
function endRun(){
 if(P.st==='grind'){const d=P.gr;endGrind();P.st='ground';P.h=Math.atan2(d.uz*d.dir,d.ux*d.dir);P.s=d.s;}if(P.st==='ground'||P.st==='manual'||combo.list.length)bankCombo();const c=comp;comp=null;const r=c.r;let medal=0;r.med.forEach((v,n)=>{if(c.score>=v)medal=n+1;});
 track('run_end',{run:r.id,score:c.score,best_combo:c.maxCombo||0,medal:medal});const prev=save.medals[r.id]||0,full=[0,150,300,600][medal],pay=medal>prev?full:Math.floor(full/4);
 if(medal>prev)save.medals[r.id]=medal;if(pay)addCash(pay);persist();sfx(medal?'win':'bail');renderGoals();
 showOv(`<div class="panel"><h2>${r.name}: TIME!</h2><div class="cashbig">${fmt(c.score)} pts</div><div style="text-align:center;font-size:60px;margin:10px">${['😵','🥉','🥈','🥇'][medal]}</div><div class="cashbig">${medal?'+$'+pay:'No medal. Try again!'}</div><button class="btn" data-a="resume">KEEP SKATING</button></div>`);
 chk('comp',{medal,golds:RUNS.filter(q=>save.medals[q.id]===3).length});
}
function runPrompt(r){const m=save.medals[r.id]||0;showOv(`<div class="panel"><h2>🏁 ${r.name}</h2><div class="how">${r.desc}<br>Goals: score ${fmt(r.med[0])}, collect C-I-T-Y, 3 grinds in one combo.<br><br>🥉 ${fmt(r.med[0])} → $150<br>🥈 ${fmt(r.med[1])} → $300<br>🥇 ${fmt(r.med[2])} → $600<br><br>Best: ${['none yet','🥉 Bronze','🥈 Silver','🥇 Gold'][m]}<br><small>Repeat medals pay a quarter.</small></div><button class="btn" data-a="startComp" data-f="${r.id}">ENTER</button><button class="btn alt" data-a="resume">NOT NOW</button></div>`);}
// ================= PHYSICS =================
const sgn=Math.sign;
const inRamp=(x,z)=>shapes.some(s=>s.t!=='b'&&x>=s.x0&&x<=s.x1&&z>=s.z0&&z<=s.z1);
function wallBlocked(x,z,y,air){const h=getH(x,z);if(h<=y+(air?.05:.6))return false;if(!air&&inRamp(P.x,P.z)&&inRamp(x,z))return false;return true;}
function moveXZ(dt,air){
 const r=.35;let nx=P.x+P.vx*dt,nz=P.z+P.vz*dt,hit=0;
 const dhm=mode==='down';if(wallBlocked(nx+sgn(P.vx)*r,P.z,P.y,air)||(!dhm&&Math.abs(nx)>59)){hit=Math.max(hit,Math.abs(P.vx));P.vx*=-.3;nx=P.x;}
 if(wallBlocked(nx,nz+sgn(P.vz)*r,P.y,air)||(!dhm&&Math.abs(nz)>59)){hit=Math.max(hit,Math.abs(P.vz));P.vz*=-.3;nz=P.z;}
 if(dhm)nx=clamp(nx,DH.cx-DH.hw+.5,DH.cx+DH.hw-.5);P.x=nx;P.z=nz;return hit;
}
function takeoff(vy,ollie){P.st='air';P.vy=vy;P.face=P.h;P.vx=Math.cos(P.h)*P.s;P.vz=Math.sin(P.h)*P.s;P.air={tricks:[],spin:0,auto:0,flip:null,grab:null,grabMax:0,vert:false,y0:P.y,maxy:P.y,ollie,sp:0};}
function finishGrab(){const g=P.air.grab;if(!g)return;P.air.grabMax=Math.max(P.air.grabMax,g.t);if(g.t>.15){addTrick(g.name,g.base+Math.floor(g.t*250));P.air.tricks.push(g.name);}P.air.grab=null;}
function awardAir(){const a=P.air,s180=Math.round(Math.abs(a.spin)/Math.PI);
 if(s180>=1)addTrick((a.spin>0?'FS ':'BS ')+(s180*180),[0,100,250,450,700,1000][Math.min(s180,5)]);
 const h=a.maxy-Math.min(a.y0,P.y);if(h>=3)addTrick('Big Air',150);if(a.vert)addTrick('Pipe Air',120);
 if(!a.tricks.length&&!s180&&!a.vert&&h>.5)addTrick(a.ollie?'Ollie':'Air',a.ollie?40:30);return{s180,h};}
function land(){
 const a=P.air;if(a.flip){bail('BAIL!');return;}if(a.grab)finishGrab();
 const vang=Math.atan2(P.vz,P.vx),sp=Math.hypot(P.vx,P.vz);
 if(sp>1){const d=Math.abs(angDiff(P.face,vang));if(d>.9&&d<Math.PI-.9){bail('BAIL!');return;}}
 const{s180,h}=awardAir();chk('land',{tricks:a.tricks,ollie:a.ollie&&h>.4,grabMax:a.grabMax,height:h,spin:s180,vert:a.vert});
 const back=Math.abs(angDiff(P.face,vang))>1.57;P.st='ground';P.h=sp>.5?vang:P.face;P.s=sp;P.groundT=0;P.air=null;P.crouch=.7;sfx('land');spark(P.x,P.y+.1,P.z,6,2);
 if(back&&s180%2===0){}
}
function tryGrind(){
 for(const g of rails){
  const dx=g.bx-g.ax,dz=g.bz-g.az,L=Math.hypot(dx,dz),ux=dx/L,uz=dz/L,rx=P.x-g.ax,rz=P.z-g.az,t=rx*ux+rz*uz,d=Math.abs(rx*uz-rz*ux);
  if(t<-.2||t>L+.2||d>(mode==='down'?.95:.55))continue;const gh=rh(g,clamp(t,0,L),L);if(P.y>gh+.4||P.y<gh-.7||P.vy>2)continue;
  const a=P.air;if(a.flip){bail('BAIL!');return true;}if(a.grab)finishGrab();awardAir();
  const va=P.vx*ux+P.vz*uz,gd=Math.abs(va)>.5?sgn(va):1,fd=Math.abs(angDiff(P.face,Math.atan2(uz,ux))),slide=(fd>.75&&fd<Math.PI-.75);
  P.gr={g,t:clamp(t,0,L),dir:gd,s:Math.max(Math.abs(va),mode==='down'?dhMax()*.9:5),time:0,bal:(Math.random()-.5)*.3,balV:0,name:g.k==='rail'?(slide?'Boardslide':'50-50 Grind'):(slide?'Noseslide':'5-0 Grind'),ux,uz,L};
  P.st='grind';P.air=null;P.vy=0;P.x=g.ax+ux*P.gr.t;P.z=g.az+uz*P.gr.t;P.y=gh;sfx('grind');return true;
 }return false;
}
function endGrind(){const gr=P.gr;addTrick(gr.name,100+Math.floor(gr.time*220),true);combo.grinds++;chk('grind',{time:gr.time});checkGoals();P.gr=null;}
function endManual(ok){const m=P.man;if(m&&m.time>.4){addTrick('Manual',80+Math.floor(m.time*160));}P.man=null;if(P.st==='manual')P.st='ground';}
function update(dt){
 if(mode==='down'&&dh&&dh.cdn>0){time+=dt;dhCount(dt);inp.ollieDown=inp.ollieUp=inp.flipTap=inp.grabDown=false;return;}
 time+=dt;if(P.inv>0)P.inv-=dt;const b=item('board',save.eq.board),maxS=9+(b.spd-5)*.7;const[jx,jy]=readStick();P.prevY=P.y;
 if(P.flagLock>0)P.flagLock-=dt;
 if(P.st==='ground'||P.st==='manual'){
  const man=P.st==='manual';
  const tr=(P.s<3?2.8:2.1-Math.min(1,P.s/18)*.6)*(man?.65:1);P.h+=jx*tr*dt*(P.s>.3?1:.6)*(mode==='down'&&dh&&dh.ice?.8:1);if(mode==='down'){if(Math.abs(jx)<.15)P.h-=angDiff(P.h,Math.PI/2)*(dh&&dh.ice?.45:1.8)*dt;P.h=Math.PI/2+clamp(angDiff(P.h,Math.PI/2),-1.15,1.15);}
  const tgt=mode==='down'?dhMax()*(jy<-.3?1.12:jy>.4?.55:1):maxS*(jy<-.3?1.28:jy>.4?.35:.85);
  if(P.s<tgt)P.s+=(jy<-.3?10:5.5)*dt;else P.s-= (jy>.4?(mode==='down'&&dh&&dh.ice?6:14):3)*dt;if(P.s<0)P.s=0;
  const k0=onQP(P.x,P.z);if(k0){const dh=(getH(P.x+Math.cos(P.h)*.1,P.z+Math.sin(P.h)*.1)-getH(P.x,P.z))/.1;P.s-=clamp(dh,-1.6,1.6)*G*.3*dt;if(P.s<0){P.h+=Math.PI;P.s=-P.s;}}
  if(inp.manHeld&&!man&&P.s>2.5&&P.y-getH(P.x,P.z)<.1){P.st='manual';P.man={time:0,bal:(Math.random()-.5)*.2,balV:0};}
  if(man&&(!inp.manHeld||P.s<1.2)){endManual();}
  if(inp.ollieDown)P.charging=true;if(P.charging&&inp.ollieHeld)P.charge=Math.min(1,P.charge+dt*2.6);
  P.vx=Math.cos(P.h)*P.s;P.vz=Math.sin(P.h)*P.s;
  if(P.charging&&inp.ollieUp){const ov=7.4+P.charge*2.2+(b.pop-5)*.3;P.charging=false;P.charge=0;if(P.st==='manual')endManual();takeoff(Math.max(0,P.gvy)+ov,true);sfx('pop');}
  else if(k0&&P.st==='ground'){const t=k0.t;const al=P.vx*(k0.s.dir===0?1:k0.s.dir===2?-1:0)+P.vz*(k0.s.dir===1?1:k0.s.dir===3?-1:0);
   if(t>.74&&al>3){takeoff(al*.85+3.5,false);P.air.vert=true;P.air.auto=Math.PI/((2*P.vy)/G)*(Math.random()<.5?1:-1);P.vx-=Math.cos(P.h)*P.s*.5;P.vz-=Math.sin(P.h)*P.s*.5;sfx('pop');}}
  if(P.st==='ground'||P.st==='manual'){
   const oy=P.y,hit=moveXZ(dt,false);
   if(hit>9){bail('SLAM!');}
   else{
    if(hit>0){P.s=Math.hypot(P.vx,P.vz);if(P.s>.1)P.h=Math.atan2(P.vz,P.vx);sfx('thud');shake=.15;if(P.st==='manual')endManual();}
    const h=getH(P.x,P.z);
    if(h<P.y-.12&&!onQP(P.x,P.z)){if(P.st==='manual')endManual();takeoff(Math.max(0,P.gvy),false);}else{P.y=h;P.gvy=(P.y-oy)/dt;}
    if(P.st==='manual'){const m=P.man;m.time+=dt;const dr=(1.5-b.bal*.1)*(specT>0?.5:1)*(.6+m.time*.15);m.balV+=((Math.random()-.5)*dr*7+m.bal*dr*1.4+jy*3.2)*dt;m.balV*=1-1.3*dt;m.bal+=m.balV*dt;if(Math.abs(m.bal)>1){bail('BAIL!');}}
    if(P.st==='ground'){P.groundT+=dt;if(combo.list.length&&P.groundT>1.0)bankCombo();
     if(Math.hypot(P.x-SHOP.x,P.z-SHOP.z)<2){if(!P.shopLock){P.shopLock=true;P.s=0;openMenu('shop');}}else if(Math.hypot(P.x-SHOP.x,P.z-SHOP.z)>3.5)P.shopLock=false;}
   }
  }
 }else if(P.st==='air'){
  const a=P.air;
  if(Math.abs(jx)>.35){const r=sgn(jx)*8*dt;P.face+=r;a.spin+=r;}P.face+=a.auto*dt;a.spin+=a.auto*dt;
  if(inp.flipTap&&!a.flip&&!a.grab){const f=FLIPS[stickName(jx,jy)];a.flip={name:f[0],pts:f[1],kind:f[2],t:0,dur:f[2]==='hard'||f[2]==='varial'?.45:.38};}
  if(a.flip){a.flip.t+=dt;if(a.flip.t>=a.flip.dur){addTrick(a.flip.name,a.flip.pts);a.tricks.push(a.flip.name);a.flip=null;}}
  if(inp.grabDown&&!a.grab&&!a.flip){const g=GRABS[stickName(jx,jy)];a.grab={name:g[0],base:g[1],t:0};}
  if(a.grab){a.grab.t+=dt;if(!inp.grabHeld||(P.vy<0&&P.y-getH(P.x,P.z)<.5))finishGrab();}
  const hit=moveXZ(dt,true);if(hit>0){sfx('thud');}
  P.vy-=G*dt;P.y+=P.vy*dt;a.maxy=Math.max(a.maxy,P.y);
  if(!(P.vy<0&&tryGrind())){const h=getH(P.x,P.z);if(P.y<=h){P.y=h;land();}}
 }else if(P.st==='grind'){
  const gr=P.gr,g=gr.g;gr.time+=dt;gr.s=mode==='down'?Math.max(gr.s,dhMax()*.85):Math.max(4,gr.s-.4*dt);gr.t+=gr.dir*gr.s*dt;
  const drift=(1.7-b.bal*.11)*(specT>0?.5:1)*(.6+gr.time*.2);
  gr.balV+=((Math.random()-.5)*drift*7+gr.bal*drift*1.5+jx*4.2)*dt;gr.balV*=1-1.2*dt;gr.bal+=gr.balV*dt;
  if(Math.abs(gr.bal)>1){bail('BAIL!');}else{
   P.x=g.ax+gr.ux*gr.t;P.z=g.az+gr.uz*gr.t;P.y=rh(g,clamp(gr.t,0,gr.L),gr.L);P.face=Math.atan2(gr.uz*gr.dir,gr.ux*gr.dir);
   if(Math.random()<.7)spark(P.x,P.y+.05,P.z,1,2.5);
   const out=gr.t<-.2||gr.t>gr.L+.2;
   if(out||inp.ollieDown){endGrind();P.st='ground';P.h=Math.atan2(gr.uz*gr.dir,gr.ux*gr.dir);P.s=gr.s;const f=P.face;takeoff(inp.ollieDown?7.5+(b.pop-5)*.3:2,inp.ollieDown);P.face=f;if(inp.ollieDown)sfx('pop');}
  }
 }else if(P.st==='bail'){
  P.bailT-=dt;if(inp.ollieDown&&P.bailMax-P.bailT>.5)P.bailT=0;P.vy-=G*dt;P.y=Math.max(getH(P.x,P.z),P.y+P.vy*dt);if(P.y<=getH(P.x,P.z))P.vy=0;
  if(P.bailT<=0){P.inv=1.3;P.st='ground';P.s=0;P.groundT=9;P.gvy=0;P.y=getH(P.x,P.z);}
 }
 if(P.st!=='ground'){P.charging=false;P.charge=0;}
 trafficUpdate(dt);trafficCheck();
 // specials
 if(specT>0){specT-=dt;spec=Math.max(0,specT*10);if(specT<=0){spec=0;}}
 // pickups
 for(const c of coins){if(!c.on){c.t-=dt;if(c.t<=0){c.on=true;c.m.visible=true;}continue;}if(Math.hypot(c.x-P.x,c.z-P.z)<1.1&&Math.abs(P.y+.8-c.m.position.y)<1.8&&P.st!=='bail'){c.on=false;c.t=60;c.m.visible=false;save.coins++;addCash(10);sfx('cash');banner('+$10','#ffd23f');chk('coin',{total:save.coins});}}
 for(const l of letters){if(l.got)continue;if(Math.hypot(l.x-P.x,l.z-P.z)<1.4&&Math.abs(P.y+.8-l.y)<1.8&&P.st!=='bail'){l.got=true;l.m.visible=false;sfx('cash');toast(`Letter ${l.ch}!`);if(letters.every(q=>q.got)){addCash(250);toast('★ C-I-T-Y complete! <span class="gr">+$250</span>');if(comp)comp.cityDone=true;checkGoals();setTimeout(()=>{for(const q of letters){q.got=false;q.m.visible=true;}},3000);}}}
 // run flags
 if(!comp&&P.flagLock<=0&&P.st==='ground')for(const r of RUNS)if(Math.hypot(r.x-P.x,r.z-P.z)<1.8){P.flagLock=4;P.s=0;runPrompt(r);break;}
 if(comp){comp.t-=dt;if(comp.t<=0)endRun();}
 if(mode==='down')dhUpdate(dt);
 for(let i=0;i<SP;i++){if(spLife[i]>0){spLife[i]-=dt;spVel[i][1]-=14*dt;spPos[i*3]+=spVel[i][0]*dt;spPos[i*3+1]+=spVel[i][1]*dt;spPos[i*3+2]+=spVel[i][2]*dt;if(spLife[i]<=0)spPos[i*3+1]=-99;}}
 spGeo.attributes.position.needsUpdate=true;
 if(shake>0)shake-=dt;if(bnT>0){bnT-=dt;if(bnT<.4)$('banner').style.opacity=Math.max(0,bnT/.4);}
 inp.ollieDown=inp.ollieUp=inp.flipTap=inp.grabDown=false;
}
// ================= ANIMATE / CAMERA =================
function animate(dt){
 const p=P,a=p.air;
 sk.root.position.set(p.x,p.y,p.z);
 let yaw=(p.st==='ground'||p.st==='manual'||p.st==='bail')?p.h:p.face;
 sk.yaw.rotation.set(0,-yaw,0);sk.root.rotation.set(0,0,0);
 let crouch=0,lean=0,boardRoll=0,boardYaw=0,boardLift=0,armL=0,armR=0,tilt=0;
 if(p.st==='ground'){crouch=p.charge*.9+p.crouch;p.crouch=Math.max(0,p.crouch-dt*3);}
 else if(p.st==='manual'){crouch=.3;tilt=.5+p.man.bal*.3;lean=p.man.bal*.3;}
 else if(p.st==='air'){crouch=.4;armL=-.4;armR=.4;
  if(a.flip){const t=a.flip.t/a.flip.dur,k=a.flip.kind;boardLift=Math.sin(t*Math.PI)*.25;if(k==='kick'||k==='varial')boardRoll=t*Math.PI*2;if(k==='heel'||k==='hard')boardRoll=-t*Math.PI*2;if(k==='shove'||k==='varial'||k==='hard')boardYaw=t*Math.PI*(k==='hard'?-1:1);}
  if(a.grab){crouch=1;armL=1.9;boardLift=.2;}}
 else if(p.st==='grind'){crouch=.35;lean=p.gr.bal*.5;armL=-.6;armR=.6;}
 else if(p.st==='bail'){const k=clamp(1-p.bailT/(p.bailMax||1.3),0,1);sk.root.rotation.z=Math.min(1.5,k*5);sk.root.position.y+=.25;sk.yaw.rotation.y+=k*8;}
 sk.root.visible=!(P.inv>0&&Math.floor(time*14)%2===0&&p.st!=='bail'&&state==='play');
 sk.legL.scale.y=sk.legR.scale.y=1-crouch*.28;sk.legL.position.y=sk.legR.position.y=.5-crouch*.11;
 sk.torso.position.y=.82-crouch*.22;sk.torso.rotation.z=lean+(p.st==='ground'?-Math.min(.25,p.s*.02):0);sk.torso.rotation.x=0;
 sk.body.rotation.z=-tilt*.4;
 sk.boardG.rotation.set(boardRoll,boardYaw,tilt*.5);sk.boardG.position.y=boardLift;
 sk.armLg.rotation.z=-armL*.7+.15;sk.armRg.rotation.z=-armR*.5-.15;
 sk.shadow.position.set(p.x,getH(p.x,p.z)+.04,p.z);const sc=Math.max(.3,1-(p.y-getH(p.x,p.z))*.12);sk.shadow.scale.setScalar(sc);
 // camera
 const sp=Math.hypot(p.vx,p.vz);
 if(p.st!=='bail'||true){const target=sp>1.5?(p.st==='air'||p.st==='grind'?Math.atan2(p.vz,p.vx):p.h):camA;camA+=angDiff(target,camA)*(1-Math.exp(-3.2*dt));}
 const dist=7.2+Math.min(sp,14)*.1,hgt=3.6;
 let cx=p.x-Math.cos(camA)*dist,cz=p.z-Math.sin(camA)*dist,cy=Math.max(p.y,getH(p.x,p.z))+hgt;
 const ch=getH(cx,cz);if(ch+.8>cy-hgt*.5)cy=ch+hgt*.7+.8;
 cam.position.x+=(cx-cam.position.x)*(1-Math.exp(-9*dt));cam.position.y+=(cy-cam.position.y)*(1-Math.exp(-6*dt));cam.position.z+=(cz-cam.position.z)*(1-Math.exp(-9*dt));
 if(shake>0){cam.position.x+=(Math.random()-.5)*.25;cam.position.y+=(Math.random()-.5)*.25;}
 {const f=(cam.baseFov||62)+Math.min(1,sp/14)*10+(specT>0?4:0);if(Math.abs(cam.fov-f)>.05){cam.fov+=(f-cam.fov)*(1-Math.exp(-4*dt));cam.updateProjectionMatrix();}}
 cam.lookAt(p.x+Math.cos(camA)*3,p.y+1.2,p.z+Math.sin(camA)*3);
 for(const c of coins)if(c.on){c.m.rotation.y=time*3;c.m.position.y=getH(c.x,c.z)+.9+Math.sin(time*3+c.x)*.12;}
 for(const l of letters)if(!l.got)l.m.position.y=l.y+Math.sin(time*2.5)*.18;
 for(const r of RUNS){r.fl.rotation.y=Math.sin(time*3)*.3;}
 doorGlow.material.color.setHSL(.92,1,.5+Math.sin(time*5)*.12);
 // HUD bits
 const bar=$('spFill');bar.style.width=Math.min(100,spec)+'%';$('spBar').className=specT>0?'on':'';
 const bm=p.st==='grind'?p.gr.bal:p.st==='manual'?p.man.bal:null,bb=$('balBox');if(bm===null){bb.style.display='none';}else{bb.style.display='block';$('balKnob').style.left=(50+clamp(bm,-1,1)*46)+'%';$('balName').textContent=p.st==='grind'?p.gr.name:'Manual';}
 const tm_=$('timer');if(mode==='down'&&dh){tm_.style.display='block';const t=Math.max(0,dh.t);tm_.innerHTML=`<div class="tn" style="color:${t<10?'#ff4a4a':'#fff'}">${Math.floor(t/60)}:${String(Math.floor(t%60)).padStart(2,'0')}</div><div class="ts">STAGE ${dh.st} · ${Math.max(0,Math.ceil(dh.L-P.z))}m · ${Math.round(P.s*3.6)}km/h</div>`;if(t<10&&!dh.done&&Math.ceil(t)!==dh.lt){dh.lt=Math.ceil(t);sfx('tick',t<4?1.4:1);}}else if(comp){tm_.style.display='block';const t=Math.max(0,comp.t);const nm=comp.r.med.find(v=>comp.score<v);if(t<10&&Math.ceil(t)!==comp.lastTick){comp.lastTick=Math.ceil(t);sfx('tick',t<4?1.4:1);}tm_.innerHTML=`<div class="tn" style="color:${t<10?'#ff4a4a':'#fff'}">${Math.floor(t/60)}:${String(Math.floor(t%60)).padStart(2,'0')}</div><div class="ts">${fmt(comp.score)} pts${nm?` · next 🏅 ${fmt(nm)}`:' · 🥇 GOLD!'}</div>`;}else tm_.style.display='none';
 $('score').textContent=state==='title'?'':'SCORE '+fmt(score);
}
function resetSkater(x,z,h){P.x=x;P.z=z;P.h=P.face=camA=h;P.y=getH(x,z);P.s=0;P.vx=P.vz=P.vy=0;P.st='ground';cam.position.set(x-Math.cos(h)*7,4,z-Math.sin(h)*7);}
