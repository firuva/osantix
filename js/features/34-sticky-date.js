/* OSANTIX · Липкая дата при прокрутке
   Фича-модуль (блок патча). */
(function(){
  'use strict';
  // Floating "sticky" date pill shown while scrolling the conversation.
  var mc=null, pill=null, hideT=0, raf=0;
  function ensure(){ if(pill && document.body.contains(pill)) return pill; pill=document.createElement('div'); pill.className='osx-sticky-date'; document.body.appendChild(pill); return pill; }
  function place(crect){ pill.style.left=(crect.left+crect.width/2)+'px'; pill.style.top=(crect.top+10)+'px'; }
  function show(){ pill.classList.add('show'); clearTimeout(hideT); hideT=setTimeout(function(){ if(pill) pill.classList.remove('show'); }, 1400); }
  function update(){
    if(!mc) return;
    var seps=mc.querySelectorAll('.date-sep');
    if(!seps.length || mc.offsetParent===null){ if(pill) pill.classList.remove('show'); return; }
    ensure();
    var crect=mc.getBoundingClientRect();
    var label=seps[0].textContent;
    for(var i=0;i<seps.length;i++){ var r=seps[i].getBoundingClientRect(); if(r.top-crect.top<=16) label=seps[i].textContent; else break; }
    pill.textContent=label;
    place(crect); show();
  }
  function onScroll(){ if(raf) cancelAnimationFrame(raf); raf=requestAnimationFrame(function(){ raf=0; try{ update(); }catch(e){} }); }
  function init(){
    mc=document.getElementById('messagesContainer');
    if(!mc){ setTimeout(init,500); return; }
    mc.addEventListener('scroll', onScroll, {passive:true});
    window.addEventListener('resize', onScroll, {passive:true});
  }
  init();
}());
