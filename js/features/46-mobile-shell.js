/* OSANTIX · Мобильная оболочка чата (chat-open, перенос ввода)
   Фича-модуль (блок патча). */
(function(){
  function $(id){return document.getElementById(id)}
  function isMobile(){return matchMedia('(max-width:900px)').matches}
  function setChatOpen(v){var ui=$('messengerUI'); if(ui) ui.classList.toggle('chat-open',!!v)}
  function ensureInput(){var ca=$('chatArea'), ia=$('inputArea'); if(ca&&ia&&ia.parentElement!==ca) ca.appendChild(ia); if(ia){ia.style.display='block';ia.style.visibility='visible';ia.style.opacity='1'}}
  function patchOpen(){if(window.openChat&&!window.openChat.__mobileOnly){var orig=window.openChat; window.openChat=async function(){ensureInput(); var r=await orig.apply(this,arguments); ensureInput(); if(isMobile()) setChatOpen(true); return r}; window.openChat.__mobileOnly=true} if(window.openGroupChat&&!window.openGroupChat.__mobileOnly){var og=window.openGroupChat; window.openGroupChat=async function(){ensureInput(); var r=await og.apply(this,arguments); ensureInput(); if(isMobile()) setChatOpen(true); return r}; window.openGroupChat.__mobileOnly=true}}
  function bind(){ensureInput();patchOpen();var close=$('closeChatBtn'); if(close&&!close.__mobileOnly){close.__mobileOnly=1;close.addEventListener('click',function(e){if(isMobile()){e.preventDefault();e.stopPropagation();setChatOpen(false); if(window.closeChat){try{window.closeChat()}catch(_){}}}},true)} var mi=$('messageInput'); if(mi&&!mi.__mobileGrow){mi.__mobileGrow=1;var grow=function(){mi.style.height='auto';mi.style.height=Math.min(mi.scrollHeight,132)+'px'};mi.addEventListener('input',grow);grow()}}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bind); else bind();
  setInterval(function(){patchOpen();ensureInput()},1000); window.addEventListener('resize',ensureInput);
})();
