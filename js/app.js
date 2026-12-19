(()=>{"use strict";
const C=window.COURT, M=window.ROYAL_MAIL, L=window.COURT_LIFE, $=id=>document.getElementById(id), key="vlada-castle-v1";
let state={crowned:false,decree:null,log:[],mail:{},secrets:{}};try{const s=JSON.parse(localStorage.getItem(key)||"null");if(s&&Array.isArray(s.log))state={...state,...s}}catch{}
state.log=state.log.filter(e=>e&&typeof e.title==="string"&&typeof e.body==="string").slice(0,500);if(!Number.isInteger(state.decree)||!C.decrees[state.decree])state.decree=null;state.crowned=state.crowned===true;
if(!state.mail||typeof state.mail!=="object"||Array.isArray(state.mail))state.mail={};
if(!state.secrets||typeof state.secrets!=="object"||Array.isArray(state.secrets))state.secrets={};
for(const e of M)if(Object.prototype.hasOwnProperty.call(state.mail,e.id)&&(!Number.isInteger(state.mail[e.id])||!e.choices[state.mail[e.id]]))delete state.mail[e.id];
let mailResult=null;
if(!state.life||typeof state.life!=="object"||Array.isArray(state.life))state.life={};
for(const k of ["visits","orders","inbox","gifts","quests","greetings"])if(!state.life[k]||typeof state.life[k]!=="object"||Array.isArray(state.life[k]))state.life[k]={};
const life=state.life;for(const q of L.quests)life.quests[q.id]=Math.min(q.steps.length,Math.max(0,Math.floor(Number(life.quests[q.id])||0)));for(const k of Object.keys(life.gifts))if(!life.gifts[k]||typeof life.gifts[k].title!=="string"||typeof life.gifts[k].body!=="string")delete life.gifts[k];let visitGreeting="";
const pending=()=>M.filter(e=>!Object.prototype.hasOwnProperty.call(state.mail,e.id));
let phase=state.crowned?"home":"arrival", oath=0, room=0, replay=false, response="", selected=null, sound=false, audio;
const save=()=>{try{localStorage.setItem(key,JSON.stringify(state))}catch{}};
function note(title,body){state.log.unshift({title,body,date:new Date().toLocaleDateString("ru-RU")});if(state.log.length>500)state.log.length=500;save()}
function clickSound(){if(window.CASTLE_AUDIO?!window.CASTLE_AUDIO.enabled():!sound)return;try{audio=audio||new (window.AudioContext||window.webkitAudioContext)();audio.resume();const t=audio.currentTime;[523.25,783.99].forEach((f,i)=>{const o=audio.createOscillator(),g=audio.createGain();o.type="sine";o.frequency.value=f;g.gain.setValueAtTime(.0001,t+i*.08);g.gain.exponentialRampToValueAtTime(.045,t+i*.08+.025);g.gain.exponentialRampToValueAtTime(.0001,t+i*.08+.3);o.connect(g);g.connect(audio.destination);o.start(t+i*.08);o.stop(t+i*.08+.31)})}catch{}}
function button(text,fn,primary=false){const b=document.createElement("button");b.type="button";b.className="action"+(primary?" primary":"");b.textContent=text;b.onclick=()=>{clickSound();fn()};$("actions").append(b)}
function paragraph(text,cls=""){const p=document.createElement("p");p.className=cls;p.textContent=text;$("copy").append(p)}
function scene(bg,person=null,crest=false,home=false){const el=$("scene");el.className="scene"+(home?" home":"");const src="assets/rooms/"+bg+".png";if($("bg").getAttribute("src")!==src)$("bg").src=src;$("bg").alt=home?"Заснеженный замок Влады":"Интерьер замка";const c=$("person");c.hidden=!person;c.classList.toggle("hidden",!person);if(person){const src="assets/characters/"+person.id+".png";if(c.getAttribute("src")!==src)c.src=src;c.alt=person.name}const cr=$("crest");cr.hidden=!crest;cr.classList.toggle("hidden",!crest);$("snow").classList.toggle("hidden",!home)}
function head(k,t,sub=""){ document.querySelector(".shell").dataset.phase=phase; $("eyebrow").textContent=k;$("heading").textContent=t;$("sub").textContent=sub;$("sub").hidden=!sub;$("copy").replaceChildren();$("actions").replaceChildren();$("progress").textContent=({arrival:"I · Прибытие",letter:"II · Послание",document:"II · Грамота",oath:"III · Присяга "+(oath+1)+"/5",decree:"IV · Первый указ",seal:"IV · Утверждение",final:"V · Коронация"})[phase]||"";$("nav").hidden=!(state.crowned&&!replay);document.querySelectorAll(".nav button").forEach(b=>{b.setAttribute("aria-current",String(b.dataset.target===(phase==="room"?String(room):phase)));if(b.dataset.target==="mail"){const n=pending().length;b.textContent="✉ Почта"+(n?" · "+n:"");b.setAttribute("aria-label","Королевская почта, нерешённых дел: "+n)}})}
function go(p){closeCourt();phase=p;response="";if(p==="room")enterRoom();if(p==="mail")mailResult=null;render();window.scrollTo({top:0,behavior:"instant"})}
function render(){switch(phase){
case "arrival":scene("castle",null,false,true);head("Хроники Ночного Города представляют","Её Сосисочное Величество","Персональный новогодний подарок Владе");paragraph("Некоторые новогодние желания имеют весьма неожиданные юридические последствия…","speech");button("Вступить во владения",()=>{if(window.castleEntrance)window.castleEntrance(()=>go("letter"));else go("letter")},true);break;
case "letter":scene("throne",C.people[0]);head("Официальное распоряжение","Послание Рассказчика");paragraph("Ваше Величество Влада! Получено официальное распоряжение Рассказчика Ночного Города. Позвольте огласить.","speech");button("Огласить послание",()=>go("document"),true);break;
case "document":scene("throne",null);head("От Рассказчика Ночного Города","Дарственная грамота");paragraph("Сим удостоверяется, что новогоднее желание Влады рассмотрено, одобрено и исполнено в полном объёме.\n\nВ её бессрочное владение передаются замок, прилегающие территории, содержимое королевской казны и пять высококвалифицированных мышей-сосисок.\n\nПоследние находятся в состоянии полной готовности служить, за исключением обеденного перерыва, продолжительность которого пока оспаривается.\n\nС наилучшими пожеланиями,\nРассказчик Ночного Города.");button("Принять владения",()=>{oath=0;go("oath")},true);break;
case "oath":{const p=C.people[oath];scene("throne",p);head("Королевская присяга · "+(oath+1)+" из 5",p.name,p.role);paragraph("«"+p.oath+"»","speech");button(oath<4?"Принять присягу":"Принять присягу и издать указ",()=>{if(oath<4){oath++;render()}else go("decree")},true);break}
case "decree":scene("throne",null,true);head("Да будет отныне и впредь","Первый королевский указ");paragraph("Ваше Величество, каков будет первый закон Вашего королевства?");C.decrees.forEach((d,i)=>button(d.title,()=>{selected=i;go("seal")}));break;
case "seal":{const d=C.decrees[selected],p=C.people[d.who];scene("throne",p);head("Первый королевский указ",p.name,p.role);paragraph("«"+d.reply+"»","speech");paragraph("УКАЗ УТВЕРЖДЁН\n"+d.law,"law");button("Скрепить королевской печатью",()=>go("final"),true);break}
case "final":scene("throne",null,true);head("Коронация завершена","Да здравствует Влада Первая!");paragraph("Её Сосисочное Величество,\nВладычица заснеженного замка,\nПовелительница пяти мышей,\nХранительница всеобщего благополучия\nи Верховная распорядительница десертов.","speech");button("Открыть своё королевство",()=>{if(!replay){state.crowned=true;state.decree=selected;note("Первый королевский указ",C.decrees[selected].law);note("Коронация","Влада Первая вступила в бессрочное владение замком.");save()}replay=false;go("home")},true);break;
case "home":scene("castle",null,false,true);head("Хроники королевства Влады","С возвращением, Влада!","Куда изволите отправиться?");C.people.forEach((p,i)=>{button(p.room,()=>{room=i;go("room")});$("actions").lastElementChild.dataset.room=p.bg;$("actions").lastElementChild.title=p.name});break;
case "room":{const p=C.people[room];scene(p.bg,p);head(p.room,p.name,p.role);let greeting=visitGreeting||p.welcome;paragraph("«"+(response||greeting)+"»","speech");p.orders.forEach(([order,reply],i)=>button(order,()=>executeOrder(i)));button("Ещё распоряжения",()=>openCourt("orders"));$("actions").lastElementChild.classList.add("court-more");button("✧ Осмотреть комнату",()=>document.dispatchEvent(new CustomEvent("castle:inspect")));$("actions").lastElementChild.classList.add("inspect-action");break}
case "mail":{
 scene("throne");head("Королевская канцелярия","Королевская почта","Решено дел: "+(M.length-pending().length)+" из "+M.length);
 const e=mailResult?M.find(x=>x.id===mailResult.id):pending()[0];
 if(!e){paragraph("Ваше Величество, все письма рассмотрены. Канцелярия впервые за всю историю замка не знает, чем заняться.");paragraph("Придворные ждут Вас в своих покоях.","speech");button("Вернуться в замок",()=>go("home"),true);break}
 const p=C.people[e.who],paper=$("copy");
 const stamp=document.createElement("div");stamp.className="mail-stamp";stamp.textContent="✦  ДЕЛО № "+String(e.id).padStart(3,"0")+"  ·  "+(mailResult?"РЕШЕНО":"ЛИЧНО ЕЁ ВЕЛИЧЕСТВУ");paper.append(stamp);
 const title=document.createElement("h2");title.textContent=e.title;paper.append(title);
 if(mailResult){const [order,reply]=e.choices[mailResult.choice];paragraph("Ваш указ: "+order,"mail-order");paragraph(reply,"mail-result");paragraph("Скреплено королевской печатью","mail-sign");button(pending().length?"Следующее письмо":"Закрыть почту",()=>{mailResult=null;render()},true);button("Вернуться в замок",()=>go("home"))}
 else{paragraph("Ваше Величество! "+e.body,"mail-letter");paragraph("С почтением, "+p.name,"mail-sign");const list=document.createElement("div");list.className="mail-choices";paper.append(list);e.choices.forEach(([order,reply],i)=>{button(order,()=>{if(Object.prototype.hasOwnProperty.call(state.mail,e.id))return;state.mail[e.id]=i;mailResult={id:e.id,choice:i};note(e.title,"Указ: "+order+"\n"+reply);render()});list.append($("actions").lastElementChild)});button("Отложить письмо",()=>go("home"))}
 break}
case "journal":scene("throne",null,true);head("Королевский архив","Летопись королевства");if(state.secretLetterFound){const b=document.createElement("button");b.type="button";b.className="letter-archive";b.textContent="✉ Личное письмо от Рассказчика";b.onclick=()=>{clickSound();openLetter(!state.secretLetterRead)};$("copy").append(b)}if(!state.log.length)paragraph("Летопись пока чиста.");else{const ul=document.createElement("ul");ul.className="entries";state.log.forEach(e=>{const li=document.createElement("li"),s=document.createElement("small"),b=document.createElement("strong"),p=document.createElement("p");s.textContent=e.date;b.textContent=e.title;p.textContent=e.body;li.append(s,b,p);ul.append(li)});$("copy").append(ul)}button("Подарки и поручения",()=>openCourt("collection"));button("Повторить церемонию коронации",()=>{replay=true;selected=null;oath=0;go("arrival")});button("Вернуться к замку",()=>go("home"),true);break;
}}

const SECRET_LETTER=["Дорогая Влада!","Обычно в моих историях кто-нибудь обязательно погибает, кого-нибудь подозревают, а кому-нибудь приходится оправдываться.","Но в этой истории всё иначе. Здесь не нужно вычислять Демона, доказывать свою невиновность и переживать из-за очередной номинации.","Это твой маленький мир, в котором тебя всегда ждут, любят и готовы исполнять твои желания.","Пусть в новом году у тебя будет побольше чудес, уютных вечеров и поводов улыбаться. И пусть иногда желания сбываются именно так, как ты их загадала.","С Новым годом!","Твой Рассказчик"];
let letterDialog=null;
function openLetter(sealed=false){
 if(!letterDialog){letterDialog=document.createElement("dialog");letterDialog.className="story-letter";letterDialog.setAttribute("aria-label","Личное письмо от Рассказчика");document.querySelector(".shell").append(letterDialog);letterDialog.addEventListener("click",e=>{if(e.target===letterDialog)letterDialog.close()})}
 letterDialog.replaceChildren();
 const card=document.createElement("article");card.className="letter-paper";letterDialog.append(card);
 const close=document.createElement("button");close.type="button";close.className="letter-close";close.textContent="×";close.setAttribute("aria-label","Закрыть письмо");close.onclick=()=>letterDialog.close();card.append(close);
 const add=(tag,cls,t)=>{const el=document.createElement(tag);el.className=cls;el.textContent=t;card.append(el);return el};
 add("div","letter-kicker","ХРОНИКИ НОЧНОГО ГОРОДА");
 if(sealed){card.classList.add("letter-sealed");add("h2","letter-title","Лично Владе");add("p","letter-caption","За королевским гербом обнаружился старый конверт. На нём — знакомая печать Рассказчика.");
 const envelope=add("button","letter-envelope","");envelope.type="button";envelope.setAttribute("aria-label","Открыть запечатанный конверт");const seal=document.createElement("span");seal.className="letter-seal";seal.textContent="✦";envelope.append(seal);envelope.onclick=()=>{clickSound();state.secretLetterRead=true;save();openLetter(false)};
 add("p","letter-caption","Коснитесь печати, чтобы открыть письмо.");
 }else{add("h2","letter-title","Не для протокола");add("div","letter-ornament","✧");SECRET_LETTER.forEach((t,i)=>add("p",i===0?"letter-salutation":i===SECRET_LETTER.length-1?"letter-signature":"letter-text",t));const b=add("button","letter-done","Сохранить письмо");b.type="button";b.onclick=()=>{clickSound();letterDialog.close()}}
 if(!letterDialog.open){try{letterDialog.showModal()}catch(e){letterDialog.setAttribute("open","");letterDialog.classList.add("letter-fallback")}}
}

function discoverLetter(){if(!state.secretLetterFound){state.secretLetterFound=true;state.secrets["throne:crest"]=true;note("Личное письмо от Рассказчика","За королевским гербом найден запечатанный конверт. Письмо хранится в летописи.")}openLetter(!state.secretLetterRead)}
document.addEventListener("castle:secret",e=>{const s=e.detail,p=C.people[room];if(phase!=="room"||!s||s.room!==p.bg)return;clickSound();const crest=s.room==="throne"&&(s.id==="throne:crest"||s.title==="Королевский герб");if(crest&&state.secrets["throne:crest"]){discoverLetter();return}response=s.reply;if(!Object.prototype.hasOwnProperty.call(state.secrets,s.id)){state.secrets[s.id]=true;note("Тайна замка: "+s.title,p.name+": "+s.reply)}render();if(crest){const b=document.createElement("button");b.type="button";b.className="letter-discover";b.textContent="Приподнять герб";b.onclick=()=>{clickSound();discoverLetter()};$("copy").append(b)}});

function allOrders(i){return C.people[i].orders.concat(L.people[i].extra)}
function enterRoom(){
 const p=C.people[room],info=L.people[room],count=(Number(life.visits[room])||0)+1;life.visits[room]=count;
 const greetings=[p.welcome,...info.greetings],previous=life.greetings[room];
 let choices=greetings.map((_,i)=>i).filter(i=>i!==previous),g=count===1?0:choices[Math.floor(Math.random()*choices.length)];life.greetings[room]=g;
 visitGreeting=greetings[g];
 if(Number.isInteger(state.decree)&&C.decrees[state.decree]?.who===room&&count===1)visitGreeting+=" Ваш первый указ принят к исполнению.";
 const pending=Array.isArray(life.inbox[room])?life.inbox[room].filter(v=>v&&typeof v.text==="string"):[];
 if(pending.length){visitGreeting=pending.shift().text;life.inbox[room]=pending}
 else if(count>=3&&!life.gifts["mouse-"+room]){const [title,body]=info.gift;life.gifts["mouse-"+room]={title,body};visitGreeting="Ваше Величество, позвольте преподнести Вам подарок: "+title+". "+body;note("Подарок: "+title,body)}
 else if(count%4===0){const used=allOrders(room).filter((_,i)=>life.orders[room+":"+i]);if(used.length)visitGreeting+=" Помню Ваше распоряжение: «"+used[used.length-1][0]+"»."}
 save()
}
function executeOrder(i){const p=C.people[room],item=allOrders(room)[i];if(!item)return;const [order,reply]=item,k=room+":"+i;closeCourt();life.orders[k]=(Number(life.orders[k])||0)+1;for(const [from,index,to,text] of L.links){if(from!==room||index!==i)continue;const q=Array.isArray(life.inbox[to])?life.inbox[to].filter(v=>v&&typeof v.text==="string"):[];if(!q.some(v=>v.text===text))q.push({text});life.inbox[to]=q.slice(-8)}response=reply;note(order,p.name+": "+reply);render()}
let courtDialog;
function closeCourt(){if(courtDialog?.open)courtDialog.close()}
function openCourt(mode){
 if(!courtDialog){courtDialog=document.createElement("dialog");courtDialog.className="court-dialog";courtDialog.setAttribute("aria-labelledby","court-dialog-title");document.querySelector(".shell").append(courtDialog);courtDialog.addEventListener("click",e=>{if(e.target===courtDialog)closeCourt()})}
 courtDialog.replaceChildren();
 const card=document.createElement("section");card.className="court-card";courtDialog.append(card);
 const title=document.createElement("h2");title.id="court-dialog-title";title.textContent=mode==="orders"?C.people[room].name+" · распоряжения":"Королевские дары и поручения";card.append(title);
 const close=document.createElement("button");close.type="button";close.className="court-close";close.setAttribute("aria-label","Закрыть");close.textContent="×";close.onclick=closeCourt;card.append(close);
 const content=document.createElement("div");content.className="court-scroll";card.append(content);
 const add=(label,fn)=>{const b=document.createElement("button");b.type="button";b.className="action";b.textContent=label;b.onclick=()=>{clickSound();fn()};content.append(b)};
 const text=(s,tag="p")=>{const el=document.createElement(tag);el.textContent=s;content.append(el)};
 if(mode==="orders"){text("К Вашим услугам, Ваше Величество!");allOrders(room).forEach(([label],i)=>add(label,()=>executeOrder(i)));text("Особые поручения","h3");}
 for(const q of L.quests){const step=Math.min(q.steps.length,Math.max(0,Number(life.quests[q.id])||0));const done=step===q.steps.length;const next=q.steps[step];text(q.title+" · "+step+"/"+q.steps.length,"h3");if(done){text("Завершено. "+q.ending);continue}text("Следующий шаг: "+C.people[next[0]].name);if(phase==="room"&&next[0]===room)add(next[1],()=>advanceQuest(q.id));else add("Отправиться: "+C.people[next[0]].room,()=>{room=next[0];go("room");openCourt("orders")})}
 if(mode==="collection"){text("Подарки · "+Object.keys(life.gifts).length+" из "+(L.people.length+L.quests.length),"h3");if(!Object.keys(life.gifts).length)text("Придворные готовят сюрпризы. Просто навещайте их, когда хочется.");for(const g of Object.values(life.gifts)){text(g.title,"h3");text(g.body)}}
 if(!courtDialog.open){try{courtDialog.showModal()}catch(e){courtDialog.setAttribute("open","");courtDialog.classList.add("court-fallback")}}
}
function advanceQuest(id){const q=L.quests.find(v=>v.id===id);if(!q)return;const step=Math.max(0,Number(life.quests[id])||0),next=q.steps[step];if(!next||next[0]!==room||phase!=="room")return;life.quests[id]=step+1;response=next[2];if(step+1===q.steps.length){life.gifts["quest-"+id]={title:q.reward,body:q.ending};response+=" "+q.ending;note("Подарок: "+q.reward,q.ending)}note(q.title+" · "+(step+1)+"/"+q.steps.length,C.people[room].name+": "+next[2]);closeCourt();render()}

const nav=$("nav");[["home","⌂ Замок"],["mail","✉ Почта"],["journal","✦ Летопись"]].forEach(([id,name])=>{const b=document.createElement("button");b.textContent=name;b.dataset.target=id;b.onclick=()=>{clickSound();if(id==="home"||id==="journal"||id==="mail")go(id);else{room=Number(id);go("room")}};nav.append(b)});
for(let i=0;i<26;i++){const f=document.createElement("span");f.className="flake";f.textContent=i%3?"·":"❄";f.style.left=((i*37)%100)+"%";f.style.fontSize=(8+i%9)+"px";f.style.animationDuration=(6+i%7)+"s";f.style.animationDelay=(-i*.83)+"s";$("snow").append(f)}
$("sound").onclick=()=>{sound=window.CASTLE_AUDIO?!window.CASTLE_AUDIO.enabled():!sound;if(window.CASTLE_AUDIO)window.CASTLE_AUDIO.setEnabled(sound);$("sound").textContent=sound?"Звук: вкл.":"Звук: выкл.";$("sound").setAttribute("aria-pressed",String(sound));clickSound()};render();
})();