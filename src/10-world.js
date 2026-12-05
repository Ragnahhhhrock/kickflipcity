// ================= WORLD =================
const INK=0x120a24,E=.07;let YO=0;
const shapes=[],rails=[],coins=[],letters=[];
const mkB=()=>({p:[],n:[],c:[],u:[],i:[]});
const BW=mkB(),BF=mkB(),BO=mkB(); // windows, flat, outline
const _a=new THREE.Vector3(),_b=new THREE.Vector3(),_c=new THREE.Vector3();
function quad(B,q,hint,col,uv){
 _a.set(q[1][0]-q[0][0],q[1][1]-q[0][1],q[1][2]-q[0][2]);_b.set(q[2][0]-q[0][0],q[2][1]-q[0][1],q[2][2]-q[0][2]);_c.crossVectors(_a,_b).normalize();
 let o=[0,1,2,3];if(hint&&_c.x*hint[0]+_c.y*hint[1]+_c.z*hint[2]<0){o=[0,3,2,1];_c.negate();}
 const b=B.p.length/3;for(const k of o){B.p.push(q[k][0],q[k][1]+YO,q[k][2]);B.n.push(_c.x,_c.y,_c.z);if(col)B.c.push(col.r,col.g,col.b);B.u.push(...(uv?uv[k]:[0,0]));}
 B.i.push(b,b+1,b+2,b,b+2,b+3);
}
function boxMesh(Bs,Bt,x0,y0,z0,x1,y1,z1,col,tile){
 const c=new THREE.Color(col),t=tile||0;
 const U=(a,b,h0,h1)=>t?[[a/6,h0/8],[b/6,h0/8],[b/6,h1/8],[a/6,h1/8]]:null;
 quad(Bs,[[x1,y0,z0],[x1,y0,z1],[x1,y1,z1],[x1,y1,z0]],[1,0,0],c,U(z0,z1,y0,y1));
 quad(Bs,[[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0]],[-1,0,0],c,U(z0,z1,y0,y1));
 quad(Bs,[[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],[0,0,1],c,U(x0,x1,y0,y1));
 quad(Bs,[[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0]],[0,0,-1],c,U(x0,x1,y0,y1));
 quad(Bt,[[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]],[0,1,0],c.clone().multiplyScalar(1.25),null);
}
function outBox(x0,y0,z0,x1,y1,z1,e=E){boxMesh(BO,BO,x0-e,y0-.5,z0-e,x1+e,y1+e,z1+e,'#120a24',0);}
function addBox(x0,z0,x1,z1,h,col,o={}){
 shapes.push({t:'b',x0,z0,x1,z1,h});
 boxMesh(o.win?BW:BF,BF,x0,0,z0,x1,h,z1,col,o.win);outBox(x0,0,z0,x1,h,z1);
 if(o.ledge){rails.push({ax:x0,az:z0,bx:x1,bz:z0,h,k:'ledge'},{ax:x0,az:z1,bx:x1,bz:z1,h,k:'ledge'},{ax:x0,az:z0,bx:x0,bz:z1,h,k:'ledge'},{ax:x1,az:z0,bx:x1,bz:z1,h,k:'ledge'});}
}
function addRail(ax,az,bx,bz,h,col='#e6e4f4'){
 rails.push({ax,az,bx,bz,h,k:'rail'});const t=.07;
 const x0=Math.min(ax,bx),x1=Math.max(ax,bx),z0=Math.min(az,bz),z1=Math.max(az,bz);
 boxMesh(BF,BF,x0-t,h-t*2,z0-t,x1+t,h,z1+t,col);outBox(x0-t,h-t*2,z0-t,x1+t,h,z1+t,.05);
 const L=Math.hypot(bx-ax,bz-az),n=Math.max(2,Math.round(L/2.5));
 for(let k=0;k<=n;k++){const x=ax+(bx-ax)*k/n,z=az+(bz-az)*k/n;boxMesh(BF,BF,x-.05,0,z-.05,x+.05,h-t*2,z+.05,'#4a4660');}
}
// ramp/quarter pipe: profile extruded along v. dir 0:+x 1:+z 2:-x 3:-z (direction of rise)
function rampOf(x0,z0,x1,z1,dir){const along=dir%2===0?x1-x0:z1-z0,wide=dir%2===0?z1-z0:x1-x0;
 const tf=(u,y,v)=>dir===0?[x0+u,y,z0+v]:dir===2?[x1-u,y,z0+v]:dir===1?[x0+v,y,z0+u]:[x0+v,y,z1-u];
 return{along,wide,tf};}
function profMesh(B,tf,prof,W,col,hint0,sc){
 const c=new THREE.Color(col),n=prof.length,Lm=prof[n-1][0],Hm=prof[n-1][1];
 const F=sc||((u,y,v)=>tf(u,y,v));
 for(let i=0;i<n-1;i++){const[u0,y0]=prof[i],[u1,y1]=prof[i+1];
  quad(B,[F(u0,y0,0),F(u1,y1,0),F(u1,y1,W),F(u0,y0,W)],[0,1,0],c.clone().multiplyScalar(i%2?1.12:1.25));
  const s0=tf(0,0,-1),s1=tf(0,0,1);
  quad(B,[F(u0,0,0),F(u1,0,0),F(u1,y1,0),F(u0,y0,0)],[s0[0]-tf(0,0,0)[0],0,s0[2]-tf(0,0,0)[2]],c.clone().multiplyScalar(.75));
  quad(B,[F(u0,0,W),F(u1,0,W),F(u1,y1,W),F(u0,y0,W)],[s1[0]-tf(0,0,0)[0],0,s1[2]-tf(0,0,0)[2]],c.clone().multiplyScalar(.75));
 }
 const a=tf(1,0,0),o=tf(0,0,0);quad(B,[F(Lm,0,0),F(Lm,0,W),F(Lm,Hm,W),F(Lm,Hm,0)],[a[0]-o[0],0,a[2]-o[2]],c.clone().multiplyScalar(.6));
}
function addProfile(x0,z0,x1,z1,dir,h,prof,col,type){
 const{along,wide,tf}=rampOf(x0,z0,x1,z1,dir);
 shapes.push({t:type,x0,z0,x1,z1,h,dir,along});
 profMesh(BF,tf,prof,wide,col);
 const cu=along/2,cy=h/3,cv=wide/2,su=(along+E*2)/along,sy=(h+E*2)/h,sv=(wide+E*2)/wide;
 profMesh(BO,tf,prof,wide,'#120a24',null,(u,y,v)=>tf(cu+(u-cu)*su,cy+(y-cy)*sy-.02,cv+(v-cv)*sv));
}
function addKicker(x0,z0,x1,z1,dir,h,col='#b6b2c8'){const{along}=rampOf(x0,z0,x1,z1,dir);addProfile(x0,z0,x1,z1,dir,h,[[0,0],[along,h]],col,'r');}
function addQP(x0,z0,x1,z1,dir,h,col='#c9c4dc'){ // along must equal ~h; adds deck + coping
 const{along,wide}=rampOf(x0,z0,x1,z1,dir),prof=[];
 for(let k=0;k<=8;k++){const t=k/8;prof.push([along*t,h*(1-Math.sqrt(1-t*t*.9999))]);}
 addProfile(x0,z0,x1,z1,dir,h,prof,col,'q');
 const d=2;let b;
 if(dir===0)b=[x1,z0,x1+d,z1];else if(dir===2)b=[x0-d,z0,x0,z1];else if(dir===1)b=[x0,z1,x1,z1+d];else b=[x0,z0-d,x1,z0];
 addBox(b[0],b[1],b[2],b[3],h,'#a9a5bd');
 if(dir===0)addRail(x1,z0,x1,z1,h,'#f0f0ff');else if(dir===2)addRail(x0,z0,x0,z1,h,'#f0f0ff');else if(dir===1)addRail(x0,z1,x1,z1,h,'#f0f0ff');else addRail(x0,z0,x1,z0,h,'#f0f0ff');
}
function surfH(s,x,z){
 if(x<s.x0||x>s.x1||z<s.z0||z>s.z1)return 0;
 if(s.t==='b')return s.h;
 if(s.t==='k')return s.hA+(s.hB-s.hA)*(z-s.z0)/(s.z1-s.z0);
 const u=s.dir===0?x-s.x0:s.dir===2?s.x1-x:s.dir===1?z-s.z0:s.z1-z,t=clamp(u/s.along,0,1);
 return (s.y0||0)+(s.t==='r'?s.h*t:s.h*(1-Math.sqrt(1-t*t*.9999)));
}
function getH(x,z){let h=0;for(const s of shapes){const v=surfH(s,x,z);if(v>h)h=v;}return h;}
function onQP(x,z){for(const s of shapes)if(s.t==='q'&&x>=s.x0&&x<=s.x1&&z>=s.z0&&z<=s.z1){const u=s.dir===0?x-s.x0:s.dir===2?s.x1-x:s.dir===1?z-s.z0:s.z1-z;return{s,t:u/s.along};}return null;}
// ---- city layout
const RNG=(a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;})(2026);
const BCOL=['#5b3f8c','#3f5c8c','#8c3f6a','#2f6f73','#7a5a3a','#4a4a6a','#6a3f3f','#3f7a55'];
const BX=[[-60,-34],[-26,-4],[4,26],[34,60]];
const sw=(x0,z0,x1,z1,y,col)=>quad(BF,[[x0,y,z0],[x1,y,z0],[x1,y,z1],[x0,y,z1]],[0,1,0],new THREE.Color(col));
const SHOP={x:-15,z:5.2};
(function build(){
 for(let j=0;j<4;j++)for(let i=0;i<4;i++){
  const[x0,x1]=BX[i],[z0,z1]=BX[j];sw(x0,z0,x1,z1,.012,'#8f8aa6');
  const key=i+','+j;if(key==='1,1'||key==='2,2'||key==='2,1')continue;
  if(key==='1,2'){addBox(-24,7,-6,23,7.5,'#c2368a',{win:1});continue;}
  const mx=(x0+x1)/2,mz=(z0+z1)/2,a=2;
  for(const[ax,az,bx,bz]of[[x0+a,z0+a,mx-.5,mz-.5],[mx+.5,z0+a,x1-a,mz-.5],[x0+a,mz+.5,mx-.5,z1-a],[mx+.5,mz+.5,x1-a,z1-a]])
   addBox(ax,az,bx,bz,7+Math.floor(RNG()*14),BCOL[Math.floor(RNG()*BCOL.length)],{win:1});
 }
 // lane marks
 for(const c of[-30,0,30])for(let k=-58;k<58;k+=4){
  if(!BX.some(([a,b])=>k>a&&k<b)||true){sw(c-.1,k,c+.1,k+2,.02,'#ffd23f');sw(k,c-.1,k+2,c+.1,.02,'#ffd23f');}}
 // plaza
 sw(-26,-26,-4,-4,.03,'#a9a5bd');
 addBox(-18,-18,-12,-12,.9,'#a9a5bd',{ledge:1});addKicker(-22,-18,-18,-12,0,.9);addKicker(-12,-18,-8,-12,2,.9);
 addRail(-24,-9,-13,-9,.85);addRail(-6,-24,-6,-13,.85);
 addBox(-25,-24,-17,-23,.5,'#bdb8cf',{ledge:1});addBox(-12,-25,-6,-22.5,.25,'#9a96b2');
 addQP(-10,-8,-8,-4.5,2,2,'#c9c4dc');
 // DIY lot
 sw(4,-26,26,-4,.03,'#9d99b5');
 addKicker(8,-20,11,-16,0,1);addKicker(12,-24,14.5,-20,0,1.1);addBox(18,-24,22,-20,1.1,'#bdb8cf',{ledge:1});
 addRail(12,-10,24,-10,.9);addBox(8,-8,16,-6,.3,'#9a96b2');
 addKicker(20,-16,23,-12,3,1);
 // skatepark
 sw(4,4,26,26,.03,'#bdb8cf');
 addQP(6,6,8.2,24,2,2.2);
 addQP(21.8,6,24,24,0,2.2);
 addQP(10,21.8,20,24,1,2.2);addQP(10,6,20,8.2,3,2.2);
 addBox(13,13,17,17,.8,'#a9a5bd',{ledge:1});addKicker(10.5,13,13,17,0,.8);addKicker(17,13,19.5,17,2,.8);
 addBox(9,10,12,10.8,.5,'#bdb8cf',{ledge:1});addRail(10,19.5,19,19.5,.8);
 // shop sign + door
 addBox(-17.5,5.2,-12.5,5.3,.02,'#ff4fb0');
 // boundary
 addBox(-64,-64,64,-60,9,'#2a2140');addBox(-64,60,64,64,9,'#2a2140');addBox(-64,-64,-60,64,9,'#2a2140');addBox(60,-64,64,64,9,'#2a2140');
 // collectibles
 let n=0,tries=0;while(coins.length<30&&tries++<2000){const x=-58+RNG()*116,z=-58+RNG()*116;if(getH(x,z)>.2&&getH(x,z)<.7&&false)continue;if(shapes.some(s=>s.t==='b'&&s.h>2&&x>s.x0-1&&x<s.x1+1&&z>s.z0-1&&z<s.z1+1))continue;if(coins.some(c=>Math.hypot(c.x-x,c.z-z)<5)||Math.hypot(x,z)<5)continue;coins.push({x,z,on:true,t:0});}
 for(const[ch,x,z,h]of[['C',-3,-40,0],['I',-15,-15,1.0],['T',15,15,.8],['Y',7,15,2.2+0]])letters.push({ch,x,z,y:(h||getH(x,z))+1.4,got:false});
})();
const RUNS=[
 {id:'street',name:'Downtown Jam',x:3.4,z:-9,col:'#ff4fb0',time:120,rule:'all',med:[2500,6000,10000],desc:'2 minutes. Score big anywhere in the city.'},
 {id:'rail',name:'Rail Rumble',x:-15,z:-6.5,col:'#ffd23f',time:120,rule:'grind',med:[1200,3500,6500],desc:'Only grind points count. Hit the plaza rails and ledges.'},
 {id:'park',name:'Concrete Bowl Bash',x:17.5,z:11.8,col:'#3fe0ff',time:120,rule:'all',med:[4000,9000,15000],desc:'2 minutes in the skatepark. Every combo counts.'}
];
