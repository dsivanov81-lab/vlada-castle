(()=>{"use strict";
const shell=document.querySelector(".shell"), scene=document.getElementById("scene"), bg=document.getElementById("bg"), near=document.getElementById("parallax-near"), fg=document.getElementById("parallax-fg");
const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
let raf=0, tx=0,ty=0,x=0,y=0,last=0,active=false,drag=false,startX=0,startY=0,entering=false;
const clamp=v=>Math.max(-1,Math.min(1,v));
for(let i=0;i<12;i++){const s=document.createElement("span");s.className="flake";s.textContent=i%4?"•":"❄";s.style.left=((i*29+13)%100)+"%";s.style.fontSize=(7+i%5*3)+"px";s.style.animationDuration=(5+i%4)+"s";s.style.animationDelay=(-i*.89)+"s";near.append(s)}
function paint(a,b){for(const [k,f] of [["far",4],["mid",10],["near",19]]){scene.style.setProperty("--"+k+"-x",(a*f).toFixed(2)+"px");scene.style.setProperty("--"+k+"-y",(b*f*.64).toFixed(2)+"px")}}
function tick(t){raf=0;if(!active||reduced.matches||document.hidden)return;const dt=last?Math.min(t-last,50):16;last=t;const ease=1-Math.exp(-dt/145);x+=(tx-x)*ease;y+=(ty-y)*ease;const idle=drag?0:1;paint(x+Math.sin(t/3500)*.25*idle,y+Math.cos(t/4600)*.17*idle);raf=requestAnimationFrame(tick)}
function sync(){const on=scene.classList.contains("home");fg.hidden=near.hidden=!on;active=on;if(!on||reduced.matches||document.hidden){if(raf)cancelAnimationFrame(raf);raf=0;last=0;x=y=tx=ty=0;paint(0,0)}else if(!raf)raf=requestAnimationFrame(tick)}
new MutationObserver(sync).observe(scene,{attributes:true,attributeFilter:["class"]});
document.addEventListener("visibilitychange",sync);if(reduced.addEventListener)reduced.addEventListener("change",sync);
shell.addEventListener("pointermove",e=>{if(!active||entering||reduced.matches)return;if(e.pointerType==="touch"){if(!drag)return;tx=clamp((e.clientX-startX)/100);ty=clamp((e.clientY-startY)/100)}else{const r=shell.getBoundingClientRect();tx=clamp((e.clientX-r.left)/r.width*2-1);ty=clamp((e.clientY-r.top)/r.height*2-1)}},{passive:true});
shell.addEventListener("pointerdown",e=>{if(!active||entering||e.pointerType!=="touch"||e.target.closest("button, a, #copy"))return;drag=true;startX=e.clientX;startY=e.clientY},{passive:true});
function reset(){drag=false;tx=ty=0}
["pointerup","pointercancel","pointerleave"].forEach(n=>shell.addEventListener(n,reset,{passive:true}));
const throne=new Image();throne.src="assets/rooms/throne.png";
window.castleEntrance=async function(next){if(entering)return;if(reduced.matches){next();return}entering=true;reset();const btn=shell.querySelector("#actions button");if(btn)btn.disabled=true;shell.dataset.entering="zoom";try{await new Promise(r=>setTimeout(r,850));shell.dataset.entering="dark";await new Promise(r=>setTimeout(r,300));next();await Promise.race([bg.decode().catch(()=>{}),new Promise(r=>setTimeout(r,650))]);}finally{delete shell.dataset.entering;entering=false;sync()}};
sync();
})();