// Four skate-park events. Each: title, how-to, medal scores, init/update/ground/ents.
let E=null; // active event state
const CHK=(tx,ty,a,b)=>(tx+ty)&1?a:b;
const EV={
slalom:{title:'Cone Alley',tip:'Carve through every gate. Missing one costs 2 seconds. Finish before the clock ends.',limit:34,medals:[600,1000,1400],
 init(){E.gates=[];for(let i=0;i<10;i++)E.gates.push({x:14+i*11,y:4.2*Math.sin(i*1.25),done:0});E.fin=130;E.hits=0;resetSkater(0,0,0)},
 ground:()=>0,blocked:(x,y)=>Math.abs(y)>9,
 update(dt){moveFree(dt,{idle:.85,accel:3.5});const px=S.x-Math.cos(S.h)*S.v*dt;
  for(const q of E.gates)if(!q.done&&px<q.x&&S.x>=q.x){if(Math.abs(S.y-q.y)<2.1){q.done=1;E.hits++;E.score+=100;SFX.gate();pop('GATE +100',CYAN)}else{q.done=2;E.t+=2;SFX.miss();pop('MISSED +2s','#ff6a7a')}}
  if(S.x>=E.fin)E.finish=1;
  for(const q of E.gates)if(!q.done&&S.x>q.x+1.5){q.done=2;E.t+=2;SFX.miss();pop('MISSED +2s','#ff6a7a')}},
 bonus:()=>Math.round(Math.max(0,E.limit-E.t)*40),
 tile:(tx,ty)=>Math.abs(ty+.5)>9?[70,40,90]:(tx>=129&&tx<=130?(ty&1?[255,255,255]:[30,30,40]):CHK(tx,ty,[80,72,124],[72,64,114])),
 ents(L){for(const q of E.gates){L.push([q.x+q.y-2.1,()=>pole(q.x,q.y-2.1,q.done===1?GREEN:q.done===2?'#ff4a6a':PINK)]);L.push([q.x+q.y+2.1,()=>pole(q.x,q.y+2.1,q.done===1?GREEN:q.done===2?'#ff4a6a':PINK)])}}},
downhill:{title:'Steep Street',tip:'Race down the slope. Steer straight downhill to build speed, dodge cones and barrels, hit the kickers for air.',limit:40,medals:[900,1500,2100],
 init(){E.obs=[];for(let i=0;i<60;i++){const x=14+i*3.6+Math.random()*2;E.obs.push({x,y:rnd(-5.5,5.5),t:Math.random()<.5?0:1,hit:0})}
  E.kick=[];for(let i=1;i<5;i++)E.kick.push({x0:i*44,x1:i*44+4,y0:-1.5,y1:1.5,d:0,h:1.1});E.fin=225;resetSkater(0,0,0)},
 ground:(x,y)=>{let z=-.16*Math.min(x,240);for(const r of E.kick){const q=rampZ(r,x,y);if(q>0)z+=q}return z},
 blocked:(x,y)=>Math.abs(y)>7||x<-2,
 update(dt){const c=Math.cos(S.h);moveFree(dt,{vt:S.bail>0?0:clamp(S.v+(6*c-1.2-(IN.mag>.15?0:0))*dt*(c>.25?1:-.7),3,gear().vmax*1.7),accel:30});
  for(const o of E.obs)if(!o.hit&&Math.hypot(o.x-S.x,o.y-S.y)<.75&&S.z<MODE.ground(o.x,o.y)+.6){o.hit=1;S.v*=.35;cam.shake=.4;SFX.bump();pop('OUCH','#ff6a7a')}
  if(S.x>=E.fin)E.finish=1},
 bonus:()=>600+Math.round(Math.max(0,E.limit-E.t)*80),
 tile:(tx,ty)=>Math.abs(ty+.5)>7?[70,40,90]:(tx>=224&&tx<=225?(ty&1?[255,255,255]:[30,30,40]):CHK(tx,ty,[70,86,130],[62,78,122])),
 ents(L){for(const o of E.obs)L.push([o.x+o.y,()=>obstacle(o)]);for(const r of E.kick)L.push([r.x1+r.y1-1,()=>rampDraw(r,[255,210,63],-.16*r.x0)])}},
jump:{title:'Sky Kicker',tip:'Roll in, hit the big kicker, tap JUMP at the lip for extra pop, then spin and land straight. Three tries.',limit:60,medals:[1000,1700,2500],
 init(){E.try=0;E.dist=[];E.state='run';E.wait=0;E.k={x0:0,x1:5.5,y0:-3,y1:3,d:0,h:3.4};resetSkater(-32,0,0)},
 ground:(x,y)=>{const q=rampZ(E.k,x,y);return q>0?q:0},blocked:(x,y,z)=>Math.abs(y)>8||x<-36||(x<=0&&x>-.5&&z<.3&&0),
 update(dt){const gr=gear();
  if(E.state==='run'){moveFree(dt,{vt:S.bail>0?0:Math.min(gr.vmax*1.9,S.v+9*dt),accel:40})
   if(S.air)E.state='air'}
  else if(E.state==='air'){moveFree(dt,{vt:S.v,accel:0});if(!S.air&&S.bail<=0){E.state='land';E.wait=1.4;const d=Math.max(0,S.x-5.5);E.dist.push(d);const p=Math.round(d*22);E.score+=p;E.last=d;pop(`${d.toFixed(1)} m  +${p}`,GOLD)}else if(S.bail>0){E.state='land';E.wait=1.8;E.dist.push(0);E.last=0}}
  else{S.v*=Math.pow(.2,dt);moveFree(dt,{vt:0,accel:2});S.bail=Math.max(0,S.bail-0);E.wait-=dt;if(E.wait<=0){E.try++;if(E.try>=3)E.finish=1;else{E.state='run';resetSkater(-32,0,0)}}}},
 bonus:()=>0,
 tile:(tx,ty)=>Math.abs(ty+.5)>8?[70,40,90]:(tx>=5&&tx<60&&tx%5===0?[255,255,255]:CHK(tx,ty,[110,96,70],[100,88,64])),
 ents(L){L.push([E.k.x1+E.k.y1-1,()=>rampDraw(E.k,[255,138,42],0)])},
 hud:()=>`TRY ${Math.min(3,E.try+1)}/3`},
ramp:{title:'Bowl Yard',tip:'Pump the half-pipe automatically. Tap JUMP at each lip for height, then hold the stick left or right to spin. Land straight.',limit:36,medals:[2000,3400,5000],
 init(){resetSkater(0,0,0);S.y=-1;E.vy=9;E.vx=0;E.out=1;E.jt=0;S.h=Math.PI/2},
 ground:(x,y)=>{const d=Math.abs(y)-4;if(d<=0)return 0;return 3.4*Math.pow(Math.min(d,3.2)/3.2,2)},blocked:()=>false,
 update(dt){const gr=gear();let G=14;
  if(S.bail>0){S.bail-=dt;E.vy*=Math.pow(.3,dt)}
  if(!S.air&&S.bail<=0){ // slide along profile: gravity down the wall, auto pump on flat
   const d=Math.abs(S.y)-4,sl=d>0?2*3.4*Math.min(d,3.2)/(3.2*3.2)*Math.sign(S.y):0;E.vy-=G*sl*dt*.9;
   if(Math.abs(S.y)<4){const t=10.5+gr.vmax*.18;if(Math.abs(E.vy)<t)E.vy+=Math.sign(E.vy||1)*10*dt}
   if(Math.abs(S.y)>=7.2&&Math.sign(E.vy)===Math.sign(S.y)){const up=Math.abs(E.vy)*2.1+(S.vzG>-1?0:0);S.air=true;S.vz=Math.min(up,12)+(IN.jump||E.jt>0?3:0);S.spin=0;S.tAir=0;E.out=Math.sign(S.y);E.vy=-E.out*1.2;SFX.jump()}
   E.jt=Math.max(0,(E.jt||0)-dt)}
  if(IN.edge)E.jt=.25;
  S.y+=E.vy*dt;
  if(S.air&&S.y*E.out<5.6){S.y=E.out*5.6}
  if(!S.air&&S.bail<=0&&IN.mag>.15)E.vx=lerp(E.vx,stickWorld()[0]*5,.1);else E.vx*=.98;
  S.x=clamp(S.x+E.vx*dt,-16,16);S.v=Math.abs(E.vy);S.h=E.vy>0?Math.PI/2:-Math.PI/2;S.lean=0;
  if(S.air)E.vy=-E.out*Math.max(.8,Math.abs(E.vy))},
 bonus:()=>0,
 tile:(tx,ty)=>{const a=Math.abs(ty+.5);if(a>10.7)return[70,40,90];if(a>8.2)return[150,150,190];if(a>7.2)return[63,224,255];if(a>4)return[70+(a-4)*20,80+(a-4)*22,170+(a-4)*14];return CHK(tx,ty,[58,56,110],[52,50,104])},
 ents(L){},hud:()=>''}
};
EV.ramp.landFix=function(){const d=Math.abs(S.y)-4;const e=Math.sign(S.y)||E.out;const gz=MODE.ground(S.x,S.y);E.vy=-e*Math.sqrt(2*14*Math.max(0,gz))*.95-(gz<.1?9:0)};
function pole(x,y,c){const a=P(x,y,0),b=P(x,y,1.9);g.strokeStyle=INK;g.lineWidth=U*.14;g.lineCap='round';g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke();g.strokeStyle=c;g.lineWidth=U*.09;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke();g.fillStyle=c;g.beginPath();g.moveTo(b[0],b[1]);g.lineTo(b[0]+U*.55,b[1]+U*.15);g.lineTo(b[0],b[1]+U*.35);g.fill()}
function obstacle(o){if(o.hit&&o.t===0){const a=P(o.x,o.y,0);g.fillStyle='#ff7a1a';g.beginPath();g.ellipse(a[0]+U*.3,a[1],U*.18,U*.08,0,0,TAU);g.fill();return}
 const z=MODE.ground(o.x,o.y);if(o.t===0){const a=P(o.x,o.y,z),b=P(o.x,o.y,z+.9);g.fillStyle='rgba(0,0,0,.3)';g.beginPath();g.ellipse(a[0],a[1],U*.3,U*.14,0,0,TAU);g.fill();poly([[a[0]-U*.28,a[1]],[a[0]+U*.28,a[1]],[b[0]+U*.06,b[1]],[b[0]-U*.06,b[1]]],'#ff7a1a',INK,2);g.fillStyle='#fff';g.fillRect(a[0]-U*.2,a[1]-U*.35,U*.4,U*.12)}
 else box(o.x-.4,o.y-.4,o.x+.4,o.y+.4,z,z+.9,[200,60,90],INK)}
function rampDraw(r,c,base){base=base||0;const h=r.h,L=r.d<2?r.x1-r.x0:r.y1-r.y0;
 const cz=(x,y)=>base+h*clamp((r.d===0?x-r.x0:r.d===1?r.x1-x:r.d===2?y-r.y0:r.y1-y)/L,0,1);
 poly([P(r.x1,r.y0,base),P(r.x1,r.y1,base),P(r.x1,r.y1,cz(r.x1,r.y1)),P(r.x1,r.y0,cz(r.x1,r.y0))],rgb(c,.6),INK,2);
 poly([P(r.x0,r.y1,base),P(r.x1,r.y1,base),P(r.x1,r.y1,cz(r.x1,r.y1)),P(r.x0,r.y1,cz(r.x0,r.y1))],rgb(c,.8),INK,2);
 poly([P(r.x0,r.y0,cz(r.x0,r.y0)),P(r.x1,r.y0,cz(r.x1,r.y0)),P(r.x1,r.y1,cz(r.x1,r.y1)),P(r.x0,r.y1,cz(r.x0,r.y1))],rgb(c,1.12),INK,2);
 g.strokeStyle='rgba(255,255,255,.7)';g.lineWidth=2;g.beginPath();for(let i=1;i<4;i++){const t=i/4,a=r.d<2?[r.x0+(r.x1-r.x0)*t,r.y0,r.x0+(r.x1-r.x0)*t,r.y1]:[r.x0,r.y0+(r.y1-r.y0)*t,r.x1,r.y0+(r.y1-r.y0)*t];const A=P(a[0],a[1],cz(a[0],a[1])),B=P(a[2],a[3],cz(a[2],a[3]));g.moveTo(A[0],A[1]);g.lineTo(B[0],B[1])}g.stroke()}
