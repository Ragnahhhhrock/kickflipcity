// Kickflip City: open isometric skate city with four parks, passes, medals, shops and a patrol-drone clock. Canvas 2D, mobile first.
const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0],fmt=n=>Math.round(n).toLocaleString('en-US');
const TAU=Math.PI*2,angDiff=(a,b)=>{let d=a-b;while(d>Math.PI)d-=TAU;while(d<-Math.PI)d+=TAU;return d};
function track(n,p){try{if(typeof gtag==='function')gtag('event',n,p||{})}catch(e){}}
const cv=$('game'),g=cv.getContext('2d');
let W=0,H=0,U=40,AX=0,AY=0,dpr=1;
function resize(){dpr=Math.min(3,devicePixelRatio||1);W=innerWidth;H=innerHeight;cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);
 U=clamp(Math.min(W,H)/10.5,26,56);AX=W*.5;AY=H*(W>H?.56:.46)}
addEventListener('resize',resize);resize();
// camera and projection: x,y ground axes, z up. Larger x+y is nearer the viewer.
const cam={x:0,y:0,z:0,sx:0,sy:0,shake:0};let PX=0,PY=0;
function pr(x,y,z){const a=x-cam.x,b=y-cam.y;PX=AX+(a-b)*U+cam.sx;PY=AY+(a+b)*U*.5-(z-cam.z)*U*.85+cam.sy}
const P=(x,y,z)=>{pr(x,y,z);return[PX,PY]};
const rgb=(c,f)=>`rgb(${Math.min(255,c[0]*f|0)},${Math.min(255,c[1]*f|0)},${Math.min(255,c[2]*f|0)})`;
function poly(p,fill,stroke,lw){g.beginPath();g.moveTo(p[0][0],p[0][1]);for(let i=1;i<p.length;i++)g.lineTo(p[i][0],p[i][1]);g.closePath();if(fill){g.fillStyle=fill;g.fill()}if(stroke){g.strokeStyle=stroke;g.lineWidth=lw||1.5;g.stroke()}}
function box(x0,y0,x1,y1,z0,z1,c,line){ // draws the three visible faces
 poly([P(x1,y0,z0),P(x1,y1,z0),P(x1,y1,z1),P(x1,y0,z1)],rgb(c,.6),line);
 poly([P(x0,y1,z0),P(x1,y1,z0),P(x1,y1,z1),P(x0,y1,z1)],rgb(c,.8),line);
 poly([P(x0,y0,z1),P(x1,y0,z1),P(x1,y1,z1),P(x0,y1,z1)],rgb(c,1.1),line)}
const INK='#120a24',PINK='#ff4fb0',CYAN='#3fe0ff',GOLD='#ffd23f',GREEN='#7dff9a';
// save data
const SAVE_KEY='kfc-city-v1';
let save={best:0,cash:0,runs:0,gear:{board:0,wheels:0,trucks:0,helmet:0},medals:0};
try{Object.assign(save,JSON.parse(localStorage.getItem(SAVE_KEY)||'{}'))}catch(e){}
save.gear=Object.assign({board:0,wheels:0,trucks:0,helmet:0},save.gear);
const persist=()=>{try{localStorage.setItem(SAVE_KEY,JSON.stringify(save))}catch(e){}};
// input: floating thumb stick (screen-relative) + jump button + keyboard
const IN={sx:0,sy:0,mag:0,jump:false,edge:false,kick:false};
let stickId=null,stOx=0,stOy=0,stX=0,stY=0,kx=0,ky=0;const keys={};
const ctl=$('ctl');
function updStick(){if(stickId===null){IN.sx=kx;IN.sy=ky;IN.mag=Math.hypot(kx,ky)>0?1:0;return}
 const R=Math.max(46,U*1.5);let dx=stX-stOx,dy=stY-stOy,l=Math.hypot(dx,dy);
 if(l>R*1.5){stOx+=dx/l*(l-R*1.5);stOy+=dy/l*(l-R*1.5);dx=stX-stOx;dy=stY-stOy;l=Math.hypot(dx,dy)}
 const m=l<10?0:Math.min(1,(l-10)/(R-10));IN.sx=l?dx/l*m:0;IN.sy=l?dy/l*m:0;IN.mag=m}
ctl.addEventListener('pointerdown',e=>{audioInit();if(e.target.closest('.cb')||stickId!==null)return;stickId=e.pointerId;stOx=stX=e.clientX;stOy=stY=e.clientY;try{ctl.setPointerCapture(e.pointerId)}catch(_){}updStick();e.preventDefault()});
ctl.addEventListener('pointermove',e=>{if(e.pointerId===stickId){stX=e.clientX;stY=e.clientY;updStick()}});
const endSt=e=>{if(e.pointerId===stickId){stickId=null;updStick()}};
ctl.addEventListener('pointerup',endSt);ctl.addEventListener('pointercancel',endSt);
const bJ=$('bJ');
bJ.addEventListener('pointerdown',e=>{audioInit();IN.jump=true;IN.edge=true;bJ.classList.add('on');try{bJ.setPointerCapture(e.pointerId)}catch(_){}e.preventDefault();e.stopPropagation()});
const bK=$('bK');
bK.addEventListener('pointerdown',e=>{audioInit();IN.kick=true;bK.classList.add('on');try{bK.setPointerCapture(e.pointerId)}catch(_){}e.preventDefault();e.stopPropagation()});
const upK=()=>bK.classList.remove('on');bK.addEventListener('pointerup',upK);bK.addEventListener('pointercancel',upK);
const upJ=()=>{IN.jump=false;bJ.classList.remove('on')};
bJ.addEventListener('pointerup',upJ);bJ.addEventListener('pointercancel',upJ);
addEventListener('keydown',e=>{if(e.repeat&&e.code==='Space')return;keys[e.code]=1;kbd();if(e.code==='Space'||e.code==='Enter'){IN.jump=true;IN.edge=true}if(e.code==='ShiftLeft'||e.code==='ShiftRight'||e.code==='KeyK')IN.kick=true;if(e.code.startsWith('Arrow')||e.code==='Space')e.preventDefault()});
addEventListener('keyup',e=>{keys[e.code]=0;kbd();if(e.code==='Space'||e.code==='Enter')IN.jump=false});
function kbd(){kx=(keys.ArrowRight||keys.KeyD?1:0)-(keys.ArrowLeft||keys.KeyA?1:0);ky=(keys.ArrowDown||keys.KeyS?1:0)-(keys.ArrowUp||keys.KeyW?1:0);const l=Math.hypot(kx,ky);if(l){kx/=l;ky/=l}updStick()}
// original arcade-style sound effects (WebAudio)
let AC=null,muted=false;
function audioInit(){if(!AC){try{AC=new(window.AudioContext||window.webkitAudioContext)()}catch(e){}}if(AC&&AC.state==='suspended')AC.resume()}
function tone(f,d,type,v,slide,delay){if(!AC||muted)return;const t=AC.currentTime+(delay||0),o=AC.createOscillator(),gn=AC.createGain();o.type=type||'square';o.frequency.setValueAtTime(f,t);if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(30,f+slide),t+d);gn.gain.setValueAtTime(v||.07,t);gn.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(gn);gn.connect(AC.destination);o.start(t);o.stop(t+d+.03)}
const SFX={jump:()=>tone(300,.14,'square',.06,260),land:()=>tone(140,.1,'triangle',.12,-70),coin:()=>{tone(880,.07,'square',.05);tone(1320,.1,'square',.05,0,.06)},
 bail:()=>tone(220,.45,'sawtooth',.09,-170),bump:()=>tone(90,.12,'triangle',.14,-30),gate:()=>tone(620,.1,'triangle',.1,260),miss:()=>tone(160,.2,'sawtooth',.07,-60),
 trick:n=>{for(let i=0;i<Math.min(5,n+1);i++)tone(500+i*160,.1,'square',.06,0,i*.07)},medal:m=>{[0,1,2,3].forEach(i=>tone(440*Math.pow(1.26,i+m),.16,'square',.07,0,i*.11))},
 buy:()=>{tone(660,.08,'square',.06);tone(990,.14,'square',.06,0,.08)},warn:()=>{tone(300,.2,'sawtooth',.07,-100);tone(300,.2,'sawtooth',.07,-100,.25)},buzz:()=>tone(95+Math.random()*10,.1,'sawtooth',.025),tick:()=>tone(880,.05,'square',.04),kick:()=>tone(180,.08,'triangle',.1,90)};
