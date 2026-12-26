// Skater physics shared by the city and every park event.
const S={x:0,y:0,z:0,vz:0,h:0,v:0,air:false,spin:0,tAir:0,bail:0,lean:0,combo:0,vzG:0,inv:0};
const gear=()=>({vmax:6.6+.9*save.gear.board,turn:3.8+.8*save.gear.wheels,jump:5.4+.4*save.gear.trucks,spin:560+90*save.gear.trucks});
let MODE=null; // current ground/score hooks: {ground(x,y), score(n), onLand(info), blocked(x,y,z)}
const stickWorld=()=>{const wx=(IN.sx+2*IN.sy)/2,wy=(2*IN.sy-IN.sx)/2,l=Math.hypot(wx,wy)||1;return[wx/l,wy/l]};
let popT=0;const popEl=$('pop');
function pop(txt,col,big){popEl.textContent=txt;popEl.style.color=col||GOLD;popEl.style.fontSize=big?'54px':'34px';popEl.classList.remove('go');void popEl.offsetWidth;popEl.classList.add('go')}
const SPINPTS=[0,100,300,600,1500];
function spinPts(n){return n<5?SPINPTS[n]:1500+(n-4)*1000}
function resetSkater(x,y,h){Object.assign(S,{x,y,h,z:MODE.ground(x,y),vz:0,v:0,air:false,spin:0,tAir:0,bail:0,lean:0,vzG:0,inv:1.2});cam.x=x;cam.y=y;cam.z=S.z}
function bail(t){if(S.bail>0)return;S.bail=t;S.v=0;S.combo=0;S.spin=0;S.air=false;S.z=MODE.ground(S.x,S.y);S.vz=0;cam.shake=.5;SFX.bail();if(MODE.onBail)MODE.onBail()}
function launch(vz){S.air=true;S.vz=vz;S.spin=0;S.tAir=0}
function land(){
 const n=Math.round(S.spin/180),err=Math.abs(S.spin-n*180),an=Math.abs(n);S.air=false;S.vz=0;
 const clean=err<=58;let pts=0,txt='';
 if(!clean){bail(1.3);pop('WIPEOUT','#ff4a6a');if(MODE.onLand)MODE.onLand({clean:false,n:an,t:S.tAir});S.spin=0;return}
 S.combo=an>0||S.tAir>.7?S.combo+1:0;const mult=1+.25*Math.min(S.combo-1<0?0:S.combo-1,8);
 if(S.tAir>.6)pts+=Math.round(S.tAir*60);pts+=spinPts(an);pts=Math.round(pts*mult);
 if(pts>0){MODE.score(pts);const deg=an*180;pop(an>0?`${deg}°  +${fmt(pts)}`:`AIR +${fmt(pts)}`,an>=4?PINK:an>=2?GOLD:CYAN,an>=4);if(an>0)SFX.trick(an)}
 SFX.land();S.spin=0;if(MODE.onLand)MODE.onLand({clean:true,n:an,t:S.tAir,pts});S.tAir=0}
// horizontal movement for free-roaming modes. cfg: {idle:coast fraction, accel, auto}
function moveFree(dt,cfg){
 const gr=gear();
 if(S.bail>0){S.bail-=dt;S.v=0;return}
 const [wx,wy]=stickWorld(),act=IN.mag>.15;
 if(IN.kick&&!S.air&&!cfg.noKick){S.v=Math.min(gr.vmax*1.45,Math.max(S.v,2)+3.2);S.kicked=.45;SFX.kick()}
 if(!S.air){if(act){const d=angDiff(Math.atan2(wy,wx),S.h),mx=gr.turn*dt*(.55+.45*IN.mag);S.h+=clamp(d,-mx,mx);S.lean=lerp(S.lean,clamp(d*1.5,-1,1),.25)}else S.lean*=.88;
  const vt=cfg.vt!==undefined?cfg.vt:(act?gr.vmax*(.65+.35*IN.mag):gr.vmax*cfg.idle);S.kicked=Math.max(0,(S.kicked||0)-dt);if(S.v>vt)S.v+=(vt-S.v)*Math.min(1,(S.kicked>0?.35:2.2)*dt);else S.v+=(vt-S.v)*Math.min(1,(cfg.accel||3)*dt)}
 const vx=Math.cos(S.h)*S.v,vy=Math.sin(S.h)*S.v,r=.28;let hit=false;
 const ok=(x,y)=>!MODE.blocked(x+r,y+r,S.z)&&!MODE.blocked(x-r,y+r,S.z)&&!MODE.blocked(x+r,y-r,S.z)&&!MODE.blocked(x-r,y-r,S.z);
 let nx=S.x+vx*dt;if(ok(nx,S.y))S.x=nx;else hit=true;
 let ny=S.y+vy*dt;if(ok(S.x,ny))S.y=ny;else hit=true;
 if(hit&&S.v>3.5){S.v*=.45;cam.shake=Math.max(cam.shake,.25);SFX.bump()}else if(hit)S.v*=.8}
function vertical(dt){
 const gz=MODE.ground(S.x,S.y),gr=gear();
 if(S.bail>0)S.inv=Math.max(S.inv,.3);
 if(IN.edge&&!S.air&&S.bail<=0&&!MODE.noHop){launch(gr.jump+(S.vzG>1.5?2.6:0));SFX.jump()}
 if(S.air){S.vz-=16*dt;S.z+=S.vz*dt;S.tAir+=dt;
  if(Math.abs(IN.sx)>.22&&S.bail<=0)S.spin+=Math.sign(IN.sx)*(Math.abs(IN.sx)>.6?1:.6)*gr.spin*dt;
  if(S.z<=gz&&S.vz<0){S.z=gz;land()}}
 else{if(gz<S.z-.2&&S.vzG>1.5&&S.bail<=0){launch(S.vzG);S.vzG=0}
  else{S.vzG=lerp(S.vzG,(gz-S.z)/dt,.5);S.z=gz}}
 S.inv=Math.max(0,S.inv-dt)}
function camFollow(dt,lead){const f=1-Math.pow(.0015,dt),ax=S.x+Math.cos(S.h)*S.v*lead,ay=S.y+Math.sin(S.h)*S.v*lead;
 cam.x+=(ax-cam.x)*f;cam.y+=(ay-cam.y)*f;const gz=MODE.ground(S.x,S.y);cam.z+=((S.air?Math.max(gz,S.z*.5):S.z)-cam.z)*f;
 cam.shake=Math.max(0,cam.shake-dt*2);cam.sx=(Math.random()-.5)*cam.shake*12;cam.sy=(Math.random()-.5)*cam.shake*12}
// skater sprite (original look: pink hoodie, cyan cap, orange board)
function drawSkater(){
 const x=S.x,y=S.y,gz=MODE.ground(x,y);if(S.inv>0&&((S.inv*14)|0)%2&&S.bail<=0)return;
 let sh=P(x,y,gz);g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.ellipse(sh[0],sh[1],U*.42*(1-Math.min(.5,(S.z-gz)*.08)),U*.2,0,0,TAU);g.fill();
 const A=S.h+S.spin*Math.PI/180,ca=Math.cos(A),sa=Math.sin(A),bz=S.z+.12;
 const bd=S.bail>0?(S.bail*8):0,bl=.5,bw=.17;
 const bc=[[ca*bl-sa*bw,sa*bl+ca*bw],[ca*bl+sa*bw,sa*bl-ca*bw],[-ca*bl+sa*bw,-sa*bl-ca*bw],[-ca*bl-sa*bw,-sa*bl+ca*bw]];
 if(S.bail>0){ // tumbling: board slides off, rider on the ground
  const bx=x-Math.cos(S.h)*.9,by=y-Math.sin(S.h)*.9,p0=P(bx,by,gz+.1);poly([P(bx+bc[0][0],by+bc[0][1],gz+.1),P(bx+bc[1][0],by+bc[1][1],gz+.1),P(bx+bc[2][0],by+bc[2][1],gz+.1),P(bx+bc[3][0],by+bc[3][1],gz+.1)],'#ff8a2a',INK,2);
  const a=P(x,y,gz+.25),b=P(x+Math.cos(S.h)*.5,y+Math.sin(S.h)*.5,gz+.35);g.lineWidth=U*.3;g.lineCap='round';g.strokeStyle='#2b3a8a';g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke();
  g.strokeStyle=PINK;g.beginPath();g.moveTo(b[0],b[1]);g.lineTo(b[0]+Math.sin(bd)*U*.3,b[1]-U*.3);g.stroke();g.fillStyle='#ffd7b0';g.beginPath();g.arc(b[0]+Math.sin(bd)*U*.3,b[1]-U*.55,U*.17,0,TAU);g.fill();g.fillStyle=CYAN;g.fillRect(b[0]+Math.sin(bd)*U*.3-U*.17,b[1]-U*.72,U*.34,U*.1);return}
 poly(bc.map(c=>P(x+c[0],y+c[1],bz)),'#ff8a2a',INK,2);
 // wheels hint
 const ps=P(x,y,bz),fa=P(x+ca*.34,y+sa*.34,bz),fb=P(x-ca*.34,y-sa*.34,bz);
 const lean=S.lean*.12,hx=x-sa*lean,hy=y+ca*lean,hip=P(hx,hy,S.z+.75),sd=P(x+(-sa)*.0,y+ca*0,0);
 g.lineCap='round';g.lineWidth=U*.17;g.strokeStyle='#2b3a8a';
 g.beginPath();g.moveTo(fa[0],fa[1]);g.lineTo(hip[0],hip[1]);g.moveTo(fb[0],fb[1]);g.lineTo(hip[0],hip[1]);g.stroke();
 const sh2=P(hx,hy,S.z+1.3);g.lineWidth=U*.34;g.strokeStyle=PINK;g.beginPath();g.moveTo(hip[0],hip[1]);g.lineTo(sh2[0],sh2[1]);g.stroke();
 const a1=P(hx-sa*.5,hy+ca*.5,S.z+(S.air?1.55:1.0)),a2=P(hx+sa*.5,hy-ca*.5,S.z+(S.air?1.55:1.0));g.lineWidth=U*.12;g.strokeStyle='#ffd7b0';
 g.beginPath();g.moveTo(sh2[0],sh2[1]);g.lineTo(a1[0],a1[1]);g.moveTo(sh2[0],sh2[1]);g.lineTo(a2[0],a2[1]);g.stroke();
 const hd=P(hx,hy,S.z+1.62);g.fillStyle='#ffd7b0';g.beginPath();g.arc(hd[0],hd[1],U*.19,0,TAU);g.fill();g.strokeStyle=INK;g.lineWidth=2;g.stroke();
 g.fillStyle=CYAN;g.beginPath();g.arc(hd[0],hd[1]-U*.04,U*.2,Math.PI,TAU);g.fill();g.fillRect(hd[0]-U*.2,hd[1]-U*.06,U*.3+ca*U*.15,U*.07);
 if(S.air&&S.bail<=0){const deg=Math.round(S.spin/10)*10,err=Math.abs(S.spin-Math.round(S.spin/180)*180),ok=err<=58;if(Math.abs(S.spin)>30){g.font=`700 italic ${U*.55|0}px "Chakra Petch",system-ui`;g.textAlign='center';g.lineWidth=4;g.strokeStyle=INK;g.fillStyle=ok?GREEN:'#ff6a7a';const t=Math.abs(deg)+'°';g.strokeText(t,hd[0],hd[1]-U*.6);g.fillText(t,hd[0],hd[1]-U*.6)}}
}
