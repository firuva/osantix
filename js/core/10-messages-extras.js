/* OSANTIX · Ответы, реакции, эмодзи-пикер, избранное, архив, mute, папки, экспорт, закреп
   Модуль выделен из основного скрипта без изменения логики. */
var currentMode = 'dm';
var currentGroupId = null;
window.currentMode = currentMode;
window.currentGroupId = currentGroupId;

window.__replyingTo = null;
window.setReplyTo = function (mid) {
    const el = document.querySelector('#messagesContainer .message[data-mid="' + mid + '"]');
    if (!el) return;
    const span = el.querySelector('span');
    const info = el.querySelector('.message-info');
    const name = info ? info.textContent : (el.classList.contains('own') ? 'Вы' : 'Собеседник');
    const preview = ((span ? span.textContent : '') || '📎 вложение').slice(0, 120);
    window.__replyingTo = { id: mid, name: name, preview: preview };
    const banner = document.getElementById('replyBanner');
    const txt = document.getElementById('replyBannerText');
    if (txt) txt.innerHTML = '<b style="color:var(--accent)">' + escapeHtml(name) + '</b>: ' + escapeHtml(preview.slice(0, 60));
    if (banner) banner.classList.add('show');
    const inp = document.getElementById('messageInput'); if (inp) inp.focus();
};
window.clearReply = function () {
    window.__replyingTo = null;
    const banner = document.getElementById('replyBanner');
    if (banner) banner.classList.remove('show');
};
(function () { const c = document.getElementById('replyBannerClose'); if (c) c.addEventListener('click', window.clearReply); })();
window.buildReplyQuote = async function (msg, key) {
    if (!msg || !msg.replyTo) return '';
    let preview = '';
    try {
        if (msg.encReply && key) preview = await OsantixCrypto.decryptString(key, msg.encReply, msg.encReplyIv);
        else if (msg.replyPreview) preview = msg.replyPreview;
    } catch (e) { preview = '🔒'; }
    const name = (msg.replyTo.name || '').toString();
    return '<div class="msg-reply-quote" data-jump="' + escapeAttr(String(msg.replyTo.id || '')) + '" title="Перейти к исходному" style="cursor:pointer"><span class="rq-name">' + escapeHtml(name) + '</span>' + escapeHtml((preview || '').slice(0, 80)) + '</div>';
};

const REACTION_EMOJIS = ['👍', '❤️', '😂', '🔥', '😮', '😢', '🙏'];
window.buildReactions = function (msg) {
    const r = (msg && msg.reactions) || {};
    const keys = Object.keys(r).filter(k => Array.isArray(r[k]) && r[k].length);
    if (!keys.length) return '';
    let html = '<div class="msg-reactions">';
    for (const emo of keys) {
        const arr = r[emo];
        const mine = currentUser && arr.indexOf(currentUser.uid) !== -1;
        html += '<span class="reaction-chip' + (mine ? ' mine' : '') + '" data-emoji="' + escapeAttr(emo) + '">' + emo + ' ' + arr.length + '</span>';
    }
    return html + '</div>';
};
function activeMessagesCollection() {
    if (window.currentMode === 'group' && window.currentGroupId) return db.collection('groups').doc(window.currentGroupId).collection('messages');
    if (!currentChatWith) return null;
    const chatId = [currentUser.uid, currentChatWith].sort().join('_');
    return db.collection('chats').doc(chatId).collection('messages');
}
window.toggleReaction = async function (mid, emoji) {
    if (!mid || !currentUser) return;

    // 1) Realtime Database — быстро, без квоты. Firestore-транзакция при нулевой
    //    квоте ретраится секундами и не срабатывает вовсе.
    if (window.__osxRtdbChat && window.currentMode !== 'group') {
        try {
            var cid = [currentUser.uid, currentChatWith].sort().join('_');
            var rtRef = window.osxRtdb.ref('reactions/' + cid + '/' + mid + '/' + emoji + '/' + currentUser.uid);
            var rtSnap = await rtRef.get();
            if (!rtSnap.exists()) await rtRef.set(true); else await rtRef.remove();
            var msgEl = document.querySelector('.message[data-mid="' + (window.CSS && CSS.escape ? CSS.escape(mid) : mid) + '"]');
            if (msgEl) renderReactionsFor(msgEl, mid);
            return;
        } catch (e) { console.warn('RTDB reaction failed, fallback to Firestore', e); }
    }

    // 2) Запасной путь — Firestore (группы и случай, если RTDB недоступна)
    const col = activeMessagesCollection();
    if (!col) return;
    const ref = col.doc(mid);
    try {
        await db.runTransaction(async tx => {
            const snap = await tx.get(ref);
            if (!snap.exists) return;
            const reactions = (snap.data().reactions) || {};
            const arr = Array.isArray(reactions[emoji]) ? reactions[emoji].slice() : [];
            const i = arr.indexOf(currentUser.uid);
            if (i === -1) arr.push(currentUser.uid); else arr.splice(i, 1);
            reactions[emoji] = arr;
            tx.update(ref, { reactions: reactions });
        });
    } catch (e) { console.warn('reaction error', e); }
};

/** Перерисовать реакции одного сообщения из RTDB. */
async function renderReactionsFor(msgEl, mid) {
    if (!msgEl || !mid || !window.osxRtdb || !currentUser || !currentChatWith) return;
    try {
        var cid = [currentUser.uid, currentChatWith].sort().join('_');
        var snap = await window.osxRtdb.ref('reactions/' + cid + '/' + mid).get();
        var val = snap.val() || {};
        var data = {};
        Object.keys(val).forEach(function (emo) {
            data[emo] = Object.keys(val[emo] || {});
        });
        var host = msgEl.querySelector('.msg-reactions');
        var html = window.buildReactions({ reactions: data });
        if (host) { if (html) host.outerHTML = html; else host.remove(); }
        else if (html) msgEl.insertAdjacentHTML('beforeend', html);
    } catch (e) { /* no-op */ }
}
window.__osxRenderReactionsFor = renderReactionsFor;
function closeEmojiPicker() { const p = document.getElementById('__emojiPop'); if (p) p.remove(); }
function showEmojiPicker(x, y, mid) {
    closeEmojiPicker();
    const pop = document.createElement('div');
    pop.className = 'emoji-pop'; pop.id = '__emojiPop';
    REACTION_EMOJIS.forEach(emo => {
        const s = document.createElement('span');
        s.textContent = emo;
        s.addEventListener('click', () => { window.toggleReaction(mid, emo); closeEmojiPicker(); });
        pop.appendChild(s);
    });
    document.body.appendChild(pop);
    const w = pop.offsetWidth, h = pop.offsetHeight;
    pop.style.left = Math.max(8, Math.min(x - w / 2, window.innerWidth - w - 8)) + 'px';
    pop.style.top = Math.max(8, y - h - 8) + 'px';
    setTimeout(() => document.addEventListener('click', closeEmojiPicker, { once: true }), 0);
}
(function () {
    const mc = document.getElementById('messagesContainer');
    if (!mc || mc.dataset.actionsBound) return;
    mc.dataset.actionsBound = '1';
    mc.addEventListener('click', (e) => {
        const t = e.target;
        const msgEl = t.closest && t.closest('.message[data-mid]');
        const chip = t.closest && t.closest('.reaction-chip');
        if (chip && msgEl) { e.stopPropagation(); window.toggleReaction(msgEl.dataset.mid, chip.dataset.emoji); return; }
        const rq = t.closest && t.closest('.msg-reply-quote');
        if (rq && rq.dataset.jump) {
            e.stopPropagation();
            const sel = (window.CSS && CSS.escape) ? CSS.escape(rq.dataset.jump) : rq.dataset.jump.replace(/"/g, '\\"');
            const tgt = mc.querySelector('.message[data-mid="' + sel + '"]');
            if (tgt) { tgt.scrollIntoView({ behavior: 'smooth', block: 'center' }); tgt.classList.add('msg-flash'); setTimeout(function () { tgt.classList.remove('msg-flash'); }, 1600); }
            else if (window.showToast) showToast('Исходное сообщение не загружено — прокрутите вверх');
            return;
        }
        if (t.closest && t.closest('.msg-copy-btn') && msgEl) {
            e.stopPropagation();
            const txt = msgEl.dataset.text || '';
            if (!txt) { if (window.showToast) showToast('Нечего копировать'); return; }
            const done = function () { if (window.showToast) showToast('📋 Скопировано'); };
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(txt).then(done).catch(function () {});
            } else {
                try { const ta = document.createElement('textarea'); ta.value = txt; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); done(); } catch (_) {}
            }
            return;
        }
        if (t.closest && t.closest('.msg-reply-btn') && msgEl) { e.stopPropagation(); window.setReplyTo(msgEl.dataset.mid); return; }
        const rb = t.closest && t.closest('.msg-react-btn');
        if (rb && msgEl) { e.stopPropagation(); const r = rb.getBoundingClientRect(); showEmojiPicker(r.left + r.width / 2, r.top, msgEl.dataset.mid); return; }
        const pb = t.closest && t.closest('.msg-pin-btn');
        if (pb && msgEl) { e.stopPropagation(); window.pinMessage(msgEl.dataset.mid); return; }
        const fb = t.closest && t.closest('.msg-fwd-btn');
        if (fb && msgEl) { e.stopPropagation(); window.openForwardPicker(msgEl.dataset.mid); return; }
        const svb = t.closest && t.closest('.msg-save-btn');
        if (svb && msgEl) { e.stopPropagation(); window.saveToSavedChat(msgEl); return; }
    });
})();

window.openSavedChat = function(){
    if (!currentUser) return;
    var av = (currentUserData && currentUserData.photoURL) || 'https://placehold.co/40x40/5865f2/white?text=S';
    window.openChat(currentUser.uid, '⭐ Избранное', av);
};
window.saveToSavedChat = async function(msgEl){
    if (!msgEl) return;
    var text = msgEl.dataset.text || '';
    if (!text) { showToast('Можно сохранить только текстовые сообщения'); return; }
    try {
        var myUid = currentUser.uid;
        var chatId = [myUid, myUid].sort().join('_');
        var md = { from: myUid, to: myUid, senderName: (currentUserData && currentUserData.displayName) || 'User', read: true, forwarded: true, timestamp: firebase.firestore.FieldValue.serverTimestamp() };
        var convKey = await getConversationKey(myUid);
        if (convKey) { var e = await OsantixCrypto.encryptString(convKey, text); md.encText = e.ciphertext; md.encIv = e.iv; md.enc = true; }
        else { md.text = text; }
        await db.collection('chats').doc(chatId).collection('messages').add(md);
        await db.collection('chats').doc(chatId).set({ lastMessage: convKey ? await window.__osxEncodePreview(convKey, text) : text, updatedAt: firebase.firestore.FieldValue.serverTimestamp(), participants: [myUid, myUid] }, { merge: true });
        showToast('⭐ Сохранено в Избранное', true);
    } catch (e) { showToast('Не удалось сохранить'); }
};
window.__archBtnHtml = function(id, archived){
    return '<button class="chat-pin-btn chat-arch-btn" data-arch="' + id + '" title="' + (archived ? 'Вернуть из архива' : 'В архив') + '" style="background:none;border:none;cursor:pointer;font-size:12px;margin-left:4px;opacity:' + (archived ? '1' : '0') + ';">🗄️</button>';
};
window.__renderArchiveToggle = function(count, showing){
    var bar = document.getElementById('archiveToggle');
    if (!bar) return;
    if (!count && !showing) { bar.style.display = 'none'; return; }
    bar.style.display = 'flex';
    bar.innerHTML = '<span>' + (showing ? '← Назад к чатам' : '🗄️ Архив') + '</span><span style="opacity:0.6;font-size:12px;">' + count + '</span>';
};
window.__toggleArchive = function(){
    window.__showArchived = !window.__showArchived;
    loadChats();
};

window.__markChatSeen = function(pid){
    if (!currentUser || !pid) return;
    try { const k = 'osantix_seen_' + currentUser.uid; const m = JSON.parse(localStorage.getItem(k) || '{}'); m[pid] = Date.now(); localStorage.setItem(k, JSON.stringify(m)); } catch(e){}
};
window.__unreadBadge = function(chat){
    try {
        if (!currentUser || !chat) return '';
        if (chat.pid === currentChatWith) return '';
        if (window.__isMuted && window.__isMuted(chat.pid)) return '';
        const m = JSON.parse(localStorage.getItem('osantix_seen_' + currentUser.uid) || '{}');
        const seen = m[chat.pid] || 0;
        const upd = chat.updatedAt ? chat.updatedAt.getTime() : 0;
        if (upd > seen) return '<span class="chat-unread-badge" title="Новые сообщения">●</span>';
    } catch(e){}
    return '';
};

window.__isMuted = function(pid){ try { return (JSON.parse(localStorage.getItem('osantix_muted_' + currentUser.uid) || '[]')).indexOf(pid) >= 0; } catch(e){ return false; } };
window.__muteIndicator = function(pid){ return window.__isMuted(pid) ? '<span title="\u0411\u0435\u0437 \u0437\u0432\u0443\u043a\u0430" style="font-size:11px;margin-left:4px;opacity:0.6;">\ud83d\udd15</span>' : ''; };
window.__muteBtnHtml = function(pid, muted){ return '<button class="chat-mute-btn" data-mute="' + pid + '" title="' + (muted ? '\u0412\u043a\u043b\u044e\u0447\u0438\u0442\u044c \u0437\u0432\u0443\u043a' : '\u0411\u0435\u0437 \u0437\u0432\u0443\u043a\u0430') + '" style="background:none;border:none;cursor:pointer;font-size:12px;margin-left:4px;opacity:0;">' + (muted ? '\ud83d\udd14' : '\ud83d\udd15') + '</button>'; };
window.__getFolders = function(){ try { return JSON.parse(localStorage.getItem('osantix_folders_' + currentUser.uid) || '[]'); } catch(e){ return []; } };
window.__setFolders = function(arr){ try { localStorage.setItem('osantix_folders_' + currentUser.uid, JSON.stringify(arr)); } catch(e){} };
window.__folderMembers = function(fid){ const fs = window.__getFolders(); const f = fs.find(function(x){ return x.id === fid; }); return f ? (f.pids || []) : []; };
window.__renderFolderTabs = function(){
    const el = document.getElementById('folderTabs');
    if (!el) return;
    const fs = window.__getFolders();
    if (!fs.length) { el.style.display = 'none'; window.__activeFolder = null; return; }
    el.style.display = 'flex';
    let html = '<div class="folder-tab' + (!window.__activeFolder ? ' active' : '') + '" data-fid="">Все</div>';
    html += fs.map(function(f){ return '<div class="folder-tab' + (window.__activeFolder === f.id ? ' active' : '') + '" data-fid="' + f.id + '">' + escapeHtml(f.name) + ' ' + ((f.pids||[]).length) + '</div>'; }).join('');
    el.innerHTML = html;
    if (!el.dataset.bound) {
        el.dataset.bound = '1';
        el.addEventListener('click', function(e){ const t = e.target.closest('.folder-tab'); if (!t) return; window.__activeFolder = t.dataset.fid || null; renderChatList(); });
    }
};
window.__newFolder = function(){
    const name = (prompt('Название папки:') || '').trim();
    if (!name) return;
    const fs = window.__getFolders();
    fs.push({ id: 'f' + Date.now(), name: name, pids: [] });
    window.__setFolders(fs);
    if (window.__activePickerPid) window.__renderFolderPicker(window.__activePickerPid);
    window.__renderFolderTabs();
    renderChatList();
};
window.__openFolderPicker = function(pid){
    window.__activePickerPid = pid;
    const m = document.getElementById('foldersModal');
    if (m) m.style.display = 'flex';
    window.__renderFolderPicker(pid);
};
window.__closeFolders = function(){ const m = document.getElementById('foldersModal'); if (m) m.style.display = 'none'; window.__activePickerPid = null; };
window.__renderFolderPicker = function(pid){
    const body = document.getElementById('foldersModalBody');
    if (!body) return;
    const fs = window.__getFolders();
    let html = '';
    if (!fs.length) html += '<div style="color:var(--text-muted,#888);font-size:13px;margin-bottom:8px;">Папок пока нет. Создайте первую.</div>';
    html += fs.map(function(f){
        const inIt = (f.pids || []).indexOf(pid) >= 0;
        return '<div style="display:flex;align-items:center;justify-content:space-between;padding:8px;border-radius:8px;background:var(--bg-tertiary,#2a2a2a);margin-bottom:6px;">' +
            '<label style="display:flex;align-items:center;gap:8px;cursor:pointer;flex:1;">' +
            '<input type="checkbox" ' + (inIt ? 'checked' : '') + ' onclick="window.__toggleFolderMember(\'' + f.id + '\',\'' + pid + '\')">' +
            '<span>' + escapeHtml(f.name) + '</span></label>' +
            '<button onclick="window.__deleteFolder(\'' + f.id + '\')" title="Удалить папку" style="background:none;border:none;color:var(--red,#e55);cursor:pointer;font-size:13px;">🗑</button>' +
            '</div>';
    }).join('');
    html += '<button onclick="window.__newFolder()" style="width:100%;margin-top:8px;padding:8px;border-radius:8px;border:1px dashed var(--border-color,#444);background:none;color:var(--text-secondary,#aaa);cursor:pointer;font-size:13px;">＋ Новая папка</button>';
    body.innerHTML = html;
};
window.__toggleFolderMember = function(fid, pid){
    const fs = window.__getFolders();
    const f = fs.find(function(x){ return x.id === fid; });
    if (!f) return;
    f.pids = f.pids || [];
    const i = f.pids.indexOf(pid);
    if (i >= 0) f.pids.splice(i, 1); else f.pids.push(pid);
    window.__setFolders(fs);
    window.__renderFolderPicker(pid);
    window.__renderFolderTabs();
    renderChatList();
};
window.__deleteFolder = function(fid){
    if (!confirm('Удалить папку?')) return;
    let fs = window.__getFolders();
    fs = fs.filter(function(x){ return x.id !== fid; });
    window.__setFolders(fs);
    if (window.__activeFolder === fid) window.__activeFolder = null;
    if (window.__activePickerPid) window.__renderFolderPicker(window.__activePickerPid);
    window.__renderFolderTabs();
    renderChatList();
};
window.__foldBtnHtml = function(pid){
    return '<button class="chat-fold-btn" data-fold="' + pid + '" title="Папки" style="background:none;border:none;cursor:pointer;font-size:12px;margin-left:4px;opacity:0;">🗂️</button>';
};
window.exportChat = function(){
    const cont = document.getElementById('messagesContainer');
    if (!cont) return;
    const peer = (document.getElementById('chatHeaderName') ? document.getElementById('chatHeaderName').innerText : 'Чат').trim() || 'Чат';
    const msgs = cont.querySelectorAll('.message');
    if (!msgs.length) { if (window.showToast) showToast('Нет сообщений для экспорта'); return; }
    const lines = [];
    lines.push('OSANTIX — экспорт переписки');
    lines.push('Чат: ' + peer);
    lines.push('Дата экспорта: ' + new Date().toLocaleString());
    lines.push('Сообщений: ' + msgs.length);
    lines.push('========================================');
    lines.push('');
    msgs.forEach(function(m){
        const own = m.classList.contains('own');
        const metaEl = m.querySelector('.message-meta');
        let time = '';
        if (metaEl && metaEl.childNodes[0]) time = (metaEl.childNodes[0].textContent || '').trim();
        let text = m.dataset.text || '';
        const infoEl = m.querySelector('.message-info');
        let sender = own ? 'Вы' : peer;
        if (!own && infoEl && infoEl.textContent.trim()) sender = infoEl.textContent.trim();
        if (!text) {
            if (m.querySelector('img.message-media')) text = '[изображение]';
            else if (m.querySelector('audio.message-media')) text = '[голосовое/аудио]';
            else if (m.querySelector('a[download]')) text = '[файл]';
        }
        lines.push('[' + time + '] ' + sender + ': ' + text);
    });
    try {
        const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'osantix_chat_' + peer.replace(/[^a-zA-Z\u0430-\u044f\u0410-\u042f0-9_-]+/g, '_') + '.txt';
        document.body.appendChild(a); a.click();
        setTimeout(function(){ URL.revokeObjectURL(url); a.remove(); }, 1000);
        if (window.showToast) showToast('Переписка экспортирована', true);
    } catch (e) { if (window.showToast) showToast('Ошибка экспорта'); }
};
window.__pinBtnHtml = function(id, pinned){
    return '<button class="chat-pin-btn" data-pin="' + id + '" title="' + (pinned ? 'Открепить' : 'Закрепить') + '" style="background:none;border:none;cursor:pointer;font-size:12px;margin-left:4px;opacity:' + (pinned ? '1' : '0') + ';">📌</button>';
};

function __savedKey(){ var u = (auth.currentUser && auth.currentUser.uid) || 'anon'; return 'osantix_saved_' + u; }
function __getSaved(){ try { return JSON.parse(localStorage.getItem(__savedKey()) || '[]'); } catch (e) { return []; } }
function __setSaved(a){ try { localStorage.setItem(__savedKey(), JSON.stringify(a)); } catch (e) {} }
window.isSaved = function(mid){ return __getSaved().some(function(s){ return s.mid === mid; }); };
window.toggleSaveMessage = function(msgEl){
    if (!msgEl) return;
    var mid = msgEl.dataset.mid;
    var text = msgEl.dataset.text || '';
    var arr = __getSaved();
    var idx = arr.findIndex(function(s){ return s.mid === mid; });
    if (idx >= 0) { arr.splice(idx, 1); __setSaved(arr); showToast('Удалено из избранного'); }
    else {
        if (!text) { showToast('Можно сохранять только текстовые сообщения'); return; }
        var type = (window.currentMode === 'group') ? 'group' : 'dm';
        var cid = (type === 'group') ? window.currentGroupId : currentChatWith;
        var nameEl = document.getElementById('chatHeaderName');
        var name = nameEl ? (nameEl.textContent || '').trim() : '';
        arr.unshift({ mid: mid, text: text, type: type, cid: cid, name: name, savedAt: Date.now() });
        if (arr.length > 200) arr = arr.slice(0, 200);
        __setSaved(arr);
        showToast('⭐ Добавлено в избранное', true);
    }
    var b = msgEl.querySelector('.msg-save-btn'); if (b) b.classList.toggle('saved', window.isSaved(mid));
};
function __jumpToSaved(s){
    var m = document.getElementById('savedModal'); if (m) m.classList.remove('active');
    try { if (s.type === 'group') { window.openGroupChat(s.cid); } else { window.openChat(s.cid); } }
    catch (e) { showToast('Не удалось открыть чат'); return; }
    setTimeout(function(){
        var sel = (window.CSS && CSS.escape) ? CSS.escape(String(s.mid)) : String(s.mid);
        var tgt = document.querySelector('#messagesContainer .message[data-mid="' + sel + '"]');
        if (tgt) { tgt.scrollIntoView({ behavior: 'smooth', block: 'center' }); tgt.classList.add('msg-flash'); setTimeout(function(){ tgt.classList.remove('msg-flash'); }, 1600); }
        else showToast('Сообщение пока не загружено — прокрутите чат вверх');
    }, 750);
}
window.renderSaved = function(){
    var list = document.getElementById('savedList'); if (!list) return;
    var arr = __getSaved();
    if (!arr.length) { list.innerHTML = '<div style="opacity:0.6;text-align:center;padding:26px 8px;">Пока нет сохранённых сообщений.<br>Нажмите ⭐ на любом сообщении, чтобы добавить.</div>'; return; }
    list.innerHTML = '';
    arr.forEach(function(s){
        var item = document.createElement('div');
        item.className = 'forward-item';
        item.style.cssText = 'display:flex;align-items:center;gap:8px;';
        var when = new Date(s.savedAt || Date.now());
        var p = function(n){ return ('0' + n).slice(-2); };
        var stamp = p(when.getDate()) + '.' + p(when.getMonth() + 1) + ' ' + p(when.getHours()) + ':' + p(when.getMinutes());
        var preview = s.text.length > 160 ? s.text.slice(0, 160) + '…' : s.text;
        var info = document.createElement('div');
        info.style.cssText = 'flex:1;min-width:0;';
        info.innerHTML = '<div style="font-size:12px;opacity:0.7;margin-bottom:2px;">' + (s.type === 'group' ? '👥 ' : '💬 ') + escapeHtml(s.name || 'чат') + ' · ' + stamp + '</div><div style="white-space:pre-wrap;word-break:break-word;">' + escapeHtml(preview) + '</div>';
        var go = document.createElement('button'); go.className = 'small-btn'; go.style.cssText = 'background:var(--accent);color:#fff;flex-shrink:0;'; go.textContent = 'Перейти';
        go.addEventListener('click', function(){ __jumpToSaved(s); });
        var del = document.createElement('button'); del.className = 'small-btn'; del.style.cssText = 'flex-shrink:0;'; del.innerHTML = '✕';
        del.addEventListener('click', function(){ var a = __getSaved().filter(function(x){ return x.mid !== s.mid; }); __setSaved(a); window.renderSaved(); });
        item.appendChild(info); item.appendChild(go); item.appendChild(del);
        list.appendChild(item);
    });
};
