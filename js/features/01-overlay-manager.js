/* OSANTIX · Менеджер оверлеев: ресайзер сайдбара, закрытие модалок, Esc
   Фича-модуль (блок патча). */
(function(){
  if(window.__osxExt5Loaded) return; window.__osxExt5Loaded=true;
  var KEY='osx_sb_w';
  function clamp(v){ return Math.max(220, Math.min(640, v)); }
  function setW(v){ document.documentElement.style.setProperty('--osx-sb', clamp(v)+'px'); }
  function init(){
    var sb=document.getElementById('sidebar'); if(!sb){ return setTimeout(init,500); }
    if(document.getElementById('osxResizer')) return;
    var saved=parseInt(localStorage.getItem(KEY)||'',10); if(saved) setW(saved);
    var rz=document.createElement('div'); rz.id='osxResizer'; rz.title=String.fromCharCode(0x2194);
    sb.parentNode.insertBefore(rz, sb.nextSibling);
    var dragging=false;
    rz.addEventListener('mousedown', function(e){ dragging=true; rz.classList.add('osx-drag'); document.body.style.userSelect='none'; e.preventDefault(); });
    document.addEventListener('mousemove', function(e){ if(!dragging) return; setW(e.clientX); });
    document.addEventListener('mouseup', function(){ if(!dragging) return; dragging=false; rz.classList.remove('osx-drag'); document.body.style.userSelect=''; var w=getComputedStyle(document.documentElement).getPropertyValue('--osx-sb').trim(); localStorage.setItem(KEY, parseInt(w,10)||340); });
    rz.addEventListener('dblclick', function(){ setW(340); localStorage.setItem(KEY,340); });
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

(function(){
  if(window.__osxOverlayMgr) return; window.__osxOverlayMgr=true;
  function isOpen(el){ return !!el && (el.classList.contains('active')||el.classList.contains('on')); }
  function closeEl(el){ if(!el) return; el.classList.remove('active'); el.classList.remove('on'); }
  function all(){ var a=[]; document.querySelectorAll('.osx-modal').forEach(function(e){a.push(e);}); var h=document.getElementById('osxHubModal'); if(h)a.push(h); document.querySelectorAll('.modal').forEach(function(e){a.push(e);}); return a; }
  function enforce(o){ all().forEach(function(e){ if(e!==o && isOpen(e)) closeEl(e); }); }
  var seen=new WeakSet();
  function watch(e){ if(!e||seen.has(e))return; seen.add(e); try{ var mo=new MutationObserver(function(){ if(isOpen(e)) enforce(e); }); mo.observe(e,{attributes:true,attributeFilter:['class']}); }catch(_){} }
  function scan(){ all().forEach(watch); }
  scan(); setInterval(scan,800);
  document.addEventListener('keydown', function(ev){ if(ev.key==='Escape'){ all().forEach(function(e){ if(isOpen(e)) closeEl(e); }); } });
})();
