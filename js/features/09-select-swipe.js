/* OSANTIX · Свайп-ответ и режим мультивыбора сообщений
   Фича-модуль (блок патча). */
/* OSANTIX swipe-to-reply + multi-select (beta-0.2) */
(function(){
  var mc=document.getElementById('messagesContainer'); if(!mc) return;
  // ---- swipe to reply (touch) ----
  var sx=0, sy=0, el=null, active=false;
  mc.addEventListener('touchstart', function(e){ if(mc.classList.contains('osx-select-mode')){ el=null; return; } var m=e.target.closest && e.target.closest('.message'); if(!m){ el=null; return; } el=m; var t=e.touches[0]; sx=t.clientX; sy=t.clientY; active=true; m.style.transition=''; }, {passive:true});
  mc.addEventListener('touchmove', function(e){ if(!active||!el) return; var t=e.touches[0]; var dx=t.clientX-sx, dy=t.clientY-sy; if(Math.abs(dy)>Math.abs(dx)){ active=false; el.style.transform=''; el.classList.remove('osx-swiping'); return; } if(dx>0){ var d=Math.min(dx,80); el.style.transform='translateX('+d+'px)'; el.classList.toggle('osx-swiping', d>10); } }, {passive:true});
  function endSwipe(){ if(el){ var tf=el.style.transform; var dist=parseInt((tf.match(/[0-9]+/)||[0])[0],10); el.style.transition='transform .18s ease'; el.style.transform=''; el.classList.remove('osx-swiping'); if(dist>=55){ try{ if(window.setReplyTo) window.setReplyTo(el.dataset.mid); }catch(_){ } } } el=null; active=false; }
  mc.addEventListener('touchend', endSwipe, {passive:true});
  mc.addEventListener('touchcancel', endSwipe, {passive:true});
  // ---- multi-select ----
  var sel=new Set(); var on=false; var bar=null;
  function ensureBar(){ if(bar) return bar; bar=document.createElement('div'); bar.id='osxSelBar'; bar.className='osx-sel-bar'; bar.innerHTML='<span class="osx-sel-count">0</span><button data-act="copy"><i class="fas fa-copy"></i> Копировать</button><button data-act="fwd"><i class="fas fa-share"></i> Переслать</button><button data-act="del" class="danger"><i class="fas fa-trash"></i> Удалить</button><button data-act="cancel" title="Отмена"><i class="fas fa-times"></i></button>'; document.body.appendChild(bar); bar.addEventListener('click', function(e){ var b=e.target.closest('button'); if(b) act(b.dataset.act); }); return bar; }
  function selNodes(){ return Array.prototype.slice.call(mc.querySelectorAll('.message')).filter(function(m){ return sel.has(m.dataset.mid); }); }
  function refresh(){ if(bar){ bar.querySelector('.osx-sel-count').textContent=sel.size; } }
  function toggle(mid){ var m=mc.querySelector('.message[data-mid="'+mid+'"]'); if(!m) return; if(sel.has(mid)){ sel.delete(mid); m.classList.remove('osx-msg-checked'); } else { sel.add(mid); m.classList.add('osx-msg-checked'); } refresh(); }
  function exitSel(){ on=false; sel.clear(); mc.classList.remove('osx-select-mode'); Array.prototype.forEach.call(mc.querySelectorAll('.osx-msg-checked'), function(m){ m.classList.remove('osx-msg-checked'); }); if(bar) bar.classList.remove('show'); }
  window.osxEnterSelect=function(mid){ on=true; mc.classList.add('osx-select-mode'); ensureBar(); bar.classList.add('show'); if(mid) toggle(mid); refresh(); };
  mc.addEventListener('click', function(e){ if(!on) return; if(e.target.closest('a')) return; var m=e.target.closest('.message'); if(!m) return; e.preventDefault(); e.stopPropagation(); toggle(m.dataset.mid); }, true);
  function act(a){
    if(a==='cancel'){ exitSel(); return; }
    if(a==='copy'){ var txt=selNodes().map(function(m){ var sp=m.querySelector('span'); return sp?sp.textContent:''; }).filter(Boolean).join('\n'); try{ if(navigator.clipboard&&navigator.clipboard.writeText) navigator.clipboard.writeText(txt); }catch(_){ } if(window.showToast) showToast('Скопировано: '+sel.size, true); exitSel(); return; }
    if(a==='fwd'){ var ids=Array.from(sel); if(ids.length===1 && window.openForwardPicker){ var id0=ids[0]; exitSel(); window.openForwardPicker(id0); } else { if(window.showToast) showToast('Пересылка доступна по одному сообщению', false); } return; }
    if(a==='del'){ var ownN=selNodes().filter(function(m){ return m.classList.contains('own'); }); if(!ownN.length){ if(window.showToast) showToast('Удалять можно только свои', false); return; } if(!confirm('Удалить выбранные ('+ownN.length+')?')) return; var oc=window.confirm; window.confirm=function(){ return true; }; try{ ownN.forEach(function(m){ try{ if(window.deleteMessage) window.deleteMessage(m.dataset.mid); }catch(_){ } }); } finally { window.confirm=oc; } if(window.showToast) showToast('Удалено: '+ownN.length, true); exitSel(); return; }
  }
  document.addEventListener('keydown', function(e){ if(e.key==='Escape' && on) exitSel(); });
})();
