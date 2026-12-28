// Skater physics: a point mass that rides the surface, flies off lips and drops back in.
const G=13,VMAX=10.8,vmax=()=>spot.vmax||VMAX,STEP=1/240;
const S={x:0,y:0,z:0,vx:0,vy:0,vz:0,h:0,mode:'ground',spin:0,air:0,up:[0,0,1],flip:null,grab:null,held:0,prep:0,bail:0,rail:null,gt:0,cool:0,z0:0,peak:0,inv:0,done:[],sx0:0,sy0:0,free:false,side:1,kgap:0,push:0,armed:false};
const line={pts:0,n:0,t:0};
const speed=()=>Math.hypot(S.vx,S.vy,S.vz);
function normal(){const[a,b]=grad(S.x,S.y),l=Math.hypot(a,b,1);return[-a/l,-b/l,1/l]}
function spawn(){const[x,y,h]=spot.start;Object.assign(S,{x,y,z:ground(x,y),vx:Math.cos(h)*3,vy:Math.sin(h)*3,vz:0,h,mode:'ground',spin:0,air:0,up:[0,0,1],flip:null,grab:null,prep:0,bail:0,rail:null,cool:0,inv:.5,done:[]});line.pts=line.n=0;camX=camY=null;resetAnim()}
function addTrick(name,pts){line.pts+=pts;line.n++;line.t=2.4;toast(name)}
function wipeout(){if(S.bail>0)return;S.bail=1.15;S.mode='ground';S.vx=S.vy=S.vz=0;S.z=ground(S.x,S.y);S.flip=S.grab=S.rail=null;S.done=[];S.spin=0;line.pts=line.n=0;toast('Slam!');SFX.bail()}
function takeOff(){S.mode='air';S.air=0;S.spin=0;S.z0=S.peak=S.z;S.flip=S.grab=null;S.done=[];S.prep=0;S.rail=null;S.sx0=IN.sx;S.sy0=IN.sy;S.free=false} // a stick held through takeoff only spins once it moves
function launchLip(){ // leaving a bowl wall: drop back in, or clear a spine into the next bowl
 const[ux,uy]=lipOut(S.x,S.y),far=ground(S.x+ux*1.5,S.y+uy*1.5)<-.3;if(S.prep>0){S.vz+=2.1;SFX.pop()}
 const T=2*S.vz/G,out=S.vx*ux+S.vy*uy,want=far?Math.max(1.7/T,out*.8):-.6/T;S.vx+=ux*(want-out);S.vy+=uy*(want-out);takeOff()}
function tryRail(){ // ledge edges, rails and coping
 if(S.cool>0)return false;const vh=Math.hypot(S.vx,S.vy);
 for(const r of spot.lines){const dx=r[3]-r[0],dy=r[4]-r[1],L=Math.hypot(dx,dy),ux=dx/L,uy=dy/L,t=(S.x-r[0])*ux+(S.y-r[1])*uy;if(t<-.1||t>L-.2)continue;const px=r[0]+ux*t,py=r[1]+uy*t,z=lerp(r[2],r[5],t/L);
  if(S.mode==='air'&&S.vz<1&&Math.hypot(S.x-px,S.y-py)<.42&&S.z-z<.22&&S.z-z>-.25){const a=S.vx*ux+S.vy*uy;if(Math.abs(a)<vh*.6||vh<1.5)continue;finishAir();S.mode='grind';S.rail={r,L,t:Math.max(t,0),dir:Math.sign(a),s:Math.max(4,vh)};S.gt=0;return true}}
 if(IN.trickHeld&&spot.pits.length&&Math.abs(S.z)<.45&&(S.mode==='ground'||S.vz<1)){const d=inDist(S.x,S.y);if(d>-.3&&d<.45){const[ux,uy]=lipOut(S.x,S.y),a=-S.vx*uy+S.vy*ux;if(Math.abs(a)>1.3){if(S.mode==='air')finishAir();S.mode='grind';S.rail={cop:1,dir:Math.sign(a),s:clamp(speed(),4.5,8)};S.gt=0;S.grab=null;return true}}}
 return false}
function endGrind(jump){const r=S.rail,p=Math.round(120+S.gt*320);S.cool=.45;addTrick(r.cop?'Coping grind':S.gt>.9?'Long grind':'50-50',p);
 if(r.cop){const[ux,uy]=lipOut(S.x,S.y);S.x-=ux*.3;S.y-=uy*.3;S.vx-=ux*1.4;S.vy-=uy*1.4;S.z=ground(S.x,S.y);if(jump){S.z=Math.max(S.z,.02);S.vz=4.4;takeOff()}else{S.vz=0;S.mode='ground';S.rail=null}}
 else{S.vz=jump?4.7:1;takeOff()}if(jump)SFX.pop()}
const SPINP=[0,150,400,800,1500,2500,4000];
function finishAir(){ // names and scores everything done in the air
 const n=Math.min(6,Math.round(Math.abs(S.spin)/Math.PI)),h=S.peak-S.z0,t=S.done.slice();let pts=S.done.reduce((a,b)=>a+b[1],0);
 if(S.grab){pts+=100+S.grab.t*350;t.push([S.grab.name])}if(n)pts+=SPINP[n];if(h>1)pts+=h*90;
 const name=[n?n*180+'':'',...t.map(q=>q[0])].filter(Boolean).join(' ');if(name)addTrick(name,Math.round(pts));else if(h>1.1)addTrick('Big air',Math.round(pts));if(name||h>1.1)SFX.trick(n+t.length+1);S.done=[];S.spin=0;S.grab=S.flip=null}
function land(z){
 const n0=S.vz;S.z=z;if(S.flip){wipeout();return}
 const[a,b,c]=normal();let s=speed();const dot=S.vx*a+S.vy*b+S.vz*c;S.vx-=dot*a;S.vy-=dot*b;S.vz-=dot*c;const s2=speed();
 const vh=Math.hypot(S.vx,S.vy);if(vh>1&&S.air>.3){let e=angDiff(S.h,Math.atan2(S.vy,S.vx));if(Math.abs(e)>Math.PI/2)e-=Math.sign(e)*Math.PI;if(Math.abs(e)>1){wipeout();return}}
 if(c<.9&&s2>.5){const k=Math.min(s*.96,vmax()*1.1)/s2;if(k>1&&k<1.6){S.vx*=k;S.vy*=k;S.vz*=k}}
 finishAir();S.mode='ground';if(n0<-2)SFX.land();dust(4)}
const PUMP=3.4,KICKV=2.3,KICKGAP=.5; // speed added per kick, and the shortest time between kicks while the button is held
function kick(){S.kgap=KICKGAP;S.push=.2;AN.kick=0;SFX.push()}
function trickInput(dt){ // the Kick button: pushes on the ground, flips and grabs in the air, grinds at the lip
 S.kgap=Math.max(0,S.kgap-dt);if(IN.trick)S.armed=S.mode==='air';
 if(S.mode!=='air'){S.held=0;if((IN.trick||IN.trickHeld)&&S.kgap<=0&&S.mode==='ground'&&S.bail<=0&&S.up[2]>.93)kick();return}
 if(IN.trickHeld){S.held+=dt;if(S.held>.17&&!S.grab&&!S.flip&&S.air>.08)S.grab={t:0,name:IN.turn<-.3?'Melon':IN.turn>.3?'Stalefish':S.z-S.z0>1.3?'Method':'Indy'};if(S.grab)S.grab.t+=dt}
 if(IN.trickUp){if(S.grab){S.done.push([S.grab.name,100+S.grab.t*350]);S.grab=null}else if(!S.flip&&S.armed&&S.held<=.17){const again=S.done.length>0,[n,p,r,y]=IN.turn<-.3?['Heelflip',220,-1,0]:IN.turn>.3?['Pop shuvit',180,0,1]:again?['360 flip',420,1,2]:['Kickflip',200,1,0];S.flip={t:0,n,p,r,y};SFX.flip()}S.held=0}
 if(S.flip){S.flip.t+=dt/.36;if(S.flip.t>=1){S.done.push([S.flip.n,S.flip.p]);S.flip=null}}}
function stickTurn(n,s,dt){ // how hard to pivot, -1 to 1, to bring travel round to where the stick points on screen
 const a=IN.sx,b=IN.sy/KY;let x=(a+b)/2,y=(b-a)/2,q=x*n[0]+y*n[1],z=-q*n[2];x-=q*n[0];y-=q*n[1];const l=Math.hypot(x,y,z)||1;x/=l;y/=l;z/=l;const level=n[2]>.96;
 if(level&&s<2){S.vx+=x*5*IN.mag*dt;S.vy+=y*5*IN.mag*dt;if(s<.8)return 0} // a gentle roll from standstill; Kick gives real speed
 const f=[S.vx/s,S.vy/s,S.vz/s],sn=n[0]*(f[1]*z-f[2]*y)+n[1]*(f[2]*x-f[0]*z)+n[2]*(f[0]*y-f[1]*x),e=Math.atan2(sn,f[0]*x+f[1]*y+f[2]*z);
 if(!level)return .85*IN.mag*sn; // on a wall, straight back down is left alone so the wall can do its work
 if(Math.abs(e)<2.7)S.side=Math.sign(e)||1;return IN.mag*(Math.abs(e)<2.7?clamp(e*3,-1,1):S.side)}
function step(dt){
 S.cool=Math.max(0,S.cool-dt);S.prep=Math.max(0,S.prep-dt);S.inv=Math.max(0,S.inv-dt);
 if(S.bail>0){S.bail-=dt;IN.jump=false;if(S.bail<=0)S.inv=.6;return}
 if(S.mode==='grind'){const r=S.rail;S.gt+=dt;let hx,hy;
  if(r.cop){const[ux,uy]=lipOut(S.x,S.y);hx=-uy*r.dir;hy=ux*r.dir;const d=inDist(S.x,S.y);S.x+=hx*r.s*dt+ux*d;S.y+=hy*r.s*dt+uy*d;S.z=.04;S.vz=0;r.s-=.9*dt}
  else{const q=r.r;hx=(q[3]-q[0])/r.L*r.dir;hy=(q[4]-q[1])/r.L*r.dir;r.t+=r.dir*r.s*dt;const k=clamp(r.t/r.L,0,1);S.x=lerp(q[0],q[3],k);S.y=lerp(q[1],q[4],k);S.z=lerp(q[2],q[5],k)+.04}
  S.vx=hx*r.s;S.vy=hy*r.s;const e=angDiff(Math.atan2(hy,hx),S.h);S.h+=(Math.abs(e)>Math.PI/2?angDiff(e,Math.PI):e)*Math.min(1,14*dt);S.up=[0,0,1];
  if(IN.jump){IN.jump=false;endGrind(true)}else if(r.cop?(!IN.trickHeld&&S.gt>.15||r.s<2.5||S.gt>4):(r.t<=0&&r.dir<0||r.t>=r.L&&r.dir>0))endGrind(false);return}
 if(tryRail())return;
 if(S.mode==='ground'){
  const n=normal();S.vz-=G*dt;let k=S.vx*n[0]+S.vy*n[1]+S.vz*n[2];S.vx-=k*n[0];S.vy-=k*n[1];S.vz-=k*n[2];
  let s=speed();
  const tn=IN.turn||(IN.mag?stickTurn(n,s,dt):0);
  if(tn){ // pivot: turn the direction of travel around the surface normal, or the board itself when stopped
   if(s<.5)S.h+=tn*3.6*dt;
   else{const a=tn*lerp(3.7,2.7,clamp((s-3)/6,0,1))*dt,c=Math.cos(a),d=Math.sin(a),{vx,vy,vz}=S;S.vx=vx*c+(n[1]*vz-n[2]*vy)*d;S.vy=vy*c+(n[2]*vx-n[0]*vz)*d;S.vz=vz*c+(n[0]*vy-n[1]*vx)*d}}
  if(n[2]<.96&&s>1){const f=1+PUMP*(spot.pump||1)*Math.max(0,1-s/(vmax()*.94))*dt/s;S.vx*=f;S.vy*=f;S.vz*=f} // pumping the walls builds speed by itself
  if(S.push>0){S.push-=dt;const a=KICKV/.2*dt*Math.max(0,1-speed()/(vmax()*.92));if(speed()<.4){const kx=Math.cos(S.h),ky=Math.sin(S.h);S.vx+=kx*(a+.3);S.vy+=ky*(a+.3)}else{const f=1+a/speed();S.vx*=f;S.vy*=f;S.vz*=f}}
  if(spot.cruise&&n[2]>.96&&inDist(S.x,S.y)<0)cruise(dt);
  const dr=1-.07*dt;S.vx*=dr;S.vy*=dr;S.vz*=dr;s=speed();
  if(IN.jump){IN.jump=false;if(n[2]<.8&&S.vz>.8)S.prep=.6;else{S.vx+=n[0]*2;S.vy+=n[1]*2;S.vz+=4.9;SFX.pop();takeOff();S.z+=.03;return}}
  const vh=Math.hypot(S.vx,S.vy);if(vh>.4){let e=angDiff(Math.atan2(S.vy,S.vx),S.h);if(Math.abs(e)>Math.PI/2)e=angDiff(e,Math.PI);S.h+=e*Math.min(1,16*dt)}
  for(let i=0;i<3;i++)S.up[i]=lerp(S.up[i],n[i],Math.min(1,14*dt));
  const d0=inDist(S.x,S.y),nx=S.x+S.vx*dt,ny=S.y+S.vy*dt;if(!move(nx,ny))return;
  const gz=ground(S.x,S.y),bz=S.z+S.vz*dt,drop=S.z-gz;
  if(d0>0&&d0<.4&&inDist(S.x,S.y)<=0&&S.vz>2){S.z=.02;launchLip();return}
  if(bz>gz+.004&&(S.vz>.9&&grad(S.x,S.y).every(v=>Math.abs(v)<.05)||drop>.12)){S.z=Math.max(bz,gz+.01);takeOff();return}
  S.z=gz;const m=normal();k=S.vx*m[0]+S.vy*m[1]+S.vz*m[2];S.vx-=k*m[0];S.vy-=k*m[1];S.vz-=k*m[2];const f=s/(speed()||1);if(f<4){S.vx*=f;S.vy*=f;S.vz*=f}}
 else{S.air+=dt;S.vz-=G*dt;S.z+=S.vz*dt;S.peak=Math.max(S.peak,S.z);
  const turn=Math.abs(IN.turn)>.3&&S.air>.06?IN.turn*8.6:0;S.h+=turn*dt;S.spin+=turn*dt;
  let gz=ground(S.x,S.y);const h=S.z-gz,T=(S.vz+Math.sqrt(Math.max(0,S.vz*S.vz+2*G*h)))/G;
  if(T<.3){const va=Math.atan2(S.vy,S.vx);let e=angDiff(va,S.h);if(Math.abs(e)>Math.PI/2)e=angDiff(e,Math.PI);const a=clamp(e,-1,1)*Math.min(1,(turn?5:14)*dt);S.h+=a;S.spin+=a}
  const n=normal(),k=Math.min(1,(T<.35?10:2.5)*dt);for(let i=0;i<3;i++)S.up[i]=lerp(S.up[i],T<.35?n[i]:i===2?1:0,k);
  if(!move(S.x+S.vx*dt,S.y+S.vy*dt))return;gz=ground(S.x,S.y);if(S.z<=gz&&S.vz<gradRise()){IN.jump=false;land(gz)}}}
const gradRise=()=>{const[a,b]=grad(S.x,S.y);return S.vx*a+S.vy*b+.5};
function move(nx,ny){ // stops at the edge of the spot and at box sides
 if(bounds(nx,ny)<.3){const e=.05;let a=bounds(S.x+e,S.y)-bounds(S.x-e,S.y),b=bounds(S.x,S.y+e)-bounds(S.x,S.y-e);const l=Math.hypot(a,b)||1;a/=l;b/=l;const k=S.vx*a+S.vy*b;if(k<0){if(k<-3)SFX.bump();S.vx-=1.35*k*a;S.vy-=1.35*k*b}nx=S.x+S.vx*STEP;ny=S.y+S.vy*STEP;if(bounds(nx,ny)<bounds(S.x,S.y)&&bounds(nx,ny)<.3){nx=S.x+a*.01;ny=S.y+b*.01}}
 for(const q of spot.solid){const a=nx-q[0],b=ny-q[1],l=Math.hypot(a,b);if(l<q[2]&&S.z<1.3&&l>0){const k=(S.vx*a+S.vy*b)/l;if(k<0){if(k<-2)SFX.bump();S.vx-=1.3*k*a/l;S.vy-=1.3*k*b/l}nx=q[0]+a/l*q[2];ny=q[1]+b/l*q[2]}}
 if(ground(nx,ny)-S.z>.17){const v=speed();if(v>7.5&&S.inv<=0&&S.mode==='ground'){wipeout();return false}if(v>2)SFX.bump();
  if(ground(nx,S.y)-S.z>.17)S.vx*=-.35;else if(ground(S.x,ny)-S.z>.17)S.vy*=-.35;else{S.vx*=-.35;S.vy*=-.35}return true}
 S.x=nx;S.y=ny;return true}
function cruise(dt){ // the walkway keeps you rolling and gently follows the path while no arrow is held
 let s=speed();if(s<.4&&!IN.mag){S.vx+=Math.cos(S.h)*2*dt;S.vy+=Math.sin(S.h)*2*dt;return}
 if(s<spot.cruise){const f=1+1.5*dt/s;S.vx*=f;S.vy*=f}
 if(IN.turn||IN.mag)return;const e=.05,d=bounds(S.x,S.y),along=Math.atan2(pathY(S.x+e)-pathY(S.x-e),2*e),a=Math.atan2(S.vy,S.vx);let k=angDiff(along,a);if(Math.abs(k)>Math.PI/2)k=angDiff(k,Math.PI);
 const gx=(bounds(S.x+e,S.y)-bounds(S.x-e,S.y))/(2*e),gy=(bounds(S.x,S.y+e)-bounds(S.x,S.y-e))/(2*e),onPath=Math.abs(S.y-pathY(S.x))<PATHW+.1,out=S.vx*gx+S.vy*gy<-.15;
 const r=onPath?(d<1.1&&out?5:Math.abs(k)<.6?1.3:0):0;if(!r)return;const t=clamp(k,-1,1)*Math.min(1,r*dt),c=Math.cos(t),q=Math.sin(t),{vx,vy}=S;S.vx=vx*c-vy*q;S.vy=vx*q+vy*c}
let puffs=[];function dust(n){for(let i=0;i<n;i++)puffs.push({x:S.x+(Math.random()-.5)*.5,y:S.y+(Math.random()-.5)*.5,z:S.z+.05,t:0})}
// drawing
const unit=v=>{const l=Math.hypot(...v)||1;return v.map(q=>q/l)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function hidden(){if(S.mode==='ground'||S.z<0){for(let t=.3;t<4;t+=.2)if(ground(S.x+t,S.y+t)>S.z+.5+t*2*KY/KZ)return true}return false}
function drawBoard(o,f,n,roll){const r=cross(n,f),c=Math.cos(roll),s=Math.sin(roll),R=r.map((v,i)=>v*c+n[i]*s),N=n.map((v,i)=>v*c-r[i]*s),at=(a,b,k)=>P(o[0]+f[0]*a+R[0]*b+N[0]*k,o[1]+f[1]*a+R[1]*b+N[1]*k,o[2]+f[2]*a+R[2]*b+N[2]*k);
 for(const a of[-.36,.36])for(const b of[-.13,.13]){const p=at(a,b,.07);g.fillStyle='#fff8ea';g.beginPath();g.arc(p[0],p[1],U*.075,0,TAU);g.fill()}
 const e=[];for(const[a,b,k]of[[-.62,-.1,.24],[-.42,-.17,.15],[.42,-.17,.15],[.62,-.1,.24],[.62,.1,.24],[.42,.17,.15],[-.42,.17,.15],[-.62,.1,.24]])e.push(at(a,b,k));poly(e,Math.cos(roll)<0?C.coral:C.yellow);g.strokeStyle='#c4952a';g.lineWidth=U*.03;g.stroke()}
// animation: springy crouch, push kicks, carve lean, eased arms. Visual only, it never changes the physics.
const AN={cr:.06,crv:0,lean:0,kick:-1,va:0,mode:'ground',vz:0,arms:[[.3,-.7],[-.3,-.7]],hx:0,look:0};
const resetAnim=()=>Object.assign(AN,{cr:.06,crv:0,lean:0,kick:-1,mode:'ground',vz:0});
const KICK=.6; // seconds for one push: step down, sweep back, step up
function animate(dt){
 if(dt<=0)return;const v=speed(),n=S.up,flatG=S.mode==='ground'&&n[2]>.96&&S.bail<=0,vh=Math.hypot(S.vx,S.vy);
 // push kicks
 if(AN.kick>=0){AN.kick+=dt/KICK;if(!flatG||AN.kick>=1){AN.kick=-1}}
 // crouch spring: absorb landings, pump down the walls, stand tall going up
 let t=.06;if(S.mode==='grind')t=.15;else if(S.mode==='air')t=S.grab?.27:S.flip?.2:S.vz>1.5?.03:S.z-ground(S.x,S.y)<.7?.03:.15;else if(S.prep>0)t=.27;else if(n[2]<.95)t=S.vz<-.5?.21:S.vz>.5?.03:.12;else if(v>7.6)t=.15;
 if(AN.mode==='air'&&S.mode==='ground')AN.crv+=clamp(-AN.vz*.42,.5,3);if(AN.mode==='ground'&&S.mode==='air')AN.crv-=1.6;
 for(let k=0;k<2;k++){AN.crv+=((t-AN.cr)*190-AN.crv*19)*dt/2;AN.cr=clamp(AN.cr+AN.crv*dt/2,-.03,.33)}
 // lean into carves
 let w=0;if(S.mode==='ground'&&vh>1.2){const a=Math.atan2(S.vy,S.vx);w=clamp(angDiff(a,AN.va)/dt,-5,5);AN.va=a;w*=-(Math.sin(a)+Math.cos(a))/1.42*Math.min(1,v/6)*.11*n[2]}
 AN.lean=lerp(AN.lean,clamp(w,-.36,.36),Math.min(1,8*dt));
 AN.mode=S.mode;AN.vz=S.vz}
const ease=t=>t*t*(3-2*t);
function limb(a,b,L,sign){ // two-bone joint between a and b
 const dx=b[0]-a[0],dy=b[1]-a[1],d=Math.min(Math.hypot(dx,dy)||.01,L*1.99),h=Math.sqrt(Math.max(0,L*L-d*d/4)),l=Math.hypot(dx,dy)||.01;return[(a[0]+b[0])/2+dy/l*h*sign,(a[1]+b[1])/2-dx/l*h*sign]}
function drawSkater(tm,dt){
 const gz=ground(S.x,S.y),ht=S.z-gz;blob(S.x,S.y,gz,.42*(1-Math.min(.45,ht*.12)),.24);
 if(S.bail<=0&&S.inv>0&&(tm*12|0)%2)return;g.save();if(hidden())g.globalAlpha=.6;
 const n=unit(S.up);let f=[Math.cos(S.h),Math.sin(S.h),0];const q=f[0]*n[0]+f[1]*n[1];f=unit([f[0]-q*n[0],f[1]-q*n[1],-q*n[2]]);const o=[S.x,S.y,S.z],r=cross(n,f);
 const down=S.bail>0,fl=S.flip,k=down?1.15-S.bail:0,up=down?ease(clamp((k-.72)/.4,0,1)):0; // up: getting back to the feet
 if(down){const a=ease(Math.min(1,k/.5))*(1-up),bx=S.x+f[0]*a*1.3+r[0]*a*.5,by=S.y+f[1]*a*1.3+r[1]*a*.5;drawBoard([bx,by,ground(bx,by)+Math.sin(Math.min(1,k/.4)*Math.PI)*.5],f,n,k<.4?k/.4*TAU:0)}
 else{let bf=f;if(fl&&fl.y){const a=fl.t*fl.y*Math.PI;bf=f.map((v,i)=>v*Math.cos(a)+r[i]*Math.sin(a))}
  let bn=n;if(S.mode==='air'&&!fl&&S.air<.22&&S.up[2]>.9){const a=Math.sin(S.air/.22*Math.PI)*.45;const F=bf.map((v,i)=>v*Math.cos(a)+n[i]*Math.sin(a));bn=n.map((v,i)=>v*Math.cos(a)-bf[i]*Math.sin(a));bf=F} // nose up as the tail pops
  if(S.mode==='grind'){const a=Math.sin(tm*17)*.05;bf=unit(bf.map((v,i)=>v+r[i]*a))}
  drawBoard([o[0],o[1],o[2]-(fl?Math.sin(fl.t*Math.PI)*.06:0)],bf,bn,fl?fl.r*fl.t*TAU:0)}
 // the body is drawn flat, turned along the surface normal
 const b0=P(...o),b1=P(o[0]+n[0],o[1]+n[1],o[2]+n[2]),side=Math.sign(f[0]-f[1])||1,s=U*1.05;let ang=Math.atan2(b1[0]-b0[0],-(b1[1]-b0[1]))+AN.lean,lift=0;
 if(S.mode==='grind')ang+=Math.sin(tm*9)*.07;
 if(down){const t=Math.min(1,k/.5);ang=side*(t<1?(TAU+1.5)*(1-(1-t)*(1-t)):1.5*(1-up));lift=Math.sin(Math.min(1,k/.42)*Math.PI)*.55}
 const local=(p)=>{const x=p[0]-b0[0],y=p[1]-b0[1],c=Math.cos(-ang),d=Math.sin(-ang);return[(x*c-y*d)/s*side,(x*d+y*c)/s]};
 const on=(a,b,z)=>local(P(o[0]+f[0]*a+r[0]*b+n[0]*z,o[1]+f[1]*a+r[1]*b+n[1]*z,o[2]+f[2]*a+r[2]*b+n[2]*z));
 let cr=AN.cr,hipX=0,front=on(.27,0,.2),back=on(-.3,0,.2),kn=-1,arms;
 if(fl){const a=Math.sin(fl.t*Math.PI);front=[front[0]*.8+.02,front[1]-.22*a];back=[back[0]*.8-.02,back[1]-.2*a]}
 if(AN.kick>=0&&!down){ // back foot: down beside the board, sweep, return
  const t=AN.kick,near=r[0]+r[1]>0?1:-1;let a,z;if(t<.22){const e=ease(t/.22);a=lerp(-.3,.22,e);z=lerp(.2,.02,e)+Math.sin(e*Math.PI)*.1}else if(t<.62){a=lerp(.22,-.72,(t-.22)/.4);z=.02}else{const e=ease((t-.62)/.38);a=lerp(-.72,-.3,e);z=lerp(.02,.2,e)+Math.sin(e*Math.PI)*.2}
  const w=t<.22?t/.22:t<.62?1:1-(t-.62)/.38;back=on(a,near*.27*w,z);front=on(lerp(.27,.12,w),0,.2);cr+=.07*w;hipX=.07*w;kn=t>.2&&t<.66?1:-1}
 if(down){front=[.16,-.05-.12*Math.sin(k*13)*(1-up)*(k<.6)];back=[-.16,-.05+.1*Math.sin(k*11)*(1-up)*(k<.6)];cr=lerp(.12,.05,up)}
 const base=down?-.52:-.64,breathe=S.mode==='ground'&&speed()<.6?Math.sin(tm*3)*.012:0,hip=[hipX,base+cr+breathe],lean=cr*.9+hipX*1.6,sh=hip[1]-.46;
 const sw=AN.kick>=0?Math.sin((AN.kick-.1)*TAU):0,wv=Math.sin(tm*4)*.02;
 if(down)arms=up>.3?[[.3,sh+.34],[-.3,sh+.34]]:[[.42,sh-.1+Math.sin(k*19)*.12],[-.42,sh+Math.cos(k*17)*.12]];
 else if(S.grab)arms=[on(.1,0,.2),[-.42,sh-.3]];
 else if(S.mode==='air')arms=S.vz>0?[[.36,sh-.2],[-.4,sh-.26]]:[[.48,sh+.02],[-.48,sh-.04]];
 else if(S.mode==='grind'){const a=Math.sin(tm*9)*.13;arms=[[.48,sh+.04+a],[-.48,sh+.02-a]]}
 else if(AN.kick>=0)arms=[[.16-sw*.26,sh+.32-Math.abs(sw)*.06],[-.12+sw*.3,sh+.3-Math.abs(sw)*.08]];
 else{const c=clamp((cr-.05)*2.2+Math.abs(AN.lean)*1.2,0,1);arms=[[lerp(.29,.46,c),lerp(sh+.34,sh+.12,c)+wv],[lerp(-.31,-.48,c),lerp(sh+.32,sh+.06,c)-wv]]}
 const e=Math.min(1,(dt||.016)*16);for(const i of[0,1])for(const j of[0,1])AN.arms[i][j]=lerp(AN.arms[i][j],arms[i][j],e);
 g.translate(b0[0],b0[1]-lift*U);g.rotate(ang);g.scale(s*side,s);g.lineCap='round';g.lineJoin='round';
 const leg=(foot,hx,sg,col)=>{const h=[hip[0]+hx,hip[1]],m=limb(h,foot,.275,sg);g.strokeStyle=col;g.lineWidth=.145;g.beginPath();g.moveTo(h[0],h[1]);g.lineTo(m[0],m[1]);g.lineTo(foot[0],foot[1]);g.stroke();g.strokeStyle='#fff8ea';g.lineWidth=.1;g.beginPath();g.moveTo(foot[0]-.05,foot[1]+.035);g.lineTo(foot[0]+.09,foot[1]+.035);g.stroke()};
 const armAt=i=>{const a=AN.arms[i],x=lean+(i?-.15:.15),y=sh+.1,m=limb([x,y],a,.2,i?1:-1);g.strokeStyle=shade(C.teal,.82);g.lineWidth=.125;g.beginPath();g.moveTo(x,y);g.lineTo(m[0],m[1]);g.lineTo(a[0],a[1]);g.stroke();g.fillStyle='#f2c9a4';g.beginPath();g.arc(a[0],a[1],.065,0,TAU);g.fill()};
 leg(front,.07,1,C.ink);leg(back,-.07,kn,shade(C.ink,1.25));armAt(1);
 g.save();g.translate(hip[0],hip[1]);g.transform(1,0,-(lean-hip[0])/.46,1,0,0);g.fillStyle=C.teal;rr(-.21,-.52,.42,.58,.12);g.fillStyle=shade(C.teal,.86);rr(.05,-.52,.16,.58,.08);g.restore();armAt(0);
 AN.look=lerp(AN.look,clamp(-ang*.55,-.5,.5),e);const hx=lean*1.25,hy=sh-.22;g.save();g.translate(hx,hy+.1);g.rotate(down?0:AN.look*side);g.translate(-hx,-hy-.1);
 g.fillStyle='#f2c9a4';g.beginPath();g.arc(hx,hy,.23,0,TAU);g.fill();g.fillStyle=C.ink;if(down&&k<.75){g.fillRect(hx+.01,hy+.03,.08,.025);g.fillRect(hx+.13,hy+.03,.08,.025)}else{const bl=tm%3.7<.1?.015:.06;g.fillRect(hx+.03,hy+.01,.045,bl);g.fillRect(hx+.14,hy+.01,.045,bl)}
 g.fillStyle=C.coral;g.beginPath();g.arc(hx,hy-.04,.255,Math.PI,TAU);g.fill();rr(hx-.26,hy-.07,.54,.08,.04);g.fillStyle=shade(C.coral,.84);g.beginPath();g.arc(hx,hy-.04,.255,-.9,0);g.lineTo(hx+.12,hy-.04);g.fill();g.restore();g.restore()}
