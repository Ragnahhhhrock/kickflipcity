// Soft synthesised sounds, including wheels rolling on concrete.
let AC=null,muted=store.get('kfc-mute',0)===1,roll=null;
function audioInit(){if(!AC){try{AC=new(window.AudioContext||window.webkitAudioContext)();
  const b=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  const s=AC.createBufferSource(),f=AC.createBiquadFilter(),v=AC.createGain();s.buffer=b;s.loop=true;f.type='bandpass';f.Q.value=.7;v.gain.value=0;s.connect(f);f.connect(v);v.connect(AC.destination);s.start();roll={f,v}}catch(e){}}
 if(AC&&AC.state!=='running')AC.resume()}
function rollSound(speed,grind){if(!roll)return;const t=AC.currentTime;roll.v.gain.setTargetAtTime(muted?0:Math.min(.09,speed*.007)*(grind?1.6:1),t,.05);roll.f.frequency.setTargetAtTime(grind?2600:260+speed*70,t,.05)}
function tone(f,d,type,v,slide,delay){if(!AC||muted)return;const t=AC.currentTime+(delay||0),o=AC.createOscillator(),n=AC.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(30,f+slide),t+d);n.gain.setValueAtTime(v,t);n.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(n);n.connect(AC.destination);o.start(t);o.stop(t+d+.03)}
const SFX={pop:()=>{tone(190,.07,'square',.06,-90);tone(420,.1,'triangle',.05,160)},land:()=>tone(120,.1,'triangle',.18,-60),bail:()=>{tone(200,.3,'triangle',.16,-140);tone(110,.2,'triangle',.14,-60,.12)},bump:()=>tone(90,.1,'triangle',.15,-30),flip:()=>tone(520,.09,'triangle',.07,240),
 trick:n=>{for(let i=0;i<Math.min(4,n);i++)tone(523*Math.pow(1.19,i),.14,'triangle',.08,0,i*.07)},best:()=>[0,4,7,12].forEach((s,i)=>tone(523*Math.pow(2,s/12),.2,'triangle',.09,0,i*.09))};
