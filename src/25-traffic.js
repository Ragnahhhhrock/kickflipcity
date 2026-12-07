// ================= TRAFFIC (moving obstacles) =================
const TPAL=['#ff4fb0','#3fe0ff','#ffd23f','#7dff9a','#b07bff','#ff8a3f'],SKIN='#ffd9b0',DK='#2a2140';
function tModel(fn){
 const B=mkB(),O=mkB();
 const a=(x0,y0,z0,x1,y1,z1,col)=>{boxMesh(B,B,x0,y0,z0,x1,y1,z1,col,0);const e=.05;boxMesh(O,O,x0-e,y0-e,z0-e,x1+e,y1+e,z1+e,'#120a24',0);};
 fn(a);return{g:mkGeo(B,1),o:mkGeo(O,0)};
}
const wheels=(a,xs,zs,r)=>{for(const x of xs)for(const z of zs)a(x-r,0,z-.12,x+r,r*2,z+.12,'#1a1230');};
const MODELS={
 car:(c,c2)=>tModel(a=>{
  a(-1.3,.3,-.68,1.3,.85,.68,c);a(-.55,.85,-.58,.65,1.3,.58,'#bff3ff');
  a(1.28,.45,-.55,1.36,.65,-.3,'#ffe98a');a(1.28,.45,.3,1.36,.65,.55,'#ffe98a');
  a(-1.36,.45,-.55,-1.28,.65,-.3,'#ff3b3b');a(-1.36,.45,.3,-1.28,.65,.55,'#ff3b3b');
  for(const x of[-.85,.85])for(const z of[-.8,.62])a(x-.3,0,z,x+.3,.42,z+.2,'#1a1230');}),
 police:()=>tModel(a=>{
  a(-1.3,.3,-.68,1.3,.85,.68,'#23233a');a(-.45,.3,-.7,.65,.85,.7,'#f4f4ff');a(-.55,.85,-.58,.65,1.3,.58,'#9fdcff');
  a(1.28,.45,-.55,1.36,.65,-.3,'#ffe98a');a(1.28,.45,.3,1.36,.65,.55,'#ffe98a');
  a(-1.36,.45,-.55,-1.28,.65,-.3,'#ff3b3b');a(-1.36,.45,.3,-1.28,.65,.55,'#ff3b3b');
  for(const x of[-.85,.85])for(const z of[-.8,.62])a(x-.3,0,z,x+.3,.42,z+.2,'#1a1230');}),
 cyclist:(c,c2)=>tModel(a=>{
  a(-.85,0,-.05,-.3,.55,.05,'#1a1230');a(.3,0,-.05,.85,.55,.05,'#1a1230');a(-.4,.3,-.05,.45,.4,.05,c);a(.45,.3,-.05,.52,.95,.05,'#ddd');
  a(-.1,.3,-.14,.2,.7,.14,DK);a(-.3,.65,-.17,.15,1.25,.17,c2);a(-.2,1.25,-.15,.1,1.55,.15,SKIN);a(-.22,1.45,-.17,.12,1.62,.17,'#fff');}),
 scooter:(c,c2)=>tModel(a=>{
  a(-.5,.12,-.15,.4,.2,.15,'#ddd');a(-.58,0,-.1,-.4,.2,.1,'#1a1230');a(.32,0,-.1,.5,.2,.1,'#1a1230');
  a(.36,.2,-.03,.43,1.1,.03,'#ccc');a(.32,1.05,-.25,.46,1.12,.25,'#ccc');
  a(-.15,.2,-.15,.1,.7,.15,DK);a(-.2,.7,-.2,.15,1.3,.2,c);a(-.15,1.3,-.14,.1,1.6,.14,SKIN);a(-.17,1.5,-.16,.14,1.64,.16,c2);}),
 senior:(c,c2)=>tModel(a=>{
  a(-.6,.15,-.4,.5,.4,.4,'#8a86a8');for(const x of[-.4,.4])for(const z of[-.5,.3])a(x-.18,0,z,x+.18,.3,z+.2,'#1a1230');
  a(-.5,.4,-.25,-.1,.65,.25,'#4a4660');a(.4,.45,-.25,.68,.85,.25,'#ffd23f');a(.3,.4,-.04,.38,1.1,.04,'#ccc');
  a(-.45,.65,-.2,-.05,1.2,.2,c);a(-.4,1.2,-.14,-.08,1.5,.14,SKIN);a(-.42,1.42,-.16,-.06,1.56,.16,'#eee');
  a(-.62,.4,-.02,-.56,1.95,.02,'#ccc');a(-.95,1.6,-.02,-.56,1.92,.02,'#ff8a3f');}),
 skater:(c,c2)=>tModel(a=>{
  a(-.5,.12,-.15,.5,.2,.15,'#ffd23f');a(-.42,0,-.12,-.3,.12,.12,'#1a1230');a(.3,0,-.12,.42,.12,.12,'#1a1230');
  a(-.2,.2,-.17,.2,.75,.17,DK);a(-.2,.75,-.2,.15,1.35,.2,c);a(-.1,.9,-.34,.1,1.2,-.2,c);a(-.1,.9,.2,.1,1.2,.34,c);
  a(-.15,1.35,-.14,.12,1.65,.14,SKIN);a(-.17,1.55,-.16,.14,1.72,.16,c2);})
};
// type: speed, collision half sizes (along, across), height you must clear, near-miss sound, lane count
const TYPES={
 car:{spd:8,hx:1.35,hz:.72,h:1.3,n:2,snd:'honk',lab:'HONK! CAR!'},
 police:{spd:11,hx:1.35,hz:.72,h:1.3,n:1,snd:'siren',lab:'BUSTED! COPS!'},
 cyclist:{spd:5,hx:.85,hz:.28,h:1.5,n:2,snd:'bell',lab:'CYCLIST!'},
 scooter:{spd:6.5,hx:.6,hz:.3,h:1.5,n:2,snd:'bell',lab:'SCOOTER!',weave:.7},
 senior:{spd:2.2,hx:.8,hz:.45,h:1.4,n:2,snd:'bell',lab:'MOBILITY SCOOTER!'},
 skater:{spd:4.5,hx:.5,hz:.32,h:1.6,n:2,snd:'ui',lab:'RIVAL SKATER!',weave:1.7}
};
const TR={list:[],tick:0};
const inkM=new THREE.MeshBasicMaterial({color:INK,side:THREE.BackSide});
const trM=tm({vertexColors:true});
const copA=new THREE.MeshBasicMaterial({color:0xff2a2a}),copB=new THREE.MeshBasicMaterial({color:0x2a6bff});
const lampG=new THREE.BoxGeometry(.3,.16,.45);
const MV={};for(const k in MODELS)MV[k]=k==='police'?[MODELS.police()]:TPAL.map((c,i)=>MODELS[k](c,TPAL[(i+2)%6]));
(function mkTraffic(){
 const outer=['cyclist','senior','scooter','skater','cyclist','scooter'];
 let r=0,vi=0;
 for(const c of[-30,0,30])for(const axis of['x','z']){
  const lanes=[{off:2,dir:1,t:'car'},{off:-2,dir:-1,t:r%3===2?'police':'car'},{off:3.6,dir:1,t:outer[r]},{off:-3.6,dir:-1,t:outer[(r+3)%6]}];
  for(const L of lanes){
   const T=TYPES[L.t],n=T.n,fac=.9+RNG()*.2,sh=RNG()*116/n;
   for(let k=0;k<n;k++){
    const g=new THREE.Group(),vs=MV[L.t],v=vs[vi++%vs.length];
    g.add(new THREE.Mesh(v.g,trM),new THREE.Mesh(v.o,inkM));
    if(L.t==='police'){const l1=new THREE.Mesh(lampG,copA),l2=new THREE.Mesh(lampG,copB);l1.position.set(0,1.38,-.26);l2.position.set(0,1.38,.26);g.add(l1,l2);}
    g.visible=false;scene.add(g);
    TR.list.push({T,t:L.t,m:g,axis,c,off:L.off,dir:L.dir,u:-58+k*116/n+sh,spd:T.spd*fac,ph:RNG()*6.28,cd:0,x:0,z:0});
   }
  }
  r++;
 }
})();
function trafficPlace(e){
 const T=e.T,w=T.weave?Math.sin(time*(e.t==='skater'?.9:1.3)+e.ph)*T.weave:0,lat=e.c+e.off+w;
 if(e.axis==='x'){e.x=e.u;e.z=lat;}else{e.x=lat;e.z=e.u;}
 const th=e.axis==='x'?(e.dir>0?0:Math.PI):(e.dir>0?Math.PI/2:-Math.PI/2);
 e.m.position.set(e.x,getH(e.x,e.z),e.z);e.m.rotation.y=-th;
 if(e.t==='cyclist'||e.t==='scooter'||e.t==='skater')e.m.position.y+=Math.abs(Math.sin(time*6+e.ph))*.04;
}
function trafficUpdate(dt){
 if(mode==='down')return;
 for(const e of TR.list){
  e.u+=e.dir*e.spd*dt;if(e.u>58)e.u-=116;else if(e.u<-58)e.u+=116;
  if(e.cd>0)e.cd-=dt;
  trafficPlace(e);
  e.m.visible=Math.abs(e.x-P.x)<70&&Math.abs(e.z-P.z)<70;
 }
 const f=Math.floor(time*6)%2===0;copA.color.setHex(f?0xff2a2a:0x551111);copB.color.setHex(f?0x113366:0x2a6bff);
}
function trafficCheck(){
 if(P.inv>0||P.st==='bail')return;
 for(const e of(mode==='down'?DH.ents:TR.list)){
  if(!e.m.visible)continue;
  const T=e.T,ax=e.axis==='x',hx=ax?T.hx:T.hz,hz=ax?T.hz:T.hx;
  const gap=Math.hypot(Math.max(0,Math.abs(P.x-e.x)-hx),Math.max(0,Math.abs(P.z-e.z)-hz));
  if(gap>1.3)continue;
  const over=P.y>=T.h-.15;
  if(gap<.35&&!over){e.cd=3;P.inv=0;trafficHit(e);return;}
  if(e.cd>0)continue;
  if(over&&gap<.6&&P.st==='air'){e.cd=3;addTrick('Hop Over',150);banner('HOP OVER!','#7dff9a');sfx('win');continue;}
  if(!over&&gap>=.35&&(P.s>4||P.st==='air')){e.cd=3;addTrick('Close Call',70);if(mode==='down'&&dh&&!dh.done){dh.t+=1;toast('+1s <span class="gr">close call</span>');}banner('CLOSE CALL!','#3fe0ff');sfx(T.snd);}
 }
}
function trafficHit(e){
 track('traffic_hit',{type:e.t});
 bail(e.T.lab);spark(P.x,P.y+1,P.z,18,6);shake=.45;sfx(e.T.snd);
}
