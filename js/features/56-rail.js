/* OSANTIX · Левая панель папок (Telegram rail)
   Фича-модуль (блок патча). */
(function(){
  'use strict';
  // Левая панель папок в стиле Telegram: бургер (профиль/меню), «Все чаты»,
  // пользовательские папки с бейджами непрочитанного, кнопка создания папки.
  function $(id){ return document.getElementById(id); }
  function rail(){
    var r=$('tgRail');
    if(!r){
      r=document.createElement('div'); r.id='tgRail';
      var sb=$('sidebar');
      if(sb) sb.insertBefore(r, sb.firstChild);
    }
    return r;
  }
  function iconFor(name){
    var n=(name||'').toLowerCase();
    var map=[['работ','💼'],['друз','👥'],['друг','👥'],['сем','🏠'],['важн','⭐'],['избр','⭐'],['личн','💬'],['игр','🎮'],['муз','🎵'],['книг','📚'],['чит','📚'],['тех','💻'],['код','💻'],['нов','📰'],['news','📰'],['арх','🗄'],['задач','📌'],['план','📌'],['спорт','⚽'],['учеб','🎓'],['школ','🎓'],['фото','📷'],['финанс','💰'],['деньг','💰']];
    for(var i=0;i<map.length;i++){ if(n.indexOf(map[i][0])>=0) return map[i][1]; }
    return '📁';
  }
  function unreadCountFor(pids){
    var u=null; try{ u=currentUser; }catch(e){ return 0; }
    if(!u) return 0;
    var seen={}; try{ seen=JSON.parse(localStorage.getItem('osantix_seen_'+u.uid)||'{}'); }catch(e){}
    var chats=window.__chatsCache||[]; var n=0;
    for(var i=0;i<chats.length;i++){
      var c=chats[i];
      if(pids){ if((pids||[]).indexOf(c.pid)<0) continue; }
      if(window.currentChatWith && c.pid===window.currentChatWith) continue;
      if(window.__isMuted && window.__isMuted(c.pid)) continue;
      var upd=c.updatedAt?c.updatedAt.getTime():0;
      if(upd>(seen[c.pid]||0)) n++;
    }
    return n;
  }
  function badge(n){ return n?('<span class="tg-rail-badge">'+(n>99?'99+':n)+'</span>'):''; }
  function render(){
    var r=rail(); if(!r) return;
    var fs=[]; try{ fs=(window.__getFolders?window.__getFolders():[])||[]; }catch(e){}
    var act=window.__activeFolder||'';
    var h='<button id="tgRailBurger" class="tg-rail-item" title="Меню и профиль">☰</button><div class="tg-rail-sep"></div>';
    h+='<button class="tg-rail-item'+(act===''?' active':'')+'" data-fid="" title="Все чаты"><span class="tg-rail-emoji">💬</span>'+badge(unreadCountFor(null))+'</button>';
    for(var i=0;i<fs.length;i++){
      var f=fs[i];
      var t=String(f.name||'').replace(/"/g,'&quot;');
      h+='<button class="tg-rail-item'+(act===f.id?' active':'')+'" data-fid="'+f.id+'" title="'+t+'"><span class="tg-rail-emoji">'+iconFor(f.name)+'</span>'+badge(unreadCountFor(f.pids||[]))+'</button>';
    }
    h+='<button class="tg-rail-item" id="tgRailAdd" data-add="1" title="Создать папку">＋</button>';
    r.innerHTML=h;
    if(!r.dataset.bound){
      r.dataset.bound='1';
      r.addEventListener('click', function(e){
        var b=e.target.closest('button'); if(!b) return;
        if(b.id==='tgRailBurger'){ var t=$('tgBurger'); if(t) t.click(); return; }
        if(b.dataset.add){ if(window.__newFolder) window.__newFolder(); setTimeout(render,400); return; }
        window.__activeFolder=b.dataset.fid||null;
        try{ if(window.renderChatList) window.renderChatList(); }catch(e2){}
        render();
      });
    }
  }
  function start(){
    if(!document.getElementById('sidebar')){ setTimeout(start,400); return; }
    render();
    try{
      if(window.renderChatList && !window.renderChatList.__railWrapped){
        var orig=window.renderChatList;
        var w=function(){ var r=orig.apply(this,arguments); try{ render(); }catch(e){} return r; };
        w.__railWrapped=true; window.renderChatList=w;
      }
    }catch(e){}
    setInterval(function(){ try{ render(); }catch(e){} }, 2500);
  }
  if(document.readyState!=='loading') start(); else document.addEventListener('DOMContentLoaded', start);
})();
