// Screens and loop: pick a spot, skate it.
let state='menu',camX=null,camY=null,last=0,acc=0,clock=0,toastT=0,hintT=0,best=store.get('kfc-best',{});
const ui=$('ui'),hud=$('hud'),lineEl=$('line'),subEl=$('sub'),toastEl=$('toast'),card=$('card');
function toast(t){toastEl.textContent=t;toastEl.classList.add('show');toastT=1.3}
function bankLine(){if(line.pts>0){const v=line.pts*line.n;if(v>(best[spot.id]||0)){best[spot.id]=v;store.set('kfc-best',best);toast('Best line '+fmt(v));SFX.best()}track('line',{spot:spot.id,score:v})}line.pts=line.n=0}
const SOLID={person:.45,lamp:.35,bench:.9,bench2:.9,lounger:.8,umbrella:.4,ball:.4};
function openSpot(s){spot=s;s.solid=s.props.filter(p=>SOLID[p[0]]).map(p=>[p[1],p[2],SOLID[p[0]]]);s.lines=(s.rails||[]).concat((s.boxes||[]).filter(b=>[C.coral,C.teal,C.yellow].includes(b[6])).flatMap(b=>{const z=b[4]+b[5];return b[2]-b[0]>b[3]-b[1]?[[b[0],b[1],z,b[2],b[1],z],[b[0],b[3],z,b[2],b[3],z]]:[[b[0],b[1],z,b[0],b[3],z],[b[2],b[1],z,b[2],b[3],z]]}));resize();bake();spawn();releaseInput()}
function start(i){audioInit();openSpot(SPOTS[i]);state='skate';ui.hidden=true;hud.hidden=false;ctl.hidden=false;toast(spot.name);hintT=5.5;$('hint').classList.add('show');store.set('kfc-last',i);musicGo();track('spot_start',{spot:spot.id})}
function menu(){$('pause').hidden=true;if(spot)bankLine();state='menu';musicStop();releaseInput();rollSound(0);ui.hidden=false;hud.hidden=true;ctl.hidden=true;document.querySelectorAll('.spot').forEach((b,i)=>{const v=best[SPOTS[i].id];b.querySelector('small').textContent=v?'Best '+fmt(v):SPOTS[i].note})}
// pause freezes the run and the music; leaving the page pauses too
function pause(){if(state!=='skate')return;state='paused';releaseInput();rollSound(0);musicStop();$('pTitle').textContent=spot.name;$('pause').hidden=false;$('resume').focus({preventScroll:true})}
function resume(){if(state!=='paused')return;$('pause').hidden=true;releaseInput();state='skate';audioInit();musicGo()}
function buildMenu(){const w=$('spots');SPOTS.forEach((s,i)=>{const b=document.createElement('button');b.className='spot';const wide=i===SPOTS.length-1&&i%2===0;if(wide)b.classList.add('wide');b.innerHTML=`<canvas width="${wide?660:320}" height="${wide?260:196}"></canvas><b>${s.name}</b><small></small>`;b.onclick=()=>start(i);w.appendChild(b);thumb(b.firstChild,s)})}
$('pauseBtn').onclick=pause;$('resume').onclick=resume;$('quit').onclick=menu;$('restart').onclick=()=>{bankLine();spawn();resume()};
addEventListener('keydown',e=>{if(!e.repeat&&(e.code==='Escape'||e.code==='KeyP'))state==='paused'?resume():pause()});

const mBtns=[$('musicT'),$('musicP')],musicUI=()=>{for(const b of mBtns)b.textContent='Music: '+(musicOn?'on':'off')};for(const b of mBtns)b.onclick=()=>{musicOn=!musicOn;store.set('kfc-music',musicOn?1:0);musicUI()};musicUI();
const muteUI=()=>{$('muteBtn').setAttribute('aria-pressed',muted);$('mx').style.display=muted?'':'none'};$('muteBtn').onclick=()=>{muted=!muted;store.set('kfc-mute',muted?1:0);muteUI();muted?musicStop():musicGo()};
function tick(dt){ // fixed physics steps
 readInput(dt);acc+=dt;let n=0;while(acc>=STEP&&n++<16){acc-=STEP;trickInput(STEP);IN.trick=IN.trickUp=false;step(STEP)}
 if(spot.loop&&Math.abs(S.x)>spot.loop/2){const d=-Math.sign(S.x)*spot.loop;S.x+=d;camX+=d*U;camY+=d*U*KY;for(const p of puffs)p.x+=d}
 animate(dt);
 if(IN.jump&&S.mode==='air'&&S.air>.35)IN.jump=S.vz<-1; // a late tap still counts on landing
 if(S.mode==='ground'&&line.n){line.t-=dt;if(line.t<=0)bankLine()}
 for(const p of puffs)p.t+=dt;puffs=puffs.filter(p=>p.t<.4)}
function drawPuffs(){for(const q of puffs){const a=P(q.x,q.y,q.z+q.t*.5);g.fillStyle=`rgba(255,253,246,${.8-q.t*2})`;g.beginPath();g.arc(a[0],a[1],U*(.06+q.t*.3),0,TAU);g.fill()}}
function render(){
 const p=P(S.x+S.vx*.22,S.y+S.vy*.22,Math.min(S.z,.2)*.5+Math.max(0,S.z)*.5);if(camX===null){camX=p[0];camY=p[1]}camX+=(p[0]-camX)*.09;camY+=(p[1]-camY)*.09;
 g.setTransform(dpr,0,0,dpr,0,0);g.fillStyle=spot.ground||C.grass;g.fillRect(0,0,W,H);const ax=W/2-camX,ay=H*(spot.view||(H>W?.47:.52))-camY;g.translate(ax,ay);
 if(spot.loop){drawWalk(S.x,(W/U+H/(U*KY))/2+5,clock,()=>{drawPuffs();drawSkater(clock,1/60)},S.x+S.y);return}
 if(spot.sea){poly([P(-90,-spot.hh-3.6,0),P(90,-spot.hh-3.6,0),P(90,-90,0),P(-90,-90,0)],C.sea)}else poly([P(-1.6,spot.hh,spot.base||0),P(1.6,spot.hh,spot.base||0),P(1.6,60,spot.base||0),P(-1.6,60,spot.base||0)],C.sand);
 g.drawImage(layer,LX,LY,LW,LH);
 drawPuffs();
 drawSkater(clock,1/60);
 const front=(x0,y0,x1,y1,top)=>S.z<top-.05&&(x0>=S.x||y0>=S.y)&&Math.abs((x0+x1-y0-y1)/2-(S.x-S.y))<(x1-x0+y1-y0)/2+1&&x0+y0-S.x-S.y<4;
 for(const b of spot.boxes||[])if(front(b[0],b[1],b[2],b[3],b[4]+b[5]))drawBox(b);for(const b of spot.pyr||[])if(front(b[0],b[1],b[2],b[3],b[4]+b[5]))drawPyr(b);
 for(const r of spot.rails||[])if(front(r[0],r[1],r[3],r[4],Math.min(r[2],r[5])))drawRail(r)}
function hudUpdate(dt){if(hintT>0&&(hintT-=dt)<=0)$('hint').classList.remove('show');toastT-=dt;if(toastT<=0)toastEl.classList.remove('show');lineEl.textContent=line.n?`${fmt(line.pts)} × ${line.n}`:spot.name;subEl.textContent=best[spot.id]?'Best '+fmt(best[spot.id]):'Land a trick'}
function frame(t){requestAnimationFrame(frame);const dt=Math.min(.05,(t-last)/1000||0);last=t;if(state!=='skate')return;clock+=dt;tick(dt);render();hudUpdate(dt);rollSound(S.bail>0||S.mode==='air'?0:speed(),S.mode==='grind')}
let rz;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{resize();if(spot&&state!=='menu'){camX=null;bake();render()}},120)});
document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();musicStop();releaseInput();rollSound(0);if(AC)AC.suspend()}else if(AC)AC.resume()});
document.addEventListener('gesturestart',e=>e.preventDefault());
resize();buildMenu();muteUI();menu();requestAnimationFrame(frame);addEventListener('load',()=>{if(musicOn&&!muted)loadTrack(trackNo).catch(()=>{})});
window.KFC={song,S,AN,get cam(){return[camX,camY]},setClock(t){clock=t},IN,line,SPOTS,step,tick,render,drawSkater,bake,setView(u){U=u;dpr=1},P,openSpot,start,ground,inDist,keys}; // for tests
