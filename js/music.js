(()=>{"use strict";
const shell=document.querySelector(".shell"),bg=document.getElementById("bg"),soundButton=document.getElementById("sound"),volumeButton=document.getElementById("music-settings"),panel=document.getElementById("music-panel"),range=document.getElementById("music-volume"),label=document.getElementById("music-level"),status=document.getElementById("music-status");
const key="vlada-castle-audio-v1",AudioCtor=window.AudioContext||window.webkitAudioContext;
const tracks={"castle":"The Frostfair.mp3","coronation":"The Coronation of a Kingdom.mp3","bedchamber":"Winter Fairy Tale.m4a","guard-tower":"The Royal Guard's Daily Drill.mp3","kitchen":"The Chef's Whimsical Menu.mp3","treasury":"The Counting Ledger.mp3","throne":"The Court of Midnight.mp3"};
let enabled=false,volume=.36;
try{const s=JSON.parse(localStorage.getItem(key)||"null");if(s){enabled=!!s.enabled;if(Number.isFinite(s.volume))volume=Math.min(1,Math.max(0,s.volume))}}catch{}
let ctx=null,bus=null,active=null,requested="",token=0,failed=new Set();const cache=new Map(),loading=new Map(),voices=new Set();
function save(){try{localStorage.setItem(key,JSON.stringify({enabled,volume}))}catch{}}
function say(s){status.textContent=s}
function setVolume(v){volume=Math.max(0,Math.min(1,v));range.value=Math.round(volume*100);label.textContent=Math.round(volume*100)+"%";if(ctx&&bus)bus.gain.setTargetAtTime(volume,ctx.currentTime,.07);save()}
range.oninput=()=>setVolume(Number(range.value)/100);setVolume(volume);
volumeButton.onclick=()=>{panel.hidden=!panel.hidden;volumeButton.setAttribute("aria-expanded",String(!panel.hidden))};
document.getElementById("music-close").onclick=()=>{panel.hidden=true;volumeButton.setAttribute("aria-expanded","false");volumeButton.focus()};
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!panel.hidden){panel.hidden=true;volumeButton.setAttribute("aria-expanded","false")}});
function track(){const phase=shell.dataset.phase||"arrival";if(phase==="arrival"||phase==="home")return "castle";if(phase==="room")return (bg.getAttribute("src")||"").split("/").pop().split(".")[0];if(phase==="mail"||phase==="journal")return "throne";return "coronation"}
function init(){if(!AudioCtor)return false;if(!ctx){ctx=new AudioCtor();bus=ctx.createGain();bus.gain.value=volume;bus.connect(ctx.destination)}return true}
async function get(name){if(cache.has(name)){const b=cache.get(name);cache.delete(name);cache.set(name,b);return b}if(loading.has(name))return loading.get(name);if(failed.has(name))throw Error("Unavailable "+name);
const p=(async()=>{const r=await fetch("assets/audio/"+encodeURIComponent(tracks[name]));if(!r.ok)throw Error("HTTP "+r.status);const b=await ctx.decodeAudioData(await r.arrayBuffer());cache.set(name,b);while(cache.size>3)cache.delete(cache.keys().next().value);return b})().catch(e=>{failed.add(name);throw e}).finally(()=>loading.delete(name));loading.set(name,p);return p}
function retire(v,seconds){if(!v||v.retiring)return;v.retiring=true;const t=ctx.currentTime;v.gain.gain.cancelScheduledValues(t);v.gain.gain.setValueAtTime(v.gain.gain.value,t);v.gain.gain.linearRampToValueAtTime(0,t+seconds);try{v.source.stop(t+seconds+.03)}catch{}}
function start(name,buffer){if(active?.name===name&&!active.retiring)return;const t=ctx.currentTime,source=ctx.createBufferSource(),gain=ctx.createGain();source.buffer=buffer;source.loop=true;gain.gain.value=0;source.connect(gain);gain.connect(bus);const v={name,source,gain,retiring:false};voices.add(v);source.onended=()=>{voices.delete(v);try{source.disconnect();gain.disconnect()}catch{}};source.start(t);gain.gain.linearRampToValueAtTime(1,t+1.25);retire(active,1.25);active=v}
async function sync(force=false){if(!enabled||document.hidden||!ctx||ctx.state!=="running")return;const wanted=track();if(!force&&requested===wanted)return;requested=wanted;const ticket=++token;const options=wanted==="throne"?["throne","coronation","castle"]:[wanted,"castle"].filter((n,i,a)=>a.indexOf(n)===i);say("Загрузка мелодии…");
 for(const name of options){try{const b=await get(name);if(ticket!==token||!enabled||document.hidden)return;start(name,b);say(name===wanted?"Музыка звучит":"Звучит резервная мелодия");return}catch{}}
 if(ticket===token)say("Музыка ещё не загружена в замок")}
async function unlock(){if(!enabled||document.hidden)return;try{if(!init()){say("Браузер не поддерживает звук");return}if(ctx.state!=="running")await ctx.resume();if(ctx.state==="running")sync()}catch{say("Коснитесь экрана для запуска музыки")}}
function setEnabled(on){enabled=!!on;save();if(enabled){failed.clear();requested="";unlock()}else{token++;requested="";if(ctx){for(const v of voices)retire(v,.25)}active=null;say("Музыка выключена")}}
window.CASTLE_AUDIO={enabled:()=>enabled,setEnabled};
document.addEventListener("pointerdown",unlock,{passive:true});document.addEventListener("keydown",unlock);
new MutationObserver(()=>sync()).observe(shell,{attributes:true,attributeFilter:["data-phase"]});
new MutationObserver(()=>sync()).observe(bg,{attributes:true,attributeFilter:["src"]});
document.addEventListener("visibilitychange",()=>{if(document.hidden){token++;requested="";if(ctx)ctx.suspend().catch(()=>{})}else if(enabled)unlock()});
soundButton.setAttribute("aria-pressed",String(enabled));soundButton.textContent=enabled?"Звук: вкл.":"Звук: выкл.";
say(enabled?"Коснитесь экрана для запуска музыки":"Музыка выключена");
})();