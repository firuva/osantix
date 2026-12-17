/* OSANTIX · Kebab-меню в шапке, кнопка вниз, доп. тумблеры
   Фича-модуль (блок патча). */
(function(){
  function $(id){ return document.getElementById(id); }
  function ce(t,c,h){ var e=document.createElement(t); if(c)e.className=c; if(h!=null)e.innerHTML=h; return e; }

  function ensureKebab(){
    var hdr=document.querySelector('.chat-header'); if(!hdr) return;
    if($('tgKebab')) return;
    var kb=ce('button',null,'<i class="fas fa-ellipsis-v"></i>'); kb.id='tgKebab'; kb.title='\u0415\u0449\u0451';
    var closeBtn=$('closeChatBtn');
    if(closeBtn && closeBtn.parentElement===hdr){ hdr.insertBefore(kb, closeBtn); } else { hdr.appendChild(kb); }
    var menu=ce('div'); menu.id='tgKebabMenu';
    menu.innerHTML='<button data-act="search"><i class="fas fa-search"></i> \u041f\u043e\u0438\u0441\u043a \u043f\u043e \u0441\u043e\u043e\u0431\u0449\u0435\u043d\u0438\u044f\u043c</button>'+
      '<button data-act="wall"><i class="fas fa-image"></i> \u0424\u043e\u043d \u0447\u0430\u0442\u0430</button>'+
      '<button data-act="export"><i class="fas fa-download"></i> \u042d\u043a\u0441\u043f\u043e\u0440\u0442 (.txt)</button>'+
      '<button class="danger" data-act="clear"><i class="fas fa-trash"></i> \u041e\u0447\u0438\u0441\u0442\u0438\u0442\u044c \u0438\u0441\u0442\u043e\u0440\u0438\u044e</button>';
    document.body.appendChild(menu);
    kb.addEventListener('click', function(e){ e.stopPropagation(); var r=kb.getBoundingClientRect(); menu.style.top=(r.bottom+6)+'px'; menu.style.left=Math.max(8,r.right-212)+'px'; menu.classList.toggle('open'); });
    document.addEventListener('click', function(){ menu.classList.remove('open'); });
    menu.addEventListener('click', function(e){ var b=e.target.closest('button'); if(!b) return; var map={search:'chatSearchBtn',wall:'osxWallBtn',export:'exportChatBtn',clear:'clearChatBtn'}; menu.classList.remove('open'); var el=$(map[b.dataset.act]); if(el) el.click(); });
  }

  function ensureScrollBtn(){
    var area=$('chatArea'); var mc=$('messagesContainer'); if(!area||!mc) return;
    if($('tgScrollDown')) return;
    var b=ce('button',null,'<i class="fas fa-chevron-down"></i>'); b.id='tgScrollDown'; b.title='\u0412\u043d\u0438\u0437';
    area.appendChild(b);
    b.addEventListener('click', function(){ mc.scrollTo({ top:mc.scrollHeight, behavior:'smooth' }); });
    mc.addEventListener('scroll', function(){ var near = mc.scrollHeight - mc.scrollTop - mc.clientHeight < 130; b.classList.toggle('show', !near); });
  }

  function applyAutoNight(){
    try{ if(localStorage.getItem('osantix-autonight')!=='1') return; }catch(e){ return; }
    var h=new Date().getHours(); var t=(h>=20||h<7)?'dark':'light';
    try{ if(typeof window.setTheme==='function') window.setTheme(t); else document.documentElement.setAttribute('data-theme',t); }catch(e){}
  }

  function ensureDrawerExtras(){
    var list=document.querySelector('#tgDrawer .tg-dlist'); if(!list) return;
    if(list.querySelector('.tg-di-extra')) return;
    function sw(icon,label,storeKey,onToggle,initial){
      var b=ce('button','tg-di tg-di-extra','<i class="fas '+icon+'"></i><span>'+label+'</span>');
      var s=ce('div','tg-switch'+(initial?' on':'')); b.appendChild(s);
      b.addEventListener('click', function(e){ e.preventDefault(); var on=!s.classList.contains('on'); s.classList.toggle('on',on); try{ localStorage.setItem(storeKey,on?'1':'0'); }catch(e){} onToggle(on); });
      list.appendChild(b);
    }
    list.appendChild(ce('div','tg-sep tg-di-extra'));
    var compactInit=false; try{ compactInit=localStorage.getItem('osantix-compact')==='1'; }catch(e){}
    if(compactInit) document.body.classList.add('osx-compact');
    sw('fa-bars-staggered','\u041a\u043e\u043c\u043f\u0430\u043a\u0442\u043d\u044b\u0439 \u0440\u0435\u0436\u0438\u043c','osantix-compact', function(on){ document.body.classList.toggle('osx-compact',on); }, compactInit);
    var autoInit=false; try{ autoInit=localStorage.getItem('osantix-autonight')==='1'; }catch(e){}
    sw('fa-clock','\u0410\u0432\u0442\u043e\u043d\u043e\u0447\u044c \u043f\u043e \u0432\u0440\u0435\u043c\u0435\u043d\u0438','osantix-autonight', function(on){ if(on) applyAutoNight(); }, autoInit);
  }

  document.addEventListener('keydown', function(e){ if((e.ctrlKey||e.metaKey)&&(e.key==='k'||e.key==='K')){ e.preventDefault(); var s=$('tgSearch'); if(s){ s.focus(); if(s.select) s.select(); } } });
  // Меню «⋮» в шапке чата теперь единственное (его строит 30-more-menu.js),
  // этот модуль больше не создаёт дубль.
  setInterval(function(){ ensureDrawerExtras(); }, 600);
  document.addEventListener('DOMContentLoaded', function(){ ensureDrawerExtras(); applyAutoNight(); });
  setInterval(applyAutoNight, 300000);
  applyAutoNight();
})();
