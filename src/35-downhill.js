// ================= DOWNHILL STAGES =================
let mode='city',dh=null;
const DH={cx:400,hw:10,grp:null,ents:[],blocks:[],s0:0,r0:0,ground:null};
const DHT=[
 {n:'Hillside Boulevard',road:'#4a4566',gr:'#3a3552',bl:['#5b3f8c','#3f5c8c','#8c3f6a','#2f6f73'],fog:0x1b1033,w:{jump:3,rail:3,kerb:2,block:2,chic:1}},
 {n:'Neon Harbour',road:'#2f4f6a',gr:'#143048',bl:['#2f6f73','#3f5c8c','#b0368a','#3f7a55'],fog:0x0c2238,w:{jump:2,rail:4,kerb:3,block:1,chic:1}},
 {n:'Sunset Switchbacks',road:'#6a4560',gr:'#4a2a45',bl:['#a0563a','#8c3f6a','#7a5a3a','#c2368a'],fog:0x3a1530,w:{jump:4,rail:2,kerb:1,block:2,chic:2}},
 {n:'Frozen Quarter',ice:1,road:'#7a8fb0',gr:'#4a5f80',bl:['#8fb0d0','#6a7fb0','#a0c0e0','#5a6fa0'],fog:0x1a2a45,w:{jump:2,rail:3,kerb:3,block:3,chic:2}},
 {n:'Volcano Run',road:'#4a2a2a',gr:'#2a1414',bl:['#7a2a2a','#a04a1a','#4a1a1a','#8c3f3f'],fog:0x2a0f0a,w:{jump:3,rail:2,kerb:2,block:3,chic:3}}
];
const dhMax=()=>Math.min(24,13+1.4*(dh?dh.st:1)+(item('board',save.eq.board).spd-5)*.5);
const rh=(g,t,L)=>g.h2===undefined?g.h:g.h+(g.h2-g.h)*t/L;
function tiltBox(B,x0,x1,z0,z1,ya,yb,t0,t1,col){
 const c=new THREE.Color(col),A0=[x0,ya,z0],A1=[x1,ya,z0],B0=[x0,yb,z1],B1=[x1,yb,z1],a0=[x0,t0,z0],a1=[x1,t0,z0],b0=[x0,t1,z1],b1=[x1,t1,z1];
 quad(B,[a0,a1,b1,b0],[0,1,0],c.clone().multiplyScalar(1.25));quad(B,[A0,B0,b0,a0],[-1,0,0],c);quad(B,[A1,B1,b1,a1],[1,0,0],c);
 quad(B,[A0,A1,a1,a0],[0,0,-1],c.clone().multiplyScalar(.8));quad(B,[B0,B1,b1,b0],[0,0,1],c.clone().multiplyScalar(.8));
}
function tiltOut(x0,x1,z0,z1,ya,yb,t0,t1,e=.06){tiltBox(BO,x0-e,x1+e,z0-e,z1+e,ya-e,yb-e,t0+e,t1+e,'#120a24');}
function dhBox(x0,z0,x1,z1,y0,y1,col,win){boxMesh(win?BW:BF,BF,x0,y0,z0,x1,y1,z1,col,win?1:0);boxMesh(BO,BO,x0-E,y0-.5,z0-E,x1+E,y1+E,z1+E,'#120a24',0);}
function dhClear(){
 if(DH.grp){scene.remove(DH.grp);DH.grp.traverse(o=>{if(o.geometry)o.geometry.dispose();});DH.grp=null;}
 if(DH.ground){scene.remove(DH.ground);DH.ground.geometry.dispose();DH.ground.material.dispose();DH.ground=null;}
 shapes.length=DH.s0||shapes.length;rails.length=DH.r0||rails.length;DH.blocks=[];
 for(const e of DH.ents)e.m.visible=false;
}
function dhMkEnts(){
 if(DH.ents.length)return;
 const ts=['car','car','car','police','cyclist','scooter','car','skater','senior','cyclist','car','skater','police','scooter'];
 ts.forEach((t,i)=>{const T=TYPES[t],g=new THREE.Group(),vs=MV[t],v=vs[i%vs.length];
  g.add(new THREE.Mesh(v.g,trM),new THREE.Mesh(v.o,inkM));
  if(t==='police'){const l1=new THREE.Mesh(lampG,copA),l2=new THREE.Mesh(lampG,copB);l1.position.set(0,1.38,-.26);l2.position.set(0,1.38,.26);g.add(l1,l2);}
  g.visible=false;scene.add(g);
  DH.ents.push({T,t,m:g,axis:'z',c:DH.cx,off:0,dir:-1,u:0,spd:T.spd,ph:Math.random()*6.28,cd:0,x:0,z:0});});
}
function dhRespawn(e,first,i){
 e.off=[-7.5,-2.5,2.5,7.5][Math.floor(Math.random()*4)];
 e.u=first?P.z+60+i*20:P.z+100+Math.random()*80;
 e.spd=e.T.spd*dh.spdF*(.9+Math.random()*.2);e.cd=0;
}
function startDH(st,carry){
 dhClear();dhMkEnts();
 const th=DHT[(st-1)%DHT.length],L=Math.min(900,480+60*(st-1)),z0=-20,z1=L+40,along=z1-z0,grade=Math.min(.09,.055+.004*st),H=grade*along,cx=DH.cx,hw=DH.hw;
 const t0=Math.round(L/(Math.min(24,13+1.4*st)*1.1)*Math.max(1.12,1.38-.045*st)+4+(carry||0));
 dh={st,th,L,z0,z1,along,H,t:t0,t0,done:false,half:false,cdn:3,cdl:4,ice:th.n==='Frozen Quarter',spdF:Math.min(1,.55+.08*st),nAct:Math.min(DH.ents.length,4+2*st),best:0};
 const sH=z=>H*(z1-z)/along;dh.sH=sH;
 DH.s0=shapes.length;DH.r0=rails.length;
 for(const B of[BW,BF,BO]){B.p.length=B.n.length=B.c.length=B.u.length=B.i.length=0;}
 // slope
 addProfile(cx-hw,z0,cx+hw,z1,3,H,[[0,0],[along,H]],th.road,'r');
 // runout floor past the slope
 // lane dashes + edge stripes (tilted quads)
 const tq=(xa,xb,za,zb,col)=>quad(BF,[[xa,sH(za)+.03,za],[xb,sH(za)+.03,za],[xb,sH(zb)+.03,zb],[xa,sH(zb)+.03,zb]],[0,1,0],new THREE.Color(col));
 for(let z=0;z<L+30;z+=8)for(const x of[-5,0,5])tq(cx+x-.12,cx+x+.12,z,z+3.5,x===0?'#ffd23f':'#e6e4f4');
 // side walls + buildings
 for(const sd of[-1,1]){
  const xa=sd<0?cx-hw-1.2:cx+hw,xb=sd<0?cx-hw:cx+hw+1.2;
  for(let z=z0;z<z1;z+=20){const zb=Math.min(z+20,z1);
   tiltBox(BF,xa,xb,z,zb,sH(zb)-1,sH(zb)-1,sH(z)+1.6,sH(zb)+1.6,'#8f8aa6');tiltOut(xa,xb,z,zb,sH(zb)-1,sH(zb)-1,sH(z)+1.6,sH(zb)+1.6);}
  for(let z=z0+5;z<z1;z+=16+Math.floor(Math.random()*10)){const w=8+Math.random()*8,dp=12+Math.random()*8,ht=12+Math.random()*26,bx=sd<0?cx-hw-4-w:cx+hw+4;
   dhBox(bx,z,bx+w,z+dp,sH(z+dp)-2,sH(z)+ht,th.bl[Math.floor(Math.random()*th.bl.length)],1);}
 }
 // obstacles
 const w=th.w,keys=Object.keys(w),tot=keys.reduce((a,k)=>a+w[k],0);
 const pick=()=>{let r=Math.random()*tot;for(const k of keys){r-=w[k];if(r<=0)return k;}return 'jump';};
 const gap=Math.max(9,17-st*1.3);let z=45;
 const rx=m=>cx+(Math.random()*2-1)*(hw-m);
 const block=(x0,x1,zz,len,h)=>{const top=sH(zz)+h;DH.blocks.push({x0,x1,z0:zz,z1:zz+len,top});dhBox(x0,zz,x1,zz+len,sH(zz+len)-.4,top,'#ff5a5a');dhBox(x0,zz,x1,zz+len,top-.28,top+.001,'#ffffff');};
 while(z<L-35){
  const k=pick();
  if(k==='jump'){const x=rx(3.5),zz=z;YO_(sH(zz));addKicker(x-2.5,zz,x+2.5,zz+5,1,2.3,'#d8d2ee');YO_(0);shapes[shapes.length-1].y0=sH(zz);z+=gap+8;}
  else if(k==='rail'){const x=rx(1.5),zb=z+12,ya=sH(z)+.85,yb=sH(zb)+.85;rails.push({ax:x,az:z,bx:x,bz:zb,h:ya,h2:yb,k:'rail'});
   tiltBox(BF,x-.08,x+.08,z,zb,ya-.16,yb-.16,ya,yb,'#f0f0ff');tiltOut(x-.08,x+.08,z,zb,ya-.16,yb-.16,ya,yb,.05);
   for(let p=0;p<=12;p+=4)dhBox(x-.05,z+p-.05,x+.05,z+p+.05,sH(z+p)-.2,sH(z+p)+.7,'#4a4660');
   z+=gap+12;}
  else if(k==='kerb'){const x=rx(1.8),zb=z+14,a=sH(z)+.5,b=sH(zb)+.5;shapes.push({t:'k',x0:x-.9,x1:x+.9,z0:z,z1:zb,hA:a,hB:b});
   rails.push({ax:x,az:z,bx:x,bz:zb,h:a,h2:b,k:'ledge'});
   tiltBox(BF,x-.9,x+.9,z,zb,sH(z)-.2,sH(zb)-.2,a,b,'#bdb8cf');tiltOut(x-.9,x+.9,z,zb,sH(z)-.2,sH(zb)-.2,a,b);
   z+=gap+14;}
  else if(k==='block'){const n=1+Math.floor(Math.random()*Math.min(3,1+st/2));for(let i=0;i<n;i++){const x=rx(2);block(x-1.2,x+1.2,z+i*3,1,.9);}z+=gap+n*3;}
  else{const gx=rx(4.5),a=cx-hw,b=cx+hw;block(a,gx-2.6,z,1.2,1.1);block(gx+2.6,b,z,1.2,1.1);z+=gap+4;}
 }
 // checkpoint gate
 const gz=L,gy=sH(gz);
 for(const x of[cx-hw-.5,cx+hw+.5-.6])dhBox(x,gz,x+.6,gz+.6,gy-1,gy+7,'#ffd23f');
 dhBox(cx-hw-.5,gz,cx+hw+.5,gz+.6,gy+5.4,gy+7,'#ff4fb0');
 for(let i=0;i<10;i++)tq(cx-hw+i*2,cx-hw+i*2+2,gz+(i%2?0:1),gz+(i%2?1:2),i%2?'#ffffff':'#ff4fb0');
 // meshes
 const grp=new THREE.Group();
 grp.add(new THREE.Mesh(mkGeo(BW,1),tm({vertexColors:true,map:winTex})),new THREE.Mesh(mkGeo(BF,1),tm({vertexColors:true})),new THREE.Mesh(mkGeo(BO,0),new THREE.MeshBasicMaterial({color:INK,side:THREE.BackSide})));
 for(const m of grp.children)m.frustumCulled=false;
 scene.add(grp);DH.grp=grp;
 const gnd=new THREE.Mesh(new THREE.PlaneGeometry(500,1800),tm({color:new THREE.Color(th.gr)}));gnd.rotation.x=-Math.PI/2;gnd.position.set(cx,-.05,L/2+200);scene.add(gnd);DH.ground=gnd;
 scene.background=new THREE.Color(th.fog);scene.fog.color.setHex(th.fog);
 mode='down';
 for(let i=0;i<DH.ents.length;i++)dhRespawn(DH.ents[i],true,i);
 resetSkater(cx,10,Math.PI/2);P.inv=2.5;P.s=8;combo=newCombo();showCombo();comp=null;renderGoals();
 for(const m of[cam])m.position.set(cx,P.y+4,2);
 banner(`STAGE ${st}: ${th.n}`,'#ffd23f');sfx('win');if(dh.ice)setTimeout(()=>toast('❄ ICY ROAD: steer early, braking is weak'),1500);track('stage_start',{stage:st,terrain:th.n});
}
function YO_(v){YO=v;}
function dhCount(dt){
 dh.cdn-=dt;P.s=0;P.vx=P.vz=0;P.inv=3;
 const n=Math.max(0,Math.ceil(dh.cdn));if(n===0)dh.cdn=0;
 if(n!==dh.cdl){dh.cdl=n;if(n>0){banner(String(n),'#ffd23f');sfx('tick',1.6-n*.15);}else{banner('GO!','#7dff9a');sfx('win');P.inv=1.2;P.s=9;
   if(st1Hint())setTimeout(()=>toast('Hold ↑ to tuck for speed. Jump over cars!'),1600);}}
}
function st1Hint(){return dh.st===1&&!save.dhBest;}
function dhUpdate(dt){
 if(!dh||dh.done)return;
 dh.t-=dt;
 let i=0;
 for(const e of DH.ents){
  if(i++>=dh.nAct){e.m.visible=false;e.cd=99;continue;}
  e.u-=e.spd*dt;if(e.u<P.z-30)dhRespawn(e,false);
  if(e.cd>0&&e.cd<90)e.cd-=dt;else if(e.cd>=90)e.cd=0;
  trafficPlace(e);e.m.visible=e.u-P.z<130;
 }
 const f=Math.floor(time*6)%2===0;copA.color.setHex(f?0xff2a2a:0x551111);copB.color.setHex(f?0x113366:0x2a6bff);
 // static hazards
 if(P.inv<=0&&P.st!=='bail')for(const b of DH.blocks){
  if(Math.abs(b.z0-P.z)>4)continue;
  if(P.x>b.x0-.35&&P.x<b.x1+.35&&P.z>b.z0-.35&&P.z<b.z1+.35&&P.y<b.top-.15){track('traffic_hit',{type:'barrier'});P.z=b.z0-.8;bail('CRASH!');spark(P.x,P.y+1,P.z,16,6);shake=.4;sfx('honk');break;}
 }
 if(!dh.half&&P.z>=dh.L/2){dh.half=true;const b=4+dh.st;dh.t+=b;banner('HALFWAY! +'+b+'s','#3fe0ff');sfx('win');}
 if(P.z>=dh.L){dhClear_end();return;}
 if(dh.t<=0){dh.done=true;track('stage_failed',{stage:dh.st});sfx('bail');
  showOv(`<div class="panel"><h2>⏱ OUT OF TIME</h2><div class="how" style="text-align:center">Stage ${dh.st}: ${dh.th.n}<br>${Math.max(0,Math.round(dh.L-P.z))}m short of the checkpoint</div><button class="btn" data-a="dhRetry">RETRY STAGE ${dh.st}</button><button class="btn alt" data-a="dhQuit">BACK TO CITY</button></div>`);}
}
function dhClear_end(){
 dh.done=true;const st=dh.st,left=Math.max(0,dh.t),cash=100*st+Math.floor(left)*3;
 addCash(cash);save.dhBest=Math.max(save.dhBest||0,st);persist();sfx('win');track('checkpoint_reached',{stage:st,time_left:Math.floor(left)});
 const nx=DHT[st%DHT.length];
 showOv(`<div class="panel"><h2>🏁 CHECKPOINT!</h2><div class="cashbig">+$${fmt(cash)}</div><div class="how" style="text-align:center">Stage ${st} cleared with ${Math.floor(left)}s left.<br>Next: <b>${nx.n}</b>, faster and trickier.</div><button class="btn" data-a="dhNext">STAGE ${st+1} ▶</button><button class="btn alt" data-a="dhQuit">BACK TO CITY</button></div>`);
}
function dhBank(tot){const bt=Math.min(3,Math.floor(tot/300));if(bt&&dh&&!dh.done){dh.t+=bt;toast(`+${bt}s <span class="gr">time bonus</span>`);}}
function dhQuit(){
 dhClear();dh=null;mode='city';scene.background=new THREE.Color(0x1b1033);scene.fog.color.setHex(0x1b1033);
 resetSkater(SPAWN.x,SPAWN.z,SPAWN.h);P.inv=2;combo=newCombo();showCombo();
}
