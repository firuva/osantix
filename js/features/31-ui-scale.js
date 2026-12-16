/* OSANTIX · Масштаб интерфейса в настройках
   Фича-модуль (блок патча). */
(function(){
  'use strict';
  // Global UI scale (zoom) — affects the entire app, persisted across sessions.
  var KEY='osx-ui-scale';
  function getScale(){ var v=parseFloat(localStorage.getItem(KEY)); return (v>=0.8 && v<=1.3)?v:1; }
  function applyScale(v){ try{ document.body.style.zoom = (v===1?'':String(v)); }catch(e){} }
  var holder=null;
  function mark(v){ if(!holder) return; var bs=holder.querySelectorAll('[data-osx-scale]'); for(var i=0;i<bs.length;i++){ bs[i].classList.toggle('osx-on', parseFloat(bs[i].getAttribute('data-osx-scale'))===v); } }
  function setScale(v){ try{ localStorage.setItem(KEY,String(v)); }catch(e){} applyScale(v); mark(v); if(window.showToast){ try{ showToast('\u041c\u0430\u0441\u0448\u0442\u0430\u0431: '+Math.round(v*100)+'%', true); }catch(_){ } } }
  window.osxSetUiScale=setScale;

  // apply as early as possible and again after DOM is ready
  if(document.body) applyScale(getScale());
  document.addEventListener('DOMContentLoaded', function(){ applyScale(getScale()); });

  function buildRow(){
    var sec=document.getElementById('osxMiscSection');
    if(!sec) return false;
    if(document.getElementById('osxScaleRow')) return true;
    var row=document.createElement('div');
    row.id='osxScaleRow'; row.className='osx-scale-row';
    var lab=document.createElement('div'); lab.className='osx-scale-label'; lab.textContent='\ud83d\udd0d \u041c\u0430\u0441\u0448\u0442\u0430\u0431 \u0438\u043d\u0442\u0435\u0440\u0444\u0435\u0439\u0441\u0430';
    row.appendChild(lab);
    var grp=document.createElement('div'); grp.className='osx-scale-grp';
    var opts=[['A\u2212',0.9],['A',1],['A+',1.1],['A++',1.2]];
    opts.forEach(function(o){
      var b=document.createElement('button');
      b.type='button'; b.className='osx-scale-btn'; b.setAttribute('data-osx-scale',String(o[1]));
      b.title=Math.round(o[1]*100)+'%';
      b.textContent=o[0];
      b.addEventListener('click', function(){ setScale(o[1]); });
      grp.appendChild(b);
    });
    row.appendChild(grp);
    holder=row; sec.appendChild(row);
    mark(getScale());
    return true;
  }

  (function watch(){
    var modal=document.getElementById('settingsModal');
    if(!modal){ setTimeout(watch,600); return; }
    try{ var mo=new MutationObserver(function(){ buildRow(); }); mo.observe(modal,{childList:true,subtree:true,attributes:true,attributeFilter:['class']}); }catch(_){ }
    buildRow();
  })();
}());
