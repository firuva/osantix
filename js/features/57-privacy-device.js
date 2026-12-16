/* OSANTIX · Тумблер «Показывать устройство в сети»
   Фича-модуль (блок патча). */
(function(){
  'use strict';
  // Настройка приватности: показывать ли устройство (ПК/телефон) в сети.
  function $(id){ return document.getElementById(id); }
  function ensureRow(panel){
    if(!panel || $('osxPrivacyDeviceRow')) return;
    var row=document.createElement('div'); row.id='osxPrivacyDeviceRow'; row.className='osx-set-row';
    var show=true; try{ show=localStorage.getItem('osantix_show_device')!=='0'; }catch(e){}
    row.innerHTML='<div class="osx-set-row-t"><b>📶 Устройство в сети</b><small>Показывать другим, с какого устройства вы в сети (ПК или телефон). Выключите — вместо значка будет просто зелёный кружок.</small></div>' +
      '<div class="tg-switch'+(show?' on':'')+'"><span></span></div>';
    row.addEventListener('click', function(){
      show=!show;
      try{ localStorage.setItem('osantix_show_device', show?'1':'0'); }catch(e){}
      var sw=row.querySelector('.tg-switch'); if(sw) sw.classList.toggle('on', show);
      try{
        if(currentUser && typeof db!=='undefined'){
          var upd={ showDevice: show };
          if(!show) upd.device=null; else upd.device=(window.osxDetectDevice?osxDetectDevice():'pc');
          db.collection('users').doc(currentUser.uid).update(upd).catch(function(){});
        }
      }catch(e){}
    });
    panel.appendChild(row);
  }
  function tryInject(){
    var panel=document.querySelector('#settingsModal .osx-set-panel[data-cat="privacy"]');
    if(!panel) return false;
    ensureRow(panel);
    return true;
  }
  var tries=0;
  var iv=setInterval(function(){ tries++; if(tryInject()||tries>120) clearInterval(iv); }, 500);
  document.addEventListener('click', function(e){
    var b=e.target&&e.target.closest?e.target.closest('#settingsModal .osx-set-nav button'):null;
    if(b) setTimeout(tryInject, 50);
  }, true);
})();
