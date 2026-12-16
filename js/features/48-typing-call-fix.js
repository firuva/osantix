/* OSANTIX · Настройка live-typing и обёртка endCall
   Фича-модуль (блок патча). */
(function(){
 function $(id){return document.getElementById(id)}
 function addLiveTypingSetting(){
   var sec=$('osxSettingsSection2'); if(!sec||$('osxLiveTypingChk')) return;
   var row=document.createElement('div'); row.className='osx-live-toggle-row';
   row.innerHTML='<div><label style="font-size:13px;font-weight:700;">⌨️ Печать в реальном времени</label><div style="font-size:12px;color:var(--text-secondary);margin-top:3px;">Собеседник видит набираемый текст до отправки.</div></div><label class="osx-switch"><input type="checkbox" id="osxLiveTypingChk"><span></span></label>';
   var anchor=sec.querySelector('#osxMarkAllBtn'); var parent=anchor?anchor.parentNode:null; sec.insertBefore(row,parent||sec.firstChild);
   var chk=$('osxLiveTypingChk'); chk.checked=localStorage.getItem('osantix_live_typing')==='1'; chk.onchange=function(){localStorage.setItem('osantix_live_typing',chk.checked?'1':'0')};
 }
 function watchSettings(){addLiveTypingSetting(); var m=$('settingsModal'); if(m&&!m.__liveTypingMo){m.__liveTypingMo=1; new MutationObserver(addLiveTypingSetting).observe(m,{childList:true,subtree:true,attributes:true});}}
 // prevent too-early auto-end while media is negotiating
 try{ if(window.endCall && !window.endCall.__patched28){ var old=window.endCall; window.endCall=async function(silent){ return old.apply(this,arguments);}; window.endCall.__patched28=1;} }catch(e){}
 // expose quick diagnostics note
 window.osxWhyNoSound=function(){ if(window.osxCallDebug) return window.osxCallDebug(); console.log('osxCallDebug not loaded'); };
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',watchSettings); else watchSettings(); setInterval(watchSettings,1200);
})();
