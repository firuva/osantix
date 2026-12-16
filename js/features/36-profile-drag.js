/* OSANTIX · Перетаскиваемая карточка профиля
   Фича-модуль (блок патча). */
// Draggable other-user profile card (#20)
(function(){
  'use strict';
  var drag=false,card=null,sx=0,sy=0,ox=0,oy=0;
  function parseT(t){var m=/translate\(([-0-9.]+)px,\s*([-0-9.]+)px\)/.exec(t||'');return m?[parseFloat(m[1]),parseFloat(m[2])]:[0,0];}
  function down(e){
    var modal=document.getElementById('viewProfileModal');
    if(!modal||!modal.classList.contains('active'))return;
    var handle=e.target.closest&&e.target.closest('.osx-vp-drag-handle');
    if(!handle)return;
    if(e.target.closest('button,a,code'))return;
    card=modal.querySelector('.osx-vp');if(!card)return;
    drag=true;modal.classList.add('dragging');
    var p=e.touches?e.touches[0]:e;sx=p.clientX;sy=p.clientY;
    var o=parseT(card.style.transform);ox=o[0];oy=o[1];
    e.preventDefault();
  }
  function move(e){if(!drag||!card)return;var p=e.touches?e.touches[0]:e;card.style.transform='translate('+(ox+p.clientX-sx)+'px,'+(oy+p.clientY-sy)+'px)';}
  function up(){if(!drag)return;drag=false;var m=document.getElementById('viewProfileModal');if(m)m.classList.remove('dragging');}
  document.addEventListener('mousedown',down,true);
  document.addEventListener('mousemove',move,true);
  document.addEventListener('mouseup',up,true);
  document.addEventListener('touchstart',down,{capture:true,passive:false});
  document.addEventListener('touchmove',move,{capture:true,passive:false});
  document.addEventListener('touchend',up,true);
})();
// Presence: mark offline when tab hidden (#log 10:25)
(function(){
  'use strict';
  function setOff(){try{if(window.currentUser&&window.db){db.collection('users').doc(currentUser.uid).update({online:false,lastSeen:new Date()}).catch(function(){});}}catch(e){}}
  document.addEventListener('visibilitychange',function(){if(document.hidden)setOff();});
  window.addEventListener('pagehide',setOff);
})();
