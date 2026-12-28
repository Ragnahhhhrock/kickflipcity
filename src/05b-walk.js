// Beachside Walk scenery. The path is endless, so it is drawn live around the skater; only the bowls are baked.
const WALKC={wood:'#e6c596',shallow:'#bfe8ea',wet:'#e2cfa6',deep:'#72b7d3',leaf:['#5fa777','#74b583','#4f966a']};
function palm(x,y,s,t){const w=Math.sin(t*.9+x)*.05,top=P(x+.45*s,y-.25*s,3.5*s),b=P(x,y,0),m=P(x+.05*s,y,1.9*s);blob(x+.9*s,y+.5*s,0,1.1*s,.12);
 g.beginPath();g.moveTo(b[0],b[1]);g.quadraticCurveTo(m[0],m[1],top[0],top[1]);g.strokeStyle=C.wood;g.lineWidth=U*.24*s;g.lineCap='round';g.stroke();
 for(let i=0;i<8;i++){const a=i/8*TAU+.3+w,L=1.75*s*U,ex=top[0]+Math.cos(a)*L,ey=top[1]+Math.sin(a)*L*.55+L*.34,cx=top[0]+Math.cos(a)*L*.55,cy=top[1]+Math.sin(a)*L*.4-L*.34;g.beginPath();g.moveTo(top[0],top[1]);g.quadraticCurveTo(cx,cy-L*.1,ex,ey);g.quadraticCurveTo(cx,cy+L*.3,top[0],top[1]);g.fillStyle=WALKC.leaf[i%3];g.fill()}
 g.fillStyle='#8a5a44';for(const d of[-.09,.1]){g.beginPath();g.arc(top[0]+d*U*s,top[1]+U*.1*s,U*.1*s,0,TAU);g.fill()}}
const quad=(x0,y0,x1,y1,z,c)=>poly([P(x0,y0,z),P(x1,y0,z),P(x1,y1,z),P(x0,y1,z)],c);
const WPROP={palm:(p,x,y,t)=>palm(x,y,p[3],t),
 towel:(p,x,y)=>{quad(x-.5,y-1,x+.5,y+1,.02,p[3]);quad(x-.5,y-.25,x+.5,y+.25,.02,C.paper)},
 board:(p,x,y)=>{const a=P(x,y,.95);blob(x,y,0,.25);g.fillStyle=p[3];g.beginPath();g.ellipse(a[0],a[1],U*.26,U*.86,.12,0,TAU);g.fill();strokeLine([P(x-.06,y+.06,.2),P(x+.08,y-.08,1.75)],C.paper,U*.06)},
 castle:(p,x,y)=>{box(x-.5,y-.5,x+.5,y+.5,0,.3,'#e6cf9c');box(x-.25,y-.25,x+.25,y+.25,.3,.62,'#e6cf9c');const a=P(x,y,.62),b=P(x,y,1.05);strokeLine([a,b],C.ink,1.5);poly([b,[b[0]+U*.26,b[1]+U*.08],[b[0],b[1]+U*.17]],C.coral)},
 tower:(p,x,y)=>{blob(x,y,0,1.3);for(const[a,b]of[[-.8,-.8],[.8,-.8],[-.8,.8],[.8,.8]])strokeLine([P(x+a,y+b,0),P(x+a*.85,y+b*.85,1.3)],C.wood,U*.12);box(x-.9,y-.9,x+.9,y+.9,1.3,1.45,C.wood);box(x-.65,y-.65,x+.65,y+.65,1.45,2.6,C.paper);box(x-.95,y-.95,x+.95,y+.95,2.6,2.8,C.coral);const a=P(x,y,2.8),b=P(x,y,3.9);strokeLine([a,b],C.ink,2);poly([b,[b[0]+U*.6,b[1]+U*.16],[b[0],b[1]+U*.36]],C.yellow)},
 cart:(p,x,y)=>{blob(x,y,0,1);box(x-.8,y-.45,x+.8,y+.45,.25,1.05,C.pink);strokeLine([P(x,y,1),P(x,y,2.3)],C.ink,U*.07);const n=8,t=P(x,y,2.8);for(let i=0;i<n;i++){const a=i/n*TAU,b=(i+1)/n*TAU;if(Math.sin((a+b)/2+Math.PI/4)>-.1)poly([t,P(x+Math.cos(a)*1.2,y+Math.sin(a)*1.2,2.15),P(x+Math.cos(b)*1.2,y+Math.sin(b)*1.2,2.15)],i%2?C.paper:C.teal)}},
 bush:(p,x,y)=>{blob(x,y,0,.5);for(const[a,b,r]of[[-.3,.1,.36],[.32,-.1,.34],[0,0,.46]]){const q=P(x+a,y+b,.3);g.fillStyle=WALKC.leaf[r>.4?1:0];g.beginPath();g.arc(q[0],q[1],r*U,0,TAU);g.fill()}for(const[a,b]of[[-.2,.5],[.2,.35],[.05,.65]]){const q=P(x+a,y,b);g.fillStyle=p[3];g.beginPath();g.arc(q[0],q[1],U*.08,0,TAU);g.fill()}},
 stroll:(p,x,y,t)=>person(x,y,Math.abs(Math.sin(t*5+p[1]))*.05,p[3],p[4],SKINS[Math.abs(p[1]|0)%3])};
const WALKP=(()=>{ // [kind, x, y, ...]; placed once, always the same
 let seed=77;const rnd=()=>(seed=seed*16807%2147483647)/2147483647,cols=[C.coral,C.teal,C.yellow,C.purple,C.pink,C.navy],col=()=>cols[rnd()*6|0],l=[],h=WALK/2;
 for(let x=-h+2;x<h-2;x+=6.6)l.push(['palm',x+rnd()*2,pathY(x)-PATHW-1.1-rnd()*.8,.95+rnd()*.35]);
 for(let x=-h+1;x<h-3;x+=4.1){const y=shoreY(x),k=rnd(),a=x+rnd()*1.4,c=col();
  if(k<.42)l.push(['umbrella',a,y+2.5],['towel',a+1.4,y+3.3,c],...(rnd()<.6?[['lounger',a-1.6,y+3]]:[]));else if(k<.62)l.push(['towel',a,y+3,c],['towel',a+1.3,y+3.1,col()],['person',a+2.3,y+2.3,col(),col()]);
  else if(k<.76)l.push(['board',a,y+3,c],['board',a+.8,y+2.8,col()],['person',a+1.8,y+3,col(),0]);else if(k<.9)l.push(['castle',a,y+1.9],['ball',a+1.3,y+2.4],['person',a-1.1,y+2.1,col(),col()]);else l.push(['person',a,y+2.6,col(),0],['person',a+.9,y+2.5,col(),col()])}
 for(const x of[-42,42])l.push(['tower',x,shoreY(x)+2.4]);
 const clear=(x,y,r)=>walkPits.every(p=>p.edge(x,y)<-r);
 for(const x of[-42,0,42])l.push(['cart',x,pathY(x)+PATHW+1.3],['person',x+1.7,pathY(x)+PATHW+.9,col(),0],['person',x-1.6,pathY(x)+PATHW+1,col(),col()]);
 for(let x=-h+4;x<h-2;x+=10.5){const y=pathY(x)+PATHW+.5;if(clear(x,y,1.2))l.push(['lamp',x,y]);if(clear(x+3,y,1.4)&&Math.abs(Math.abs(x+3)-42)>3&&Math.abs(x+3)>3)l.push(['bench2',x+3,y+.5])}
 for(const p of walkPits)l.push(['person',p.box[0]+.2,p.y+1.6,col(),col()],['person',p.box[0]+.3,p.y+2.6,col(),0]);
 for(let i=0;i<150;i++){const x=(rnd()-.5)*WALK,y=pathY(x)+PATHW+2.6+rnd()*17;if(clear(x,y,1.1)&&l.every(q=>Math.hypot(q[1]-x,q[2]-y)>1.6))l.push(rnd()<.72||y<16||!clear(x,y,3.5)?['bush',x,y,rnd()<.5?C.pink:C.yellow]:['tree',x,y])}
 return l})();
const STROLL=[0,1,2,3,4,5,6,7].map(i=>['stroll',i*21-80,0,[C.coral,C.navy,C.yellow,C.purple][i%4],i%2?C.paper:0]);
let sprites=[];
function bowlSprite(p,k,st){ // one terrace with its bowl, painted around its own centre
 const[x0,y0,x1,y1]=p.box,l=(x0-y1)*U-4,r=(x1-y0)*U+4,t=(x0+y0)*U*KY-4,b=(x1+y1)*U*KY+U*.5,c=document.createElement('canvas');c.width=Math.ceil((r-l)*k);c.height=Math.ceil((b-t)*k);
 g=c.getContext('2d');g.setTransform(k,0,0,k,-l*k,-t*k);const D=contour(p.deckf,.001,x0,y0,x1,y1,.25)[0];path(loopOf(D,-.2));g.fillStyle='rgba(45,49,66,.16)';g.fill();path(loopOf(D,0));g.fillStyle=SPOTS[0].deck;g.fill();
 drawPit(p,st);g=screenCtx;return{c,x:p.x,l,t,w:c.width/k,h:c.height/k}}
function bakeWalk(k,st){sprites=spot.pits.map(p=>bowlSprite(p,Math.min(k,2.5),st))}
function drawWalk(cx,R,t,skater,depth){
 const a=Math.floor(cx-R),b=Math.ceil(cx+R),near=x=>x+WALK*Math.round((cx-x)/WALK),row=(f,rev)=>{const l=[];for(let x=a;x<=b;x++)l.push(P(x,f(x),0));return rev?l.reverse():l},band=(f,h,c)=>poly([...row(f),...row(h,1)],c);
 const tide=.35*Math.sin(t*.75),foam=x=>shoreY(x)+tide+.28*Math.sin(x/WALK*TAU*23+t*.9)+.16*Math.sin(x/WALK*TAU*41-t*.6),far=x=>pathY(x)-90;
 band(x=>pathY(x)-PATHW,far,C.sand);band(x=>shoreY(x)+.75,far,WALKC.wet);band(foam,far,WALKC.shallow);band(x=>foam(x)-3.4,far,C.sea);band(x=>shoreY(x)-10+.5*Math.sin(x/WALK*TAU*9+t*.3),far,WALKC.deep);
 strokeLine(row(foam),C.paper,U*.17);strokeLine(row(x=>foam(x)-1.5-.5*Math.sin(t*.75+1)),'rgba(255,253,246,.55)',U*.08);
 for(let i=0;i<96;i++){const x=near((i*37.7)%WALK),y=shoreY(x)-3-(i*7.3)%24,k=Math.sin(t*1.3+i*2.1);if(Math.abs(x-cx)>R||k<0)continue;const w=.5+k*.5;strokeLine([P(x-w/2,y+w/2,0),P(x+w/2,y-w/2,0)],`rgba(255,253,246,${k*.6})`,U*.06)}
 g.fillStyle='rgba(185,121,90,.2)';for(let i=0;i<220;i++){const x=near((i*23.3)%WALK),y=pathY(x)-PATHW-.4-(i*1.37)%5.4,q=P(x,y,0);g.fillRect(q[0],q[1],2,1.4)}
 for(let i=0;i<4;i++){const x=near(i*42+t*.35),y=shoreY(x)-9-(i%2)*4,z=Math.sin(t+i)*.06,m=P(x,y,z+2.6),c=[C.coral,C.yellow,C.paper,C.teal][i];if(Math.abs(x-cx)>R)continue;poly([P(x-1,y,z+.45),P(x+1,y,z+.45),P(x+.65,y,z),P(x-.65,y,z)],C.paper);poly([m,P(x+.95,y,z+.65),P(x,y,z+.65)],c);poly([m,P(x-.7,y,z+.65),P(x-.08,y,z+.65)],shade(c,.88))}
 const side=x=>pathY(x)+PATHW;for(let i=0;i<40;i++){const x=near((i*29.1)%WALK),y=side(x)+2+(i*5.3)%22;if(Math.abs(x-cx)<R)quad(x-1.4,y-1,x+1.4,y+1,0,C.grass2)}
 for(const s of sprites){const x=near(s.x),d=x-s.x;if(Math.abs(x-cx)<R+9)g.drawImage(s.c,s.l+d*U,s.t+d*U*KY,s.w,s.h)}
 // boardwalk
 band(x=>pathY(x)-PATHW,x=>side(x),WALKC.wood);g.beginPath();for(let x=a;x<=b;x+=.5){const p=P(x,pathY(x)-PATHW,0),q=P(x,side(x),0);g.moveTo(p[0],p[1]);g.lineTo(q[0],q[1])}g.strokeStyle='rgba(120,74,48,.16)';g.lineWidth=1.3;g.stroke();
 strokeLine(row(x=>pathY(x)-PATHW),C.paper,U*.16);strokeLine(row(side),'rgba(255,248,234,.75)',U*.1);
 const items=[];for(const p of WALKP){const x=near(p[1]);if(Math.abs(x-cx)<R)items.push([p[0]==='towel'?-1e6:x+p[2],p,x,p[2]])}
 STROLL.forEach((p,i)=>{const x=near(p[1]+t*(i%2?.7:-.6)),y=shoreY(x)+1;if(Math.abs(x-cx)<R)items.push([x+y,p,x,y])});
 items.sort((m,n)=>m[0]-n[0]);let done=!skater;
 for(const[d,p,x,y]of items){if(!done&&d>depth){done=true;skater()}if(WPROP[p[0]])WPROP[p[0]](p,x,y,t);else PROP[p[0]]([p[0],x,...p.slice(2)],Math.abs(p[1]|0))}
 if(!done)skater();
 for(let i=0;i<5;i++){const x=near(i*33.6+t*1.6),y=pathY(x)-7+3*Math.sin(t*.25+i*2),q=P(x,y,5),f=Math.sin(t*5+i*1.7)*.16,w=U*.42;if(Math.abs(x-cx)>R)continue;blob(x,y,0,.14,.1);g.beginPath();g.moveTo(q[0]-w,q[1]-w*(.35+f));g.quadraticCurveTo(q[0]-w*.4,q[1]-w*(.5+f),q[0],q[1]);g.quadraticCurveTo(q[0]+w*.4,q[1]-w*(.5+f),q[0]+w,q[1]-w*(.35+f));g.strokeStyle=C.paper;g.lineWidth=U*.1;g.lineCap='round';g.stroke()}}
function thumbWalk(w,h){const s=sprites,c0=g,x=-15;U=w/27;bakeWalk(1,.4);g=c0;const c=P(x,pathY(x)-3.5,0);g.save();g.translate(-c[0],-c[1]);drawWalk(x,(w/U+h/(U*KY))/2+5,1);g.restore();sprites=s}
