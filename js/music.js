(()=>{"use strict";
const shell=document.querySelector(".shell"),bg=document.getElementById("bg"),soundButton=document.getElementById("sound"),volumeButton=document.getElementById("music-settings"),panel=document.getElementById("music-panel"),range=document.getElementById("music-volume"),label=document.getElementById("music-level"),status=document.getElementById("music-status");
const tracks={"castle":"The Frostfair.mp3","coronation":"The Coronation of a Kingdom.mp3","bedchamber":"Winter Fairy Tale.m4a","guard-tower":"The Royal Guard's Daily Drill.mp3","kitchen":"The Chef's Whimsical Menu.mp3","treasury":"The Counting Ledger.mp3","throne":"The Court of Midnight.mp3"};
const key="vlada-castle-audio-v1";
let enabled=false,volume=.36;try{const s=JSON.parse(localStorage.getItem(key)||"null");if(s){enabled=!!s.enabled;if(Number.isFinite(s.volume))volume=Math.min(1,Math.max(0,s.volume))}}catch{}
let current=null,pending=null,serial=0,fade=0,requested="",blocked=false;
const players=[new Audio(),new Audio()];
for(const a of players){a.preload="none";a.loop=true;a.setAttribute("playsinline","");a.setAttribute("webkit-playsinline","")}
function save(){try{localStorage.setItem(key,JSON.stringify({enabled,volume}))}catch{}}
function say(s){status.textContent=s}
function gain(a,v){try{a.volume=Math.max(0,Math.min(1,v))}catch{}}
function stopFade(){if(fade)cancelAnimationFrame(fade);fade=0}
function reset(a){if(!a)return;a.onplaying=a.onerror=a.onwaiting=null;a.pause();a.removeAttribute("src");a.load()}
function setVolume(v){volume=Math.max(0,Math.min(1,v));range.value=Math.round(volume*100);label.textContent=Math.round(volume*100)+"%";if(current&&!fade)gain(current.player,volume);if(pending&&!current)gain(pending.player,volume);save()}
range.oninput=()=>setVolume(Number(range.value)/100);setVolume(volume);
volumeButton.onclick=()=>{panel.hidden=!panel.hidden;volumeButton.setAttribute("aria-expanded",String(!panel.hidden))};
document.getElementById("music-close").onclick=()=>{panel.hidden=true;volumeButton.setAttribute("aria-expanded","false");volumeButton.focus()};
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!panel.hidden){panel.hidden=true;volumeButton.setAttribute("aria-expanded","false")}});
function track(){const phase=shell.dataset.phase||"arrival";if(phase==="arrival"||phase==="home")return "castle";if(phase==="room")return (bg.getAttribute("src")||"").split("/").pop().split(".")[0];if(phase==="mail"||phase==="journal")return "throne";return "coronation"}
function url(name,backup){const file=encodeURIComponent(tracks[name]);return backup?"https://raw.githubusercontent.com/dsivanov81-lab/vlada-castle/main/assets/audio/"+file:new URL("assets/audio/"+file,document.baseURI).href+"?v=102"}
function transition(next){if(current?.player===next.player)return;const old=current;current=next;pending=null;blocked=false;stopFade();say("Звучит: "+tracks[next.name].replace(/\.(mp3|m4a)$/i,""));if(!old){gain(next.player,volume);return}const start=performance.now();function frame(t){const p=Math.min(1,(t-start)/1100);gain(old.player,volume*(1-p));gain(next.player,volume*p);if(p<1)fade=requestAnimationFrame(frame);else{fade=0;reset(old.player)}}fade=requestAnimationFrame(frame)}
function issue(name,backup=false){if(!enabled||document.hidden||!tracks[name])return;const id=++serial;stopFade();if(current)gain(current.player,volume);if(pending&&pending.player!==current?.player)reset(pending.player);const a=players.find(p=>p!==current?.player)||players[0];reset(a);const next={name,player:a,backup,id};pending=next;gain(a,current?0:volume);say("Открываю: "+tracks[name]);a.onplaying=()=>{if(id===serial&&enabled)transition(next)};a.onwaiting=()=>{if(id===serial&&pending===next)say("Буферизация: "+tracks[name])};a.onerror=()=>{if(id!==serial||!enabled)return;const code=a.error?.code||0;if(!backup){issue(name,true);return}pending=null;requested="";say("Не удалось открыть "+tracks[name]+" (код "+code+"). Выключите и включите звук для повтора.")};
a.src=url(name,backup);const p=a.play();if(p&&p.catch)p.catch(e=>{if(id!==serial||!enabled)return;if(e.name==="NotAllowedError"){blocked=true;say("Коснитесь экрана, чтобы разрешить музыку");return}if(e.name==="AbortError")return;if(!backup){issue(name,true);return}pending=null;requested="";say("Ошибка воспроизведения: "+e.name+" — "+tracks[name])})}
function sync(){if(!enabled||document.hidden)return;const wanted=track();if(!tracks[wanted])return;if(wanted===requested)return;requested=wanted;blocked=false;if(current?.name===wanted){serial++;if(pending&&pending.player!==current.player)reset(pending.player);pending=null;stopFade();for(const a of players)if(a!==current.player)reset(a);gain(current.player,volume);current.player.play().catch(()=>{blocked=true;say("Коснитесь экрана для музыки")});return}issue(wanted)}
function unlock(){if(!enabled||document.hidden)return;if(blocked){blocked=false;const a=pending?.player||current?.player;if(a)a.play().catch(()=>{blocked=true;say("Нажмите кнопку «Звук», чтобы запустить музыку")});else{requested="";sync()}return}if(!current&&!pending)sync()}
function setEnabled(on){enabled=!!on;save();if(enabled){requested="";blocked=false;sync()}else{serial++;requested="";blocked=false;stopFade();for(const a of players)reset(a);current=pending=null;say("Музыка выключена")}}
window.CASTLE_AUDIO={enabled:()=>enabled,setEnabled};
document.addEventListener("click",e=>{if(e.target.closest("#sound"))return;unlock()});document.addEventListener("keydown",unlock);
new MutationObserver(sync).observe(shell,{attributes:true,attributeFilter:["data-phase"]});new MutationObserver(sync).observe(bg,{attributes:true,attributeFilter:["src"]});
document.addEventListener("visibilitychange",()=>{if(document.hidden){for(const a of players)a.pause()}else if(enabled){const a=pending?.player||current?.player;if(a)a.play().catch(()=>{blocked=true;say("Коснитесь экрана для запуска музыки")});else{requested="";sync()}}});
soundButton.setAttribute("aria-pressed",String(enabled));soundButton.textContent=enabled?"Звук: вкл.":"Звук: выкл.";say(enabled?"Коснитесь экрана для запуска музыки":"Музыка выключена");
})();