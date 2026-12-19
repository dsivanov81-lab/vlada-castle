(()=>{"use strict";
const shell=document.querySelector(".shell"),scene=document.getElementById("scene"),bg=document.getElementById("bg"),near=document.getElementById("parallax-near"),fg=document.getElementById("parallax-fg"),tour=document.getElementById("castle-tour"),version=document.getElementById("castle-version");
const reduced=matchMedia("(prefers-reduced-motion: reduce)"), masks=window.DEPTH_MASKS;
const root=document.createElement("div");root.className="depth-stack";root.setAttribute("aria-hidden","true");scene.insertBefore(root,bg.nextSibling);
let layers=[],sourceW=0,sourceH=0,readySrc="",requested="",generation=0,raf=0,x=0,y=0,tx=0,ty=0,last=0,drag=false,startX=0,startY=0,entering=false,tourStart=null;
const clamp=n=>Math.max(-1,Math.min(1,n));
const canvas=(w,h)=>Object.assign(document.createElement("canvas"),{width:w,height:h});
function makeMask(paths,w,h){const c=canvas(w,h),ctx=c.getContext("2d",{willReadFrequently:true});ctx.scale(w/300,h/530);ctx.fillStyle="#fff";for(const path of paths)ctx.fill(new Path2D(path));return ctx.getImageData(0,0,w,h).data}
function nearest(valid,allowed,w,h){
 const n=w*h, src=new Int32Array(n),queue=new Int32Array(n);src.fill(-1);let head=0,tail=0;
 for(let i=0;i<n;i++)if(valid(i)){src[i]=i;queue[tail++]=i}
 function visit(i,s){if(src[i]===-1&&allowed(i)){src[i]=s;queue[tail++]=i}}
 while(head<tail){const i=queue[head++],s=src[i],col=i%w;if(col>0)visit(i-1,s);if(col<w-1)visit(i+1,s);if(i>=w)visit(i-w,s);if(i<n-w)visit(i+w,s)}
 return src;
}
// Soft mattes retain original detail at the seam; only concealed pixels are reconstructed.
function blur(src,w,h,r){
 const a=new Float32Array(src.length),b=new Float32Array(src.length),d=2*r+1;
 for(let y=0;y<h;y++){let sum=0,off=y*w;for(let k=-r;k<=r;k++)sum+=src[off+Math.max(0,Math.min(w-1,k))];for(let x=0;x<w;x++){a[off+x]=sum/d;sum+=src[off+Math.min(w-1,x+r+1)]-src[off+Math.max(0,x-r)]}}
 for(let x=0;x<w;x++){let sum=0;for(let k=-r;k<=r;k++)sum+=a[Math.max(0,Math.min(h-1,k))*w+x];for(let y=0;y<h;y++){b[y*w+x]=sum/d;sum+=a[Math.min(h-1,y+r+1)*w+x]-a[Math.max(0,y-r)*w+x]}}
 return b;
}
function matte(paths,w,h,r){
 const raw=makeMask(paths,w,h),a=new Float32Array(w*h);
 for(let i=0;i<a.length;i++)a[i]=raw[i*4+3]/255;
 return blur(blur(a,w,h,r),w,h,r);
}
function reconstruct(original,cover,w,h){
 const n=w*h,seed=nearest(i=>cover[i]<.08,()=>true,w,h);
 const filled=new Uint8ClampedArray(n*4);
 // Extrapolate neighbouring colours, then gently smooth only the occluded area.
 for(let ch=0;ch<3;ch++){
  const extrap=new Float32Array(n);
  for(let i=0;i<n;i++)extrap[i]=original[(seed[i]>=0?seed[i]:i)*4+ch];
  const smooth=blur(blur(extrap,w,h,3),w,h,3);
  for(let i=0;i<n;i++){
   const a=Math.pow(cover[i],3),k=i*4+ch;
   filled[k]=original[k]*(1-a)+(.7*smooth[i]+.3*extrap[i])*a;
  }
 }
 for(let i=0;i<n;i++)filled[i*4+3]=255;
 return filled;
}
function split(img,mask){
 const w=Math.min(760,img.naturalWidth),h=Math.round(w*img.naturalHeight/img.naturalWidth),n=w*h;
 const base=canvas(w,h),ctx=base.getContext("2d",{willReadFrequently:true});ctx.drawImage(img,0,0,w,h);const original=ctx.getImageData(0,0,w,h).data;
 const mid=matte(mask.middle,w,h,4),front=matte(mask.near,w,h,4),cover=new Float32Array(n);
 for(let i=0;i<n;i++)cover[i]=1-(1-mid[i])*(1-front[i]);
 const back=reconstruct(original,cover,w,h),middle=reconstruct(original,front,w,h);
 const outputs=[base,canvas(w,h),canvas(w,h)];
 for(let z=0;z<3;z++){
  const cx=outputs[z].getContext("2d"),out=cx.createImageData(w,h),d=out.data,colors=z===0?back:z===1?middle:original;
  for(let i=0;i<n;i++){const k=i*4,a=z===0?1:z===1?mid[i]:front[i];d[k]=colors[k];d[k+1]=colors[k+1];d[k+2]=colors[k+2];d[k+3]=Math.round(a*255)}
  cx.putImageData(out,0,0);outputs[z].className="depth-plane depth-"+z
 }
 return {outputs,w,h};
}
function resize(){if(!sourceW||!scene.clientWidth)return;const fit=Math.max(scene.clientWidth/sourceW,scene.clientHeight/sourceH);root.style.width=sourceW*fit+"px";root.style.height=sourceH*fit+"px"}
function clear(){readySrc="";layers=[];root.replaceChildren();scene.classList.remove("has-depth");x=y=tx=ty=0;last=0;}
function load(){const src=bg.getAttribute("src")||"",name=src.split("/").pop().split(".")[0];if(requested===src){if(readySrc===src&&layers.length)scene.classList.add("has-depth");return;}requested=src;const token=++generation;clear();if(!masks[name]||reduced.matches)return;
 const image=new Image();image.onload=()=>{if(token!==generation||reduced.matches)return;try{const p=split(image,masks[name]);sourceW=p.w;sourceH=p.h;layers=p.outputs;root.replaceChildren(...layers);resize();readySrc=src;scene.classList.add("has-depth");paint(0,0);start()}catch(e){console.warn("Depth fallback",e);clear()}};image.onerror=()=>{if(token===generation)clear()};image.src=src}
function paint(a,b,zoom=0){const strength=Math.max(.78,Math.min(1.1,scene.clientWidth/360)),outdoor=scene.classList.contains("home"),scale=1.045+zoom; a=clamp(a);b=clamp(b);
 for(let i=0;i<layers.length;i++){const f=(outdoor?[2,7,15]:[1.5,5,10])[i]*strength;layers[i].style.transform="translate3d("+(a*f).toFixed(2)+"px,"+(b*f*.42).toFixed(2)+"px,0) scale("+scale.toFixed(4)+")"}
 near.style.transform="translate3d("+(a*48*strength).toFixed(1)+"px,"+(b*24*strength).toFixed(1)+"px,0)"}
function tick(t){raf=0;if(reduced.matches||document.hidden||!layers.length)return;const dt=last?Math.min(t-last,50):16;last=t;const ease=1-Math.exp(-dt/130);x+=(tx-x)*ease;y+=(ty-y)*ease;
 if(tourStart!==null){const p=Math.min(1,(t-tourStart)/7000);paint(Math.sin(p*Math.PI*2)*.90,Math.sin(p*Math.PI)*.35,Math.sin(p*Math.PI)*.07);if(p>=1)stopTour()}
 else{paint(x+(drag?0:Math.sin(t/2600)*.26),y+(drag?0:Math.cos(t/3400)*.14))}raf=requestAnimationFrame(tick)}
function start(){if(!raf&&!reduced.matches&&!document.hidden&&layers.length)raf=requestAnimationFrame(tick)}
function stopTour(){tourStart=null;delete shell.dataset.touring;tour.textContent="✧ Осмотреть замок";tour.setAttribute("aria-pressed","false")}
function sync(){const outdoor=scene.classList.contains("home"),home=shell.dataset.phase==="home";fg.hidden=true;near.hidden=!outdoor||reduced.matches;tour.hidden=!home;version.hidden=!(home&&new URLSearchParams(location.search).get("v")==="08");tour.disabled=reduced.matches;if(!home||reduced.matches||document.hidden)stopTour();
 if(reduced.matches){requested="";generation++;clear();tour.textContent="Движение отключено в настройках"}else load();if(document.hidden||reduced.matches){if(raf)cancelAnimationFrame(raf);raf=0;last=0}else start()}
for(let i=0;i<16;i++){const s=document.createElement("span");s.className="flake";s.textContent=i%4?"•":"❄";s.style.left=((i*29+13)%100)+"%";s.style.fontSize=(9+i%5*3)+"px";s.style.animationDuration=(5+i%4)+"s";s.style.animationDelay=(-i*.89)+"s";near.append(s)}
new MutationObserver(sync).observe(bg,{attributes:true,attributeFilter:["src"]});new MutationObserver(sync).observe(shell,{attributes:true,attributeFilter:["data-phase"]});
new ResizeObserver(resize).observe(scene);document.addEventListener("visibilitychange",sync);if(reduced.addEventListener)reduced.addEventListener("change",sync);
shell.addEventListener("pointerdown",e=>{if(entering||tourStart!==null||reduced.matches||e.pointerType!=="touch"||e.target.closest("button,a,#copy,dialog,#music-panel"))return;drag=true;startX=e.clientX;startY=e.clientY},{passive:true});
shell.addEventListener("pointermove",e=>{if(entering||tourStart!==null||reduced.matches||e.target.closest("dialog,#music-panel"))return;if(e.pointerType==="touch"){if(!drag)return;tx=clamp((e.clientX-startX)/70);ty=clamp((e.clientY-startY)/70)}else{const r=shell.getBoundingClientRect();tx=clamp((e.clientX-r.left)/r.width*2-1);ty=clamp((e.clientY-r.top)/r.height*2-1)}},{passive:true});
function reset(){drag=false;tx=ty=0}
["pointerup","pointercancel","pointerleave"].forEach(n=>shell.addEventListener(n,reset,{passive:true}));
tour.onclick=()=>{if(reduced.matches||!layers.length)return;if(tourStart!==null){stopTour();return}reset();tourStart=performance.now();shell.dataset.touring="true";tour.textContent="Закончить осмотр";tour.setAttribute("aria-pressed","true");start()};
window.castleEntrance=async function(next){if(entering)return;if(reduced.matches){next();return}entering=true;reset();const btn=shell.querySelector("#actions button");if(btn)btn.disabled=true;shell.dataset.entering="zoom";try{await new Promise(r=>setTimeout(r,850));shell.dataset.entering="dark";await new Promise(r=>setTimeout(r,300));next();await Promise.race([typeof bg.decode==="function"?bg.decode().catch(()=>{}):Promise.resolve(),new Promise(r=>setTimeout(r,650))])}finally{delete shell.dataset.entering;entering=false;sync()}};
sync();
})();