/* OSANTIX · Расшифровка превью последнего сообщения
   Фича-модуль (блок патча). */
(function(){
  'use strict';
  // #5: decrypt the last message to show a real snippet in notifications (Telegram/Discord style)
  function mediaLabel(md){
    if(!md) return '';
    if(md.mediaType==='audio') return '🎤 Голосовое';
    if(md.mediaType==='image') return '🖼️ Изображение';
    if(md.mediaType==='file') return '📎 Файл';
    return '';
  }
  window.__previewFromMsg = async function(pid, md){
    try{
      if(!md) return '';
      var ml = mediaLabel(md);
      if(md.enc){
        if(md.encText){
          try{
            var key = (typeof getConversationKey==='function') ? await getConversationKey(pid, 0) : null;
            if(key && window.OsantixCrypto){ var t = await OsantixCrypto.decryptString(key, md.encText, md.encIv); if(t) return String(t); }
          }catch(e){}
          return ml || 'Сообщение';
        }
        return ml || 'Сообщение';
      }
      if(md.text) return String(md.text);
      return ml || 'Сообщение';
    }catch(e){ return ''; }
  };
  window.__previewText = async function(pid){
    try{
      var me = (window.currentUser&&currentUser.uid) || (window.auth&&auth.currentUser&&auth.currentUser.uid);
      if(!me||!pid||!window.db) return '';
      var chatId=[me,pid].sort().join('_');
      var snap = await db.collection('chats').doc(chatId).collection('messages').orderBy('timestamp','desc').limit(1).get();
      if(snap.empty) return '';
      var md = snap.docs[0].data()||{};
      if(md.from===me) return '';
      return await window.__previewFromMsg(pid, md);
    }catch(e){ return ''; }
  };
})();
