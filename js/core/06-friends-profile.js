/* OSANTIX · Друзья, заявки, профиль пользователя, открытие личного чата
   Модуль выделен из основного скрипта без изменения логики. */
async function sendFriendRequest(targetUid) {
    if (!currentUser) return;
    if (targetUid === currentUser.uid) { showToast("Нельзя добавить себя"); return; }
    
    const friendCheck = await db.collection('friends').doc(currentUser.uid).collection('friends').doc(targetUid).get();
    if (friendCheck.exists) { showToast("Уже в друзьях"); return; }
    
    const requestCheck = await db.collection('friendRequests').doc(targetUid).collection('requests').doc(currentUser.uid).get();
    if (requestCheck.exists) { showToast("Заявка уже отправлена"); return; }
    
    await db.collection('friendRequests').doc(targetUid).collection('requests').doc(currentUser.uid).set({
        from: currentUser.uid,
        fromName: currentUserData?.displayName || 'Пользователь',
        fromAvatar: currentUserData?.photoURL || '',
        timestamp: firebase.firestore.FieldValue.serverTimestamp(),
        status: 'pending'
    });
    showToast("Заявка отправлена", true);
}

async function acceptFriendRequest(fromUid) {
    if (!currentUser) return;
    const userData = await db.collection('users').doc(fromUid).get();
    const fromData = userData.data();
    await db.collection('friends').doc(currentUser.uid).collection('friends').doc(fromUid).set({
        uid: fromUid,
        displayName: fromData?.displayName || 'Пользователь',
        photoURL: fromData?.photoURL || '',
        addedAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    await db.collection('friends').doc(fromUid).collection('friends').doc(currentUser.uid).set({
        uid: currentUser.uid,
        displayName: currentUserData?.displayName || 'Пользователь',
        photoURL: currentUserData?.photoURL || '',
        addedAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    await db.collection('friendRequests').doc(currentUser.uid).collection('requests').doc(fromUid).delete();
    showToast("✅ Принято", true);
    var __vpm = document.getElementById('viewProfileModal'); if (__vpm) __vpm.classList.remove('active');
    loadFriendRequests();
    loadFriends();
}

async function rejectFriendRequest(fromUid) {
    if (!currentUser) return;
    await db.collection('friendRequests').doc(currentUser.uid).collection('requests').doc(fromUid).delete();
    showToast("Заявка отклонена");
    loadFriendRequests();
}

async function removeFriend(friendUid) {
    if (!currentUser) return;
    await db.collection('friends').doc(currentUser.uid).collection('friends').doc(friendUid).delete();
    await db.collection('friends').doc(friendUid).collection('friends').doc(currentUser.uid).delete();
    showToast("Друг удалён");
    loadFriends();
    if (currentChatWith === friendUid) closeChat();
}

async function getFriendStatus(uid) {
    if (!currentUser || uid === currentUser.uid) return 'self';
    const friendDoc = await db.collection('friends').doc(currentUser.uid).collection('friends').doc(uid).get();
    if (friendDoc.exists) return 'friend';
    const requestDoc = await db.collection('friendRequests').doc(currentUser.uid).collection('requests').doc(uid).get();
    if (requestDoc.exists && requestDoc.data()?.status === 'pending') return 'pending';
    const sentDoc = await db.collection('friendRequests').doc(uid).collection('requests').doc(currentUser.uid).get();
    if (sentDoc.exists && sentDoc.data()?.status === 'pending') return 'requested';
    return 'none';
}

function listenFriendRequests() {
    if (!currentUser) return;
    if (friendRequestsListener) friendRequestsListener();
    
    friendRequestsListener = db.collection('friendRequests')
        .doc(currentUser.uid)
        .collection('requests')
        .where('status', '==', 'pending')
        .onSnapshot(snap => {
            snap.docChanges().forEach(change => {
                if (change.type === 'added') {
                    const data = change.doc.data();
                    sendBrowserNotification(
                        '👋 Новая заявка!',
                        `${data.fromName || 'Пользователь'} хочет добавить вас в друзья`,
                        data.fromAvatar
                    );
                    if (document.getElementById('friendsTab').style.display !== 'none') {
                        loadFriendRequests();
                    }
                }
            });
        });
}

async function loadFriends() {
    if (!currentUser) return;
    friendsList.innerHTML = '<div style="color:var(--text-muted); text-align:center; padding:16px; font-size:13px;">Загрузка...</div>';
    try {
        const snap = await db.collection('friends').doc(currentUser.uid).collection('friends').get();
        if (snap.empty) {
            friendsList.innerHTML = '<div style="color:var(--text-muted); text-align:center; padding:16px; font-size:13px;">Нет друзей</div>';
            return;
        }
        let html = '';
        snap.forEach(doc => {
            const data = doc.data();
            html += `
                <div class="friend-item" data-uid="${doc.id}" style="cursor:pointer;" onclick="window.showUserProfile('${doc.id}')">
                    <img class="chat-avatar" src="${data.photoURL || 'https://placehold.co/42x42/404249/white?text=U'}">
                    <div class="chat-info">
                        <div class="chat-name">${escapeHtml(data.displayName || 'Пользователь')}</div>
                        <div class="chat-status-text">Нажмите, чтобы открыть профиль</div>
                    </div>
                    <button class="icon-btn" title="Написать" style="width:32px;height:32px;font-size:12px;background:var(--accent);color:#fff;" onclick="event.stopPropagation(); window.openChat('${doc.id}')"><i class="fas fa-paper-plane"></i></button>
                </div>
            `;
        });
        friendsList.innerHTML = html;
    } catch (e) {
        friendsList.innerHTML = '<div style="color:var(--text-muted); text-align:center; padding:16px; font-size:13px;">Ошибка загрузки</div>';
    }
}

async function loadFriendRequests() {
    if (!currentUser) return;
    requestsList.innerHTML = '<div style="color:var(--text-muted); text-align:center; padding:10px; font-size:12px;">Загрузка заявок...</div>';
    try {
        const snap = await db.collection('friendRequests').doc(currentUser.uid).collection('requests').where('status', '==', 'pending').get();
        if (snap.empty) {
            requestsList.innerHTML = '<div style="color:var(--text-muted); text-align:center; padding:10px; font-size:12px;">Нет заявок</div>';
            return;
        }
        let html = '<div style="color:var(--text-secondary); font-size:12px; font-weight:500; padding:4px 8px; margin-bottom:4px;">Входящие заявки</div>';
        snap.forEach(doc => {
            const data = doc.data();
            html += `
                <div class="friend-item" style="padding:6px 8px;">
                    <img class="chat-avatar" style="width:32px;height:32px;" src="${data.fromAvatar || 'https://placehold.co/32x32/404249/white?text=U'}">
                    <div class="chat-info">
                        <div class="chat-name" style="font-size:13px;">${escapeHtml(data.fromName || 'Пользователь')}</div>
                    </div>
                    <button class="icon-btn" style="width:28px;height:28px;font-size:10px;background:var(--green);" onclick="window.acceptFriendRequest('${doc.id}')"><i class="fas fa-check"></i></button>
                    <button class="icon-btn" style="width:28px;height:28px;font-size:10px;background:var(--red);" onclick="window.rejectFriendRequest('${doc.id}')"><i class="fas fa-times"></i></button>
                </div>
            `;
        });
        requestsList.innerHTML = html;
    } catch (e) {
        requestsList.innerHTML = '<div style="color:var(--text-muted); text-align:center; padding:10px; font-size:12px;">Ошибка загрузки</div>';
    }
}

async function showUserProfile(uid) {
    if (!currentUser) return;
    const uDoc = await db.collection('users').doc(uid).get();
    const uData = uDoc.data();
    if (!uData) { showToast("Пользователь не найден"); return; }
    
    const status = await getFriendStatus(uid);
    let fpHtml = '';
    if (uData.publicKeyJwk && OsantixCrypto.supported) {
        try {
            const fp = await OsantixCrypto.fingerprint(JSON.parse(uData.publicKeyJwk));
            fpHtml = `<button class="osx-vp-verify" type="button" title="Сверить коды" onclick="var f=this.parentNode.querySelector('.osx-vp-fp');if(f)f.classList.toggle('show');"><i class="fas fa-user-shield"></i> Сверить коды</button><span class="osx-vp-fp" title="Отпечаток ключа"><code>${escapeHtml(fp)}</code> <a href="#" onclick="event.preventDefault();window.compareKeys('${uid}')">сравнить</a></span>`;
        } catch (e) {}
    }
    const modal = document.getElementById('viewProfileModal');
    const content = document.getElementById('viewProfileContent');
    
    let actionsHtml = '';
    if (uid === currentUser.uid) {
        actionsHtml = `<button class="small-btn" style="background:var(--accent);color:#fff;" onclick="document.getElementById('viewProfileModal').classList.remove('active');var e=document.getElementById('editProfileBtn');if(e)e.click();"><i class="fas fa-pen"></i> Редактировать</button><button class="small-btn" onclick="document.getElementById('viewProfileModal').classList.remove('active')">Закрыть</button>`;
    } else if (status === 'friend') {
        actionsHtml = `
            <button class="small-btn" style="background:var(--accent); color:#fff;" onclick="window.openChat('${uid}')"><i class="fas fa-paper-plane"></i> Написать</button>
            <button class="small-btn osx-danger-btn" title="Удалить из друзей" aria-label="Удалить из друзей" onclick="window.confirmRemoveFriend('${uid}')"><i class="fas fa-user-minus"></i></button>
        `;
    } else if (status === 'pending') {
        actionsHtml = `<button class="small-btn" style="background:var(--yellow);">Заявка отправлена</button>`;
    } else if (status === 'requested') {
        actionsHtml = `
            <button class="small-btn" style="background:var(--green); color:#fff;" onclick="window.acceptFriendRequest('${uid}')">Принять</button>
            <button class="small-btn" style="background:var(--red); color:#fff;" onclick="window.rejectFriendRequest('${uid}')">Отклонить</button>
        `;
    } else {
        actionsHtml = `<button class="small-btn" style="background:var(--accent); color:#fff;" onclick="window.sendFriendRequest('${uid}')">Добавить в друзья</button>`;
    }
    
    const isMe = uid === currentUser.uid;
    const onln = isUserOnline(uData);
    const avaSrc = uData.photoURL || 'https://placehold.co/96x96/5865f2/white?text=U';
    const bnr = uData.bannerURL ? ("background-image:url('" + escapeAttr(uData.bannerURL) + "')") : '';
    const pfx = (function(){var p=uData.prefix;if(!p)return '';var img='',txt='';if(typeof p==='string'){if(/^https?:\/\//i.test(p)&&/\.(png|jpe?g|gif|webp|svg)(\?|$)/i.test(p))img=p;else txt=p;}else if(typeof p==='object'){img=p.img||p.image||p.url||p.icon||p.src||'';txt=p.text||p.label||p.caption||p.name||p.title||'';}if(!img&&!txt)return '';return '<span class="osx-prefix">'+(img?'<img src="'+escapeAttr(img)+'" alt="">':'')+(txt?'<span class="osx-prefix-t">'+escapeHtml(txt)+'</span>':'')+'</span>';})();
    const cpfx = uData.customPrefix ? ('<span class="osx-vp-cpfx">'+escapeHtml(uData.customPrefix)+'</span>') : '';
    const bioTxt = (uData.bio||'').trim();
    content.innerHTML = `
        <div class="osx-vp">
            <div class="osx-vp-banner" style="${bnr}"></div>
            <div class="osx-vp-ava-wrap">
                <img class="osx-vp-ava" src="${escapeAttr(avaSrc)}" alt="" decoding="async" onerror="this.onerror=null;this.src='https://placehold.co/96x96/5865f2/white?text=U'">
                <span class="osx-vp-dot ${onln ? 'on' : ''}" title="${onln ? 'В сети' : 'Не в сети'}"></span>
                ${osxDevBadge(uData)}
            </div>
            <div class="osx-vp-main">
                <div class="osx-vp-name">${escapeHtml(uData.displayName || 'Пользователь')}${pfx}${status === 'friend' ? '<span class="osx-friend-chip" title="В друзьях"><i class="fas fa-user-check"></i></span>' : ''}</div>
                <div class="osx-vp-uname">@${escapeHtml(uData.username || 'user')}</div>
                <div class="osx-vp-status ${onln ? 'on' : ''}">${onln ? 'в сети' : 'не в сети'}</div>
                ${cpfx ? ('<div class="osx-vp-meta">'+cpfx+'</div>') : ''}
                ${bioTxt ? ('<div class="osx-vp-bio">'+escapeHtml(bioTxt)+'</div>') : ''}
                ${fpHtml ? ('<div class="osx-vp-sec">'+fpHtml+'</div>') : ''}
                <div class="osx-vp-actions">${actionsHtml}</div>
                ${isMe ? '<div class="osx-vp-hint"><i class="fas fa-eye"></i> Так ваш профиль видят другие</div>' : ''}
            </div>
        </div>
    `;
    modal.classList.add('active');
}

window.openChat = async function(pid, name, avatar) {
    window.__savedChat = (pid === currentUser?.uid);
    if (messagesUnsubscribe) messagesUnsubscribe();
    window.currentMode = 'dm';
    window.currentGroupId = null;
    if (window.__groupCleanup) window.__groupCleanup();
    if (window.clearReply) window.clearReply();
    const __cab = document.getElementById('callAudioBtn'); if (__cab) __cab.style.display = '';
    const __cvb = document.getElementById('callVideoBtn'); if (__cvb) __cvb.style.display = '';
    currentChatWith = pid;
    if (window.__markChatSeen) window.__markChatSeen(pid);
    if (window.renderChatList) window.renderChatList();
    if (window.__savedChat) {
        const __sa = document.getElementById('callAudioBtn'); if (__sa) __sa.style.display = 'none';
        const __sv = document.getElementById('callVideoBtn'); if (__sv) __sv.style.display = 'none';
    }
    
    if (emptyChatPlaceholder) emptyChatPlaceholder.style.display = 'none';
    chatArea.classList.add('active');
    
    if (!name || !avatar) {
        const uDoc = await db.collection('users').doc(pid).get();
        const uData = uDoc.data();
        name = uData?.displayName || 'Пользователь';
        avatar = uData?.photoURL || 'https://placehold.co/40x40/404249/white?text=U';
    }
    
    document.getElementById('chatHeaderName').innerText = name;
    if (window.__renderPinBar) window.__renderPinBar(null);
    document.getElementById('chatHeaderAvatar').src = avatar;
    var __hdrBadge = document.getElementById('chatHeaderDevBadge'); if (__hdrBadge) __hdrBadge.innerHTML = '';
    window.__dmPeerInfo = { name: name, avatar: avatar };
    document.getElementById('chatHeaderInfo').onclick = () => showUserProfile(pid);
    document.getElementById('chatHeaderAvatarWrapper').onclick = () => showUserProfile(pid);
    
    const uDoc = await db.collection('users').doc(pid).get();
    const uData = uDoc.data();
    const isOnline = isUserOnline(uData);
    const lastSeen = uData?.lastSeen?.toDate?.() || null;
    let statusText = isOnline ? 'В сети' : osxLastSeenText(lastSeen);
    if (window.__savedChat) statusText = 'Только вы · сохранёнки';
    document.getElementById('headerStatusText').innerText = statusText;
    var __hdrBadge2 = document.getElementById('chatHeaderDevBadge'); if (__hdrBadge2) __hdrBadge2.innerHTML = osxDevBadge(uData);
    
    if (chatDocUnsub) chatDocUnsub();
    if (peerDocUnsub) { peerDocUnsub(); peerDocUnsub = null; }
    const chatId = [currentUser.uid, pid].sort().join('_');
    headerStatusBase = statusText;
    const convKeyPromise = getConversationKey(pid);
    let msgLimit = 50;
    let justLoadedMore = false;
    const subscribeMessages = () => {
        if (messagesUnsubscribe) messagesUnsubscribe();
        const messagesRef = db.collection('chats').doc(chatId).collection('messages').orderBy('timestamp', 'desc').limit(msgLimit);
        messagesUnsubscribe = messagesRef.onSnapshot(async snap => {
            const convKey = await convKeyPromise;
            updateEncIndicator(!!convKey);
            const frag = document.createDocumentFragment();
            const toMarkRead = [];
            const __rtReactionTargets = [];
            const hasMore = snap.docs.length >= msgLimit;
            if (hasMore) {
                const moreBtn = document.createElement('button');
                moreBtn.className = 'small-btn';
                moreBtn.style.cssText = 'display:block;margin:8px auto;background:var(--bg-tertiary);';
                moreBtn.textContent = '⬆️ Загрузить ещё';
                moreBtn.onclick = () => { msgLimit += 50; justLoadedMore = true; subscribeMessages(); };
                frag.appendChild(moreBtn);
            }
            let __lastDayDM = null;
            for (const docSnap of snap.docs.slice().reverse()) {
            const msg = docSnap.data();
            const isOwn = msg.from === currentUser.uid;
            let text = msg.text || '';
            let mediaUrl = msg.mediaUrl || null;
            let mediaType = msg.mediaType || null;
            if (msg.enc) {
                if (convKey) {
                    try {
                        if (msg.encText) text = await OsantixCrypto.decryptString(convKey, msg.encText, msg.encIv);
                        if (msg.encMedia) mediaUrl = await OsantixCrypto.decryptString(convKey, msg.encMedia, msg.encMediaIv);
                    } catch (e) { text = '🔒 [не удалось расшифровать]'; mediaUrl = null; }
                } else {
                    text = 'Сообщение'; mediaUrl = null;
                }
            }
            const div = document.createElement('div');
            div.className = 'message ' + (isOwn ? 'own' : '');
            div.dataset.search = (text || '').toLowerCase(); div.dataset.text = (text || '');
            div.dataset.mid = docSnap.id; div.dataset.from = msg.from || '';
            let content = '';
            if (!isOwn && msg.senderName) content += '<div class="message-info">' + escapeHtml(msg.senderName) + '</div>';
            content += await window.buildReplyQuote(msg, convKey);
            if (text) content += '<span>' + window.formatMessageText(text) + '</span>';
            if (mediaUrl) {
                const safe = sanitizeUrl(mediaUrl);
                if (safe && mediaType === 'image') content += `<img class="message-media" src="${escapeAttr(safe)}" style="cursor:pointer" data-full="${escapeAttr(safe)}">`;
                else if (safe && mediaType === 'video_note') content += `<div class="osx-vnote" onclick="window.__playVNote(this)" title="Видеокружок"><video class="osx-vnote-v" playsinline muted loop src="${escapeAttr(safe)}"></video><span class="osx-vnote-p">▶</span></div>`;
                else if (safe && mediaType === 'audio') content += window.__voiceHtml(safe);
                else if (safe && mediaType === 'file') content += `<a href="${escapeAttr(safe)}" download target="_blank" rel="noopener noreferrer" style="color:var(--accent);">📎 Скачать файл</a>`;
            }
            const tstr = (msg.timestamp && msg.timestamp.toDate) ? formatTime(msg.timestamp.toDate()) : '';
            let meta = '<div class="message-meta" style="font-size:10px;opacity:0.6;margin-top:2px;">' + escapeHtml(tstr);
            if (isOwn) meta += ' <span class="read-tick' + (msg.read ? ' seen' : '') + '">' + (msg.read ? '✓✓' : '✓') + '</span>';
            if (msg.forwarded) meta += ' <span class="msg-fwd-label">↪️ переслано</span>'; if (msg.edited) meta += ' <span class="msg-edited">(изменено)</span>';
            if (isOwn && text) meta += ' <button class="msg-del" title="Изменить" onclick="window.editMessage(\'' + docSnap.id + '\')">✏️</button>';
            if (isOwn) meta += ' <button class="msg-del" title="Удалить" onclick="window.deleteMessage(\'' + docSnap.id + '\')">🗑</button>';
            meta += '<span class="msg-actions"><button class="msg-copy-btn" title="Копировать">⧉</button><button class="msg-reply-btn" title="Ответить">↩️</button><button class="msg-react-btn" title="Реакция">😊</button><button class="msg-pin-btn" title="Закрепить">📌</button><button class="msg-fwd-btn" title="Переслать">↪️</button><button class="msg-save-btn" title="В избранное">⭐</button></span>';
            meta += '</div>';
            content += meta;
            content += window.buildReactions(msg);
            div.innerHTML = content;
            { const __md = (msg.timestamp && msg.timestamp.toDate) ? msg.timestamp.toDate() : null; const __dl = __md ? dayLabel(__md) : null; if (__dl && __dl !== __lastDayDM) { __lastDayDM = __dl; const __sep = document.createElement('div'); __sep.className = 'date-sep'; __sep.textContent = __dl; frag.appendChild(__sep); } }
            frag.appendChild(div);
            if (!isOwn && !msg.read) toMarkRead.push(docSnap.ref);
            // Реакции подтягиваем из RTDB после вставки в DOM
            if (window.__osxRenderReactionsFor) __rtReactionTargets.push(docSnap.id);
        }
        const __nearBottom = (messagesContainer.scrollHeight - messagesContainer.scrollTop - messagesContainer.clientHeight) < 160;
        messagesContainer.innerHTML = '';
        messagesContainer.appendChild(frag);
        if (!justLoadedMore && __nearBottom) messagesContainer.scrollTop = messagesContainer.scrollHeight;
        justLoadedMore = false;
        // Реакции из RTDB: рисуем после того, как пузыри уже в DOM
        if (__rtReactionTargets.length && window.__osxRenderReactionsFor) {
            __rtReactionTargets.forEach(function (mid) {
                var el = document.querySelector('.message[data-mid="' + (window.CSS && CSS.escape ? CSS.escape(mid) : mid) + '"]');
                if (el) window.__osxRenderReactionsFor(el, mid);
            });
        }
        if (document.hidden && toMarkRead.length) window.__flashUnread && window.__flashUnread();
        // Прочтение: основная отметка — в RTDB (без квоты). Firestore-поле read
        // обновляем одним пакетом и только когда квота позволяет — не критично.
        if (toMarkRead.length && window.__osxRtdbChat) {
            try { window.__osxRtdbChat.markRead(pid); } catch (e) {}
        }
        toMarkRead.forEach(ref => ref.update({ read: true }).catch(() => {}));
        });
    };
    subscribeMessages();

    chatDocUnsub = db.collection('chats').doc(chatId).onSnapshot(d => {
        const data = d.data() || {};
        const t = data['typing_' + pid];
        const statusEl = document.getElementById('headerStatusText');
        if (!statusEl) return;
        const live = data['liveTyping_' + pid] || '';
        const liveOn = data['liveTypingEnabled_' + pid] === true;
        window.__osxLiveTypingPreview = (!window.__savedChat && liveOn && live) ? live : '';
        const recKind = data['rec_' + pid];
        const recAt = data['recAt_' + pid] || 0;
        const recOn = !window.__savedChat && recKind && (Date.now() - recAt) < 15000;
        if (recOn) {
            // Собеседник прямо сейчас записывает голосовое или видеокружок.
            statusEl.innerHTML = recKind === 'note'
                ? '<span class="osx-rec-status"><i class="osx-rec-mini"></i>записывает видеокружок</span>'
                : '<span class="osx-rec-status"><i class="osx-rec-mini"></i>записывает голосовое</span>';
        }
        else if (!window.__savedChat && ((liveOn && live) || (t && (Date.now() - t) < 4000))) statusEl.innerHTML = '<span class="osx-typing-anim">печатает</span>';
        else { statusEl.innerText = headerStatusBase; window.__osxLiveTypingPreview = ''; }
        if (window.__renderPinBar) window.__renderPinBar(data.pinned || null);
    });

    if (peerDocUnsub) { peerDocUnsub(); peerDocUnsub = null; }
    var typingRtdbUnsub = window.__typingRtdbUnsub || null;
    // Присутствие собеседника — из Realtime Database (без квоты, мгновенно).
    if (!window.__savedChat && window.__osxPresence) {
        try {
            peerDocUnsub = window.__osxPresence.watch(pid, function (p, online) {
                if (window.currentMode !== 'dm' || currentChatWith !== pid) return;
                var ls = (p && p.lastSeen) ? new Date(p.lastSeen) : null;
                headerStatusBase = online ? 'В сети' : osxLastSeenText(ls);
                var el = document.getElementById('headerStatusText');
                if (el && el.innerText.indexOf('печатает') < 0 && el.innerText.indexOf('записывает') < 0) el.innerText = headerStatusBase;
                var hb = document.getElementById('chatHeaderDevBadge');
                if (hb) hb.innerHTML = online ? osxDevBadge({ online: true, device: (p && p.device) || null }) : '';
            });
        } catch (e) { peerDocUnsub = null; }
    }
    if (peerDocUnsub === null) {
        // Запасной путь: документ пользователя (если RTDB недоступна)
        peerDocUnsub = window.__savedChat ? null : db.collection('users').doc(pid).onSnapshot(ud => {
            if (window.currentMode !== 'dm' || currentChatWith !== pid) return;
            const u = ud.data() || {};
            const on = isUserOnline(u);
            const ls = (u.lastSeen && u.lastSeen.toDate) ? u.lastSeen.toDate() : null;
            headerStatusBase = on ? 'В сети' : osxLastSeenText(ls);
            const el = document.getElementById('headerStatusText');
            if (el && el.innerText.indexOf('печатает') < 0) el.innerText = headerStatusBase;
            var __hb = document.getElementById('chatHeaderDevBadge'); if (__hb) __hb.innerHTML = osxDevBadge(u);
        });
    }
    
    // «Печатает…» из Realtime Database (без квоты Firestore)
    if (typingRtdbUnsub) { try { typingRtdbUnsub(); } catch (e) {} typingRtdbUnsub = null; }
    if (!window.__savedChat && window.__osxRtdbChat) {
        typingRtdbUnsub = window.__typingRtdbUnsub = window.__osxRtdbChat.watchTyping(pid, function (active, text) {
            if (window.currentMode !== 'dm' || currentChatWith !== pid) return;
            var el = document.getElementById('headerStatusText');
            if (!el) return;
            if (active) {
                window.__osxLiveTypingPreview = text || '';
                el.innerHTML = '<span class="osx-typing-anim">печатает</span>';
            } else if (el.innerText.indexOf('печатает') >= 0) {
                window.__osxLiveTypingPreview = '';
                el.innerText = headerStatusBase;
            }
        });
    }

    document.querySelectorAll('.chat-item').forEach(el => el.classList.remove('active'));
    const act = document.querySelector(`.chat-item[data-chat-id="${pid}"]`);
    if (act) act.classList.add('active');
    
    pendingFile = null;
    filePreview.classList.remove('show');
    if (window.__restoreDraft) window.__restoreDraft();
    
    if (window.innerWidth <= 768) {
        isSidebarOpen = false;
        sidebar.classList.remove('open');
        sidebarToggle.innerHTML = '<i class="fas fa-bars"></i>';
    }
};
