// Skater physics: a point mass that rides the surface, flies off lips and drops back in.
const G=13,VMAX=10.8,STEP=1/240;
const S={x:0,y:0,z:0,vx:0,vy:0,vz:0,h:0,mode:'ground',spin:0,air:0,up:[0,0,1],flip:null,grab:null,held:0,prep:0,bail:0,rail:null,gt:0,cool:0,z0:0,peak:0,inv:0,done:[]};
const line={pts:0,n:0,t:0};
const speed=()=>Math.hypot(S.vx,S.vy,S.vz);
function normal(){const[a,b]=grad(S.x,S.y),l=Math.hypot(a,b,1);return[-a/l,-b/l,1/l]}
function spawn(){const[x,y,h]=spot.start;Object.assign(S,{x,y,z:ground(x,y),vx:Math.cos(h)*3,vy:Math.sin(h)*3,vz:0,h,mode:'ground',spin:0,air:0,up:[0,0,1],flip:null,grab:null,prep:0,bail:0,rail:null,cool:0,inv:.5,done:[]});line.pts=line.n=0;camX=camY=null}
const stickWorld=()=>{let a=IN.sx,b=IN.sy/KY;const x=(a+b)/2,y=(b-a)/2,l=Math.hypot(x,y)||1;return[x/l,y/l]};
function addTrick(name,pts){line.pts+=pts;line.n++;line.t=2.4;toast(name)}
function wipeout(){if(S.bail>0)return;S.bail=1.15;S.mode='ground';S.vx=S.vy=S.vz=0;S.z=ground(S.x,S.y);S.flip=S.grab=S.rail=null;S.done=[];S.spin=0;line.pts=line.n=0;toast('Slam!');SFX.bail()}
function takeOff(){S.mode='air';S.air=0;S.spin=0;S.z0=S.peak=S.z;S.flip=S.grab=null;S.done=[];S.prep=0;S.rail=null}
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
 if(c<.9&&s2>.5){const k=Math.min(s*.96,VMAX*1.1)/s2;if(k>1&&k<1.6){S.vx*=k;S.vy*=k;S.vz*=k}}
 finishAir();S.mode='ground';if(n0<-2)SFX.land();dust(4)}
function trickInput(dt){
 if(S.mode!=='air'){S.held=0;return}
 if(IN.trickHeld){S.held+=dt;if(S.held>.17&&!S.grab&&!S.flip&&S.air>.08){const a=Math.abs(IN.sx)>Math.abs(IN.sy);S.grab={t:0,name:IN.mag<.35?'Indy':a?(IN.sx<0?'Melon':'Stalefish'):(IN.sy<0?'Nosegrab':'Method')}}if(S.grab)S.grab.t+=dt}
 if(IN.trickUp){if(S.grab){S.done.push([S.grab.name,100+S.grab.t*350]);S.grab=null}else if(!S.flip&&S.held<=.17){const a=Math.abs(IN.sx)>Math.abs(IN.sy);const[n,p,r,y]=IN.mag<.35?['Kickflip',200,1,0]:a?(IN.sx<0?['Heelflip',220,-1,0]:['Pop shuvit',180,0,1]):(IN.sy<0?['360 flip',420,1,2]:['Varial flip',300,1,1]);S.flip={t:0,n,p,r,y};SFX.flip()}S.held=0}
 if(S.flip){S.flip.t+=dt/.36;if(S.flip.t>=1){S.done.push([S.flip.n,S.flip.p]);S.flip=null}}}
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
  const n=normal(),[wx,wy]=stickWorld();S.vz-=G*dt;let k=S.vx*n[0]+S.vy*n[1]+S.vz*n[2];S.vx-=k*n[0];S.vy-=k*n[1];S.vz-=k*n[2];
  let s=speed();
  if(IN.mag>0){let q=wx*n[0]+wy*n[1],tx=wx-q*n[0],ty=wy-q*n[1],tz=-q*n[2];const l=Math.hypot(tx,ty,tz)||1;tx/=l;ty/=l;tz/=l;
   if(s<.8){const a=5*IN.mag*dt;S.vx+=tx*a;S.vy+=ty*a;S.vz+=tz*a}
   else{const fx=S.vx/s,fy=S.vy/s,fz=S.vz/s,c=tx*fx+ty*fy+tz*fz,t=3.4*IN.mag*s*dt;S.vx+=(tx-c*fx)*t;S.vy+=(ty-c*fy)*t;S.vz+=(tz-c*fz)*t;
    let ns=s;if(c>0)ns+=c*IN.mag*7*Math.max(0,1-s/VMAX)*dt;else if(n[2]>.96)ns-=-c*IN.mag*5*dt;if(n[2]<.97)ns+=2.2*IN.mag*Math.max(0,1-s/VMAX)*dt;
    const f=ns/(speed()||1);S.vx*=f;S.vy*=f;S.vz*=f}}
  else if(n[2]<.95&&s>1&&s<6.5){const f=1+.5*dt/s;S.vx*=f;S.vy*=f;S.vz*=f} // a little free pump keeps you rolling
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
  const turn=Math.abs(IN.sx)>.4&&S.air>.06?Math.sign(IN.sx)*(Math.abs(IN.sx)-.2)/.8*8.6:0;S.h+=turn*dt;S.spin+=turn*dt;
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
let puffs=[];function dust(n){for(let i=0;i<n;i++)puffs.push({x:S.x+(Math.random()-.5)*.5,y:S.y+(Math.random()-.5)*.5,z:S.z+.05,t:0})}
// drawing
const unit=v=>{const l=Math.hypot(...v)||1;return v.map(q=>q/l)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function hidden(){if(S.mode==='ground'||S.z<0){for(let t=.3;t<4;t+=.2)if(ground(S.x+t,S.y+t)>S.z+.5+t*2*KY/KZ)return true}return false}
function drawBoard(o,f,n,roll){const r=cross(n,f),c=Math.cos(roll),s=Math.sin(roll),R=r.map((v,i)=>v*c+n[i]*s),N=n.map((v,i)=>v*c-r[i]*s),at=(a,b,k)=>P(o[0]+f[0]*a+R[0]*b+N[0]*k,o[1]+f[1]*a+R[1]*b+N[1]*k,o[2]+f[2]*a+R[2]*b+N[2]*k);
 for(const a of[-.36,.36])for(const b of[-.13,.13]){const p=at(a,b,.07);g.fillStyle='#fff8ea';g.beginPath();g.arc(p[0],p[1],U*.075,0,TAU);g.fill()}
 const e=[];for(const[a,b,k]of[[-.62,-.1,.24],[-.42,-.17,.15],[.42,-.17,.15],[.62,-.1,.24],[.62,.1,.24],[.42,.17,.15],[-.42,.17,.15],[-.62,.1,.24]])e.push(at(a,b,k));poly(e,Math.cos(roll)<0?C.coral:C.yellow);g.strokeStyle='#c4952a';g.lineWidth=U*.03;g.stroke()}
function drawSkater(tm){
 const gz=ground(S.x,S.y),ht=S.z-gz;blob(S.x,S.y,gz,.42*(1-Math.min(.45,ht*.12)),.24);
 if(S.bail<=0&&S.inv>0&&(tm*12|0)%2)return;g.save();if(hidden())g.globalAlpha=.6;
 const n=unit(S.up);let f=[Math.cos(S.h),Math.sin(S.h),0];const q=f[0]*n[0]+f[1]*n[1];f=unit([f[0]-q*n[0],f[1]-q*n[1],-q*n[2]]);const o=[S.x,S.y,S.z];
 const down=S.bail>0,fl=S.flip;
 if(down){const k=1.15-S.bail;drawBoard([S.x+Math.min(.9,k*2),S.y-.4,ground(S.x+.9,S.y-.4)],[1,0,0],[0,0,1],0)}
 else{let bf=f;if(fl&&fl.y){const a=fl.t*fl.y*Math.PI,r=cross(n,f);bf=f.map((v,i)=>v*Math.cos(a)+r[i]*Math.sin(a))}const hop=fl?Math.sin(fl.t*Math.PI)*-.05:0;drawBoard([o[0],o[1],o[2]+hop],bf,n,fl?fl.r*fl.t*TAU:0)}
 // body is drawn flat, tilted along the surface normal
 const b0=P(...o),b1=P(o[0]+n[0],o[1]+n[1],o[2]+n[2]);let ang=Math.atan2(b1[0]-b0[0],-(b1[1]-b0[1]));if(down)ang=1.45;
 const side=Math.sign(f[0]-f[1])||1,cr=S.grab?.24:S.mode==='air'?.1:S.prep>0?.2:.05+Math.min(.1,(1-n[2])*.3),s=U*1.05,lift=fl?.16*Math.sin(fl.t*Math.PI):0;
 g.translate(b0[0],b0[1]);g.rotate(ang);g.scale(s*side,s);g.translate(0,down?.05:-.15-lift);
 const hipY=-.44+cr,sp=.12+.13*Math.abs(f[0]-f[1])/1.42;g.lineCap='round';g.lineJoin='round';
 g.strokeStyle=C.ink;g.lineWidth=.15;g.beginPath();g.moveTo(-sp,0);g.lineTo(-.09-cr*.4,hipY*.55);g.lineTo(-.07,hipY);g.moveTo(sp,0);g.lineTo(.11+cr*.9,hipY*.55);g.lineTo(.07,hipY);g.stroke();
 const lean=cr*.5,sh=hipY-.46;g.strokeStyle=shade(C.teal,.82);g.lineWidth=.13;const wv=Math.sin(tm*5)*.03;
 const arms=S.grab?[[.3,-.02],[-.4,sh-.25]]:S.mode==='air'?[[.44,sh-.08],[-.44,sh-.12]]:S.mode==='grind'?[[.46,sh+.06],[-.46,sh+.02]]:[[.34,sh+.3+wv],[-.36,sh+.26-wv]];
 for(const a of arms){g.beginPath();g.moveTo(lean+Math.sign(a[0])*.16,sh+.1);g.lineTo(a[0],a[1]);g.stroke();g.fillStyle='#f2c9a4';g.beginPath();g.arc(a[0],a[1],.065,0,TAU);g.fill()}
 g.save();g.translate(lean*.5,hipY);g.transform(1,0,-lean,1,0,0);g.fillStyle=C.teal;rr(-.21,-.52,.42,.58,.12);g.fillStyle=shade(C.teal,.86);rr(.05,-.52,.16,.58,.08);g.restore();
 const hy=sh-.24,hx=lean*1.3;g.fillStyle='#f2c9a4';g.beginPath();g.arc(hx,hy,.23,0,TAU);g.fill();g.fillStyle=C.ink;g.fillRect(hx+.03,hy+.01,.045,.06);g.fillRect(hx+.14,hy+.01,.045,.06);
 g.fillStyle=C.coral;g.beginPath();g.arc(hx,hy-.04,.255,Math.PI,TAU);g.fill();rr(hx-.26,hy-.07,.54,.08,.04);g.fillStyle=shade(C.coral,.84);g.beginPath();g.arc(hx,hy-.04,.255,-.9,0);g.lineTo(hx+.12,hy-.04);g.fill();g.restore()}
