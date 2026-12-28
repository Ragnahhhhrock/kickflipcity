// Input: floating thumb stick (rests bottom left, follows the thumb), Jump and Trick buttons; keyboard on desktop.
const IN={sx:0,sy:0,mag:0,jump:false,trick:false,trickHeld:false,trickUp:false};
let stickId=null,ox=0,oy=0,cx=0,cy=0;const keys={},ctl=$('ctl'),nub=$('nub');
const restStick=()=>{stickId=null;nub.classList.remove('on');nub.style.transform=nub.firstElementChild.style.transform=''};
const releaseInput=()=>{restStick();IN.jump=IN.trick=IN.trickHeld=IN.trickUp=false;for(const k in keys)keys[k]=0};
ctl.addEventListener('pointerdown',e=>{audioInit();if(stickId!==null||e.target!==ctl)return;stickId=e.pointerId;nub.classList.add('on');ox=cx=e.clientX;oy=cy=e.clientY;try{ctl.setPointerCapture(e.pointerId)}catch(_){}e.preventDefault()});
ctl.addEventListener('pointermove',e=>{if(e.pointerId===stickId){cx=e.clientX;cy=e.clientY}});
for(const t of['pointerup','pointercancel','lostpointercapture'])ctl.addEventListener(t,e=>{if(e.pointerId===stickId)restStick()});
function hold(id,down,up){const b=$(id);b.addEventListener('pointerdown',e=>{audioInit();b.classList.add('on');try{b.setPointerCapture(e.pointerId)}catch(_){}down();e.preventDefault();e.stopPropagation()});for(const t of['pointerup','pointercancel'])b.addEventListener(t,()=>{b.classList.remove('on');up()})}
const trickDown=()=>{IN.trick=IN.trickHeld=true},trickUp=()=>{if(IN.trickHeld)IN.trickUp=true;IN.trickHeld=false};
hold('bJ',()=>{IN.jump=true},()=>{});hold('bT',trickDown,trickUp);
addEventListener('keydown',e=>{if(e.repeat){if(/^(Arrow|Space)/.test(e.code)&&state==='skate')e.preventDefault();return}keys[e.code]=1;if(state!=='skate')return;audioInit();if(e.code==='Space')IN.jump=true;if(e.code==='KeyX'||e.code==='ShiftLeft')trickDown();if(/^(Arrow|Space)/.test(e.code))e.preventDefault()});
addEventListener('keyup',e=>{keys[e.code]=0;if(e.code==='KeyX'||e.code==='ShiftLeft')trickUp()});

function readInput(){
 let x=(keys.ArrowRight||keys.KeyD?1:0)-(keys.ArrowLeft||keys.KeyA?1:0),y=(keys.ArrowDown||keys.KeyS?1:0)-(keys.ArrowUp||keys.KeyW?1:0),R=1,D=.1;
 if(stickId!==null){R=54;D=7;x=cx-ox;y=cy-oy;const l=Math.hypot(x,y);if(l>R*1.4){ox+=x/l*(l-R*1.4);oy+=y/l*(l-R*1.4)}
  const k=l>R?R/l:1;nub.style.transform=`translate(${ox-nub.offsetLeft-60}px,${oy-nub.offsetTop-60}px)`;nub.firstElementChild.style.transform=`translate(${x*k}px,${y*k}px)`}
 const l=Math.hypot(x,y),m=l<D?0:Math.min(1,(l-D)/(R-D));IN.sx=l?x/l*m:0;IN.sy=l?y/l*m:0;IN.mag=m}
