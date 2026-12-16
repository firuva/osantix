/* OSANTIX · Кнопка «к началу диалога»
   Фича-модуль (блок патча). */
/* OSANTIX: кнопка быстрой прокрутки к началу диалога */
(function(){
  function init(){
    var mc=document.getElementById('messagesContainer'); if(!mc) return;
    if(document.getElementById('osxScrollTop')) return;
    var host=mc.parentElement||document.body;
    try{ if(getComputedStyle(host).position==='static') host.style.position='relative'; }catch(e){}
    var b=document.createElement('button');
    b.id='osxScrollTop'; b.type='button'; b.title='К началу диалога';
    b.innerHTML='<i class="fas fa-arrow-up"></i>';
    b.style.cssText='position:absolute;right:18px;bottom:150px;width:38px;height:38px;border:none;border-radius:50%;background:var(--accent,#5865f2);color:#fff;cursor:pointer;display:none;align-items:center;justify-content:center;box-shadow:0 4px 14px rgba(0,0,0,.35);z-index:40;opacity:.92;transition:opacity .2s,transform .2s;';
    b.onmouseenter=function(){ b.style.transform='scale(1.08)'; };
    b.onmouseleave=function(){ b.style.transform='scale(1)'; };
    b.onclick=function(){ try{ mc.scrollTo({top:0,behavior:'smooth'}); }catch(e){ mc.scrollTop=0; } };
    host.appendChild(b);
    function upd(){ b.style.display = mc.scrollTop > 600 ? 'flex' : 'none'; }
    mc.addEventListener('scroll', upd); upd();
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
