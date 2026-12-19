(()=>{"use strict";
const D=window.ROOM_DETAILS,shell=document.querySelector(".shell"),scene=document.getElementById("scene"),bg=document.getElementById("bg"),actions=document.getElementById("actions"),person=document.getElementById("person");
const reduce=matchMedia("(prefers-reduced-motion: reduce)");
const ambient=document.createElement("div");ambient.className="room-ambient";ambient.setAttribute("aria-hidden","true");scene.append(ambient);
const hotspots=document.createElement("div");hotspots.className="room-hotspots";scene.append(hotspots);
const toggle=document.createElement("button");toggle.type="button";toggle.className="room-inspect";toggle.textContent="✧ Осмотреть комнату";toggle.setAttribute("aria-pressed","false");toggle.hidden=true;shell.append(toggle);
const hint=document.createElement("p");hint.className="room-inspect-hint";hint.textContent="Коснитесь мерцающих предметов";hint.hidden=true;shell.append(hint);
const tray=document.createElement("div");tray.className="secret-tray";tray.hidden=true;shell.append(tray);
let current="",items=[],raf=0;
function inspect(on){if(on&&!current)return;if(on)shell.dataset.inspecting="true";else delete shell.dataset.inspecting;toggle.textContent=on?"Закончить осмотр":"✧ Осмотреть комнату";toggle.setAttribute("aria-pressed",String(on));hint.hidden=!on;tray.hidden=!on;for(const el of hotspots.querySelectorAll("button"))el.tabIndex=0;position()}
toggle.addEventListener("click",()=>inspect(!shell.hasAttribute("data-inspecting")));
document.addEventListener("castle:inspect",()=>{sync();inspect(true)});
function fallback(){const r=scene.getBoundingClientRect(),w=bg.naturalWidth,h=bg.naturalHeight;if(!w||!h)return r;const scale=Math.max(r.width/w,r.height/h),iw=w*scale,ih=h*scale;return {left:r.left+(r.width-iw)/2,top:r.top+(r.height-ih)/2,width:iw,height:ih}}
function position(){if(!current)return;const r=scene.getBoundingClientRect(),base=fallback(),rects=[0,1,2].map(i=>scene.classList.contains("has-depth")?scene.querySelector(".depth-"+i)?.getBoundingClientRect()||base:base);
 for(const item of items){const p=rects[item.plane];const x=p.left-r.left+p.width*item.x/100,y=p.top-r.top+p.height*item.y/100;item.el.style.left=x+"px";item.el.style.top=y+"px";if(item.w){item.el.style.width=p.width*item.w/100+"px";item.el.style.height=p.height*item.h/100+"px"}}
 const s=shell.getBoundingClientRect(),a=actions.getBoundingClientRect();if(!shell.hasAttribute("data-inspecting")&&a.height>0)toggle.style.bottom=Math.max(12,s.bottom-a.top+8)+"px";else toggle.style.bottom=""; }
function tick(){raf=0;if(!current||document.hidden)return;position();raf=requestAnimationFrame(tick)}
function schedule(){if(current&&!document.hidden&&!raf)raf=requestAnimationFrame(tick)}
function sync(){const room=shell.dataset.phase==="room"?((bg.getAttribute("src")||"").split("/").pop().split(".")[0]):"";const valid=D[room]?room:"";
 if(valid===current){schedule();return}inspect(false);current=valid;items=[];ambient.replaceChildren();hotspots.replaceChildren();tray.replaceChildren();toggle.hidden=!current;hint.hidden=true;
 if(!current){if(raf)cancelAnimationFrame(raf);raf=0;return}
 const d=D[current];
 for(const [type,x,y,plane,w,h] of d.effects){const el=document.createElement("div");el.className="ambient-effect ambient-"+type;if(type==="steam")for(let i=0;i<3;i++){const f=document.createElement("i");f.style.setProperty("--i",i);el.append(f)}if(type==="snow")for(let i=0;i<7;i++){const f=document.createElement("i");f.style.left=((i*37)%100)+"%";f.style.animationDelay=(-i*.83)+"s";el.append(f)}ambient.append(el);items.push({el,x,y,plane,w,h})}
 for(const [id,label,x,y,plane,reply] of d.objects){const el=document.createElement("button");el.type="button";el.className="room-secret";el.title=label;el.setAttribute("aria-label",label);el.tabIndex=0;const star=document.createElement("span");star.className="secret-star";star.textContent="✧";const name=document.createElement("span");name.className="secret-name";name.textContent=label;el.append(star,name);el.addEventListener("click",()=>{const k=current+":"+id;inspect(false);document.dispatchEvent(new CustomEvent("castle:secret",{detail:{room:current,id:k,title:label,reply}}));});hotspots.append(el);const shortcut=document.createElement("button");shortcut.type="button";shortcut.textContent="✧ "+label;shortcut.onclick=()=>el.click();tray.append(shortcut);items.push({el,x,y,plane})}
 position();schedule()}
 new MutationObserver(sync).observe(bg,{attributes:true,attributeFilter:["src"]});new MutationObserver(sync).observe(shell,{attributes:true,attributeFilter:["data-phase"]});new ResizeObserver(position).observe(scene);new ResizeObserver(position).observe(actions);
 document.addEventListener("visibilitychange",()=>{if(document.hidden&&raf){cancelAnimationFrame(raf);raf=0}else schedule()});bg.addEventListener("load",position);document.addEventListener("keydown",e=>{if(e.key==="Escape"&&shell.hasAttribute("data-inspecting"))inspect(false)});
sync();
})();