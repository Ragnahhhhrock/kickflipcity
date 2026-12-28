// Input: phone tilt acts as a thumb stick; dragging anywhere is the fallback; keyboard on desktop.
const IN={sx:0,sy:0,mag:0,jump:false,trick:false,trickHeld:false,trickUp:false};
let stickId=null,ox=0,oy=0,cx=0,cy=0;const keys={},ctl=$('ctl'),nub=$('nub');
const releaseInput=()=>{stickId=null;IN.jump=IN.trick=IN.trickHeld=IN.trickUp=false;nub.hidden=true;for(const k in keys)keys[k]=0};
ctl.addEventListener('pointerdown',e=>{audioInit();if(stickId!==null||e.target!==ctl)return;stickId=e.pointerId;ox=cx=e.clientX;oy=cy=e.clientY;try{ctl.setPointerCapture(e.pointerId)}catch(_){}e.preventDefault()});
ctl.addEventListener('pointermove',e=>{if(e.pointerId===stickId){cx=e.clientX;cy=e.clientY}});
for(const t of['pointerup','pointercancel','lostpointercapture'])ctl.addEventListener(t,e=>{if(e.pointerId===stickId){stickId=null;nub.hidden=true}});
function hold(id,down,up){const b=$(id);b.addEventListener('pointerdown',e=>{audioInit();b.classList.add('on');try{b.setPointerCapture(e.pointerId)}catch(_){}down();e.preventDefault();e.stopPropagation()});for(const t of['pointerup','pointercancel'])b.addEventListener(t,()=>{b.classList.remove('on');up()})}
const trickDown=()=>{IN.trick=IN.trickHeld=true},trickUp=()=>{if(IN.trickHeld)IN.trickUp=true;IN.trickHeld=false};
hold('bJ',()=>{IN.jump=true},()=>{});hold('bT',trickDown,trickUp);
addEventListener('keydown',e=>{if(e.repeat){if(/^(Arrow|Space)/.test(e.code)&&state==='skate')e.preventDefault();return}keys[e.code]=1;if(state!=='skate')return;audioInit();if(e.code==='Space')IN.jump=true;if(e.code==='KeyX'||e.code==='ShiftLeft')trickDown();if(/^(Arrow|Space)/.test(e.code))e.preventDefault()});
addEventListener('keyup',e=>{keys[e.code]=0;if(e.code==='KeyX'||e.code==='ShiftLeft')trickUp()});

let tiltOn=false,tiltWanted=store.get('kfc-tilt',1)!==0,tiltAsked=false,tiltSeen=false,tiltListen=false,tG=0,tB=0,tG0=0,tB0=0,tCal=0,tiltFirst=true,tiltMsg='';
function onTilt(e){if(e.gamma==null&&e.beta==null)return;tiltSeen=true;tG=e.gamma||0;tB=e.beta||0;if(tiltFirst){tG0=tG;tB0=tB;tiltFirst=false;tCal=6}else if(tCal>0){tG0=lerp(tG0,tG,.4);tB0=lerp(tB0,tB,.4);tCal--}}
function tiltRecenter(){tG0=tG;tB0=tB;tCal=5}
function tiltUI(msg){if(msg!==undefined)tiltMsg=msg;$('tiltBtn').hidden=!tiltOn;const b=$('tiltT');if(b){b.textContent=tiltWanted?'Steering: tilt':'Steering: touch';$('tnote').textContent=tiltMsg}}
async function enableTilt(){tiltAsked=true;if(!tiltWanted){tiltOn=false;tiltUI('');return}
 try{const D=window.DeviceOrientationEvent;if(D&&typeof D.requestPermission==='function'&&await D.requestPermission()!=='granted'){tiltOn=false;tiltUI('Motion access is off. Drag to steer.');return}
  if(!tiltListen){addEventListener('deviceorientation',onTilt);tiltListen=true}
  tiltOn=true;tiltSeen=false;tiltFirst=true;tiltUI('');setTimeout(()=>{if(tiltOn&&!tiltSeen){tiltOn=false;tiltUI('No tilt sensor. Drag to steer.')}},1800)}
 catch(e){tiltOn=false;tiltUI('Tilt unavailable. Drag to steer.')}}
function toggleTilt(){tiltWanted=!tiltWanted;store.set('kfc-tilt',tiltWanted?1:0);if(tiltWanted)enableTilt();else{tiltOn=false;tiltUI('')}}
// iOS only allows the motion prompt from a tap, so ask when a spot is picked.
function readInput(){
 let x=(keys.ArrowRight||keys.KeyD?1:0)-(keys.ArrowLeft||keys.KeyA?1:0),y=(keys.ArrowDown||keys.KeyS?1:0)-(keys.ArrowUp||keys.KeyW?1:0),R=1,D=.1;
 if(stickId!==null){R=54;D=7;x=cx-ox;y=cy-oy;const l=Math.hypot(x,y);if(l>R*1.4){ox+=x/l*(l-R*1.4);oy+=y/l*(l-R*1.4)}
  nub.hidden=false;const k=l>R?R/l:1;nub.style.transform=`translate(${ox}px,${oy}px)`;nub.firstElementChild.style.transform=`translate(${x*k}px,${y*k}px)`}
 else if(!x&&!y&&tiltOn){const a=(screen.orientation&&screen.orientation.angle)||window.orientation||0,tx=tG-tG0,ty=tB-tB0;R=15;D=2.5;
  if(a===90){x=ty;y=-tx}else if(a===270||a===-90){x=-ty;y=tx}else if(a===180){x=-tx;y=-ty}else{x=tx;y=ty}}
 const l=Math.hypot(x,y),m=l<D?0:Math.min(1,(l-D)/(R-D));IN.sx=l?x/l*m:0;IN.sy=l?y/l*m:0;IN.mag=m}
