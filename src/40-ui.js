// ================= UI =================
const ov=$('ov');
function showOv(h){ov.innerHTML=h;ov.classList.add('show');ov.scrollTop=0;if(state==='play')state='menu';}
function hideOv(){ov.classList.remove('show');state='play';inp.ollieHeld=false;inp.grabHeld=false;}
function toast(h){const d=document.createElement('div');d.className='toast';d.innerHTML=h;$('toast').appendChild(d);while($('toast').children.length>3)$('toast').firstChild.remove();setTimeout(()=>d.remove(),2600);}
function updHud(){$('cash').textContent='$'+fmt(save.cash);$('score').textContent=state==='title'?'':'SCORE '+fmt(score);}
let mTab='shop',mCat='board';
function openMenu(tab){mTab=tab||mTab;renderMenu();}
function renderMenu(){
 const tabs=['shop','challenges','runs','settings'].map(t=>`<button class="tab ${t===mTab?'on':''}" data-a="tab" data-t="${t}">${{shop:'🛹 SHOP',challenges:'★ TASKS',runs:'🏁 RUNS',settings:'⚙'}[t]}</button>`).join('');
 let body='';
 if(mTab==='shop'){
  body=`<canvas id="prev" width="220" height="150" style="width:220px;height:150px"></canvas><div class="cashbig">$${fmt(save.cash)}</div>
  <div class="cats">${Object.keys(ITEMS).map(c=>`<button class="cat ${c===mCat?'on':''}" data-a="cat" data-c="${c}">${CATN[c]}</button>`).join('')}</div><div class="items">`;
  for(const it of ITEMS[mCat]){
   const own=save.owned.includes(it.id),eq=save.eq[mCat]===it.id;
   let sw=mCat==='board'?`<div class="sw" style="background:linear-gradient(90deg,${it.art},${it.deck},${it.art})"></div>`:mCat==='helmet'?`<div class="sw" style="background:${it.col};${it.stripe?`border-bottom:6px solid ${it.stripe}`:''}"></div>`:`<div class="sw" style="background:${it.col}"></div>`;
   let st='';if(mCat==='board')st=['spd','pop','bal'].map(k=>`<div class="stat">${{spd:'Speed',pop:'Pop',bal:'Balance'}[k]} <span class="bar" style="width:${it[k]*7}px"></span></div>`).join('');
   if(mCat==='helmet')st=`<div class="stat">Bail recovery ${it.rec}s</div>`;
   const b=eq?`<button class="ib is">EQUIPPED</button>`:own?`<button class="ib own" data-a="equip" data-id="${it.id}">EQUIP</button>`:save.cash>=it.price?`<button class="ib" data-a="buy" data-id="${it.id}">BUY $${fmt(it.price)}</button>`:`<button class="ib dis">$${fmt(it.price)}</button>`;
   body+=`<div class="item ${eq?'eq':''}">${sw}<div class="iname">${it.name}</div>${st}${b}</div>`;
  }
  body+='</div>';
 }else if(mTab==='challenges'){
  const done=CH.filter(c=>save.ch[c.id]).length;
  body=`<h2>Challenges ${done}/${CH.length}</h2>`+CH.map(c=>`<div class="row ${save.ch[c.id]?'done':''}"><div><b>${save.ch[c.id]?'✅ ':''}${c.n}</b><br><small>${c.d}</small></div><div class="r">$${c.r}</div></div>`).join('');
 }else if(mTab==='runs'){
  body=`<h2>Runs</h2><div class="row"><div><b style="color:#ff8a3f">⛰ Downhill Stages</b><br><small>Roll down a relentless hill against the clock. Reach each checkpoint to unlock a tougher stage.${save.dhBest?`<br>Best: stage ${save.dhBest}`:''}</small></div><div><button class="ib" data-a="downhill">GO</button></div></div><div class="how" style="margin-bottom:10px">Ride into a flag in the city to start a 2 minute run. Goals pay bonus cash.</div>`+RUNS.map(f=>`<div class="row"><div><b style="color:${f.col}">${f.name}</b><br><small>${f.desc}<br>🥉${fmt(f.med[0])} 🥈${fmt(f.med[1])} 🥇${fmt(f.med[2])}</small></div><div class="medal">${['–','🥉','🥈','🥇'][save.medals[f.id]||0]}</div></div>`).join('');
 }else{
  body=`<h2>Settings</h2><button class="btn alt" data-a="sound">SOUND: ${save.sound?'ON':'OFF'}</button><a class="btn alt coffee" href="https://buy.stripe.com/28E28jfGF1lH4gUdGYaAw0h" target="_blank" rel="noopener" data-coffee style="display:block;text-align:center;text-decoration:none">☕ BUY ME A COFFEE $5</a>${mode==='down'?'<button class="btn alt" data-a="dhQuit">QUIT DOWNHILL</button>':''}${howTo()}<button class="btn alt" data-a="reset" style="border-color:#ff4a4a;color:#ff4a4a">RESET SAVE</button>`;
 }
 showOv(`<div class="panel"><div class="tabs">${tabs}</div>${body}<button class="btn" data-a="resume">▶ SKATE</button></div>`);
 if(mTab==='shop')drawPreview();
}
function drawPreview(){const c=$('prev');if(!c)return;const g=c.getContext('2d'),d=Math.min(2,devicePixelRatio||1);c.width=220*d;c.height=150*d;g.scale(d*1.9,d*1.9);drawSkater(g,58,66,.3,{eq:save.eq});}
ov.addEventListener('click',e=>{if(e.target.closest('[data-coffee]')){track('coffee_click');return;}
 const t=e.target.closest('[data-a]');if(!t)return;const a=t.dataset.a;sfx('ui');
 if(a==='resume'||a==='start'){hideOv();updHud();if(a==='start'){dress();P.inv=2.5;track('game_start');}}
 else if(a==='tab'){mTab=t.dataset.t;renderMenu();}
 else if(a==='cat'){mCat=t.dataset.c;renderMenu();}
 else if(a==='buy'){const it=item(mCat,t.dataset.id);if(save.cash>=it.price&&!save.owned.includes(it.id)){save.cash-=it.price;save.owned.push(it.id);save.eq[mCat]=it.id;track('purchase_item',{item_id:it.id,category:mCat,price:it.price});persist();dress();updHud();sfx('cash');toast(`Bought ${it.name}!`);}renderMenu();}
 else if(a==='equip'){track('gear_equipped',{item_id:t.dataset.id,category:mCat});save.eq[mCat]=t.dataset.id;persist();dress();renderMenu();}
 else if(a==='sound'){save.sound=!save.sound;persist();renderMenu();}
 else if(a==='reset'){if(t.dataset.sure){save=defSave();persist();score=0;updHud();dress();renderMenu();}else{t.dataset.sure=1;t.textContent='TAP AGAIN TO CONFIRM';}}
 else if(a==='startComp')startRun(t.dataset.f);
 else if(a==='downhill'){hideOv();dress();P.inv=2.5;startDH(1);}
 else if(a==='dhNext'){hideOv();startDH(dh.st+1,Math.min(10,Math.floor(dh.t*.5)));}
 else if(a==='dhRetry'){hideOv();startDH(dh.st);}
 else if(a==='dhQuit'){hideOv();dhQuit();}
});
$('menuBtn').addEventListener('click',()=>{if(state==='play'){sfx('ui');openMenu();}});
function titleScreen(){
 ov.innerHTML=`<div class="panel"><h1>KICKFLIP<br>CITY</h1><div class="sub">Skate the streets. Win the comps. Buy the gear.</div>
 <canvas id="prev" width="220" height="150" style="width:220px;height:150px"></canvas>
 <button class="btn" data-a="start">SKATE!</button><button class="btn alt" data-a="downhill">⛰ DOWNHILL</button>${howTo()}<div style="text-align:center;margin-top:14px"><a class="badge" href="https://30products30days.com" target="_blank" rel="noopener">Part of 30 Products 30 Days</a> <a class="badge coffee" href="https://buy.stripe.com/28E28jfGF1lH4gUdGYaAw0h" target="_blank" rel="noopener" data-coffee>☕ Buy me a coffee $5</a> <a class="badge" href="/privacy">Privacy</a></div></div>`;ov.classList.add('show');drawPreview();
}
function howTo(){return`<div class="how"><b>Left thumb</b>: drag left or right to steer, up to push hard, down to brake.<br><b>OLLIE</b>: hold to crouch, release to jump. Tap it on a rail to hop off.<br><b>In the air</b>: tap <b>FLIP</b> (stick direction picks the trick) or hold <b>GRAB</b>. Stick left or right spins.<br><b>Grind</b>: land on a rail or ledge, steer left/right to balance.<br><b>MAN</b>: hold on the ground to manual and link combos.<br>Dodge traffic: cars, cops, cyclists, scooters, mobility scooters and rival skaters. Hit one and you bail. Jump over them or skim past for Close Call bonuses.<br><b>Downhill</b>: you roll on your own. Steer, tuck (up) to go faster, brake (down), and grab the checkpoint before time runs out.<br>Land straight or you bail. Chain tricks for a multiplier, then roll to bank. Fill the star meter for double points.<br>Ride into the <b style="color:#ff4fb0">pink shop circle</b> or open ☰ to buy gear. Flags start 2 minute runs.<br><small>Keyboard: arrows/WASD, Space = ollie, J = flip, K = grab, M = manual.</small></div>`;}
