/* OSANTIX · Карточка «Печать в реальном времени» в настройках
   Фича-модуль (блок патча). */
(function(){
  if(window.__osxLiveTypingSettingsSolid) return; window.__osxLiveTypingSettingsSolid=true;
  function $(id){return document.getElementById(id)}
  function enabled(){return localStorage.getItem('osantix_live_typing')==='1'}
  function setEnabled(v){localStorage.setItem('osantix_live_typing',v?'1':'0'); try{ if(window.showToast) showToast(v?'⌨️ Печать в реальном времени включена':'⌨️ Печать в реальном времени выключена'); }catch(e){} }
  function cardHtml(){return '<div id="osxLiveTypingSettingSolid" class="osx-live-typing-card" data-osx-setting="live-typing"><div class="osx-lt-left"><div class="osx-lt-title">⌨️ Печать в реальном времени</div><div class="osx-lt-desc">Когда включено, собеседник видит набираемый текст до отправки сообщения.</div></div><div class="osx-lt-right"><span id="osxLiveTypingState" class="osx-lt-state"></span><label class="osx-live-switch" title="Печать в реальном времени"><input type="checkbox" id="osxLiveTypingChkSolid"><span></span></label></div></div>'}
  function wire(){var chk=$('osxLiveTypingChkSolid'), st=$('osxLiveTypingState'); if(!chk||chk.__wired)return; chk.__wired=true; function paint(){var on=enabled(); chk.checked=on; if(st)st.textContent=on?'Вкл':'Выкл'} paint(); chk.addEventListener('change',function(){setEnabled(chk.checked); paint()});}
  function findSettingsHost(){
    var modal=$('settingsModal'); if(!modal) return null;
    // Prefer visible panel/body in the new settings layout.
    var candidates=[
      modal.querySelector('.osx-set-panel:not([style*="display: none"])'),
      modal.querySelector('.osx-set-body'),
      $('osxSettingsSection2'),
      modal.querySelector('.modal-content'),
      modal
    ];
    for(var i=0;i<candidates.length;i++){ if(candidates[i]) return candidates[i]; }
    return null;
  }
  function insert(){
    if($('osxLiveTypingSettingSolid')){wire();return true;}
    var host=findSettingsHost(); if(!host) return false;
    var wrap=document.createElement('div'); wrap.innerHTML=cardHtml(); var card=wrap.firstElementChild;
    // Put near top, but after settings title/nav when possible.
    var before=host.querySelector('#osxSettingsSection2') || host.querySelector('.form-group') || host.firstElementChild;
    if(before && before.parentNode===host) host.insertBefore(card,before); else host.appendChild(card);
    wire(); return true;
  }
  function start(){insert(); var modal=$('settingsModal'); if(modal&&!modal.__osxLiveTypingSolidMo){modal.__osxLiveTypingSolidMo=true; new MutationObserver(function(){insert();}).observe(modal,{childList:true,subtree:true,attributes:true,attributeFilter:['class','style']});}}
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',start); else start();
  setInterval(function(){var m=$('settingsModal'); if(m && m.classList.contains('active')) insert();},700);
})();
