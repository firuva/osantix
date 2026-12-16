/* OSANTIX · Просмотрщик изображений (lightbox)
   Фича-модуль (блок патча). */
/* OSANTIX: встроенный просмотрщик изображений (lightbox) */
(function(){
  var ov=null;
  function closeLb(){ if(ov){ ov.remove(); ov=null; document.removeEventListener('keydown', onKey); } }
  function onKey(e){ if(e.key==='Escape') closeLb(); }
  function openLb(src){ closeLb();
    ov=document.createElement('div'); ov.className='osx-lightbox';
    var img=document.createElement('img'); img.src=src; img.className='osx-lightbox-img';
    var x=document.createElement('button'); x.type='button'; x.className='osx-lightbox-x'; x.innerHTML='&times;'; x.title='Закрыть';
    var dl=document.createElement('a'); dl.className='osx-lightbox-dl'; dl.href=src; dl.target='_blank'; dl.rel='noopener noreferrer'; dl.innerHTML='<i class="fas fa-external-link-alt"></i>'; dl.title='Открыть оригинал';
    ov.appendChild(img); ov.appendChild(dl); ov.appendChild(x);
    ov.addEventListener('click', function(e){ if(e.target===ov) closeLb(); });
    x.addEventListener('click', function(e){ e.stopPropagation(); closeLb(); });
    document.body.appendChild(ov);
    document.addEventListener('keydown', onKey);
  }
  document.addEventListener('click', function(e){ var img=e.target.closest && e.target.closest('img.message-media[data-full]'); if(img){ e.preventDefault(); e.stopPropagation(); openLb(img.dataset.full); } }, true);
})();
