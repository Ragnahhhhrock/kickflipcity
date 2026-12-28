// Spots are painted once into an offscreen layer, then panned.
let layer=null,LX=0,LY=0,LW=0,LH=0;
function contour(f,level,x0,y0,x1,y1,st){ // marching squares, joined into loops
 const seg=new Map(),nx=Math.ceil((x1-x0)/st),ny=Math.ceil((y1-y0)/st),v=[];for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++)v.push(f(x0+i*st,y0+j*st)-level);
 const V=(i,j)=>v[j*(nx+1)+i],pt={};
 const E=(i,j,h)=>{const k=i+','+j+h;if(!pt[k]){const a=V(i,j),b=h==='h'?V(i+1,j):V(i,j+1),t=a/(a-b);pt[k]=h==='h'?[x0+(i+t)*st,y0+j*st]:[x0+i*st,y0+(j+t)*st]}return k};
 const add=(a,b)=>{(seg.get(a)||seg.set(a,[]).get(a)).push(b);(seg.get(b)||seg.set(b,[]).get(b)).push(a)};
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=V(i,j)>0,b=V(i+1,j)>0,c=V(i+1,j+1)>0,d=V(i,j+1)>0,e=[];if(a!==b)e.push(E(i,j,'h'));if(b!==c)e.push(E(i+1,j,'v'));if(c!==d)e.push(E(i,j+1,'h'));if(d!==a)e.push(E(i,j,'v'));if(e.length>=2)add(e[0],e[1]);if(e.length===4)add(e[2],e[3])}
 const seen=new Set(),out=[];for(const k of seg.keys()){if(seen.has(k))continue;const l=[];let c=k;while(c&&!seen.has(c)){seen.add(c);l.push(pt[c]);c=seg.get(c).find(q=>!seen.has(q))}if(l.length>5)out.push(l)}return out}
const loopOf=(l,z)=>l.map(q=>P(q[0],q[1],typeof z==='function'?z(q[0],q[1]):z));
const light=(gx,gy)=>{const l=Math.hypot(gx,gy,1);return clamp(.98+(gx*.1+gy*-.16)/l*1.35-(1-1/l)*.14,.66,1.05)};
const pitBox=p=>p.box||[-spot.hw,-spot.hh,spot.hw,spot.hh];
function paintCells(p,st){const col=p.col||spot.col,[x0,y0,x1,y1]=pitBox(p);
  for(let y=y0;y<y1;y+=st)for(let x=x0;x<x1;x+=st){if(p.f(x+st/2,y+st/2)<-st*1.5)continue;
   const a=P(x,y,pitZ(p,x,y)),b=P(x+st,y,pitZ(p,x+st,y)),c=P(x+st,y+st,pitZ(p,x+st,y+st)),d=P(x,y+st,pitZ(p,x,y+st));
   if((c[0]-a[0])*(d[1]-b[1])-(c[1]-a[1])*(d[0]-b[0])<=0)continue; // faces away from the viewer
   const mx=x+st/2,my=y+st/2,e=.05;let f=light((pitZ(p,mx+e,my)-pitZ(p,mx-e,my))/(2*e),(pitZ(p,mx,my+e)-pitZ(p,mx,my-e))/(2*e));
   poly([a,b,c,d],shade(col,f));g.strokeStyle=g.fillStyle;g.lineWidth=.8;g.stroke()}}
function drawPit(p,st){
 const col=p.col||spot.col,tile=p.box?p.tile:spot.tile,bx=pitBox(p),L=contour(p.f,0,...bx,.2);
 for(const l of L){g.save();path(loopOf(l,0));g.fillStyle=shade(col,.8);g.fill();g.clip();
  paintCells(p,st);
  g.restore()}
 // depth lines and tile band, only where the wall faces the viewer
 const lines=(lev,colr,w)=>{for(const l of contour(p.f,lev,...bx,.2)){let run=[];const n=l.length;for(let i=0;i<=n;i++){const q=l[i%n],e=.03,z=pitZ(p,q[0],q[1]),s=(pitZ(p,q[0]+e,q[1]+e)-z)/e;if(s*KZ<2*KY*.93)run.push(P(q[0],q[1],z));else{if(run.length>1)strokeLine(run,colr,w);run=[]}}if(run.length>1)strokeLine(run,colr,w)}};
 if(tile)lines(.12,tile,U*.17);lines(1,'rgba(45,49,66,.07)',1.2);lines(2,'rgba(45,49,66,.07)',1.2);
 for(const l of L){const q=loopOf(l,0);q.push(q[0]);strokeLine(q,'rgba(45,49,66,.22)',U*.2);strokeLine(q,'#fffdf6',U*.13)}}
function drawRamp(p,st){ // half pipe standing on the grass
 const{hw,hh,ramp:a,base:z0,deck}=spot,prof=(y,rev)=>{const l=[];for(let i=0;i<=40;i++){const x=lerp(-a,a,(rev?40-i:i)/40);l.push(P(x,y,Math.abs(x)>=a?0:pitZ(p,x,y)))}return l};
 poly([P(-hw,-hh,z0),P(hw+1.6,-hh,z0),P(hw+1.6,hh+.5,z0),P(-hw,hh+.5,z0)],'rgba(45,49,66,.14)');
 g.save();path([...prof(hh),...prof(-hh,1)]);g.fillStyle=shade(spot.col,.8);g.fill();g.clip();paintCells(p,st);
 for(let y=-hh+2.5;y<hh-1;y+=2.5)strokeLine(prof(y).slice(0,28),'rgba(45,49,66,.08)',1.2);for(const x of[-4.6,-3.2,-1.5,1.5])strokeLine([P(x,-hh,pitZ(p,x,0)),P(x,hh,pitZ(p,x,0))],'rgba(45,49,66,.08)',1.2);g.restore();
 for(const[x0,x1]of[[-hw,-a],[a,hw]])poly([P(x0,-hh,0),P(x1,-hh,0),P(x1,hh,0),P(x0,hh,0)],shade(deck,1));
 poly([P(-hw,hh,0),...prof(hh),P(hw,hh,0),P(hw,hh,z0),P(-hw,hh,z0)],shade(deck,.86));poly([P(hw,-hh,0),P(hw,hh,0),P(hw,hh,z0),P(hw,-hh,z0)],shade(deck,.72));
 for(let y=-hh+2.5;y<hh-1;y+=2.5)strokeLine([P(hw,y,0),P(hw,y,z0)],'rgba(45,49,66,.12)',1.5);for(const x of[-6.9,-5.2,5.2,6.9])strokeLine([P(x,hh,Math.abs(x)<a?pitZ(p,x,0):0),P(x,hh,z0)],'rgba(45,49,66,.12)',1.5);
 strokeLine(prof(hh),'#fff8ea',U*.07);
 for(const x of[-a,a]){const l=[P(x,-hh,0),P(x,hh,0)];strokeLine(l,'rgba(45,49,66,.22)',U*.2);strokeLine(l,'#fffdf6',U*.13)}
 for(let y=-hh+.1;y<=hh;y+=(2*hh-.2)/6)strokeLine([P(-hw+.1,y,0),P(-hw+.1,y,1)],shade(C.ink,1.5),U*.06);strokeLine([P(-hw+.1,-hh+.1,1),P(-hw+.1,hh-.1,1)],C.coral,U*.1)}
function drawEvent(s){ // banner, flags, judges and crowd around the contest ramp
 const{hw,hh,base:z}=s,o=P(hw,hh,z);g.save();g.transform(U,-KY*U,0,KZ*U,o[0],o[1]);g.fillStyle=C.coral;g.fillRect(1.2,-2.35,2*hh-2.4,1.7);g.fillStyle=C.paper;g.font='800 1.15px ui-rounded,"SF Pro Rounded",Nunito,system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('KICKFLIP CITY OPEN',hh,-1.46,2*hh-4);g.restore();
 [C.coral,C.yellow,C.teal,C.purple].forEach((c,i)=>{const x=-hw+.1,y=lerp(-hh+.1,hh-.1,i/3),t=P(x,y,3);strokeLine([P(x,y,0),t],C.ink,U*.07);poly([t,P(x+1.3,y-.2,2.65),P(x,y,2.3)],c)});
 const tops=[C.coral,C.navy,C.purple,C.teal,C.pink,C.paper],hats=[0,C.yellow,0,C.coral,C.navy,0,C.paper],l=[];
 for(let r=0;r<3;r++)for(let i=0;i<13;i++){const k=r*13+i;if((k*7)%9===0)continue;const j=((k*37)%11)/30;l.push([hw+2.5+r*1.15+j,-hh+1.2+i*1.42+r*.5,k])}
 for(let r=0;r<2;r++)for(let i=0;i<8;i++){const k=50+r*8+i,x=-hw+.8+i*1.9+r*.7;if(Math.abs(x)<2.3)continue;l.push([x,hh+2.6+r*1.15+((k*29)%7)/20,k])}
 l.sort((a,b)=>a[0]+a[1]-b[0]-b[1]).forEach(q=>person(q[0],q[1],z,tops[q[2]*5%6],hats[q[2]*3%7],SKINS[q[2]%3]));
 for(let i=0;i<3;i++)person(hw+1.7,hh+.9+i*.95-.6,z,C.ink,0,SKINS[i]);box(hw+2.1,hh-.2,hw+2.8,hh+2.8,z,z+.75,C.yellow)}
function drawPyr(b){const[x0,y0,x1,y1,z,h,r,k]=b,t=z+h,c='#e0d2b4';
 if(k==='up'){poly([P(x1,y0,z),P(x1,y1,z),P(x1,y1-r,t),P(x1,y0,t)],shade(c,.74));poly([P(x0,y1,z),P(x1,y1,z),P(x1,y1-r,t),P(x0,y1-r,t)],shade(c,.93));poly([P(x0,y0,t),P(x1,y0,t),P(x1,y1-r,t),P(x0,y1-r,t)],shade(c,1.03));return}
 const a=P(x0,y0,z),B=P(x1,y0,z),d=P(x1,y1,z),e=P(x0,y1,z),A=P(x0+r,y0+r,t),B2=P(x1-r,y0+r,t),D=P(x1-r,y1-r,t),F=P(x0+r,y1-r,t);
 poly([a,B,B2,A],shade(c,1.08));poly([a,A,F,e],shade(c,1.03));poly([B,d,D,B2],shade(c,.8));poly([e,d,D,F],shade(c,.91));poly([A,B2,D,F],shade(c,1.05))}
const drawBox=b=>box(b[0],b[1],b[2],b[3],b[4],b[4]+b[5],b[6]);
function drawRail(r){const a=P(r[0],r[1],r[2]),b=P(r[3],r[4],r[5]);for(const t of[.08,.5,.92]){const x=lerp(r[0],r[3],t),y=lerp(r[1],r[4],t);strokeLine([P(x,y,ground(x,y)),P(x,y,lerp(r[2],r[5],t))],shade(C.ink,1.5),U*.07)}strokeLine([a,b],C.coral,U*.12)}
function person(x,y,z,top,hat,skin){const p=P(x,y,z),s=U*.92;blob(x,y,z,.24);g.save();g.translate(p[0],p[1]);g.scale(s,s);
 g.fillStyle=C.ink;g.fillRect(-.17,-.42,.14,.42);g.fillRect(.03,-.42,.14,.42);g.fillStyle=shade(top,.85);rr(-.29,-.86,.58,.4,.1);g.fillStyle=top;rr(-.21,-.92,.42,.54,.1);
 g.fillStyle=skin||'#f2c9a4';g.beginPath();g.arc(0,-1.1,.22,0,TAU);g.fill();g.fillStyle=C.ink;g.fillRect(-.1,-1.1,.05,.06);g.fillRect(.07,-1.1,.05,.06);
 g.fillStyle=hat||'#5b3a2e';g.beginPath();g.arc(0,-1.16,.235,Math.PI,TAU);g.fill();if(hat){g.fillRect(-.3,-1.18,.6,.06)}g.restore()}
function rr(x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.fill()}
function pine(x,y,s){blob(x,y,0,.8*s);box(x-.12*s,y-.12*s,x+.12*s,y+.12*s,0,.5*s,C.wood);for(const[z,r,h]of[[.4,.95,1.5],[1.3,.72,1.4],[2.1,.5,1.3]]){const t=P(x,y,(z+h)*s),l=P(x-r*s,y+r*s,z*s),c=P(x+r*s*.8,y+r*s*.8,z*s),q=P(x+r*s,y-r*s,z*s);poly([t,l,c],'#74b583');poly([t,c,q],'#5a9f73')}}
function topiary(x,y,s){blob(x,y,0,.8*s);box(x-.12*s,y-.12*s,x+.12*s,y+.12*s,0,.4*s,C.wood);box(x-.62*s,y-.62*s,x+.62*s,y+.62*s,.35*s,1.6*s,'#5fa777');box(x-.34*s,y-.34*s,x+.34*s,y+.34*s,1.6*s,2.1*s,'#5fa777')}
const SKINS=['#f2c9a4','#b97a52','#8a5638'];
const PROP={person:(p,i)=>person(p[1],p[2],0,p[3],p[4],SKINS[i%3]),tree:p=>pine(p[1],p[2],1.2),lamp:p=>{const[,x,y]=p;blob(x,y,0,.2);strokeLine([P(x,y,0),P(x,y,2.6)],C.ink,U*.09);box(x-.2,y-.2,x+.2,y+.2,2.5,2.9,'#f7f3ea')},
 bench:p=>{const[,x,y]=p;box(x-.6,y-1,x-.45,y+1,.3,1,C.wood);box(x-.45,y-1,x+.2,y+1,.3,.45,C.wood)},bench2:p=>{const[,x,y]=p;box(x-1,y-.6,x+1,y-.45,.3,1,C.wood);box(x-1,y-.45,x+1,y+.2,.3,.45,C.wood)},
 lounger:p=>{const[,x,y]=p;box(x-.35,y-.8,x+.35,y+.8,.2,.34,'#fff8ea');box(x-.35,y-.8,x+.35,y-.6,.34,.9,C.coral)},
 umbrella:p=>{const[,x,y]=p;blob(x,y,0,1.1);strokeLine([P(x,y,0),P(x,y,2.4)],C.wood,U*.1);const t=P(x,y,3),n=8;for(const pass of[0,1])for(let i=0;i<n;i++){const a=i/n*TAU,b=(i+1)/n*TAU,front=Math.sin((a+b)/2+Math.PI/4)>0;if(front!==!!pass)continue;poly([t,P(x+Math.cos(a)*1.5,y+Math.sin(a)*1.5,2.1),P(x+Math.cos(b)*1.5,y+Math.sin(b)*1.5,2.1)],i%2?'#fff8ea':C.coral)}},
 hedge:p=>box(p[1],p[2],p[3],p[4],0,1.1,'#5fa777'),ball:p=>{const q=P(p[1],p[2],.25);blob(p[1],p[2],0,.22);g.fillStyle=C.yellow;g.beginPath();g.arc(q[0],q[1],U*.24,0,TAU);g.fill()}};
function paintSpot(st){ // draws the whole spot around the origin with the current g and U
 const s=spot,bz=s.base||0,low=f=>()=>{g.save();g.translate(0,-bz*U*KZ);f();g.restore()},m=5.5,hw=s.hw,hh=s.hh,X=hw+m,Y=hh+m;
 let seed=s.id.length*7+hw*13|0;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
 for(let i=0;i<9;i++){const x=lerp(-X,X,rnd()),y=lerp(-Y,Y,rnd()),r=1.5+rnd()*2.5;poly([P(x-r,y-r,bz),P(x+r,y-r,bz),P(x+r,y+r*.6,bz),P(x-r,y+r*.6,bz)],s.ground?'rgba(255,255,255,.18)':C.grass2)}
 if(s.sea){poly([P(-60,-hh-3.2,0),P(60,-hh-3.2,0),P(60,-60,0),P(-60,-60,0)],'#d9f0f2');poly([P(-60,-hh-3.6,0),P(60,-hh-3.6,0),P(60,-60,0),P(-60,-60,0)],C.sea);for(let i=0;i<14;i++){const x=lerp(-X,X,rnd()),y=-hh-4.2-rnd()*4;strokeLine([P(x,y,0),P(x+1.4,y-1.4,0)],'#b5deea',2)}}
 else poly([P(-1.6,hh,bz),P(1.6,hh,bz),P(1.6,60,bz),P(-1.6,60,bz)],C.sand);
 if(!s.ramp){
 const D=contour(bounds,.001,-hw-1,-hh-1,hw+1,hh+1,.25)[0];path(loopOf(D,-.22));g.fillStyle='rgba(45,49,66,.16)';g.fill();path(loopOf(D,0));g.fillStyle=s.deck;g.fill();
 g.save();g.clip();for(let x=-hw+3;x<hw;x+=3)strokeLine([P(x,-hh,0),P(x,hh,0)],'rgba(45,49,66,.05)',1.2);for(let y=-hh+3;y<hh;y+=3)strokeLine([P(-hw,y,0),P(hw,y,0)],'rgba(45,49,66,.05)',1.2);g.restore();
 for(const p of s.pits)drawPit(p,st);
 }
 const items=[];(s.pyr||[]).forEach(b=>items.push([(b[0]+b[2]+b[1]+b[3])/2,()=>drawPyr(b)]));(s.boxes||[]).forEach(b=>items.push([(b[0]+b[2]+b[1]+b[3])/2,()=>drawBox(b)]));(s.rails||[]).forEach(r=>items.push([(r[0]+r[3]+r[1]+r[4])/2+.2,()=>drawRail(r)]));
 s.props.forEach((p,i)=>items.push([p[0]==='hedge'?-99:p[1]+p[2],()=>PROP[p[0]](p,i)]));
 // trees around the back and sides; low ones only at the front so nothing hides the skater
 for(let i=0;i<34;i++){const e=rnd()*4|0,o=1.6+rnd()*3.4;let x,y;if(e===0){x=lerp(-X,X,rnd());y=-hh-o}else if(e===1){x=-hw-o;y=lerp(-Y,Y,rnd())}else if(e===2){x=lerp(-X,X,rnd());y=hh+o+1.4}else{x=hw+o+1.4;y=lerp(-Y,Y,rnd())}
  if(s.sea&&(e===0||y<-hh-1.5)||Math.abs(x)<2.6&&y>0||s.ramp&&e>1&&x<hw+6&&y<hh+5)continue;const k=e<2?.9+rnd()*.5:.6+rnd()*.3;if(items.some(q=>q[2]&&Math.hypot(q[2]-x,q[3]-y)<2))continue;const t=rnd()<.5?pine:topiary;items.push([s.ramp&&e<2?-900+x+y:x+y,low(()=>t(x,y,k)),x,y])}
 if(s.ramp)items.push([-500,()=>drawRamp(s.pits[0],st)],[-499,()=>drawEvent(s)]);
 items.sort((a,b)=>a[0]-b[0]).forEach(q=>q[1]())}
function bake(){
 if(spot.loop){bakeWalk(dpr,.16);return}
 const m=6.5,hw=spot.hw+m,hh=spot.hh+m;LX=-(hw+hh)*U;LY=-(hw+hh)*U*KY-3*U;LW=-2*LX;LH=(hw+hh)*U*KY-LY+(spot.base?2*U:0);
 const k=Math.min(dpr,Math.sqrt(13e6/(LW*LH)));if(!layer)layer=document.createElement('canvas');layer.width=Math.round(LW*k);layer.height=Math.round(LH*k);
 g=layer.getContext('2d');g.setTransform(k,0,0,k,-LX*k,-LY*k);paintSpot(.16);g=screenCtx}
function thumb(c,s){const u=U,sp=spot,w=c.width,h=c.height;spot=s;g=c.getContext('2d');U=Math.min(w/((s.hw+s.hh)*2+1),h/((s.hw+s.hh)*KY*2+1));g.setTransform(1,0,0,1,0,0);g.fillStyle=s.ground||C.grass;g.fillRect(0,0,w,h);g.translate(w/2,h/2+U*.6);s.loop?thumbWalk(w,h):paintSpot(.4);g=screenCtx;U=u;spot=sp}
