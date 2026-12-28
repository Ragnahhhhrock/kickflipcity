// Skate spots. A pit is a signed-distance shape (d>0 inside) dug below the deck, with a rounded transition of max slope 2.2.
const LIP=2.2,TH=Math.atan(LIP),RK=1/(1-Math.cos(TH)),SK=RK*Math.sin(TH);
const smax=(a,b,k)=>{const h=clamp(.5+.5*(a-b)/k,0,1);return lerp(b,a,h)+k*h*(1-h)};
const circ=(x,y,r)=>(X,Y)=>r-Math.hypot(X-x,Y-y);
const rrect=(x,y,a,b,r)=>(X,Y)=>{const p=Math.abs(X-x)-a+r,q=Math.abs(Y-y)-b+r;return r-Math.hypot(Math.max(p,0),Math.max(q,0))-Math.min(Math.max(p,q),0)};
const blend=(k,...f)=>(x,y)=>f.reduce((v,q)=>v===null?q(x,y):smax(v,q(x,y),k),null);
const snake=(pts,r)=>(x,y)=>{let m=1e9;for(let i=1;i<pts.length;i++){const[a,b]=pts[i-1],[c,d]=pts[i],u=c-a,v=d-b,t=clamp(((x-a)*u+(y-b)*v)/(u*u+v*v),0,1);m=Math.min(m,Math.hypot(x-a-u*t,y-b-v*t))}return r-m};
const flat=d=>()=>d;
const wave=[];for(let i=0;i<=40;i++){const t=i/40;wave.push([-10.5+t*16,Math.sin(t*TAU*1.15)*3.6])}
// pits: {f shape, D depth(x,y)}; pyr: flat-topped banks; boxes: ledges, stairs; rails: grindable lines
const SPOTS=[
 {id:'pool',name:'Backyard Pool',note:'Drained kidney pool',col:C.pool,tile:'#5aa9c6',deck:C.sand,hw:9.6,hh:8.2,start:[6.8,-6.2,2.3],
  pits:[{f:blend(2.4,circ(-3.1,.6,4.5),circ(3.2,-.4,4.1)),D:x=>lerp(2.1,1.35,clamp((x+3)/6,0,1))}],
  props:[['umbrella',-7.6,-6.4],['lounger',-5.4,-7.1],['lounger',-3.6,-7.1],['hedge',-11,-9.6,11,-8.9],['hedge',-11.2,-8.9,-10.5,9],['person',7.9,-3.4,C.purple,C.yellow],['person',7.9,-2.4,C.teal,0],['ball',7.4,5.6]]},
 {id:'clover',name:'Clover Bowl',note:'Three pockets, one line',col:C.stone,deck:'#efe6d3',hw:9.6,hh:9.4,start:[-7.4,-6.8,.8],
  pits:[{f:blend(2,circ(0,-3.4,4.1),circ(-3.3,2.3,4.1),circ(3.3,2.3,4.1)),D:flat(1.95)}],
  props:[['bench',-8.6,0],['lamp',-8.8,-8.4],['person',-8,3.4,C.coral,C.navy],['person',6.6,-7.6,C.navy,0],['person',7.6,-7.2,C.pink,C.yellow],['bench2',4,-8.8]]},
 {id:'plaza',name:'Town Plaza',note:'Stairs, ledges and rails',col:C.stone,deck:'#e9dfcb',hw:12,hh:9.5,start:[-10,3,0],pits:[],
  boxes:[[-12,-9.5,-5,-3.4,0,.9,'#ddd2bd'],[-5,-8,-4.5,-4.6,0,.68,'#ddd2bd'],[-4.5,-8,-4,-4.6,0,.45,'#ddd2bd'],[-4,-8,-3.5,-4.6,0,.23,'#ddd2bd'],[-3,6.2,4,7,0,.42,C.coral],[7.5,-7.5,8.3,-1.5,0,.42,C.teal],[-8.5,4.6,-5,5.2,0,.3,C.yellow]],
  pyr:[[-.5,-2.2,6,3.2,0,.9,1.9],[-10.6,-3.4,-7.2,-1,0,.9,2.4,'up']],
  rails:[[-5.4,-6.3,1.45,-3.1,-6.3,.6],[.8,-7.2,.5,5.8,-7.2,.5]],
  props:[['tree',-13.6,-8],['tree',-13.6,1],['lamp',11.2,-8.8],['bench2',9.6,-8.8],['person',-10.8,-8.6,C.coral,C.yellow],['person',-9.8,-8.7,C.teal,0],['person',10.9,4,C.purple,C.navy]]},
 {id:'snake',name:'Snake Run',note:'Carve down to the deep end',col:[238,226,200],deck:'#e3dccb',hw:14,hh:9,start:[-10.4,0,.6],inside:1,
  pits:[{f:blend(1.6,snake(wave,2.75),circ(7.2,2.4,5)),D:x=>lerp(1.15,2,clamp((x+2)/8,0,1))}],
  props:[['tree',-12.4,-10.4],['lamp',2,-8.4],['bench2',6.5,-8.2],['person',9.2,-7.2,C.navy,C.coral],['person',-12.6,-6,C.pink,0],['person',4,-7.8,C.teal,C.yellow]]},
 {id:'combi',name:'Combi Pool',note:'Square, round, and a spine',col:C.pool,tile:C.coral,deck:C.sand,hw:12.2,hh:7.4,start:[-10.9,-6,.9],
  pits:[{f:rrect(-5.2,0,5,5,3.4),D:flat(1.9)},{f:circ(5.55,0,5.15),D:flat(2.1)}],
  props:[['umbrella',10.6,-6.2],['person',-1.2,-6.6,C.coral,0],['person',0,-6.7,C.purple,C.yellow],['person',1,-6.6,C.navy,C.coral],['bench2',5.4,-6.8],['lamp',-11.6,2]]},
 {id:'beach',name:'Beach Park',note:'Big pit, funbox and rail',col:C.stone,deck:'#e6dcc8',ground:C.sand,sea:1,hw:13,hh:10.4,start:[-11.8,-6,.6],
  pits:[{f:rrect(0,0,11,8.4,4.2),D:flat(1.5)}],
  pyr:[[-3.4,-2.8,3.4,2.4,-1.5,.95,2]],boxes:[[-5.5,4,1.5,4.7,-1.5,.4,C.coral]],
  rails:[[-3.5,-4.7,-1,2.5,-4.7,-1]],
  props:[['umbrella',-14.6,-4],['umbrella',-14.8,2.4],['lamp',-12.4,-9.8],['person',-6,-9.4,C.coral,C.yellow],['person',-5,-9.5,C.teal,0],['person',3,-9.4,C.purple,C.navy],['bench2',8,-9.7]]},
 // competition vert ramp on the grass: decks at z 0, open at both ends, faster top speed than the other spots
 {id:'halfpipe',name:'Competition Half Pipe',note:'Contest size, contest crowd',col:[226,205,168],deck:'#cfa57f',ramp:6,base:-3,r:.05,vmax:15,pump:1.7,hw:8,hh:9.5,start:[-7,-4.5,.12],
  pits:[{f:x=>6-Math.abs(x),D:flat(2.9)}],
  props:[['person',-7.3,1.6,C.coral,C.yellow],['person',-7.3,2.7,C.purple,0],['person',-7.3,6.4,C.pink,C.navy],['person',7.2,-7.2,C.navy,C.coral],['person',7.2,-6.1,C.teal,0]]}
];
// Beachside walk: one long path that loops every WALK metres, with bowls on terraces along the land side.
const WALK=168,PATHW=2.7,pathY=x=>1.1*Math.sin(x/WALK*TAU*3),shoreY=x=>pathY(x)-9.4;
const walkBowl=(x,hw,hh,D,col,tile,...f)=>{const y=pathY(x)+PATHW+hh-.5;return{x,y,col,tile,box:[x-hw-.4,y-hh-.4,x+hw+.4,y+hh+.4],deckf:rrect(x,y,hw,hh,2.4),edge:rrect(x,y-1.35,hw,hh+1.35,2.4),f:blend(2,...f.map(([a,b,r])=>circ(x+a,y+b,r))),D:flat(D)}};
const walkPits=[walkBowl(-63,6.4,6.2,1.5,C.stone,0,[0,.2,4.7]),walkBowl(-21,8,6,1.7,C.pool,C.teal,[-2.9,.5,4.1],[2.9,0,3.8]),walkBowl(21,7.4,7.4,1.7,C.stone,0,[0,-2.4,3.6],[-2.8,2.2,3.5],[2.8,2.2,3.5]),walkBowl(63,8.6,5.6,1.5,C.pool,C.coral,[-4,.6,3.4],[0,-.4,3],[4,.6,3.4])];
SPOTS.unshift({id:'walk',name:'Beachside Walk',note:'Cruise the coast, bowls on the way',loop:WALK,cruise:4.1,zoom:.84,view:.58,vmax:9,sea:1,ground:C.grass,col:C.stone,deck:'#efe6d3',hw:WALK,hh:16,start:[-79,pathY(-79),0],pits:walkPits,props:[],
 edge:(x,y)=>walkPits.reduce((d,p)=>Math.max(d,p.edge(x,y)),PATHW-Math.abs(y-pathY(x)))});
let spot=null;
const inDist=(x,y)=>{let d=-1e9;for(const p of spot.pits)d=Math.max(d,p.f(x,y));return d};
function pitZ(p,x,y){const d=p.f(x,y);if(d<=0)return 0;const D=p.D(x,y),R=RK*D,s=SK*D;return d>=s?-D:-D+R-Math.sqrt(R*R-(s-d)*(s-d))}
function pyrZ(b,x,y){const[x0,y0,x1,y1,z,h,r,k]=b;if(x<=x0||x>=x1||y<=y0||y>=y1)return -1e9;return z+h*Math.min(1,(k==='up'?y1-y:Math.min(x-x0,x1-x,y-y0,y1-y))/r)}
function smooth(x,y){let z=0;for(const p of spot.pits){const q=pitZ(p,x,y);if(q<z)z=q}for(const b of spot.pyr||[])z=Math.max(z,pyrZ(b,x,y));return z}
function boxAt(x,y){let t=null;for(const b of spot.boxes||[])if(x>b[0]&&x<b[2]&&y>b[1]&&y<b[3]&&(t===null||b[4]+b[5]>t))t=b[4]+b[5];return t}
function ground(x,y){const s=smooth(x,y),b=boxAt(x,y);return b===null?s:Math.max(b,s)}
function grad(x,y){if(boxAt(x,y)!==null)return[0,0];const e=.02;return[(smooth(x+e,y)-smooth(x-e,y))/(2*e),(smooth(x,y+e)-smooth(x,y-e))/(2*e)]}
function lipOut(x,y){const e=.03;let a=inDist(x-e,y)-inDist(x+e,y),b=inDist(x,y-e)-inDist(x,y+e);const l=Math.hypot(a,b)||1;return[a/l,b/l]}
const bounds=(x,y)=>spot.edge?spot.edge(x,y):rrect(0,0,spot.hw,spot.hh,spot.r||1.2)(x,y);
