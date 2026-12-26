// Game flow: title, city, events, shops, game over.
let state='title',run=null,T=0,droneMode=false,t0=0,paused=false,acc=0;
const ov=$('ov'),hudScore=$('sc'),hudClock=$('clk'),hudSub=$('sub2'),links=`<div class="links"><a class="badge" href="https://30products30days.com" target="_blank" rel="noopener">Part of 30 Products 30 Days</a> <a class="badge coffee" href="https://buy.stripe.com/28E28jfGF1lH4gUdGYaAw0h" target="_blank" rel="noopener">☕ Buy me a coffee $5</a> <a class="badge" href="/privacy">Privacy</a></div>`;
const showOv=h=>{ov.innerHTML=h;ov.classList.add('show');$('ctl').style.pointerEvents='none'};
const hideOv=()=>{ov.classList.remove('show');$('ctl').style.pointerEvents=''};
const CITY={ground:cityGround,score:n=>{run.score+=n;run.tricks+=n},blocked:(x,y,z)=>solidAt(x,y,z),onBail(){},onLand:null};
function evMode(def){return{ground:def.ground,blocked:def.blocked,score:n=>{E.score+=n},onLand(i){if(def===EV.ramp&&i.clean){EV.ramp.landFix()}if(def===EV.ramp&&!i.clean){E.vy=-E.out*7}}}}
function newRun(){run={score:0,tricks:0,passes:3,helmet:save.gear.helmet,earned:0,medals:0,t:0};T=75;droneMode=false;drones=[];mkRamps();coins=[];spawnCoins(70);spawnPeds();PADS.forEach(p=>p.away=false);
 MODE=CITY;resetSkater(25.5,25.5,-Math.PI/2);state='city';hideOv();track('run_start')}
function title(){state='title';MODE=CITY;if(!run){mkRamps();coins=[];spawnCoins(40);spawnPeds();resetSkater(25.5,25.5,-Math.PI/2)}
 showOv(`<div class="panel"><h1>KICKFLIP<br>CITY</h1><div class="sub">Open-city skating. Four parks. One clock.</div>
 <button class="btn" id="go">SKATE</button><button class="btn alt tiltT" id="tiltT" style="font-size:15px;padding:10px 18px"></button><div id="tnote" style="min-height:16px;color:#ffd23f;font-size:12px"></div>
 <div class="how"><b>Steer:</b> <b>tilt your phone</b> in the direction you want to go (allow motion access when asked). The more you tilt, the faster. Hold it level to coast. Or drag the left side of the screen like a thumb stick.<br><b>KICK:</b> tap the blue button to push off and speed up. Tap again to keep your speed.<br><b>JUMP:</b> the pink button. In the air tilt (or hold the stick) <b>left or right</b> to spin. Land straight: 180° to 720°+ pay big.<br><b>Parks:</b> roll onto a <b>glowing pad</b> to spend a pass and compete for a medal. Medals pay cash and passes.<br><b>Shops:</b> orange and purple pads. Buy gear and passes.<br><b>The clock:</b> finish an event for more time. When it hits zero, patrol drones hunt you. Duck into a park to escape.</div>
 <div class="best">BEST ${fmt(save.best)} · CASH $${fmt(save.cash)}</div>${links}</div>`);
 $('go').onclick=()=>{audioInit();newRun()};$('tiltT').onclick=toggleTilt;tiltUI()}
function enterPad(p){
 if(p.id==='shop'){state='shop';showShop(p);return}
 if(run.passes<1){pop('NEED A PASS','#ff6a7a');SFX.miss();p.away=true;return}
 run.passes--;const def=EV[p.id];state='intro';E={def,id:p.id,pad:p,t:0,score:0,finish:0};
 showOv(`<div class="panel"><h1 style="font-size:40px;color:${PINK}">${def.title.toUpperCase()}</h1><div class="how">${def.tip}</div>
 <div class="how" style="margin-top:10px"><b>Medals:</b> 🥉 ${fmt(def.medals[0])} · 🥈 ${fmt(def.medals[1])} · 🥇 ${fmt(def.medals[2])}<br>Bronze +1 pass · Silver +2 · Gold +3, plus cash. Time limit ${def.limit}s.</div>
 <button class="btn" id="go">GO!</button><button class="btn alt" id="bk">Not now (refund pass)</button></div>`);
 $('go').onclick=()=>{hideOv();MODE=evMode(def);MODE.noHop=def===EV.ramp;def.init();state='event';track('event_start',{e:p.id});pop('GO!',GREEN,1)};
 $('bk').onclick=()=>{run.passes++;E=null;p.away=true;hideOv();state='city'}}
function finishEvent(){
 const d=E.def;let sc=E.score;if(E.finish)sc+=d.bonus();E.final=sc;let m=-1;for(let i=0;i<3;i++)if(sc>=d.medals[i])m=i;
 const cash=m>=0?[100,250,500][m]:Math.round(sc/40),ps=m>=0?m+1:0;save.cash+=cash;run.passes+=ps;run.score+=sc;if(m>=0)save.medals++;run.earned+=cash;persist();if(m>=0)SFX.medal(m);else SFX.miss();
 track('event_end',{e:E.id,score:sc,medal:m});state='result';
 const name=['BRONZE','SILVER','GOLD'][m]||'NO MEDAL',ico=['🥉','🥈','🥇'][m]||'💨';
 showOv(`<div class="panel"><h1 style="font-size:40px;color:${PINK}">${d.title.toUpperCase()}</h1><div style="font-size:84px;text-align:center">${ico}</div><div class="big">${name}</div>
 <div class="how" style="text-align:center">Event score <b>${fmt(sc)}</b>${E.finish&&d.bonus()?` (finish bonus ${fmt(d.bonus())})`:''}<br>Cash <b>+$${cash}</b> · Passes <b>+${ps}</b></div>
 <button class="btn" id="go">BACK TO THE CITY</button></div>`);
 $('go').onclick=()=>{hideOv();MODE=CITY;resetSkater(E.pad.x,E.pad.y+2.4,-Math.PI/2);E.pad.away=true;E.pad.cool=1;T=Math.min(90,Math.max(T,0)+40);droneMode=false;drones=[];run.medals+=m>=0?1:0;E=null;state='city';pop(`+40s`,GREEN)}}
const GEAR=[['board','Board','Higher top speed'],['wheels','Wheels','Tighter turns'],['trucks','Trucks','Jump higher, spin faster'],['helmet','Helmet','Survive drone hits (per run)']];
const price=l=>[300,700,1400][l];
function showShop(p){
 const rows=GEAR.map(([k,n,d])=>{const l=save.gear[k],mx=l>=3;return`<button class="it ${mx?'':'on'}" data-k="${k}" ${mx?'disabled':''}><span>${n}<small style="display:block;font-weight:400;font-style:normal;font-size:12px;color:#cfc6ff">${d}</small></span><span style="margin-left:auto;text-align:right">${'●'.repeat(l)}${'○'.repeat(3-l)}<br>${mx?'MAX':'$'+price(l)}</span></button>`}).join('');
 showOv(`<div class="panel"><h1 style="font-size:36px;color:${rgb(p.col,1)}">${p.name.toUpperCase()}</h1><div class="big" style="font-size:36px">$${fmt(save.cash)}</div>${rows}
 <button class="it on" data-k="pass"><span>Skate pass<small style="display:block;font-weight:400;font-style:normal;font-size:12px;color:#cfc6ff">You have ${run.passes}</small></span><span style="margin-left:auto">$150</span></button>
 <button class="btn" id="go">LEAVE SHOP</button></div>`);
 ov.querySelectorAll('.it').forEach(b=>b.onclick=()=>{const k=b.dataset.k,cost=k==='pass'?150:price(save.gear[k]);if(save.cash<cost){SFX.miss();return}save.cash-=cost;if(k==='pass')run.passes++;else{save.gear[k]++;if(k==='helmet')run.helmet++}SFX.buy();persist();showShop(p)});
 $('go').onclick=()=>{hideOv();p.away=true;p.cool=1;resetSkater(p.x,p.y+2.4,-Math.PI/2);state='city'}}
function gameOver(){state='over';if(run.score>save.best){save.best=run.score;var nb=1}save.runs++;persist();track('run_end',{score:run.score});SFX.bail();
 showOv(`<div class="panel"><h1 style="font-size:44px">CAUGHT!</h1><div class="sub">The patrol drones got you.</div><div class="big">${fmt(run.score)}</div><div class="best">${nb?'NEW BEST!':'BEST '+fmt(save.best)}</div>
 <div class="how" style="margin-top:12px">Medals this run <b>${run.medals}</b> · Cash banked <b>$${fmt(run.earned)}</b> · Total cash <b>$${fmt(save.cash)}</b><br>Spend cash in the shops for faster boards, tighter wheels, higher jumps and helmets.</div>
 <button class="btn" id="go">SKATE AGAIN</button>${links}</div>`);$('go').onclick=newRun}
// city update
function updCity(dt){
 if(state!=='city')return;
 moveFree(dt,{idle:.35,accel:3});vertical(dt);camFollow(dt,.35);updPeds(dt);
 T-=dt;run.t+=dt;if(!droneMode&&T<=0){droneMode=true;T=0;SFX.warn();pop('DRONES! Find a park!','#ff6a7a',1);for(let i=0;i<3;i++)spawnDrone()}
 if(T>0&&T<10&&((T+dt)|0)!==(T|0))SFX.tick();
 for(const c of coins){c.t+=dt;if(Math.hypot(c.x-S.x,c.y-S.y)<.75&&S.z<1.4){c.got=1;run.score+=10;save.cash+=25;run.earned+=25;SFX.coin()}}
 if(coins.some(c=>c.got)){coins=coins.filter(c=>!c.got);if(coins.length<45)spawnCoins(20);persist()}
 for(const p of peds)if(!p.fall&&S.bail<=0&&S.z<1&&Math.hypot(p.x-S.x,p.y-S.y)<.6&&S.inv<=0){p.fall=2;p.a+=Math.PI;bail(1.1);pop('WATCH OUT!','#ff6a7a')}
 for(const p of PADS){const d=Math.hypot(p.x-S.x,p.y-S.y);if(p.away&&d>2.4)p.away=false;if(!p.away&&d<1.15&&!S.air&&S.bail<=0){enterPad(p);break}}
 if(droneMode){const t=run.t,n=Math.min(8,3+((run.t-(run.t0||run.t))/10|0));
  if(!run.dt0)run.dt0=run.t;const age=run.t-run.dt0;while(drones.length<Math.min(8,3+(age/10|0)))spawnDrone();
  for(const d of drones){const a=Math.atan2(S.y-d.y,S.x-d.x),sp=4.4+Math.min(5.6,age*.17);d.x+=Math.cos(a)*sp*dt;d.y+=Math.sin(a)*sp*dt;d.t+=dt;
   if(S.inv<=0&&Math.hypot(d.x-S.x,d.y-S.y)<.7&&S.z<2.2){if(run.helmet>0){run.helmet--;d.x-=Math.cos(a)*7;d.y-=Math.sin(a)*7;bail(1.2);S.inv=2;pop('HELMET SAVED YOU','#ff6a7a')}else{gameOver();return}}}
  if(Math.random()<dt*3)SFX.buzz()}
 else run.dt0=0}
function spawnDrone(){const a=Math.random()*TAU,r=13;drones.push({x:clamp(S.x+Math.cos(a)*r,0,M),y:clamp(S.y+Math.sin(a)*r,0,M),t:Math.random()*5})}
function updEvent(dt){
 E.t+=dt;E.def.update(dt);vertical(dt);camFollow(dt,E.id==='ramp'?0:.3);
 if(E.id==='ramp'){S.z=Math.max(S.z,MODE.ground(S.x,S.y))}
 if(E.t>=E.def.limit||E.finish){E.t=Math.min(E.t,E.def.limit);state='wait';setTimeout(()=>{if(state==='wait')finishEvent()},700)}}
// rendering
const SKY=[['#2a1458','#120a24']];
function drawBg(){g.setTransform(dpr,0,0,dpr,0,0);const gr=g.createLinearGradient(0,0,0,H);gr.addColorStop(0,'#2d1763');gr.addColorStop(1,'#120a24');g.fillStyle=gr;g.fillRect(0,0,W,H)}
function drawGround(tile,gf,R){
 const cx=cam.x|0,cy=cam.y|0;
 for(let tx=cx-R;tx<=cx+R;tx++)for(let ty=cy-R;ty<=cy+R;ty++){
  const c=tile(tx,ty);if(!c)continue;pr(tx+.5,ty+.5,gf(tx+.5,ty+.5));if(PX<-U*2||PX>W+U*2||PY<-U*3||PY>H+U*2)continue;
  const z00=gf(tx,ty),z10=gf(tx+1,ty),z11=gf(tx+1,ty+1),z01=gf(tx,ty+1),sh=1+(z01-z00)*.12-(z10-z00)*.1;
  poly([P(tx,ty,z00),P(tx+1,ty,z10),P(tx+1,ty+1,z11),P(tx,ty+1,z01)],rgb(c,sh))}}
function pad(p,tm){const a=P(p.x,p.y,0),pulse=1+.08*Math.sin(tm*4);g.save();g.translate(a[0],a[1]);g.scale(1,.5);g.fillStyle=rgb(p.col,.9);g.globalAlpha=.55;g.beginPath();g.arc(0,0,U*1.4*pulse,0,TAU);g.fill();g.globalAlpha=1;g.lineWidth=U*.12;g.strokeStyle=rgb(p.col,1.2);g.stroke();g.restore();
 const top=P(p.x,p.y,4.5);const gr=g.createLinearGradient(a[0],a[1],top[0],top[1]);gr.addColorStop(0,rgb(p.col,1.2).replace('rgb','rgba').replace(')',',.45)'));gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(a[0]-U*.6,top[1],U*1.2,a[1]-top[1]);
 const lab=P(p.x,p.y,p.id==='shop'?2.6:3.0);g.font=`700 italic ${U*.5|0}px "Chakra Petch",system-ui`;g.textAlign='center';g.lineWidth=4;g.strokeStyle=INK;g.fillStyle=rgb(p.col,1.25);const t=p.id==='shop'?'$ '+p.name:p.name;g.strokeText(t,lab[0],lab[1]);g.fillText(t,lab[0],lab[1])}
function drawBuilding(tx,ty,h){const bx=tx/BP|0,by=ty/BP|0,c=BCOL[(hash(bx,by,9)*BCOL.length)|0];box(tx,ty,tx+1,ty+1,0,h,c,'rgba(18,10,36,.55)');
 const wc=hash(tx,ty,5)>.5?'#ffe27a':'#7fe9ff',p1=[P(tx+1,ty,h*.55),P(tx+1,ty+1,h*.55),P(tx+1,ty+1,h*.55+.35),P(tx+1,ty,h*.55+.35)],p2=[P(tx,ty+1,h*.55),P(tx+1,ty+1,h*.55),P(tx+1,ty+1,h*.55+.35),P(tx,ty+1,h*.55+.35)];
 if(hash(tx,ty,6)>.35){poly(p1,wc);}if(hash(tx,ty,7)>.35)poly(p2,wc)}
function rampCity(r){rampDraw(r,[255,210,63],0)}
function droneDraw(d,tm){const z=1.3+.15*Math.sin(tm*8+d.t),a=P(d.x,d.y,z),s=P(d.x,d.y,0);g.fillStyle='rgba(0,0,0,.3)';g.beginPath();g.ellipse(s[0],s[1],U*.3,U*.14,0,0,TAU);g.fill();
 g.fillStyle='#2b2f4a';g.strokeStyle=INK;g.lineWidth=2;g.beginPath();g.ellipse(a[0],a[1],U*.35,U*.22,0,0,TAU);g.fill();g.stroke();g.fillStyle='#ff3b57';g.beginPath();g.arc(a[0],a[1]+U*.02,U*.1,0,TAU);g.fill();
 g.strokeStyle='#9fb2ff';g.lineWidth=3;for(const sx of[-1,1]){const w=Math.sin(tm*60+sx)*.3+.7;g.beginPath();g.ellipse(a[0]+sx*U*.38,a[1]-U*.1,U*.28*w,U*.07,0,0,TAU);g.stroke()}}
function pedDraw(p){const z=0,a=P(p.x,p.y,0);if(p.fall>0){g.fillStyle=rgb(p.col,1);g.fillRect(a[0]-U*.25,a[1]-U*.12,U*.5,U*.2);return}
 const b=P(p.x,p.y,.9),sw=Math.sin(p.t*8)*U*.08;g.fillStyle='rgba(0,0,0,.3)';g.beginPath();g.ellipse(a[0],a[1],U*.22,U*.1,0,0,TAU);g.fill();g.lineCap='round';g.lineWidth=U*.12;g.strokeStyle='#33406e';g.beginPath();g.moveTo(a[0]-sw,a[1]);g.lineTo(b[0],b[1]+U*.1);g.moveTo(a[0]+sw,a[1]);g.lineTo(b[0],b[1]+U*.1);g.stroke();
 g.lineWidth=U*.28;g.strokeStyle=rgb(p.col,1);g.beginPath();g.moveTo(b[0],b[1]+U*.1);g.lineTo(b[0],b[1]-U*.28);g.stroke();g.fillStyle='#ffd7b0';g.beginPath();g.arc(b[0],b[1]-U*.5,U*.15,0,TAU);g.fill()}
function coinDraw(c,tm){const a=P(c.x,c.y,.5+.08*Math.sin(tm*4+c.t)),w=Math.abs(Math.cos(tm*3+c.t))*.2+.06;g.fillStyle=GOLD;g.strokeStyle=INK;g.lineWidth=2;g.beginPath();g.ellipse(a[0],a[1],U*w,U*.2,0,0,TAU);g.fill();g.stroke()}
function arrows(){const tm_=H>W?125:70,bm_=H>W?H-215:H-45;for(const p of PADS){pr(p.x,p.y,1);if(PX>30&&PX<W-30&&PY>tm_&&PY<bm_)continue;const ang=Math.atan2(PY-AY,PX-AX),m=26,ex=clamp(AX+Math.cos(ang)*1000,m,W-m),ey=clamp(AY+Math.sin(ang)*1000,tm_,bm_);
  const d=Math.hypot(p.x-S.x,p.y-S.y);g.save();g.translate(ex,ey);g.rotate(Math.atan2(PY-ey,PX-ex));g.fillStyle=rgb(p.col,1.15);g.strokeStyle=INK;g.lineWidth=3;g.beginPath();g.moveTo(14,0);g.lineTo(-8,-10);g.lineTo(-4,0);g.lineTo(-8,10);g.closePath();g.fill();g.stroke();g.restore();
  g.font='700 italic 11px "Chakra Petch",system-ui';g.textAlign='center';g.fillStyle='#fff';g.fillText(p.id==='shop'?'$':p.name.split(' ')[0],ex,ey+24)}}
function minimap(){if(state==='event'||state==='wait')return;const s=Math.max(3,Math.min(W,H)*.24/M),w=M*s,x0=10,y0=H-w-24;g.globalAlpha=.85;g.fillStyle='rgba(18,10,36,.8)';g.fillRect(x0-3,y0-3,w+6,w+6);
 for(let ty=0;ty<M;ty++)for(let tx=0;tx<M;tx++){const k=tk(tx,ty);if(k===0)continue;g.fillStyle=k===1?'#6b5fa0':(bldH(tx,ty)?'#4b3d86':'#6b5fa0');g.fillRect(x0+tx*s,y0+ty*s,s,s)}
 for(const p of PADS){g.fillStyle=rgb(p.col,1.2);g.fillRect(x0+p.x*s-s*1.2,y0+p.y*s-s*1.2,s*2.4,s*2.4)}
 g.fillStyle='#ff3b57';for(const d of drones)g.fillRect(x0+d.x*s-1,y0+d.y*s-1,3,3);g.fillStyle='#fff';g.beginPath();g.arc(x0+S.x*s,y0+S.y*s,Math.max(2.5,s*.9),0,TAU);g.fill();g.globalAlpha=1}
function drawStick(){if(stickId===null)return;g.globalAlpha=.55;g.strokeStyle='#fff';g.lineWidth=3;g.beginPath();g.arc(stOx,stOy,Math.max(46,U*1.5),0,TAU);g.stroke();g.fillStyle='#fff';g.beginPath();g.arc(stX,stY,20,0,TAU);g.fill();g.globalAlpha=1}
function render(tm){
 drawBg();
 if(state==='event'||state==='wait'||state==='result'){if(!E)return;const d=E.def,R=13;drawGround(d.tile,MODE.ground,R);const L=[];d.ents(L);L.push([S.x+S.y+.01,drawSkater]);L.sort((a,b)=>a[0]-b[0]);for(const q of L)q[1]();return drawStick()}
 const R=14,cx=cam.x|0,cy=cam.y|0;
 drawGround(cityTile,()=>0,R);
 for(const p of PADS){pr(p.x,p.y,0);if(PX>-U*3&&PX<W+U*3&&PY>-U*6&&PY<H+U*3)pad(p,tm)}
 const L=[];for(const r of ramps)L.push([(r.x0+r.x1+r.y0+r.y1)/2-.3,()=>rampCity(r)]);for(const p of peds)L.push([p.x+p.y,()=>pedDraw(p)]);for(const c of coins)L.push([c.x+c.y,()=>coinDraw(c,tm)]);for(const d of drones)L.push([d.x+d.y,()=>droneDraw(d,tm)]);L.push([S.x+S.y+.01,drawSkater]);L.sort((a,b)=>a[0]-b[0]);
 let li=0;const dmin=cx+cy-2*R,dmax=cx+cy+2*R;
 for(let d=dmin;d<=dmax;d++){while(li<L.length&&L[li][0]<d+1){const k=L[li++];pr(0,0,0);k[1]()}
  for(let tx=cx-R;tx<=cx+R;tx++){const ty=d-tx;if(ty<cy-R||ty>cy+R)continue;const h=bldH(tx,ty);if(!h)continue;pr(tx+.5,ty+.5,h);if(PX<-U*2||PX>W+U*2||PY<-U*2||PY>H+U*5)continue;drawBuilding(tx,ty,h)}}
 while(li<L.length)L[li++][1]();
 if(S.bail<=0){g.globalAlpha=.6;drawSkater();g.globalAlpha=1}
 if(state==='city')arrows();minimap();drawStick()}
// HUD + loop
function hud(){
 if(state==='event'||state==='wait'){const left=Math.max(0,E.def.limit-E.t);hudClock.textContent=left.toFixed(1);hudClock.className=left<8?'low':'';hudScore.textContent=fmt(E.score);hudSub.textContent=(E.def.hud?E.def.hud():'')||E.def.title}
 else if(run){hudClock.textContent=droneMode?'DRONES!':Math.ceil(T);hudClock.className=droneMode||T<10?'low':'';hudScore.textContent=fmt(run.score);hudSub.textContent=`PASSES ${run.passes} · $${fmt(save.cash)}${run.helmet?' · ⛑'+run.helmet:''}`}
 else{hudClock.textContent='';hudScore.textContent='0';hudSub.textContent=''}}
let last=0;
function frame(ms){requestAnimationFrame(frame);applyTilt();const dt=Math.min(.033,(ms-last)/1000||.016);last=ms;
 if(!paused){if(state==='city')updCity(dt);else if(state==='event')updEvent(dt);else if(state==='title'){MODE=CITY;S.h+=dt*.2;cam.x=S.x;cam.y=S.y}
  if(state==='wait'){vertical(dt)}}
 IN.edge=false;IN.kick=false;hud();render(ms/1000)}
$('pauseBtn').onclick=()=>{if(state!=='city'&&state!=='event')return;paused=true;showOv(`<div class="panel"><h1 style="font-size:40px">PAUSED</h1><button class="btn" id="go">RESUME</button><button class="btn alt tiltT" id="tiltT" style="font-size:15px;padding:10px 18px"></button><button class="btn alt" id="qt">Quit to title</button></div>`);tiltUI();$('tiltT').onclick=toggleTilt;$('go').onclick=()=>{paused=false;if(tiltOn)tiltRecenter();hideOv()};$('qt').onclick=()=>{paused=false;run=null;E=null;title()}};
$('muteBtn').onclick=()=>{muted=!muted;$('muteBtn').textContent=muted?'🔇':'🔊'};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&(state==='city'||state==='event')&&!paused)$('pauseBtn').click()});
if(/[?&]thanks=1/.test(location.search)){history.replaceState(null,'','/');track('coffee_thanks')}
title();requestAnimationFrame(frame);
window.KFC={PADS,S,get E(){return E},setT:v=>{T=v}};

$('tiltBtn').onclick=e=>{tiltRecenter();pop('RECENTERED','#7dff9a')};
window.__kfc={get S(){return S},IN,get state(){return state},get tilt(){return tiltOn},fire:(g,b)=>onTilt({gamma:g,beta:b})};
