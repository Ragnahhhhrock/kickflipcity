// Kickflip City: skate pools, bowls and parks. Canvas 2D, mobile first, no runtime dependencies.
const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,fmt=n=>Math.round(n).toLocaleString('en-US'),TAU=Math.PI*2;
const angDiff=(a,b)=>{let d=(a-b)%TAU;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;return d};
function track(n,p){try{if(typeof gtag==='function')gtag('event',n,p||{})}catch(e){}}
const store={get(k,d){try{const v=localStorage.getItem(k);return v===null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};

// palette: flat, warm, daylight (see STYLE.md)
const C={paper:'#fff8ea',ink:'#2d3142',coral:'#e8705a',grass:'#a9cf9a',grass2:'#9cc68d',sand:'#f0e3c6',stone:[229,223,211],pool:[150,205,224],yellow:'#f5c242',teal:'#1f8a84',purple:'#8a64a8',navy:'#4a5a8c',pink:'#eba6a0',wood:'#b9785a',sea:'#8ac5dc'};
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const shade=(c,f)=>{const a=typeof c==='string'?hex(c):c;return`rgb(${a.map(v=>Math.min(255,v*f|0)).join()})`};

// screen and projection. x,y are ground axes in metres, z is up. Larger x+y is nearer the viewer.
const cv=$('game'),screenCtx=cv.getContext('2d');
const KY=.6,KZ=.78;
let g=screenCtx,W=0,H=0,U=28,dpr=1;
function resize(){dpr=Math.min(3,devicePixelRatio||1);W=innerWidth;H=innerHeight;cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);U=clamp(Math.min(W,H)/13.5,25,46)*(spot&&spot.zoom||1)}
const P=(x,y,z)=>[(x-y)*U,(x+y)*U*KY-z*U*KZ];
function path(p){g.beginPath();g.moveTo(p[0][0],p[0][1]);for(let i=1;i<p.length;i++)g.lineTo(p[i][0],p[i][1]);g.closePath()}
function poly(p,fill){path(p);g.fillStyle=fill;g.fill()}
function box(x0,y0,x1,y1,z0,z1,c){
 poly([P(x1,y0,z0),P(x1,y1,z0),P(x1,y1,z1),P(x1,y0,z1)],shade(c,.74));
 poly([P(x0,y1,z0),P(x1,y1,z0),P(x1,y1,z1),P(x0,y1,z1)],shade(c,.87));
 poly([P(x0,y0,z1),P(x1,y0,z1),P(x1,y1,z1),P(x0,y1,z1)],shade(c,1))}
function blob(x,y,z,r,a){const p=P(x,y,z);g.fillStyle=`rgba(45,49,66,${a||.16})`;g.beginPath();g.ellipse(p[0],p[1],r*U*1.3,r*U*.78,0,0,TAU);g.fill()}
function strokeLine(pts,col,w){g.beginPath();g.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)g.lineTo(pts[i][0],pts[i][1]);g.strokeStyle=col;g.lineWidth=w;g.lineCap=g.lineJoin='round';g.stroke()}
