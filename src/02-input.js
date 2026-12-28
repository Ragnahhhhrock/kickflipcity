// Input: a control stick on touch screens (left and right buttons with a mouse), Kick pushes and does tricks, Jump jumps.
// Keyboard: left/right arrows (or A/D), Space to kick, up arrow (or W, J, Enter) to jump.
const IN={turn:0,sx:0,sy:0,mag:0,jump:false,trick:false,trickHeld:false,trickUp:false};
const keys={},ctl=$('ctl'),pad=$('pad'),padSides=[$('bL'),$('bR')];let padId=null,padSide=0;
function setPad(side){padSide=side;padSides[0].classList.toggle('on',side<0);padSides[1].classList.toggle('on',side>0)}
// The stick rests bottom left and moves to wherever the thumb lands on the left side. The skater turns toward where it points.
const STICK=52,nub=$('nub'),knob=nub.firstElementChild;let stickId=null,ox=0,oy=0,cx=0,cy=0;
const restStick=()=>{stickId=null;IN.sx=IN.sy=IN.mag=0;nub.classList.remove('on');nub.style.transform=knob.style.transform=''};
ctl.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'||stickId!==null||e.target!==ctl||e.clientX>innerWidth*.6)return;audioInit();stickId=e.pointerId;ox=cx=e.clientX;oy=cy=e.clientY;nub.classList.add('on');try{ctl.setPointerCapture(e.pointerId)}catch(_){}e.preventDefault()});
ctl.addEventListener('pointermove',e=>{if(e.pointerId===stickId){cx=e.clientX;cy=e.clientY}});
for(const t of['pointerup','pointercancel','lostpointercapture'])ctl.addEventListener(t,e=>{if(e.pointerId===stickId)restStick()});
function readStick(){ // the base trails a thumb that drags past the rim
 const l=Math.hypot(cx-ox,cy-oy);if(l>STICK*1.4){ox+=(cx-ox)/l*(l-STICK*1.4);oy+=(cy-oy)/l*(l-STICK*1.4)}
 const x=cx-ox,y=cy-oy,d=Math.hypot(x,y),k=d>STICK?STICK/d:1,m=d<8?0:Math.min(1,(d-8)/(STICK-14));IN.mag=m;IN.sx=d?x/d*m:0;IN.sy=d?y/d*m:0;
 nub.style.transform=`translate(${ox-nub.offsetLeft-60}px,${oy-nub.offsetTop-60}px)`;knob.style.transform=`translate(${x*k}px,${y*k}px)`}
const releaseInput=()=>{padId=null;setPad(0);restStick();IN.turn=0;IN.jump=IN.trick=IN.trickHeld=IN.trickUp=false;for(const k in keys)keys[k]=0};
// both arrows are one pad, so a thumb can slide from one to the other without lifting
const padAt=e=>{const r=pad.getBoundingClientRect();setPad(e.clientX<r.left+r.width/2?-1:1)};
pad.addEventListener('pointerdown',e=>{audioInit();padId=e.pointerId;padAt(e);try{pad.setPointerCapture(e.pointerId)}catch(_){}e.preventDefault()});
pad.addEventListener('pointermove',e=>{if(e.pointerId===padId)padAt(e)});
for(const t of['pointerup','pointercancel','lostpointercapture'])pad.addEventListener(t,e=>{if(e.pointerId===padId){padId=null;setPad(0)}});
function hold(id,down,up){const b=$(id);b.addEventListener('pointerdown',e=>{audioInit();b.classList.add('on');try{b.setPointerCapture(e.pointerId)}catch(_){}down();e.preventDefault()});for(const t of['pointerup','pointercancel'])b.addEventListener(t,()=>{b.classList.remove('on');up()})}
const trickDown=()=>{IN.trick=IN.trickHeld=true},trickUp=()=>{if(IN.trickHeld)IN.trickUp=true;IN.trickHeld=false};
hold('bJ',()=>{IN.jump=true},()=>{});hold('bK',trickDown,trickUp);
const JUMP=['ArrowUp','KeyW','KeyJ','Enter'];
addEventListener('keydown',e=>{if(state!=='skate')return;if(/^(Arrow|Space)/.test(e.code))e.preventDefault();if(e.repeat)return;keys[e.code]=1;audioInit();if(JUMP.includes(e.code))IN.jump=true;if(e.code==='Space')trickDown()});
addEventListener('keyup',e=>{keys[e.code]=0;if(e.code==='Space')trickUp()});
function readInput(dt){if(stickId!==null){readStick();if(S.mode==='air'&&Math.hypot(IN.sx-S.sx0,IN.sy-S.sy0)>.4)S.free=true;IN.turn=S.mode==='air'&&S.free?IN.sx:0;return}if(S.mode==='air')S.free=true;
 const k=(keys.ArrowRight||keys.KeyD?1:0)-(keys.ArrowLeft||keys.KeyA?1:0),t=k||padSide;IN.turn+=clamp(t-IN.turn,-dt*(t?11:16),dt*(t?11:16))} // eased, so a tap is a small correction
