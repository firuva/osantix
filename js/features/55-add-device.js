/* OSANTIX · Кнопка «Добавить новое устройство»
   Фича-модуль (блок патча). */
(function(){
 if(window.__osxAddDeviceVisibleFix) return;
 window.__osxAddDeviceVisibleFix=true;
 function $(id){return document.getElementById(id)}
 function visible(el){return !!(el&&el.offsetParent!==null)}
 function add(){
   var panels=Array.prototype.slice.call(document.querySelectorAll('#settingsModal .osx-set-panel[data-cat="sessions"]'));
   var panel=panels.find(visible)||panels[0];
   if(!panel) return;
   var card=panel.querySelector('#osxSessionsBlock')||panel.querySelector('.osx-devices-card')||panel.querySelector('.osx-settings-card')||panel;
   var old=$('osxAddDeviceBtn');
   if(old && !card.contains(old)) old.remove();
   if(card.querySelector('#osxAddDeviceBtn')) return;
   var btn=document.createElement('button');
   btn.id='osxAddDeviceBtn';
   btn.className='small-btn osx-devices-add';
   btn.type='button';
   btn.textContent='➕ Добавить новое устройство';
   var refresh=card.querySelector('#osxRefreshSessions')||card.querySelector('.osx-devices-refresh');
   if(refresh) card.insertBefore(btn,refresh); else card.insertBefore(btn,card.firstChild);
   btn.onclick=function(){
     try{
       if(window.showToast) showToast('На новом устройстве нажмите “Войти по коду”, введите email аккаунта, затем код из OSANTIX System.',true);
       else alert('На новом устройстве нажмите “Войти по коду”, введите email аккаунта, затем код из OSANTIX System.');
     }catch(e){}
   };
 }
 if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',add); else add();
 setInterval(add,700);
})();
