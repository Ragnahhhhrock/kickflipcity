// City layout: 5x5 blocks, 3-wide streets, 5-wide blocks (sidewalk ring + 3x3 core).
const BP=8,NB=5,M=NB*BP+3;
const PARKS=[
 {id:'slalom',name:'Cone Alley',bx:0,by:0,col:[255,79,176]},
 {id:'downhill',name:'Steep Street',bx:4,by:0,col:[63,224,255]},
 {id:'jump',name:'Sky Kicker',bx:0,by:4,col:[255,210,63]},
 {id:'ramp',name:'Bowl Yard',bx:4,by:4,col:[125,255,154]}];
const SHOPS=[{id:'shop',name:'Wheelhouse',bx:1,by:2,col:[255,150,60]},{id:'shop',name:'Deck & Co',bx:3,by:2,col:[200,120,255]}];
const PADS=PARKS.concat(SHOPS).map(p=>({...p,x:p.bx*BP+5.5,y:p.by*BP+5.5,away:false}));
const hash=(a,b,c)=>{let h=(a*374761393+b*668265263+(c||0)*2147483647)>>>0;h=(h^(h>>>13))*1274126177>>>0;return((h^(h>>>16))>>>0)/4294967296};
const BCOL=[[110,86,190],[70,130,200],[190,80,160],[60,150,150],[150,100,200],[200,110,110]];
function blockKind(bx,by){if(PADS.some(p=>p.bx===bx&&p.by===by))return 1;return 0}
function tk(tx,ty){if(tx<0||ty<0||tx>=M||ty>=M)return 9;const lx=tx%BP,ly=ty%BP;if(lx<3||ly<3)return 0;if(lx===3||lx===7||ly===3||ly===7)return 1;return 2}
function bldH(tx,ty){if(tk(tx,ty)!==2)return 0;const bx=tx/BP|0,by=ty/BP|0;if(blockKind(bx,by))return 0;const i=tx%BP-4,j=ty%BP-4;
 return 1.2+hash(bx,by,1)*1.2+(i===0&&j===0?1.1:0)+(hash(bx,by,3+i*3+j)>.7?.5:0)}
// kicker ramps scattered along street centres
const ramps=[];
function mkRamps(){ramps.length=0;
 for(let n=0;n<16;n++){const vertical=n%2===0,k=1+(Math.random()*NB|0),lane=BP*(Math.random()*NB|0)+1.5, along=BP*(Math.random()*NB|0)+4+Math.random()*3;
  const d=vertical?(Math.random()<.5?2:3):(Math.random()<.5?0:1);let r;
  if(vertical)r={x0:lane+.5-1,x1:lane+.5+1,y0:along,y1:along+2.8};else r={x0:along,x1:along+2.8,y0:lane+.5-1,y1:lane+.5+1};
  if(ramps.some(o=>Math.abs(o.x0-r.x0)<6&&Math.abs(o.y0-r.y0)<6))continue;r.d=d;r.h=1.15;ramps.push(r)}}
function rampZ(r,x,y){if(x<r.x0||x>r.x1||y<r.y0||y>r.y1)return -1;const L=r.d<2?r.x1-r.x0:r.y1-r.y0,u=r.d===0?x-r.x0:r.d===1?r.x1-x:r.d===2?y-r.y0:r.y1-y;return r.h*clamp(u/L,0,1)}
function cityGround(x,y){let z=0;for(const r of ramps){const q=rampZ(r,x,y);if(q>z)z=q}return z}
function solidAt(x,y,z){const tx=Math.floor(x),ty=Math.floor(y);if(tk(tx,ty)===9)return true;{const bh=bldH(tx,ty);if(bh>0&&bh>z+.2)return true}
 for(const r of ramps){const q=rampZ(r,x,y);if(q>z+.5)return true}return false}
// coins and pedestrians
let coins=[],peds=[],drones=[];
function streetSpot(){for(;;){const tx=Math.random()*M|0,ty=Math.random()*M|0,k=tk(tx,ty);if(k===0||k===1)return[tx+.5,ty+.5]}}
function spawnCoins(n){for(let i=0;i<n;i++){const[x,y]=streetSpot();coins.push({x,y,t:Math.random()*6})}}
function spawnPeds(){peds=[];for(let i=0;i<18;i++){const[x,y]=streetSpot();const a=Math.floor(Math.random()*4)*Math.PI/2;peds.push({x,y,a,col:pick([PINK,CYAN,GOLD,GREEN,[255,255,255],[255,130,60]]),t:Math.random()*9,fall:0})}}
function updPeds(dt){for(const p of peds){p.t+=dt;if(p.fall>0){p.fall-=dt;continue}const nx=p.x+Math.cos(p.a)*1.3*dt,ny=p.y+Math.sin(p.a)*1.3*dt;
  if(solidAt(nx,ny,0)||Math.random()<dt*.15){p.a=Math.floor(Math.random()*4)*Math.PI/2}else{p.x=nx;p.y=ny}}}
// ground colours for the city
function cityTile(tx,ty){const k=tk(tx,ty);if(k===9)return null;
 if(k===0){const c=(tx+ty)&1?[66,58,108]:[60,53,100];return c}
 if(k===1)return(tx+ty)&1?[132,122,176]:[124,115,168];
 const bx=tx/BP|0,by=ty/BP|0,pd=PADS.find(p=>p.bx===bx&&p.by===by);
 if(pd)return[pd.col[0]*.35+40,pd.col[1]*.35+40,pd.col[2]*.35+40].map(v=>v|0);
 return[90,80,130]}
