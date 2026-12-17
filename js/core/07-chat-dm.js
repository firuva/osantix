/* OSANTIX · Личный чат: отправка сообщений, черновики, typing, поиск по чату, очистка
   Модуль выделен из основного скрипта без изменения логики. */
function closeChat() {
    if (messagesUnsubscribe) messagesUnsubscribe();
    if (chatDocUnsub) { chatDocUnsub(); chatDocUnsub = null; }
    if (peerDocUnsub) { peerDocUnsub(); peerDocUnsub = null; }
    if (window.__groupCleanup) window.__groupCleanup();
    window.currentMode = 'dm';
    window.currentGroupId = null;
    currentChatWith = null;
    chatArea.classList.remove('active');
    if (emptyChatPlaceholder) emptyChatPlaceholder.style.display = '';
    const sb = document.getElementById('chatSearchBar'); if (sb) sb.style.display = 'none';
    document.querySelectorAll('.chat-item').forEach(el => el.classList.remove('active'));
}
window.closeChat = closeChat;
closeChatBtn.addEventListener('click', closeChat);

let __sending = false;
let __lastSendTs = 0;
async function sendMessage() {
    if (window.currentMode === 'group') { return window.sendGroupMessage(); }
    if (__sending) return;
    if (Date.now() - __lastSendTs < 600) { showToast('⏳ Слишком часто — подождите секунду'); return; }
    __lastSendTs = Date.now();
    const text = (window.applyEmojiShortcodes ? window.applyEmojiShortcodes(messageInput.value.trim()) : messageInput.value.trim());
    if (!text && !pendingFile) return;
    if (text && text.length > 4000) { showToast('❌ Сообщение слишком длинное (макс. 4000 символов)'); return; }
    if (!currentChatWith) { showToast("Выберите чат"); return; }
    __sending = true;
    if (sendBtn) sendBtn.disabled = true;
    const peerUid = currentChatWith;
    const chatId = [currentUser.uid, peerUid].sort().join('_');
    let mediaUrl = null;
    let mediaType = null;
    
    if (pendingFile) {
        try {
            let base64 = await fileToBase64(pendingFile);
            const fileType = pendingFile.type;
            if (fileType && fileType.indexOf('image/') === 0 && fileType !== 'image/gif') {
                try { base64 = await compressImage(base64, 1280, 0.82); } catch (_e) {}
            }
            if (base64 && base64.length > 950000) {
                showToast('❌ Файл слишком большой для отправки (макс. ~700 КБ). Сожмите изображение или поделитесь ссылкой.');
                __sending = false; if (sendBtn) sendBtn.disabled = false;
                return;
            }
            if (fileType.startsWith('video/') || pendingFile.name.includes('note')) {
                mediaType = 'video_note';
            } else if (fileType.startsWith('audio/') || pendingFile.name.includes('voice')) {
                mediaType = 'audio';
            } else if (fileType.startsWith('image/')) {
                mediaType = 'image';
            } else {
                mediaType = 'file';
            }
            mediaUrl = base64;
        } catch (e) {
            showToast("❌ Ошибка загрузки файла");
            __sending = false; if (sendBtn) sendBtn.disabled = false;
            return;
        }
    }
    
    let encrypted = false;
    const messageData = {
        from: currentUser.uid,
        to: peerUid,
        senderName: currentUserData?.displayName || 'User',
        read: false,
        timestamp: firebase.firestore.FieldValue.serverTimestamp()
    };
    if (window.__replyingTo) messageData.replyTo = { id: window.__replyingTo.id, name: window.__replyingTo.name };
    let convKey = null;
    try {
        convKey = await getConversationKey(peerUid);
        if (convKey && (text || mediaUrl)) {
            if (text) { const e = await OsantixCrypto.encryptString(convKey, text); messageData.encText = e.ciphertext; messageData.encIv = e.iv; }
            if (mediaUrl) { const em = await OsantixCrypto.encryptString(convKey, mediaUrl); messageData.encMedia = em.ciphertext; messageData.encMediaIv = em.iv; }
            if (window.__replyingTo && window.__replyingTo.preview) { const er = await OsantixCrypto.encryptString(convKey, window.__replyingTo.preview); messageData.encReply = er.ciphertext; messageData.encReplyIv = er.iv; }
            if (mediaType) messageData.mediaType = mediaType;
            messageData.enc = true;
            encrypted = true;
        }
    } catch (e) { console.warn('E2EE encrypt failed, fallback to plaintext', e); encrypted = false; }
    if (!encrypted) {
        if (text) messageData.text = text;
        if (mediaUrl) { messageData.mediaUrl = mediaUrl; messageData.mediaType = mediaType; }
        if (window.__replyingTo) messageData.replyPreview = window.__replyingTo.preview;
    }

    try {
        await db.collection('chats').doc(chatId).collection('messages').add(messageData);
    } catch (e) {
        showToast("❌ Не удалось отправить сообщение");
        __sending = false; if (sendBtn) sendBtn.disabled = false;
        return;
    }

    let lastMsg;
    if (encrypted) {
        lastMsg = 'Сообщение';
    } else {
        lastMsg = text || '';
        if (mediaType === 'audio') lastMsg = '🎤 Голосовое';
        else if (mediaType === 'image') lastMsg = '🖼️ Изображение';
        else if (mediaType === 'file') lastMsg = '📎 Файл';
        else if (!text) lastMsg = 'Новое сообщение';
    }

    await db.collection('chats').doc(chatId).set({
        lastMessage: await window.__osxEncodePreview(convKey, lastMsg),
        updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
        ['typing_' + currentUser.uid]: 0,
        participants: [currentUser.uid, peerUid]
    }, { merge: true });
    
    messageInput.value = '';
    if (window.__clearDraft) window.__clearDraft();
    if (window.clearReply) window.clearReply();
    pendingFile = null;
    filePreview.classList.remove('show');
    if (voiceUI) voiceUI.style.display = 'none';
    if (btnSend) btnSend.style.display = 'none';
    if (txtStatus) txtStatus.textContent = 'Нажмите для записи';
    audioChunks = [];
    recordedBlob = null;
    seconds = 0;
    if (timerInterval) clearInterval(timerInterval);
    if (btnRecord) {
        btnRecord.innerHTML = '<i class="fas fa-circle"></i>';
        btnRecord.classList.remove('recording');
    }
    updateTimerDisplay();
    __sending = false;
    if (sendBtn) sendBtn.disabled = false;
}
sendBtn.addEventListener('click', sendMessage);
messageInput.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); sendMessage(); } });

function __chatDraftKey() {
    if (window.currentMode === 'group' && window.currentGroupId) return 'osantix_draft_grp_' + window.currentGroupId;
    if (currentChatWith) return 'osantix_draft_dm_' + currentChatWith;
    return null;
}
function __saveDraft() {
    const k = __chatDraftKey();
    if (!k) return;
    const v = messageInput.value;
    if (v && v.trim()) localStorage.setItem(k, v); else localStorage.removeItem(k);
}
function __restoreDraft() {
    const k = __chatDraftKey();
    messageInput.value = (k && localStorage.getItem(k)) || '';
}
function __clearDraft() {
    const k = __chatDraftKey();
    if (k) localStorage.removeItem(k);
}
window.__restoreDraft = __restoreDraft;
window.__clearDraft = __clearDraft;
messageInput.addEventListener('input', __saveDraft);

function applyEmojiShortcodes(t) {
    if (!t) return t;
    var MAP = {
        ':)':'🙂', ':(':'🙁', ':d':'😄', ';)':'😉', ':p':'😛', ':o':'😮',
        ':3':'😺', ':|':'😐', ':*':'😘', 'xd':'😆', 'b)':'😎',
        '<3':'❤️', ':heart:':'❤️', ':+1:':'👍', ':-1:':'👎', ':ok:':'👌',
        ':fire:':'🔥', ':100:':'💯', ':star:':'⭐', ':wave:':'👋',
        ':clap:':'👏', ':cry:':'😢', ':eyes:':'👀', ':rocket:':'🚀'
    };
    return t.replace(/(^|\s)(:-?\)|:-?\(|:-?[dD]|;-?\)|:-?[pP]|:-?[oO]|:3|:\||:\*|[xX][dD]|[bB]\)|<3|:\+1:|:-1:|:ok:|:fire:|:100:|:heart:|:star:|:wave:|:clap:|:cry:|:eyes:|:rocket:)(?=\s|$)/g, function (m, pre, code) {
        var key = code.toLowerCase().replace(/^([:;])-([)(dpo])/, '$1$2');
        return pre + (MAP[key] || code);
    });
}
window.applyEmojiShortcodes = applyEmojiShortcodes;

let __lastTyping = 0;
messageInput.addEventListener('input', () => {
    if (!currentUser || !currentChatWith) return;
    if (window.__savedChat || currentChatWith === currentUser.uid) return;
    const now = Date.now();
    if (now - __lastTyping < 1500) return;
    __lastTyping = now;
    const chatId = [currentUser.uid, currentChatWith].sort().join('_');
    const liveEnabled = (localStorage.getItem('osantix_live_typing') === '1');
    const payload = { ['typing_' + currentUser.uid]: now, ['liveTypingEnabled_' + currentUser.uid]: liveEnabled };
    if (liveEnabled) payload['liveTyping_' + currentUser.uid] = messageInput.value.slice(0, 500);
    db.collection('chats').doc(chatId).set(payload, { merge: true }).catch(() => {});
});

const chatSearchBtn = document.getElementById('chatSearchBtn');
const chatSearchBar = document.getElementById('chatSearchBar');
const chatSearchInput = document.getElementById('chatSearchInput');
function filterMessages(q) {
    const term = (q || '').toLowerCase().trim();
    document.querySelectorAll('#messagesContainer .message').forEach(m => {
        const t = m.dataset.search || m.textContent.toLowerCase();
        m.style.display = (!term || t.includes(term)) ? '' : 'none';
    });
}
if (chatSearchBtn) chatSearchBtn.addEventListener('click', () => {
    if (!chatSearchBar) return;
    const show = chatSearchBar.style.display === 'none' || !chatSearchBar.style.display;
    chatSearchBar.style.display = show ? 'block' : 'none';
    if (show) { chatSearchInput.focus(); } else { chatSearchInput.value = ''; filterMessages(''); }
});
if (chatSearchInput) chatSearchInput.addEventListener('input', e => filterMessages(e.target.value));

const clearChatBtn = document.getElementById('clearChatBtn');
if (clearChatBtn) clearChatBtn.addEventListener('click', async () => {
    if (!currentUser || !currentChatWith) { showToast('Выберите чат'); return; }
    if (!confirm('Очистить всю историю переписки? Сообщения будут удалены у обоих собеседников.')) return;
    const chatId = [currentUser.uid, currentChatWith].sort().join('_');
    try {
        const snap = await db.collection('chats').doc(chatId).collection('messages').get();
        await Promise.all(snap.docs.map(d => d.ref.delete().catch(() => {})));
        await db.collection('chats').doc(chatId).set({ lastMessage: 'История очищена', updatedAt: firebase.firestore.FieldValue.serverTimestamp() }, { merge: true });
        showToast('🧹 История очищена', true);
    } catch (e) { showToast('❌ Ошибка очистки'); }
});

if (messagesContainer && !messagesContainer.dataset.clickBound) {
    messagesContainer.dataset.clickBound = '1';
    messagesContainer.addEventListener('click', (e) => {
        const img = e.target.closest && e.target.closest('img.message-media[data-full]');
        if (img) window.open(img.dataset.full, '_blank', 'noopener,noreferrer');
    });
}
