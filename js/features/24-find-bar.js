/* OSANTIX · Поиск по чату, справка клавиш, Alt+стрелки
   Фича-модуль (блок патча). */
(function(){
  'use strict';
  function $(id){ return document.getElementById(id); }
  function isTyping(t){ return t && (t.tagName==='INPUT'||t.tagName==='TEXTAREA'||t.isContentEditable); }
  var findHits=[], findIdx=-1;
  function clearFind(){
    var box=$('messagesContainer'); if(!box) return;
    box.querySelectorAll('mark.osx-find-hit').forEach(function(m){ var t=document.createTextNode(m.textContent); m.parentNode.replaceChild(t,m); });
    box.normalize(); findHits=[]; findIdx=-1;
  }
  function runFind(q){
    clearFind();
    var box=$('messagesContainer'); if(!box||!q||q.length<1){ updFindCount(); return; }
    var ql=q.toLowerCase();
    var walker=document.createTreeWalker(box, NodeFilter.SHOW_TEXT, { acceptNode:function(n){
      if(!n.nodeValue || !n.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
      var p=n.parentNode; if(!p) return NodeFilter.FILTER_REJECT;
      var tag=p.nodeName; if(tag==='SCRIPT'||tag==='STYLE'||(p.classList&&p.classList.contains('osx-find-hit'))) return NodeFilter.FILTER_REJECT;
      return n.nodeValue.toLowerCase().indexOf(ql)>=0 ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
    }});
    var nodes=[], n; while((n=walker.nextNode())) nodes.push(n);
    nodes.forEach(function(node){
      var txt=node.nodeValue, low=txt.toLowerCase(), frag=document.createDocumentFragment(), i=0, j;
      while((j=low.indexOf(ql,i))>=0){
        if(j>i) frag.appendChild(document.createTextNode(txt.slice(i,j)));
        var mk=document.createElement('mark'); mk.className='osx-find-hit'; mk.textContent=txt.slice(j,j+ql.length);
        frag.appendChild(mk); findHits.push(mk); i=j+ql.length;
      }
      if(i<txt.length) frag.appendChild(document.createTextNode(txt.slice(i)));
      if(node.parentNode) node.parentNode.replaceChild(frag,node);
    });
    if(findHits.length){ findIdx=findHits.length-1; focusHit(); }
    updFindCount();
  }
  function focusHit(){
    findHits.forEach(function(m){ m.classList.remove('current'); });
    var m=findHits[findIdx]; if(m){ m.classList.add('current'); try{ m.scrollIntoView({block:'center',behavior:'smooth'}); }catch(e){ m.scrollIntoView(); } }
    updFindCount();
  }
  function updFindCount(){ var c=document.querySelector('.osx-find-count'); if(c) c.textContent=findHits.length?((findIdx+1)+'/'+findHits.length):'0/0'; }
  function stepFind(d){ if(!findHits.length) return; findIdx=(findIdx+d+findHits.length)%findHits.length; focusHit(); }
  function closeFind(){ var b=document.querySelector('.osx-find-bar'); if(b) b.remove(); clearFind(); }
  function openFind(){
    var chat=$('messagesContainer'); if(!chat || !chat.children.length) return;
    var ex=document.querySelector('.osx-find-bar'); if(ex){ var ip=ex.querySelector('input'); if(ip) ip.focus(); return; }
    var host=document.querySelector('.chat-header'); var area=host?host.parentNode:document.body;
    if(getComputedStyle(area).position==='static') area.style.position='relative';
    var bar=document.createElement('div'); bar.className='osx-find-bar';
    bar.innerHTML='<input type="text" placeholder="\u041f\u043e\u0438\u0441\u043a \u0432 \u0447\u0430\u0442\u0435\u2026"><span class="osx-find-count">0/0</span><button data-fp title="\u041d\u0430\u0437\u0430\u0434">\u2191</button><button data-fn title="\u0414\u0430\u043b\u0435\u0435">\u2193</button><button data-fx title="\u0417\u0430\u043a\u0440\u044b\u0442\u044c">\u2715</button>';
    area.appendChild(bar);
    var input=bar.querySelector('input');
    var deb; input.addEventListener('input', function(){ clearTimeout(deb); deb=setTimeout(function(){ runFind(input.value.trim()); }, 180); });
    input.addEventListener('keydown', function(e){ if(e.key==='Enter'){ e.preventDefault(); stepFind(e.shiftKey?-1:1); } else if(e.key==='Escape'){ e.preventDefault(); closeFind(); } });
    bar.querySelector('[data-fp]').onclick=function(){ stepFind(-1); input.focus(); };
    bar.querySelector('[data-fn]').onclick=function(){ stepFind(1); input.focus(); };
    bar.querySelector('[data-fx]').onclick=closeFind;
    input.focus();
  }
  function injectFindBtn(){
    var hdr=document.querySelector('.chat-header'); if(!hdr || $('osxFindBtn')) return;
    var btn=document.createElement('button'); btn.id='osxFindBtn'; btn.type='button'; btn.title='\u041f\u043e\u0438\u0441\u043a \u0432 \u0447\u0430\u0442\u0435 (Ctrl+F)'; btn.innerHTML='<i class="fas fa-search"></i>';
    btn.onclick=function(e){ e.stopPropagation(); openFind(); };
    var callBtn=hdr.querySelector('.header-call-btn'); var closeBtn=hdr.querySelector('.close-chat-btn');
    if(callBtn) hdr.insertBefore(btn, callBtn); else if(closeBtn) hdr.insertBefore(btn, closeBtn); else hdr.appendChild(btn);
  }
  function switchChat(dir){
    var items=Array.prototype.slice.call(document.querySelectorAll('.chat-list .chat-item[data-chat-id], #chatList .chat-item[data-chat-id], .chat-item[data-chat-id]'));
    if(!items.length) return;
    var act=items.findIndex(function(i){ return i.classList.contains('active')||i.classList.contains('selected'); });
    var next=act<0 ? (dir>0?0:items.length-1) : (act+dir+items.length)%items.length;
    var el=items[next]; if(el){ el.click(); try{ el.scrollIntoView({block:'nearest'}); }catch(e){} }
  }
  function openKeys(){
    if(document.querySelector('.osx-keys-ov')) return;
    var rows=[['\u041f\u043e\u0438\u0441\u043a \u0432 \u0447\u0430\u0442\u0435','Ctrl + F'],['\u041f\u0435\u0440\u0435\u043a\u043b\u044e\u0447\u0438\u0442\u044c \u0447\u0430\u0442\u044b','Alt + \u2191 / \u2193'],['\u0411\u044b\u0441\u0442\u0440\u044b\u0439 \u043f\u0435\u0440\u0435\u0445\u043e\u0434','Ctrl + K'],['\u041e\u0442\u043f\u0440\u0430\u0432\u0438\u0442\u044c','Enter'],['\u041d\u043e\u0432\u0430\u044f \u0441\u0442\u0440\u043e\u043a\u0430','Shift + Enter'],['\u0417\u0430\u043a\u0440\u044b\u0442\u044c / \u043e\u0442\u043c\u0435\u043d\u0430','Esc'],['\u042d\u0442\u0430 \u0441\u043f\u0440\u0430\u0432\u043a\u0430','Ctrl + /']];
    var ov=document.createElement('div'); ov.className='osx-keys-ov';
    ov.innerHTML='<div class="osx-keys-card"><h3>\u2328\ufe0f \u0413\u043e\u0440\u044f\u0447\u0438\u0435 \u043a\u043b\u0430\u0432\u0438\u0448\u0438</h3>'+rows.map(function(r){ return '<div class="osx-keys-row"><span>'+r[0]+'</span><kbd>'+r[1]+'</kbd></div>'; }).join('')+'</div>';
    ov.addEventListener('click', function(e){ if(e.target===ov) ov.remove(); });
    document.body.appendChild(ov);
  }
  function ensureCounter(){
    var mi=$('messageInput'); if(!mi) return;
    if(mi.dataset.cc) return; mi.dataset.cc='1';
    var max=parseInt(mi.getAttribute('maxlength')||'4000',10);
    function upd(){
      var n=mi.value.length, c=$('osxCharCount');
      if(n>=Math.floor(max*0.875)){
        if(!c){ c=document.createElement('div'); c.id='osxCharCount'; c.className='osx-char-count'; var row=mi.closest('.input-row')||mi.parentNode; (row.parentNode||row).style.position='relative'; (row.parentNode||row).appendChild(c); }
        c.textContent=n+' / '+max; c.classList.toggle('warn', n>=Math.floor(max*0.875)&&n<max); c.classList.toggle('over', n>=max);
      } else if(c){ c.remove(); }
    }
    mi.addEventListener('input', upd);
  }
  document.addEventListener('keydown', function(e){
    var mod=e.ctrlKey||e.metaKey;
    if(mod && (e.key==='f'||e.key==='F')){ var box=$('messagesContainer'); if(box && box.children.length){ e.preventDefault(); openFind(); } return; }
    if(mod && e.key==='/'){ e.preventDefault(); openKeys(); return; }
    if(e.altKey && !mod && (e.key==='ArrowDown'||e.key==='ArrowUp')){ if(isTyping(e.target)&&e.target.id!=='messageInput') return; e.preventDefault(); switchChat(e.key==='ArrowDown'?1:-1); return; }
    if(e.key==='Escape'){ var fb=document.querySelector('.osx-find-bar'); if(fb){ closeFind(); } var kv=document.querySelector('.osx-keys-ov'); if(kv) kv.remove(); }
  }, true);
  function init(){ injectFindBtn(); ensureCounter(); }
  if(document.readyState!=='loading') init(); else document.addEventListener('DOMContentLoaded', init);
  var t=0, iv=setInterval(function(){ t++; injectFindBtn(); ensureCounter(); if(($('osxFindBtn')&&$('messageInput'))||t>60) clearInterval(iv); }, 600);
})();
