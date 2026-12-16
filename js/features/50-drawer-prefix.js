/* OSANTIX · Префикс пользователя в шторке из Firestore
   Фича-модуль (блок патча). */
(function(){
  if(window.__osxDrawerPrefixFromFirestore) return;
  window.__osxDrawerPrefixFromFirestore = true;
  function $(id){ return document.getElementById(id); }
  function esc(s){ return String(s||'').replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];}); }
  function parsePrefix(p){
    var out={img:'',text:''};
    if(!p) return out;
    if(typeof p==='string'){
      if(/^https?:\/\//i.test(p)) out.img=p; else out.text=p;
    } else if(typeof p==='object'){
      out.img = p.img || p.image || p.url || p.icon || p.src || '';
      out.text = p.text || p.label || p.caption || p.name || p.title || '';
    }
    return out;
  }
  function renderDrawerPrefix(data){
    data = data || {};
    var pf = parsePrefix(data.prefix);
    // ВАЖНО: текст берём именно из Firestore-поля prefixText.
    // Если prefixText пустой — текст не подменяем фразой "Настройки OSANTIX".
    var prefixText = data.prefixText || '';
    var ic = $('tgDPrefixIcon');
    var tt = $('tgDPrefixText');
    if(ic){
      if(pf.img){
        ic.className = 'osx-prefix tg-dprefix';
        ic.style.display = 'inline-flex';
        ic.innerHTML = '<img src="'+esc(pf.img)+'" alt="">' + (pf.text ? '<span class="osx-prefix-t">'+esc(pf.text)+'</span>' : '');
      } else if(pf.text){
        ic.className = 'osx-prefix tg-dprefix';
        ic.style.display = 'inline-flex';
        ic.innerHTML = '<span class="osx-prefix-t">'+esc(pf.text)+'</span>';
      } else {
        ic.innerHTML = '';
        ic.style.display = 'none';
      }
    }
    if(tt){
      tt.textContent = prefixText;
      tt.style.display = prefixText ? 'inline' : 'none';
    }
  }
  var unsub=null, lastUid=null;
  function uid(){ try{ return (window.currentUser||currentUser||{}).uid || ''; }catch(e){ return ''; } }
  function start(){
    var u = uid();
    if(!u || typeof db==='undefined') return;
    if(unsub && lastUid===u) return;
    if(unsub){ try{unsub();}catch(e){} unsub=null; }
    lastUid=u;
    try{
      unsub = db.collection('users').doc(u).onSnapshot(function(snap){
        var data = snap && snap.exists ? (snap.data()||{}) : {};
        window.currentUserData = Object.assign({}, window.currentUserData||{}, data);
        renderDrawerPrefix(data);
      }, function(){
        try { renderDrawerPrefix((typeof currentUserData!=='undefined' && currentUserData) || window.currentUserData || {}); } catch(e){}
      });
    }catch(e){}
  }
  var oldOpen = window.openDrawer;
  // openDrawer тут локальная в исходном модуле, поэтому просто синхронизируем по интервалу и при кликах меню.
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', start); else start();
  document.addEventListener('click', function(e){ if(e.target && e.target.closest && e.target.closest('#tgBurger')) setTimeout(start, 50); }, true);
  setInterval(start, 1200);
})();
