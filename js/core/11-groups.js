/* OSANTIX · Групповые чаты: GroupCrypto, создание, сообщения, пересылка, участники
   Модуль выделен из основного скрипта без изменения логики. */
const GroupCrypto = (() => {
    const subtle = (window.crypto && window.crypto.subtle) ? window.crypto.subtle : null;
    async function newRawKey() {
        const key = await subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
        const raw = await subtle.exportKey('raw', key);
        let bin = ''; const b = new Uint8Array(raw);
        for (let i = 0; i < b.length; i++) bin += String.fromCharCode(b[i]);
        return { key: key, rawB64: btoa(bin) };
    }
    async function importRaw(rawB64) {
        const binc = atob(rawB64); const bytes = new Uint8Array(binc.length);
        for (let i = 0; i < binc.length; i++) bytes[i] = binc.charCodeAt(i);
        return await subtle.importKey('raw', bytes.buffer, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
    }
    return { supported: !!subtle, newRawKey: newRawKey, importRaw: importRaw };
})();
const groupKeyCache = {};
async function fetchPublicJwk(uid) {
    if (peerKeyCache[uid]) return peerKeyCache[uid];
    const d = await db.collection('users').doc(uid).get();
    const data = d.data() || {};
    if (!data.publicKeyJwk) return null;
    const jwk = JSON.parse(data.publicKeyJwk);
    peerKeyCache[uid] = jwk;
    return jwk;
}
async function createGroup(name, memberUids) {
    if (!currentUser) return;
    const members = Array.from(new Set([currentUser.uid].concat(memberUids)));
    const wrappedKeys = {};
    let rawB64 = null, groupKey = null;
    if (GroupCrypto.supported && myKeyPair) {
        const gk = await GroupCrypto.newRawKey();
        rawB64 = gk.rawB64; groupKey = gk.key;
        for (const m of members) {
            try {
                const pub = (m === currentUser.uid) ? myPublicJwk : await fetchPublicJwk(m);
                if (!pub) continue;
                const peerPub = await OsantixCrypto.importPublicJwk(pub);
                const shared = await OsantixCrypto.deriveSharedKey(myKeyPair.privateKey, peerPub);
                wrappedKeys[m] = await OsantixCrypto.encryptString(shared, rawB64);
            } catch (e) { console.warn('wrap key failed for', m, e); }
        }
    }
    const ref = await db.collection('groups').add({
        name: name || 'Группа',
        owner: currentUser.uid,
        ownerPublicKey: myPublicJwk ? JSON.stringify(myPublicJwk) : null,
        members: members,
        wrappedKeys: wrappedKeys,
        enc: !!rawB64,
        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
        updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
        lastMessage: 'Группа создана'
    });
    if (groupKey) groupKeyCache[ref.id] = groupKey;
    showToast('✅ Группа создана', true);
    return ref.id;
}
async function getGroupKey(gid, gdata) {
    if (groupKeyCache[gid]) return groupKeyCache[gid];
    if (!myKeyPair && typeof e2eeReady !== 'undefined') {
        // Гонка при старте: ждём готовности ключей, чтобы не отправить открытый текст.
        await Promise.race([e2eeReady, new Promise(r => setTimeout(r, 8000))]);
    }
    if (!gdata || !gdata.enc || !GroupCrypto.supported || !myKeyPair) return null;
    try {
        const wrapped = (gdata.wrappedKeys || {})[currentUser.uid];
        if (!wrapped) return null;
        const ownerPub = gdata.ownerPublicKey ? JSON.parse(gdata.ownerPublicKey) : await fetchPublicJwk(gdata.owner);
        const ownerKey = await OsantixCrypto.importPublicJwk(ownerPub);
        const shared = await OsantixCrypto.deriveSharedKey(myKeyPair.privateKey, ownerKey);
        const rawB64 = await OsantixCrypto.decryptString(shared, wrapped.ciphertext, wrapped.iv);
        const key = await GroupCrypto.importRaw(rawB64);
        groupKeyCache[gid] = key;
        return key;
    } catch (e) { console.warn('getGroupKey error', e); return null; }
}
let groupMsgUnsub = null;
let groupDocUnsub = null;
window.__groupCleanup = function () {
    if (groupMsgUnsub) { groupMsgUnsub(); groupMsgUnsub = null; }
    if (groupDocUnsub) { groupDocUnsub(); groupDocUnsub = null; }
};
window.openGroupChat = async function (gid) {
    if (messagesUnsubscribe) messagesUnsubscribe();
    window.__groupCleanup();
    window.currentMode = 'group';
    window.currentGroupId = gid;
    currentChatWith = null;
    if (window.clearReply) window.clearReply();
    const cab = document.getElementById('callAudioBtn'); if (cab) cab.style.display = 'none';
    const cvb = document.getElementById('callVideoBtn'); if (cvb) cvb.style.display = 'none';
    if (emptyChatPlaceholder) emptyChatPlaceholder.style.display = 'none';
    chatArea.classList.add('active');
    const gdoc = await db.collection('groups').doc(gid).get();
    const gdata = gdoc.data() || {};
    document.getElementById('chatHeaderName').innerText = '👥 ' + (gdata.name || 'Группа');
    document.getElementById('chatHeaderAvatar').src = 'https://placehold.co/40x40/5865f2/white?text=G';
    document.getElementById('chatHeaderInfo').onclick = () => showGroupInfo(gid);
    document.getElementById('chatHeaderAvatarWrapper').onclick = () => showGroupInfo(gid);
    document.getElementById('headerStatusText').innerText = (gdata.members ? gdata.members.length : 0) + ' участник(ов)';
    const groupKey = await getGroupKey(gid, gdata);
    updateEncIndicator(!!groupKey);
    if (window.__restoreDraft) window.__restoreDraft();
    if (window.__renderPinBar) window.__renderPinBar(null);
    if (groupDocUnsub) { groupDocUnsub(); groupDocUnsub = null; }
    groupDocUnsub = db.collection('groups').doc(gid).onSnapshot(gd => {
        if (window.currentMode !== 'group' || window.currentGroupId !== gid) return;
        const gdt = gd.data() || {};
        if (window.__renderPinBar) window.__renderPinBar(gdt.pinned || null);
    });
    let limit = 50;
    const sub = () => {
        if (groupMsgUnsub) groupMsgUnsub();
        const ref = db.collection('groups').doc(gid).collection('messages').orderBy('timestamp', 'desc').limit(limit);
        groupMsgUnsub = ref.onSnapshot(async snap => {
            const frag = document.createDocumentFragment();
            if (snap.docs.length >= limit) {
                const more = document.createElement('button');
                more.className = 'small-btn';
                more.style.cssText = 'display:block;margin:8px auto;background:var(--bg-tertiary);';
                more.textContent = '⬆️ Загрузить ещё';
                more.onclick = () => { limit += 50; sub(); };
                frag.appendChild(more);
            }
            let __lastDayG = null;
            for (const docSnap of snap.docs.slice().reverse()) {
                const msg = docSnap.data();
                const isOwn = msg.from === currentUser.uid;
                let text = msg.text || '';
                let mediaUrl = msg.mediaUrl || null;
                const mediaType = msg.mediaType || null;
                if (msg.enc && groupKey) {
                    try {
                        if (msg.encText) text = await OsantixCrypto.decryptString(groupKey, msg.encText, msg.encIv);
                        if (msg.encMedia) mediaUrl = await OsantixCrypto.decryptString(groupKey, msg.encMedia, msg.encMediaIv);
                    } catch (e) { text = '🔒 [не удалось расшифровать]'; mediaUrl = null; }
                } else if (msg.enc) { text = 'Сообщение'; mediaUrl = null; }
                const div = document.createElement('div');
                div.className = 'message ' + (isOwn ? 'own' : '');
                div.dataset.search = (text || '').toLowerCase(); div.dataset.text = (text || '');
                div.dataset.mid = docSnap.id; div.dataset.from = msg.from || '';
                let content = '';
                if (!isOwn && msg.senderName) content += '<div class="message-info">' + escapeHtml(msg.senderName) + '</div>';
                content += await window.buildReplyQuote(msg, groupKey);
                if (text) content += '<span>' + window.formatMessageText(text) + '</span>';
                if (mediaUrl) {
                    const safe = sanitizeUrl(mediaUrl);
                    if (safe && mediaType === 'image') content += '<img class="message-media" src="' + escapeAttr(safe) + '" style="cursor:pointer" data-full="' + escapeAttr(safe) + '">';
                    else if (safe && mediaType === 'video_note') content += '<div class="osx-vnote" onclick="window.__playVNote(this)" title="\u0412\u0438\u0434\u0435\u043e\u043a\u0440\u0443\u0436\u043e\u043a"><video class="osx-vnote-v" playsinline muted loop src="' + escapeAttr(safe) + '"></video><span class="osx-vnote-p">\u25b6</span></div>';
                    else if (safe && mediaType === 'audio') content += (window.__voiceHtml ? window.__voiceHtml(safe) : '<audio class="message-media" controls src="' + escapeAttr(safe) + '"></audio>');
                    else if (safe && mediaType === 'file') content += '<a href="' + escapeAttr(safe) + '" download target="_blank" rel="noopener noreferrer" style="color:var(--accent);">📎 Скачать файл</a>';
                }
                const tstr = (msg.timestamp && msg.timestamp.toDate) ? formatTime(msg.timestamp.toDate()) : '';
                let meta = '<div class="message-meta" style="font-size:10px;opacity:0.6;margin-top:2px;">' + escapeHtml(tstr);
                if (msg.forwarded) meta += ' <span class="msg-fwd-label">↪️ переслано</span>'; if (msg.edited) meta += ' <span class="msg-edited">(изменено)</span>';
                if (isOwn && text) meta += ' <button class="msg-del" title="Изменить" onclick="window.editGroupMessage(\'' + docSnap.id + '\')">✏️</button>';
                if (isOwn) meta += ' <button class="msg-del" title="Удалить" onclick="window.deleteGroupMessage(\'' + docSnap.id + '\')">🗑</button>';
                meta += '<span class="msg-actions"><button class="msg-copy-btn" title="Копировать">⧉</button><button class="msg-reply-btn" title="Ответить">↩️</button><button class="msg-react-btn" title="Реакция">😊</button><button class="msg-pin-btn" title="Закрепить">📌</button><button class="msg-fwd-btn" title="Переслать">↪️</button><button class="msg-save-btn" title="В избранное">⭐</button></span>';
                meta += '</div>';
                content += meta;
                content += window.buildReactions(msg);
                div.innerHTML = content;
                { const __md = (msg.timestamp && msg.timestamp.toDate) ? msg.timestamp.toDate() : null; const __dl = __md ? dayLabel(__md) : null; if (__dl && __dl !== __lastDayG) { __lastDayG = __dl; const __sep = document.createElement('div'); __sep.className = 'date-sep'; __sep.textContent = __dl; frag.appendChild(__sep); } }
                frag.appendChild(div);
            }
            const __nearBottomG = (messagesContainer.scrollHeight - messagesContainer.scrollTop - messagesContainer.clientHeight) < 160;
            messagesContainer.innerHTML = '';
            messagesContainer.appendChild(frag);
            if (__nearBottomG) messagesContainer.scrollTop = messagesContainer.scrollHeight;
        });
    };
    sub();
    document.querySelectorAll('.chat-item').forEach(el => el.classList.remove('active'));
    const act = document.querySelector('.chat-item[data-group-id="' + gid + '"]');
    if (act) act.classList.add('active');
    if (window.innerWidth <= 768 && typeof sidebar !== 'undefined') { isSidebarOpen = false; sidebar.classList.remove('open'); }
};
window.deleteGroupMessage = async function (mid) {
    if (!window.currentGroupId || !mid) return;
    if (!confirm('Удалить сообщение?')) return;
    try { await db.collection('groups').doc(window.currentGroupId).collection('messages').doc(mid).delete(); } catch (e) {}
};

function __midSel(mid) { return (window.CSS && CSS.escape) ? CSS.escape(mid) : String(mid).replace(/"/g, '\\"'); }
window.editMessage = async function (mid) {
    if (!currentChatWith || !mid) return;
    const chatId = [currentUser.uid, currentChatWith].sort().join('_');
    const ref = db.collection('chats').doc(chatId).collection('messages').doc(mid);
    let snap; try { snap = await ref.get(); } catch (e) { return; }
    const data = snap.data(); if (!data) return;
    if (data.from !== currentUser.uid) { showToast('Можно редактировать только свои сообщения'); return; }
    const el = document.querySelector('.message[data-mid="' + __midSel(mid) + '"]');
    const cur = el ? (el.dataset.text || '') : (data.text || '');
    let nv = prompt('Редактировать сообщение:', cur);
    if (nv === null) return;
    nv = (window.applyEmojiShortcodes ? window.applyEmojiShortcodes(nv.trim()) : nv.trim());
    if (!nv) { showToast('Текст не может быть пустым'); return; }
    if (nv === cur) return;
    const upd = { edited: true, editedAt: firebase.firestore.FieldValue.serverTimestamp() };
    try {
        if (data.enc) {
            const convKey = await getConversationKey(currentChatWith);
            if (!convKey) { showToast('Нет ключа шифрования'); return; }
            const e = await OsantixCrypto.encryptString(convKey, nv);
            upd.encText = e.ciphertext; upd.encIv = e.iv;
        } else { upd.text = nv; }
        await ref.update(upd);
        showToast('✏️ Сообщение изменено');
    } catch (e) { showToast('❌ Не удалось изменить'); }
};
window.editGroupMessage = async function (mid) {
    const gid = window.currentGroupId;
    if (!gid || !mid) return;
    const ref = db.collection('groups').doc(gid).collection('messages').doc(mid);
    let snap; try { snap = await ref.get(); } catch (e) { return; }
    const data = snap.data(); if (!data) return;
    if (data.from !== currentUser.uid) { showToast('Можно редактировать только свои сообщения'); return; }
    const el = document.querySelector('.message[data-mid="' + __midSel(mid) + '"]');
    const cur = el ? (el.dataset.text || '') : (data.text || '');
    let nv = prompt('Редактировать сообщение:', cur);
    if (nv === null) return;
    nv = (window.applyEmojiShortcodes ? window.applyEmojiShortcodes(nv.trim()) : nv.trim());
    if (!nv) { showToast('Текст не может быть пустым'); return; }
    if (nv === cur) return;
    const upd = { edited: true, editedAt: firebase.firestore.FieldValue.serverTimestamp() };
    try {
        const gdoc = await db.collection('groups').doc(gid).get();
        const gdata = gdoc.data() || {};
        const groupKey = await getGroupKey(gid, gdata);
        if (data.enc) {
            if (!groupKey) { showToast('Нет ключа группы'); return; }
            const e = await OsantixCrypto.encryptString(groupKey, nv);
            upd.encText = e.ciphertext; upd.encIv = e.iv;
        } else { upd.text = nv; }
        await ref.update(upd);
        showToast('✏️ Сообщение изменено');
    } catch (e) { showToast('❌ Не удалось изменить'); }
};

function __pinSel(mid) { return (window.CSS && CSS.escape) ? CSS.escape(mid) : String(mid).replace(/"/g, '\\"'); }
function __pinPreviewFromDom(mid) {
    const el = document.querySelector('.message[data-mid="' + __pinSel(mid) + '"]');
    const t = el ? (el.dataset.text || '') : '';
    return t || '📌 Закреплённое сообщение';
}
window.__refreshPinText = function () {
    const bar = document.getElementById('pinBar');
    if (bar && bar.style.display !== 'none' && bar.dataset.mid) {
        const tx = document.getElementById('pinBarText');
        if (tx) tx.textContent = __pinPreviewFromDom(bar.dataset.mid);
    }
};
window.__renderPinBar = function (pinned) {
    const bar = document.getElementById('pinBar'); if (!bar) return;
    if (pinned && pinned.id) {
        bar.dataset.mid = pinned.id;
        const tx = document.getElementById('pinBarText');
        if (tx) tx.textContent = __pinPreviewFromDom(pinned.id);
        bar.style.display = 'flex';
        setTimeout(window.__refreshPinText, 800);
    } else { bar.style.display = 'none'; bar.dataset.mid = ''; }
};
window.pinMessage = async function (mid) {
    if (!mid) return;
    try {
        const payload = { pinned: { id: mid, by: currentUser.uid } };
        if (window.currentMode === 'group' && window.currentGroupId) {
            await db.collection('groups').doc(window.currentGroupId).set(payload, { merge: true });
        } else if (currentChatWith) {
            const chatId = [currentUser.uid, currentChatWith].sort().join('_');
            await db.collection('chats').doc(chatId).set(payload, { merge: true });
        } else return;
        showToast('📌 Закреплено');
    } catch (e) { showToast('❌ Не удалось закрепить'); }
};
window.unpinMessage = async function () {
    try {
        const del = { pinned: firebase.firestore.FieldValue.delete() };
        if (window.currentMode === 'group' && window.currentGroupId) {
            await db.collection('groups').doc(window.currentGroupId).set(del, { merge: true });
        } else if (currentChatWith) {
            const chatId = [currentUser.uid, currentChatWith].sort().join('_');
            await db.collection('chats').doc(chatId).set(del, { merge: true });
        } else return;
        window.__renderPinBar(null);
        showToast('Откреплено');
    } catch (e) {}
};
(function () {
    const bar = document.getElementById('pinBar');
    if (!bar) return;
    bar.addEventListener('click', function (e) {
        if (e.target.closest && e.target.closest('#pinUnpinBtn')) { e.stopPropagation(); window.unpinMessage(); return; }
        const mid = bar.dataset.mid; if (!mid) return;
        const mc = document.getElementById('messagesContainer'); if (!mc) return;
        const tgt = mc.querySelector('.message[data-mid="' + __pinSel(mid) + '"]');
        if (tgt) { tgt.scrollIntoView({ behavior: 'smooth', block: 'center' }); tgt.classList.add('msg-flash'); setTimeout(function () { tgt.classList.remove('msg-flash'); }, 1600); }
        else if (window.showToast) showToast('Сообщение не загружено — прокрутите вверх');
    });
})();

window.__forwardText = '';
window.__closeForward = function () { const m = document.getElementById('forwardModal'); if (m) m.classList.remove('active'); };
window.openForwardPicker = function (mid) {
    const el = document.querySelector('.message[data-mid="' + ((window.CSS && CSS.escape) ? CSS.escape(mid) : mid) + '"]');
    const text = el ? (el.dataset.text || '') : '';
    if (!text) { showToast('Пересылать можно только текстовые сообщения'); return; }
    window.__forwardText = text;
    const prev = document.getElementById('forwardPreview'); if (prev) prev.textContent = text.slice(0, 140);
    const list = document.getElementById('forwardList'); if (!list) return;
    list.innerHTML = '';
    const items = [];
    document.querySelectorAll('.chat-item[data-chat-id]').forEach(ci => {
        const nm = ci.querySelector('.chat-name');
        const name = nm ? nm.textContent.replace(/\d{1,2}:\d{2}/g, '').trim() : 'Чат';
        items.push({ type: 'dm', id: ci.dataset.chatId, name: name });
    });
    document.querySelectorAll('.chat-item[data-group-id]').forEach(ci => {
        const nm = ci.querySelector('.chat-name');
        const name = nm ? nm.textContent.replace('группа', '').trim() : 'Группа';
        items.push({ type: 'group', id: ci.dataset.groupId, name: name });
    });
    if (!items.length) { list.innerHTML = '<div style="padding:12px;opacity:0.7;">Нет доступных чатов</div>'; }
    items.forEach(it => {
        const b = document.createElement('button');
        b.className = 'forward-item';
        b.textContent = (it.type === 'group' ? '👥 ' : '💬 ') + it.name;
        b.onclick = () => window.forwardTo(it.type, it.id);
        list.appendChild(b);
    });
    const m = document.getElementById('forwardModal'); if (m) m.classList.add('active');
};
window.forwardTo = async function (type, id) {
    const text = window.__forwardText || '';
    if (!text) { window.__closeForward(); return; }
    try {
        if (type === 'group') {
            const gdoc = await db.collection('groups').doc(id).get();
            const gdata = gdoc.data() || {};
            const groupKey = await getGroupKey(id, gdata);
            const md = { from: currentUser.uid, senderName: currentUserData?.displayName || 'User', forwarded: true, timestamp: firebase.firestore.FieldValue.serverTimestamp() };
            if (groupKey) { const e = await OsantixCrypto.encryptString(groupKey, text); md.encText = e.ciphertext; md.encIv = e.iv; md.enc = true; }
            else { md.text = text; }
            await db.collection('groups').doc(id).collection('messages').add(md);
            await db.collection('groups').doc(id).set({ lastMessage: groupKey ? await window.__osxEncodePreview(groupKey, text) : text, updatedAt: firebase.firestore.FieldValue.serverTimestamp() }, { merge: true });
        } else {
            const peerUid = id;
            const chatId = [currentUser.uid, peerUid].sort().join('_');
            const md = { from: currentUser.uid, to: peerUid, senderName: currentUserData?.displayName || 'User', read: false, forwarded: true, timestamp: firebase.firestore.FieldValue.serverTimestamp() };
            const convKey = await getConversationKey(peerUid);
            if (convKey) { const e = await OsantixCrypto.encryptString(convKey, text); md.encText = e.ciphertext; md.encIv = e.iv; md.enc = true; }
            else { md.text = text; }
            await db.collection('chats').doc(chatId).collection('messages').add(md);
            await db.collection('chats').doc(chatId).set({ lastMessage: convKey ? await window.__osxEncodePreview(convKey, text) : text, updatedAt: firebase.firestore.FieldValue.serverTimestamp(), participants: [currentUser.uid, peerUid] }, { merge: true });
        }
        showToast('↪️ Переслано');
    } catch (e) { showToast('❌ Не удалось переслать'); }
    window.__closeForward();
};
(function () {
    const cb = document.getElementById('closeForwardBtn');
    if (cb) cb.addEventListener('click', window.__closeForward);
    const m = document.getElementById('forwardModal');
    if (m) m.addEventListener('click', function (e) { if (e.target === m) window.__closeForward(); });
})();
window.sendGroupMessage = async function () {
    const gid = window.currentGroupId;
    if (!gid) return;
    const text = (window.applyEmojiShortcodes ? window.applyEmojiShortcodes(messageInput.value.trim()) : messageInput.value.trim());
    if (!text && !pendingFile) return;
    const gdoc = await db.collection('groups').doc(gid).get();
    const gdata = gdoc.data() || {};
    const groupKey = await getGroupKey(gid, gdata);
    let mediaUrl = null, mediaType = null;
    if (pendingFile) {
        try {
            mediaUrl = await fileToBase64(pendingFile);
            const ft = pendingFile.type;
            mediaType = ft.startsWith('audio/') ? 'audio' : (ft.startsWith('image/') ? 'image' : 'file');
        } catch (e) { showToast('❌ Ошибка файла'); return; }
    }
    const data = {
        from: currentUser.uid,
        senderName: currentUserData?.displayName || 'User',
        timestamp: firebase.firestore.FieldValue.serverTimestamp()
    };
    if (window.__replyingTo) data.replyTo = { id: window.__replyingTo.id, name: window.__replyingTo.name };
    let encrypted = false;
    if (groupKey && (text || mediaUrl)) {
        try {
            if (text) { const e = await OsantixCrypto.encryptString(groupKey, text); data.encText = e.ciphertext; data.encIv = e.iv; }
            if (mediaUrl) { const em = await OsantixCrypto.encryptString(groupKey, mediaUrl); data.encMedia = em.ciphertext; data.encMediaIv = em.iv; }
            if (window.__replyingTo && window.__replyingTo.preview) { const er = await OsantixCrypto.encryptString(groupKey, window.__replyingTo.preview); data.encReply = er.ciphertext; data.encReplyIv = er.iv; }
            if (mediaType) data.mediaType = mediaType;
            data.enc = true; encrypted = true;
        } catch (e) { encrypted = false; }
    }
    if (!encrypted) {
        if (text) data.text = text;
        if (mediaUrl) { data.mediaUrl = mediaUrl; data.mediaType = mediaType; }
        if (window.__replyingTo) data.replyPreview = window.__replyingTo.preview;
    }
    try {
        await db.collection('groups').doc(gid).collection('messages').add(data);
        await db.collection('groups').doc(gid).set({ lastMessage: await window.__osxEncodePreview(groupKey, encrypted ? (text || (mediaType ? '📎 Вложение' : 'Сообщение')) : (text || (mediaType ? '📎 Вложение' : 'Сообщение'))), updatedAt: firebase.firestore.FieldValue.serverTimestamp() }, { merge: true });
    } catch (e) { showToast('❌ Не удалось отправить'); return; }
    messageInput.value = '';
    if (window.__clearDraft) window.__clearDraft();
    pendingFile = null;
    filePreview.classList.remove('show');
    if (window.clearReply) window.clearReply();
};
function showGroupInfo(gid) {
    db.collection('groups').doc(gid).get().then(async d => {
        const g = d.data() || {};
        const names = [];
        for (const m of (g.members || [])) {
            try { const u = await db.collection('users').doc(m).get(); names.push((u.data() || {}).displayName || 'User'); } catch (e) {}
        }
        const content = document.getElementById('keyVerifyContent');
        const modal = document.getElementById('keyVerifyModal');
        if (!content || !modal) return;
        content.innerHTML = '<h3 style="margin-bottom:6px;">👥 ' + escapeHtml(g.name || 'Группа') + '</h3>' +
            '<div style="font-size:12px;color:var(--text-muted);margin-bottom:8px;">' + (g.enc ? '🔒 Шифрование включено' : '⚠️ Без шифрования') + '</div>' +
            '<b>Участники (' + names.length + '):</b><ul class="cl-list">' + names.map(n => '<li>' + escapeHtml(n) + '</li>').join('') + '</ul>' +
            '<div style="margin-top:10px;"><button class="small-btn danger" onclick="window.leaveGroup(\'' + gid + '\')">Покинуть группу</button></div>';
        modal.classList.add('active');
    });
}
window.showGroupInfo = showGroupInfo;
window.leaveGroup = async function (gid) {
    if (!confirm('Покинуть группу?')) return;
    try {
        await db.collection('groups').doc(gid).update({ members: firebase.firestore.FieldValue.arrayRemove(currentUser.uid) });
        const m = document.getElementById('keyVerifyModal'); if (m) m.classList.remove('active');
        if (window.currentGroupId === gid && window.closeChat) window.closeChat();
        showToast('Вы покинули группу', true);
    } catch (e) { showToast('❌ Ошибка'); }
};
let groupsListUnsub = null;
function loadGroups() {
    if (!currentUser) return;
    const cont = document.getElementById('groupsList');
    if (!cont) return;
    if (groupsListUnsub) groupsListUnsub();
    groupsListUnsub = db.collection('groups').where('members', 'array-contains', currentUser.uid).onSnapshot(snap => {
        const items = [];
        snap.forEach(doc => { const d = doc.data(); items.push({ id: doc.id, name: d.name || 'Группа', last: d.lastMessage || '', updatedAt: d.updatedAt?.toDate?.() || new Date(0), count: (d.members || []).length }); });
        items.sort((a, b) => b.updatedAt - a.updatedAt);
        cont.innerHTML = items.map(g => '<div class="chat-item" data-group-id="' + g.id + '">' +
            '<img class="chat-avatar" src="https://placehold.co/42x42/5865f2/white?text=G">' +
            '<div class="chat-info"><div class="chat-name">' + escapeHtml(g.name) + '<span class="group-badge">группа</span></div>' +
            '<div class="chat-last-message">' + escapeHtml((g.last || '').substring(0, 50)) + '</div>' +
            '<div class="chat-status-text">👥 ' + g.count + ' участник(ов)</div></div></div>').join('');
        cont.querySelectorAll('.chat-item[data-group-id]').forEach(el => el.addEventListener('click', () => window.openGroupChat(el.dataset.groupId)));
    }, err => console.warn('loadGroups', err));
}
window.loadGroups = loadGroups;
(function () {
    const btn = document.getElementById('newGroupBtn');
    const modal = document.getElementById('createGroupModal');
    const cancel = document.getElementById('cancelGroupBtn');
    const confirmBtn = document.getElementById('createGroupConfirmBtn');
    const list = document.getElementById('groupMemberList');
    const search = document.getElementById('groupMemberSearch');
    const countEl = document.getElementById('groupPickCount');
    if (!btn || !modal) return;
    function refreshCount(){ if(!countEl) return; const n = list.querySelectorAll('input:checked').length; countEl.textContent = n ? ('· выбрано: ' + n) : '(из ваших друзей)'; }
    btn.addEventListener('click', async () => {
        if (!currentUser) { showToast('Войдите в аккаунт'); return; }
        if (search) search.value = '';
        document.getElementById('groupNameInput').value = '';
        list.innerHTML = '<div style="color:var(--text-muted);text-align:center;padding:16px;font-size:13px;">Загрузка друзей…</div>';
        modal.classList.add('active');
        try {
            const snap = await db.collection('friends').doc(currentUser.uid).collection('friends').get();
            if (snap.empty) { list.innerHTML = '<div style="color:var(--text-muted);font-size:13px;text-align:center;padding:16px;">Нет друзей для добавления.<br>Сначала добавьте друзей во вкладке «Друзья».</div>'; refreshCount(); return; }
            let html = '';
            snap.forEach(doc => {
                const u = doc.data() || {};
                html += '<label class="member-pick" data-name="' + escapeAttr((u.displayName || '').toLowerCase()) + '"><input type="checkbox" value="' + escapeAttr(doc.id) + '"><img src="' + escapeAttr(u.photoURL || 'https://placehold.co/30x30/404249/white?text=U') + '"><span>' + escapeHtml(u.displayName || 'Пользователь') + '</span></label>';
            });
            list.innerHTML = html;
            refreshCount();
        } catch (e) { list.innerHTML = '<div style="color:var(--red);font-size:13px;text-align:center;padding:16px;">Ошибка загрузки друзей</div>'; }
    });
    if (list) list.addEventListener('change', refreshCount);
    if (search) search.addEventListener('input', function(){ const q = (search.value || '').toLowerCase().trim(); list.querySelectorAll('.member-pick').forEach(function(el){ const n = el.getAttribute('data-name') || ''; el.style.display = (!q || n.indexOf(q) !== -1) ? '' : 'none'; }); });
    if (cancel) cancel.addEventListener('click', () => modal.classList.remove('active'));
    if (confirmBtn) confirmBtn.addEventListener('click', async () => {
        const name = document.getElementById('groupNameInput').value.trim();
        if (!name) { showToast('Введите название группы'); return; }
        const picked = Array.from(list.querySelectorAll('input:checked')).map(i => i.value);
        if (!picked.length) { showToast('Выберите хотя бы одного участника'); return; }
        confirmBtn.disabled = true;
        try { await createGroup(name, picked); } catch (e) { showToast('❌ Ошибка создания'); }
        confirmBtn.disabled = false;
        document.getElementById('groupNameInput').value = '';
        modal.classList.remove('active');
    });
})();
