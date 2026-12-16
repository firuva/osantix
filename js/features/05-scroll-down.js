/* OSANTIX · Кнопка прокрутки вниз и её видимость
   Фича-модуль (блок патча). */
(function(){
  function init(){
    var mc=document.getElementById('messagesContainer');
    var btn=document.getElementById('osxScrollBtn');
    if(!mc||!btn) return;
    function upd(){ try{ var d=mc.scrollHeight - mc.scrollTop - mc.clientHeight; btn.classList.toggle('show', d>260); }catch(e){} }
    mc.addEventListener('scroll', upd, {passive:true});
    btn.addEventListener('click', function(){ try{ mc.scrollTo({top:mc.scrollHeight, behavior:'smooth'}); }catch(e){ mc.scrollTop=mc.scrollHeight; } });
    try{ new MutationObserver(upd).observe(mc, {childList:true}); }catch(e){}
    setInterval(upd, 1500);
    upd();
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
