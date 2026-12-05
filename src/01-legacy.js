// ================= ITEMS =================
const ITEMS={
 board:[
  {id:'b0',name:'Plank Basic',price:0,deck:'#c98b4b',art:'#8a5a2b',spd:5,pop:5,bal:5},
  {id:'b1',name:'Street Cruiser',price:250,deck:'#2f9cff',art:'#145a9e',spd:7,pop:5,bal:5},
  {id:'b2',name:'Pop Rocket',price:400,deck:'#ff6a2f',art:'#a83a10',spd:5,pop:8,bal:5},
  {id:'b3',name:'Rail Slayer',price:550,deck:'#7dff5a',art:'#2f8a1f',spd:6,pop:5,bal:8},
  {id:'b4',name:'Night Viper',price:900,deck:'#b04fff',art:'#4a1a7a',spd:8,pop:7,bal:7},
  {id:'b5',name:'Gold Deck',price:2000,deck:'#ffd23f',art:'#b8860b',spd:9,pop:9,bal:9}],
 shirt:[
  {id:'s0',name:'White Tee',price:0,col:'#f2f2f2'},
  {id:'s1',name:'Red Flannel',price:80,col:'#d33a3a'},
  {id:'s2',name:'Neon Tank',price:120,col:'#39ff8a'},
  {id:'s3',name:'Black Hoodie',price:150,col:'#2a2a35'},
  {id:'s4',name:'Sunset Tee',price:200,col:'#ff8a3d'},
  {id:'s5',name:'Gold Jacket',price:600,col:'#ffcf3f'}],
 pants:[
  {id:'p0',name:'Blue Jeans',price:0,col:'#3a5fa8'},
  {id:'p1',name:'Khaki Cargo',price:80,col:'#b59b6a'},
  {id:'p2',name:'Black Skinny',price:100,col:'#22222a'},
  {id:'p3',name:'Red Shorts',price:120,col:'#c43a4a'},
  {id:'p4',name:'Camo Pants',price:200,col:'#5a6a3a'},
  {id:'p5',name:'Silver Pants',price:500,col:'#c8c8d8'}],
 helmet:[
  {id:'h0',name:'Basic Lid',price:0,col:'#e8e8e8',stripe:null,rec:1.6},
  {id:'h1',name:'Flame Lid',price:150,col:'#ff4a2f',stripe:'#ffd23f',rec:1.4},
  {id:'h2',name:'Starfield',price:220,col:'#1a2a6a',stripe:'#ffffff',rec:1.25},
  {id:'h3',name:'Chrome Dome',price:400,col:'#c0c8d8',stripe:'#3fe0ff',rec:1.1},
  {id:'h4',name:'Gold Crown',price:800,col:'#ffd23f',stripe:'#ff4fb0',rec:.9}]
};
const CATN={board:'Boards',shirt:'Shirts',pants:'Pants',helmet:'Helmets'};
const item=(c,id)=>ITEMS[c].find(i=>i.id===id)||ITEMS[c][0];

// ================= SAVE =================
const SK='kickflipcity.v1';
function defSave(){return{cash:0,owned:['b0','s0','p0','h0'],eq:{board:'b0',shirt:'s0',pants:'p0',helmet:'h0'},ch:{},medals:{},best:0,coins:0,sound:true};}
let save;try{save=Object.assign(defSave(),JSON.parse(localStorage.getItem(SK)||'{}'));}catch(e){save=defSave();}
function track(n,p){try{if(typeof gtag==="function")gtag("event",n,p||{});}catch(e){}}
function persist(){try{localStorage.setItem(SK,JSON.stringify(save));}catch(e){}}
function addCash(n){save.cash+=n;persist();updHud();}

// ================= AUDIO =================
let actx=null;
function sfx(k,m){m=m||1;
 if(!save.sound)return;
 try{
  if(!actx)actx=new(window.AudioContext||window.webkitAudioContext)();
  const t=actx.currentTime,o=actx.createOscillator(),g=actx.createGain();o.connect(g);g.connect(actx.destination);
  const S={pop:['square',260,120,.12,.12],land:['triangle',110,50,.14,.25],grind:['sawtooth',90,80,.08,.05],cash:['square',880,1320,.12,.08],bail:['sawtooth',300,60,.5,.15],ui:['square',660,660,.06,.06],win:['square',520,1040,.4,.1],thud:['triangle',80,40,.12,.25],tick:['square',1000,900,.05,.07],honk:['square',240,230,.28,.1],siren:['sawtooth',700,1100,.3,.07],bell:['triangle',1700,1700,.18,.09],trick:['square',440,660,.09,.07]}[k];
  if(!S)return;o.type=S[0];o.frequency.setValueAtTime(S[1]*m,t);o.frequency.exponentialRampToValueAtTime(S[2]*m,t+S[3]);
  g.gain.setValueAtTime(S[4],t);g.gain.exponentialRampToValueAtTime(.001,t+S[3]);o.start(t);o.stop(t+S[3]+.02);
 }catch(e){}
}

// ================= CHALLENGES =================
const CH=[
 {id:'ollie',n:'First Pop',d:'Land an ollie',r:50,ev:'land',f:e=>e.ollie},
 {id:'kick',n:'Flip Out',d:'Land a Kickflip',r:75,ev:'land',f:e=>e.tricks.includes('Kickflip')},
 {id:'grab',n:'Grab Bag',d:'Hold a grab for 1 second and land it',r:100,ev:'land',f:e=>e.grabMax>=1},
 {id:'grind2',n:'Rail Rat',d:'Grind for 2 seconds straight',r:150,ev:'grind',f:e=>e.time>=2},
 {id:'air2',n:'Sky High',d:'Land a jump 2 metres high',r:150,ev:'land',f:e=>e.height>=2},
 {id:'spin360',n:'Spin Cycle',d:'Land a 360 spin',r:200,ev:'land',f:e=>e.spin>=2},
 {id:'pipe',n:'Pipe Dream',d:'Land a quarter pipe air with a flip or grab',r:150,ev:'land',f:e=>e.vert&&e.tricks.length>0},
 {id:'combo5',n:'Line Up',d:'Land a 5-trick combo',r:300,ev:'combo',f:e=>e.n>=5},
 {id:'combo5k',n:'Big Ticket',d:'Bank a 5,000 point combo',r:400,ev:'combo',f:e=>e.total>=5000},
 {id:'grind3',n:'Grind Line',d:'Hit 3 grinds in one combo',r:300,ev:'combo',f:e=>e.grinds>=3},
 {id:'coins',n:'Coin Run',d:'Collect 15 cash tokens',r:200,ev:'coin',f:e=>e.total>=15},
 {id:'medal',n:'Podium',d:'Win any medal in a competition',r:250,ev:'comp',f:e=>e.medal>=1},
 {id:'gold3',n:'Gold Rush',d:'Win gold in all 3 competitions',r:1000,ev:'comp',f:e=>e.golds>=3},
];
function chk(ev,e){for(const c of CH){if(c.ev!==ev||save.ch[c.id])continue;if(c.f(e)){save.ch[c.id]=true;track('challenge_complete',{challenge:c.id});toast(`★ CHALLENGE: ${c.n} <span style="color:#1b6b34">+$${c.r}</span>`);addCash(c.r);sfx('win');}}}

const shc={};
function shade(hex,f){const key=hex+f;if(shc[key])return shc[key];const n=parseInt(hex.slice(1),16);const c=[n>>16&255,n>>8&255,n&255].map(v=>Math.min(255,Math.round(v*f)));return shc[key]=`rgb(${c})`;}
const OL='#120a24';
function ol(g,pts,col,w){g.lineCap='round';g.lineJoin='round';g.strokeStyle=OL;g.lineWidth=w+3.5;g.beginPath();g.moveTo(pts[0][0],pts[0][1]);for(let n=1;n<pts.length;n++)g.lineTo(pts[n][0],pts[n][1]);g.stroke();g.strokeStyle=col;g.lineWidth=w;g.stroke();}
function drawSkater(g,x,y,f,o){
 const eq=o.eq,bd=item('board',eq.board),sh=item('shirt',eq.shirt),pa=item('pants',eq.pants),he=item('helmet',eq.helmet);
 const fy=f+(o.yaw||0),c=Math.cos(fy),s=Math.sin(fy);
 const Lx=(c-s)*32*.42,Ly=(c+s)*16*.42,Wx=(-s-c)*32*.13,Wy=(-s+c)*16*.13;
 const roll=o.roll||0,cr=Math.cos(roll),lift=o.lift||0,by=y-lift;
 const bw=[Wx*cr,Wy*cr-Math.sin(roll)*4];
 const pts=[[x+Lx+bw[0],by+Ly+bw[1]],[x+Lx-bw[0],by+Ly-bw[1]],[x-Lx-bw[0],by-Ly-bw[1]],[x-Lx+bw[0],by-Ly+bw[1]]];
 g.lineJoin='round';
 // wheels
 if(cr>0){g.fillStyle='#eee';for(const m of[.7,-.7])for(const n of[1,-1]){g.beginPath();g.arc(x+Lx*m+Wx*n*.8,by+Ly*m+Wy*n*.8+3,2,0,7);g.fill();}}
 g.beginPath();g.moveTo(pts[0][0],pts[0][1]+2);for(const q of pts)g.lineTo(q[0],q[1]+2);g.closePath();g.fillStyle=OL;g.fill();g.strokeStyle=OL;g.lineWidth=2.5;g.stroke();
 g.beginPath();g.moveTo(pts[0][0],pts[0][1]);for(const q of pts)g.lineTo(q[0],q[1]);g.closePath();g.fillStyle=cr>0?bd.deck:bd.art;g.fill();g.strokeStyle=OL;g.lineWidth=2.5;g.stroke();
 if(o.bail)return;
 // body (uses unrotated facing for stance)
 const c0=Math.cos(f),s0=Math.sin(f),lx=(c0-s0)*32*.42,ly=(c0+s0)*16*.42;
 const cro=o.crouch||0,fz=y-(o.feetLift||0)-2,hipY=fz-24+cro*9,lean=(o.lean||0);
 const ft=[[x+lx*.45,fz+ly*.45],[x-lx*.45,fz-ly*.45]],hip=[x+lean,hipY],sho=[x+lean*1.6,hipY-17];
 const ln=Math.hypot(lx,ly)||1,ux=lx/ln,uy=ly/ln;
 g.lineCap='round';
 for(const q of ft){const kn=[(q[0]+hip[0])/2+ux*3*(q===ft[0]?1:-1),(q[1]+hip[1])/2-2+cro*3];ol(g,[[q[0],q[1]-2],kn,hip],pa.col,5.5);}
 g.fillStyle='#f4f4f4';g.strokeStyle=OL;g.lineWidth=2;for(const q of ft){g.beginPath();g.ellipse(q[0],q[1]-1,4.5,3,0,0,7);g.fill();g.stroke();}
  const hands=o.grab?[[x+lx*.55,fz+ly*.55-4],[sho[0]-ux*12,sho[1]-8]]:[[sho[0]+ux*13,sho[1]+5-Math.sin(time*2)*1.5],[sho[0]-ux*13,sho[1]+5+Math.sin(time*2)*1.5]];
 for(const h of hands)ol(g,[[sho[0],sho[1]+2],h],'#f0b78c',3.5);
 ol(g,[hip,sho],sh.col,10);
 for(const h of hands)ol(g,[[sho[0],sho[1]+2],[sho[0]+(h[0]-sho[0])*.4,sho[1]+2+(h[1]-sho[1])*.4]],sh.col,4.5);
 g.strokeStyle=shade(sh.col,.7);g.lineWidth=3;g.beginPath();g.moveTo(hip[0]+3,hip[1]);g.lineTo(sho[0]+3,sho[1]);g.stroke();
 const hd=[sho[0],sho[1]-8];g.fillStyle='#f0b78c';g.strokeStyle=OL;g.lineWidth=2.5;g.beginPath();g.arc(hd[0],hd[1],5.8,0,7);g.fill();g.stroke();
 g.fillStyle=he.col;g.beginPath();g.arc(hd[0],hd[1]-1,7,Math.PI,0);g.closePath();g.fill();g.stroke();
 if(he.stripe){g.strokeStyle=he.stripe;g.lineWidth=2;g.beginPath();g.arc(hd[0],hd[1]-1,4,Math.PI*1.15,Math.PI*1.85);g.stroke();}
 g.lineCap='butt';
}
