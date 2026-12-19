(()=>{"use strict";
const url=new URL(location.href);
if(url.searchParams.get("reset")!=="1")return;
if(window.confirm("Начать историю Влады с самого начала? На этом браузере будут удалены только прогресс замка и настройки его музыки. Отменить это действие нельзя.")){
 try{localStorage.removeItem("vlada-castle-v1");localStorage.removeItem("vlada-castle-audio-v1")}catch(e){window.alert("Не удалось очистить данные замка. Откройте игру в приватной вкладке.")}
}
url.searchParams.delete("reset");history.replaceState(null,"",url.href);
})();