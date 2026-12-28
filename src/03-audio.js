// Soft synthesised sounds, including wheels rolling on concrete.
let AC=null,out=null,muted=store.get('kfc-mute',0)===1,roll=null;
function audioInit(){if(!AC){try{AC=new(window.AudioContext||window.webkitAudioContext)();out=AC.createGain();out.gain.value=1.9;out.connect(AC.destination);
  const b=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  const s=AC.createBufferSource(),f=AC.createBiquadFilter(),v=AC.createGain();s.buffer=b;s.loop=true;f.type='bandpass';f.Q.value=.7;v.gain.value=0;s.connect(f);f.connect(v);v.connect(out);s.start();const q=AC.createBiquadFilter(),w=AC.createGain();q.type='lowpass';q.frequency.value=520;w.gain.value=0;s.connect(q);q.connect(w);w.connect(out);roll={f,v,w}}catch(e){}}
 if(AC&&AC.state!=='running')AC.resume()}
function rollSound(speed,grind){if(!roll)return;const t=AC.currentTime;roll.v.gain.setTargetAtTime(muted?0:Math.min(.09,speed*.007)*(grind?1.6:1),t,.05);roll.w.gain.setTargetAtTime(!muted&&state==='skate'&&spot.sea?.022+.016*Math.sin(t*.8)+.006*Math.sin(t*.31):0,t,.25);roll.f.frequency.setTargetAtTime(grind?2600:260+speed*70,t,.05)}
function tone(f,d,type,v,slide,delay){if(!AC||muted)return;const t=AC.currentTime+(delay||0),o=AC.createOscillator(),n=AC.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(30,f+slide),t+d);n.gain.setValueAtTime(v,t);n.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(n);n.connect(out);o.start(t);o.stop(t+d+.03)}
const SFX={push:()=>tone(150,.09,'triangle',.07,-60),pop:()=>{tone(190,.07,'square',.06,-90);tone(420,.1,'triangle',.05,160)},land:()=>tone(120,.1,'triangle',.18,-60),bail:()=>{tone(200,.3,'triangle',.16,-140);tone(110,.2,'triangle',.14,-60,.12)},bump:()=>tone(90,.1,'triangle',.15,-30),flip:()=>tone(520,.09,'triangle',.07,240),
 trick:n=>{for(let i=0;i<Math.min(4,n);i++)tone(523*Math.pow(1.19,i),.14,'triangle',.08,0,i*.07)},best:()=>[0,4,7,12].forEach((s,i)=>tone(523*Math.pow(2,s/12),.2,'triangle',.09,0,i*.09))};

// Soundtrack: original tracks from music/make.py, played one after another.
// iPhone rules: play() must first happen inside a tap, so one <audio> element is unlocked with a silent clip and then reused.
// Media playback also ignores the ring/silent switch. Tracks load as blobs because Safari refuses media from hosts without range requests.
const TRACKS=['sunday-session','golden-hour','last-light'],song=new Audio(),blobs={};
let musicOn=store.get('kfc-music',1)!==0,trackNo=Date.now()%TRACKS.length|0,songState='idle',songTry=0;
song.setAttribute('playsinline','');song.preload='auto';
try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){}
const SILENT=(()=>{const n=800,b=new Uint8Array(44+n),d=new DataView(b.buffer),w=(o,t)=>{for(let i=0;i<t.length;i++)b[o+i]=t.charCodeAt(i)};w(0,'RIFF');d.setUint32(4,36+n,true);w(8,'WAVEfmt ');d.setUint32(16,16,true);d.setUint16(20,1,true);d.setUint16(22,1,true);d.setUint32(24,8000,true);d.setUint32(28,8000,true);d.setUint16(32,1,true);d.setUint16(34,8,true);w(36,'data');d.setUint32(40,n,true);b.fill(128,44);return URL.createObjectURL(new Blob([b],{type:'audio/wav'}))})();
const loadTrack=i=>{const n=TRACKS[i];return blobs[n]||(blobs[n]=fetch('/music/'+n+'.mp3').then(r=>{if(!r.ok)throw 0;return r.blob()}).then(b=>URL.createObjectURL(new Blob([b],{type:'audio/mpeg'}))).catch(e=>{delete blobs[n];throw e}))};
const wantMusic=()=>musicOn&&!muted&&state==='skate'&&!document.hidden;
function playSong(){const p=song.play();if(p)p.catch(()=>{})} // refused plays are retried on the next tap
function musicGo(){ // safe to call on every tap
 if(!wantMusic())return;
 if(songState==='ready'){if(song.paused)playSong();return}
 if(songState==='idle'){songState='loading';song.loop=true;song.src=SILENT;playSong();
  loadTrack(trackNo).then(u=>{song.loop=false;song.src=u;songState='ready';if(wantMusic())playSong();loadTrack((trackNo+1)%TRACKS.length).catch(()=>{})}).catch(()=>{song.pause();if(++songTry<4)songState='idle'})}
 else if(song.paused&&songState==='loading')playSong()}
const musicStop=()=>song.pause();
song.addEventListener('ended',()=>{trackNo=(trackNo+1)%TRACKS.length;const n=trackNo;loadTrack(n).then(u=>{if(n!==trackNo)return;song.src=u;if(wantMusic())playSong()}).catch(()=>{song.currentTime=0;if(wantMusic())playSong()})});
for(const t of['touchend','click','keydown'])document.addEventListener(t,()=>{if(state==='skate'){audioInit();musicGo()}},true);
