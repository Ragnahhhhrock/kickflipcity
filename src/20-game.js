// ================= RENDERER / SCENE =================
const cv=$('game');
const renderer=new THREE.WebGLRenderer({canvas:cv,antialias:Math.min(devicePixelRatio||1,2)<2,powerPreference:'high-performance'});
const scene=new THREE.Scene();scene.background=new THREE.Color(0x1b1033);scene.fog=new THREE.Fog(0x1b1033,45,120);
const cam=new THREE.PerspectiveCamera(62,1,.1,200);
function resize(){const d=Math.min(devicePixelRatio||1,1.75);renderer.setPixelRatio(d);renderer.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.baseFov=cam.aspect<1?72:58;cam.fov=cam.baseFov;cam.updateProjectionMatrix();}
addEventListener('resize',resize);resize();
const grad=new THREE.DataTexture(new Uint8Array([70,70,70,255,150,150,150,255,255,255,255,255]),3,1,THREE.RGBAFormat);grad.minFilter=grad.magFilter=THREE.NearestFilter;grad.needsUpdate=true;
scene.add(new THREE.HemisphereLight(0xb9a8ff,0x2a1a4d,1.0));
const sun=new THREE.DirectionalLight(0xffffff,2.2);sun.position.set(30,60,20);scene.add(sun);
const mkGeo=(B,col)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(B.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(B.n,3));if(col)g.setAttribute('color',new THREE.Float32BufferAttribute(B.c,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(B.u,2));g.setIndex(B.i);return g;};
const winTex=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,128,128);const pal=['#ffe28a','#7af0ff','#ff8ad8','#2a2140','#2a2140','#2a2140'];let r=7;for(let y=0;y<4;y++)for(let x=0;x<4;x++){r=(r*9301+49297)%233280;g.fillStyle=pal[r%pal.length];g.fillRect(x*32+6,y*32+7,20,16);}const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.NearestFilter;return t;})();
const tm=(o)=>new THREE.MeshToonMaterial(Object.assign({gradientMap:grad},o));
scene.add(new THREE.Mesh(mkGeo(BW,1),tm({vertexColors:true,map:winTex})));
scene.add(new THREE.Mesh(mkGeo(BF,1),tm({vertexColors:true})));
scene.add(new THREE.Mesh(mkGeo(BO,0),new THREE.MeshBasicMaterial({color:INK,side:THREE.BackSide})));
const ground=new THREE.Mesh(new THREE.PlaneGeometry(400,400),tm({color:0x3a3552}));ground.rotation.x=-Math.PI/2;scene.add(ground);
// shop sign + door glow
const sign=(()=>{const c=document.createElement('canvas');c.width=256;c.height=64;const g=c.getContext('2d');g.fillStyle='#120a24';g.fillRect(0,0,256,64);g.strokeStyle='#ffd23f';g.lineWidth=6;g.strokeRect(3,3,250,58);g.fillStyle='#ffd23f';g.font="italic 700 34px 'Chakra Petch',system-ui,sans-serif";g.textAlign='center';g.textBaseline='middle';g.fillText('SKATE SHOP',128,34);return new THREE.Mesh(new THREE.PlaneGeometry(6,1.5),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c)}));})();
sign.position.set(SHOP.x,5.2,6.95);sign.rotation.y=Math.PI;scene.add(sign);
const doorGlow=new THREE.Mesh(new THREE.CylinderGeometry(1.6,1.6,.05,24),new THREE.MeshBasicMaterial({color:0xff4fb0}));doorGlow.position.set(SHOP.x,.06,SHOP.z);scene.add(doorGlow);
// coins & letters & flags
const coinGeo=new THREE.CylinderGeometry(.35,.35,.1,14);coinGeo.rotateX(Math.PI/2);
const coinMat=tm({color:0xffd23f,emissive:0x7a5a00});
for(const c of coins){c.m=new THREE.Mesh(coinGeo,coinMat);c.m.position.set(c.x,getH(c.x,c.z)+.9,c.z);scene.add(c.m);const o=new THREE.Mesh(coinGeo,new THREE.MeshBasicMaterial({color:INK,side:THREE.BackSide}));o.scale.set(1.25,1.25,1.5);c.m.add(o);}
const letTex={};for(const l of letters){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.fillStyle='#ffd23f';g.strokeStyle='#120a24';g.lineWidth=12;g.beginPath();g.arc(64,64,54,0,7);g.fill();g.stroke();g.fillStyle='#120a24';g.font="italic 700 78px 'Chakra Petch',system-ui,sans-serif";g.textAlign='center';g.textBaseline='middle';g.fillText(l.ch,64,70);l.m=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),fog:false}));l.m.scale.set(1.5,1.5,1);l.m.position.set(l.x,l.y,l.z);scene.add(l.m);}
for(const r of RUNS){const g=new THREE.Group();const pole=new THREE.Mesh(new THREE.CylinderGeometry(.06,.06,3,6),tm({color:0xdddddd}));pole.position.y=1.5;const fl=new THREE.Mesh(new THREE.PlaneGeometry(1.2,.8),new THREE.MeshBasicMaterial({color:r.col,side:THREE.DoubleSide}));fl.position.set(.6,2.6,0);const ring=new THREE.Mesh(new THREE.RingGeometry(1.1,1.4,24),new THREE.MeshBasicMaterial({color:r.col,side:THREE.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.y=.07;g.add(pole,fl,ring);g.position.set(r.x,getH(r.x,r.z),r.z);r.g=g;r.fl=fl;scene.add(g);}
// sparks
const SP=80,spPos=new Float32Array(SP*3),spVel=[],spLife=new Float32Array(SP);for(let i=0;i<SP;i++){spVel.push([0,0,0]);spPos[i*3+1]=-99;}
const spGeo=new THREE.BufferGeometry();spGeo.setAttribute('position',new THREE.BufferAttribute(spPos,3));
scene.add(new THREE.Points(spGeo,new THREE.PointsMaterial({color:0xffd23f,size:.22,fog:false})));let spI=0;
function spark(x,y,z,n,sp=3){for(let k=0;k<n;k++){const i=spI++%SP;spPos[i*3]=x;spPos[i*3+1]=y;spPos[i*3+2]=z;spVel[i]=[(Math.random()-.5)*sp,Math.random()*sp,(Math.random()-.5)*sp];spLife[i]=.5;}}
// ================= SKATER MODEL =================
const sk={};
const Pm=(g,col)=>{const m=new THREE.Mesh(g,tm({color:col}));const o=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:INK,side:THREE.BackSide}));o.scale.setScalar(1.18);m.add(o);return m;};
sk.root=new THREE.Group();scene.add(sk.root);
sk.yaw=new THREE.Group();sk.root.add(sk.yaw);
sk.boardG=new THREE.Group();sk.yaw.add(sk.boardG);
sk.deck=Pm(new THREE.BoxGeometry(.9,.05,.26),0xff4fb0);sk.deck.position.y=.14;sk.boardG.add(sk.deck);
sk.wheels=[];for(const[x,z]of[[.28,.1],[.28,-.1],[-.28,.1],[-.28,-.1]]){const w=Pm(new THREE.BoxGeometry(.1,.1,.06),0xf4f4f4);w.position.set(x,.06,z*1.2);sk.boardG.add(w);}
sk.body=new THREE.Group();sk.yaw.add(sk.body);
sk.legL=Pm(new THREE.BoxGeometry(.17,.62,.17),0x3a5fa8);sk.legR=sk.legL.clone();sk.legR.material=sk.legL.material;
sk.legL.position.set(.26,.5,0);sk.legR.position.set(-.26,.5,0);sk.body.add(sk.legL,sk.legR);
sk.torso=new THREE.Group();sk.torso.position.y=.82;sk.body.add(sk.torso);
sk.chest=Pm(new THREE.BoxGeometry(.5,.58,.28),0xf2f2f2);sk.chest.position.y=.3;sk.torso.add(sk.chest);
sk.head=Pm(new THREE.SphereGeometry(.17,10,8),0xf0b78c);sk.head.position.y=.76;sk.torso.add(sk.head);
sk.helm=Pm(new THREE.SphereGeometry(.2,10,6,0,Math.PI*2,0,Math.PI/2),0xe8e8e8);sk.helm.position.y=.8;sk.torso.add(sk.helm);
sk.armL=Pm(new THREE.BoxGeometry(.12,.5,.12),0xf2f2f2);sk.armR=Pm(new THREE.BoxGeometry(.12,.5,.12),0xf2f2f2);
sk.armLg=new THREE.Group();sk.armRg=new THREE.Group();sk.armL.position.y=-.25;sk.armR.position.y=-.25;sk.armLg.add(sk.armL);sk.armRg.add(sk.armR);sk.armLg.position.set(.33,.52,0);sk.armRg.position.set(-.33,.52,0);sk.torso.add(sk.armLg,sk.armRg);
sk.shadow=new THREE.Mesh(new THREE.CircleGeometry(.6,16),new THREE.MeshBasicMaterial({color:INK,transparent:true,opacity:.5}));sk.shadow.rotation.x=-Math.PI/2;scene.add(sk.shadow);
function dress(){const eq=save.eq,b=item('board',eq.board),s=item('shirt',eq.shirt),p=item('pants',eq.pants),h=item('helmet',eq.helmet);
 sk.deck.material.color.set(b.deck);sk.legL.material.color.set(p.col);sk.chest.material.color.set(s.col);sk.armL.material.color.set(s.col);sk.armR.material.color.set(s.col);sk.helm.material.color.set(h.col);}
