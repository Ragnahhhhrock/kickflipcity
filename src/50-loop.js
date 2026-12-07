// ================= LOOP =================
let last=performance.now();
function frame(now){
 const dt=Math.min(.033,(now-last)/1000);last=now;
 if(state==='play')update(dt);else{time+=dt;if(state==='title')trafficUpdate(dt);}
 animate(dt);renderer.render(scene,cam);requestAnimationFrame(frame);
}
if(/[?&]thanks=1/.test(location.search)){setTimeout(()=>{toast('☕ Thank you! You rock.');track('coffee_thanks');},1200);history.replaceState(null,'','/');}
addEventListener('beforeinstallprompt',()=>track('install_prompt_shown'));
dress();resetSkater(SPAWN.x,SPAWN.z,SPAWN.h);titleScreen();updHud();requestAnimationFrame(frame);
window.__kc={takeoff,P,save,get state(){return state},dhState:()=>dh,comp:()=>comp,RUNS,update,inp,keys,getH,shapes,rails,cam,get combo(){return combo},get spec(){return spec},startRun};
