/* OSANTIX · Список чатов, рендер, поиск пользователей, профиль в сайдбаре
   Модуль выделен из основного скрипта без изменения логики. */
function loadChats() {
    if (!currentUser) return;
    if (chatsUnsubscribe) chatsUnsubscribe();

    chatsList.__osxSig = null;
    chatsList.innerHTML = '<div style="color:var(--text-muted); text-align:center; padding:16px; font-size:13px;">Загрузка...</div>';
    const chatsRef = db.collection('chats').where('participants', 'array-contains', currentUser.uid);
    chatsUnsubscribe = chatsRef.onSnapshot(async snap => {
        const rows = snap.docs.map(doc => {
            const data = doc.data();
            const pid = data.participants.find(p => p !== currentUser.uid);
            if (!pid) return null;
            return { pid: pid, lastMessage: data.lastMessage || 'Новое сообщение', updatedAt: data.updatedAt?.toDate() || new Date(0), enc: true };
        }).filter(Boolean);
        
        const chats = await Promise.all(rows.map(async row => {
            window.__uDocCache = window.__uDocCache || {};
            let uData; { const __c = window.__uDocCache[row.pid]; if (__c && (Date.now() - __c.t) < 45000) { uData = __c.data; } else { try { uData = (await db.collection('users').doc(row.pid).get()).data() || {}; } catch (e) { uData = (__c && __c.data) || {}; } window.__uDocCache[row.pid] = { data: uData, t: Date.now() }; } }
            try{
                if(uData && uData.online===true && !isUserOnline(uData) && !window.__osxHealed){
                    window.__osxHealed={};
                }
                if(uData && uData.online===true && !isUserOnline(uData) && window.__osxHealed && !window.__osxHealed[row.pid]){
                    window.__osxHealed[row.pid]=1;
                    db.collection('users').doc(row.pid).update({ online:false }).catch(function(){});
                }
            }catch(e){}
            return {
                pid: row.pid,
                name: uData.displayName || uData.username || 'Пользователь',
                avatar: uData.photoURL || 'https://placehold.co/42x42/404249/white?text=U',
                lastMessage: await window.__osxDecodePreview(await getConversationKey(row.pid, 0), row.lastMessage),
                updatedAt: row.updatedAt,
                device: uData.device || null,
                showDevice: uData.showDevice !== false,
                // Сырые данные присутствия: статус пересчитывается при каждой перерисовке,
                // иначе «В сети» застывает, пока не придёт новое сообщение.
                uid: row.pid,
                presence: { online: uData.online, lastSeen: uData.lastSeen || null },
                online: isUserOnline(uData),
                lastSeen: uData.lastSeen?.toDate?.() || null
            };
        }));
        window.__chatsCache = chats;
        if (currentChatWith && window.__markChatSeen) window.__markChatSeen(currentChatWith);
        renderChatList();
        watchPeerPresence(rows.map(r => r.pid));
    });
    // Раз в 15 секунд пересчитываем статусы по закешированным данным
    // (окно онлайна истекает само; новых чтений нет).
    if (!window.__osxChatsPresenceTimer) {
        window.__osxChatsPresenceTimer = setInterval(function () {
            try { if (currentUser) renderChatList(); } catch (e) {}
        }, 15000);
    }
}

function renderChatList() {
    if (!currentUser) return;
    const chats = (window.__chatsCache || []).slice();
    const __pins = (function(){ try { return JSON.parse(localStorage.getItem('osantix_pinned_' + currentUser.uid) || '[]'); } catch(e){ return []; } })();
    const __isP = function(id){ return __pins.indexOf(id) >= 0; };
    chats.sort((a, b) => (__isP(b.pid) - __isP(a.pid)) || (b.updatedAt - a.updatedAt));
    const __arch = (function(){ try { return JSON.parse(localStorage.getItem('osantix_archived_' + currentUser.uid) || '[]'); } catch(e){ return []; } })();
    const __isA = function(id){ return __arch.indexOf(id) >= 0; };
    const __showArch = !!window.__showArchived;
    const __q = (window.__chatFilter || '').trim().toLowerCase();
    let __vis = chats.filter(function(c){ return __showArch ? __isA(c.pid) : !__isA(c.pid); });
    if (__q) __vis = __vis.filter(function(c){ return (c.name || '').toLowerCase().includes(__q) || (c.lastMessage || '').toLowerCase().includes(__q); });
    if (window.__activeFolder) { const __fm = (window.__folderMembers ? window.__folderMembers(window.__activeFolder) : []); __vis = __vis.filter(function(c){ return __fm.indexOf(c.pid) >= 0; }); }
    if (window.__renderFolderTabs) window.__renderFolderTabs();
    if (window.__renderArchiveToggle) window.__renderArchiveToggle(__arch.length, __showArch);

    if (__vis.length === 0) {
        chatsList.__osxSig = null;
        chatsList.innerHTML = '<div style="color:var(--text-muted); text-align:center; padding:16px; font-size:13px;">' + (__q ? 'Ничего не найдено' : (__showArch ? 'В архиве пусто' : 'Здесь пока нет чатов')) + '</div>';
        return;
    }

    const __chatHtml = __vis.map(chat => `
            <div class="chat-item" data-chat-id="${chat.pid}" data-name="${escapeAttr(chat.name)}">
                <div class="chat-ava-wrap">${osxDevBadge(chat)}<img class="chat-avatar" src="${chat.avatar}" loading="lazy"></div>
                <div class="chat-info">
                    <div class="chat-name">
                        <span class="cn-ellip">${escapeHtml(chat.name)}</span>
                        <span class="chat-time">${formatTime(chat.updatedAt)}</span>
                        ${window.__unreadBadge(chat)}
                        ${window.__muteIndicator(chat.pid)}
                        <button class="chat-more-btn" data-more="${chat.pid}" title="Ещё" aria-label="Действия с чатом"><i class="fas fa-ellipsis-v"></i></button>
                    </div>
                    <div class="chat-last-message">${escapeHtml(chat.lastMessage.substring(0, 50))}</div>
                    <div class="chat-status-text">${(() => {
                        // Пересчитываем на лету: «В сети» гаснет через 2 минуты без обновлений
                        const p = chat.presence || {};
                        const fresh = isUserOnline({ online: p.online, lastSeen: p.lastSeen });
                        return fresh ? 'В сети' : osxLastSeenText(chat.lastSeen);
                    })()}</div>
                </div>
            </div>
        `).join('');
    if (chatsList.__osxSig !== __chatHtml) { chatsList.__osxSig = __chatHtml; chatsList.innerHTML = __chatHtml; }
    if (currentChatWith) { const __act = chatsList.querySelector('.chat-item[data-chat-id="' + currentChatWith + '"]'); if (__act) __act.classList.add('active'); }
    __bindChatListDelegation();
}

function __bindChatListDelegation() {
    if (!chatsList || chatsList.dataset.clickBound) return;
    chatsList.dataset.clickBound = '1';
    chatsList.addEventListener('click', (e) => {
        const pin = e.target.closest('.chat-pin-btn:not(.chat-arch-btn)');
        if (pin) {
            e.stopPropagation();
            const id = pin.dataset.pin;
            let arr; try { arr = JSON.parse(localStorage.getItem('osantix_pinned_' + currentUser.uid) || '[]'); } catch(er){ arr = []; }
            const i = arr.indexOf(id);
            if (i >= 0) arr.splice(i, 1); else arr.unshift(id);
            try { localStorage.setItem('osantix_pinned_' + currentUser.uid, JSON.stringify(arr)); } catch(er){}
            renderChatList();
            return;
        }
        const arch = e.target.closest('.chat-arch-btn');
        if (arch) {
            e.stopPropagation();
            const id = arch.dataset.arch;
            let arr; try { arr = JSON.parse(localStorage.getItem('osantix_archived_' + currentUser.uid) || '[]'); } catch(er){ arr = []; }
            const i = arr.indexOf(id);
            if (i >= 0) arr.splice(i, 1); else arr.push(id);
            try { localStorage.setItem('osantix_archived_' + currentUser.uid, JSON.stringify(arr)); } catch(er){}
            renderChatList();
            return;
        }
        const mute = e.target.closest('.chat-mute-btn');
        if (mute) {
            e.stopPropagation();
            const id = mute.dataset.mute;
            let arr; try { arr = JSON.parse(localStorage.getItem('osantix_muted_' + currentUser.uid) || '[]'); } catch(er){ arr = []; }
            const i = arr.indexOf(id);
            if (i >= 0) arr.splice(i, 1); else arr.push(id);
            try { localStorage.setItem('osantix_muted_' + currentUser.uid, JSON.stringify(arr)); } catch(er){}
            renderChatList();
            return;
        }
        const fold = e.target.closest('.chat-fold-btn');
        if (fold) { e.stopPropagation(); if (window.__openFolderPicker) window.__openFolderPicker(fold.dataset.fold); return; }
        const more = e.target.closest('.chat-more-btn');
        if (more) { e.stopPropagation(); window.__openChatRowMenu(more.dataset.more, more); return; }
        const item = e.target.closest('.chat-item[data-chat-id]');
        if (item) {
            const pid = item.dataset.chatId;
            const nameEl = item.querySelector('.chat-name');
            const name = item.dataset.name || (nameEl ? nameEl.textContent.replace(/\d{1,2}:\d{2}/g, '').trim() : '');
            const avEl = item.querySelector('.chat-avatar');
            window.openChat(pid, name, avEl ? avEl.src : '');
        }
    });
}
window.renderChatList = renderChatList;
window.loadChats = loadChats;

async function searchUsers(q) {
    if (!q.trim() || !currentUser) { searchResults.innerHTML = ''; return; }
    const __now = Date.now();
    if (!window.__usersCache || (__now - (window.__usersCacheAt || 0)) > 15000) {
        // Первый поиск ждёт загрузки 200 профилей — показываем, что идём, а не «пусто».
        if (!window.__usersCache) searchResults.innerHTML = '<div style="color:var(--text-muted); padding:8px; font-size:12px;">Ищу…</div>';
        if (!window.__usersCachePromise || (__now - (window.__usersCacheAt || 0)) > 15000) {
            window.__usersCachePromise = db.collection('users').limit(200).get()
                .then(s => { window.__usersCache = s; window.__usersCacheAt = Date.now(); return s; })
                .catch(e => { window.__usersCachePromise = null; throw e; });
        }
        window.__usersCache = await window.__usersCachePromise;
    }
    const snap = window.__usersCache;
    const res = [];
    snap.forEach(d => {
        if (d.id === currentUser.uid) return;
        const data = d.data();
        const un = (data.username || '').toLowerCase(),
            dn = (data.displayName || '').toLowerCase();
        if (un.includes(q.toLowerCase()) || dn.includes(q.toLowerCase())) {
            res.push({ id: d.id, ...data });
        }
    });
    if (res.length === 0) { searchResults.innerHTML = '<div style="color:var(--text-muted); padding:8px; font-size:12px;">Не найдено</div>'; return; }
    searchResults.innerHTML = res.map(u => `
        <div class="user-item" data-id="${u.id}">
            <img src="${u.photoURL || 'https://placehold.co/32x32/404249/white?text=U'}">
            <div class="user-info">
                <strong>${escapeHtml(u.displayName || u.username)}</strong>
                <div style="font-size:10px;color:var(--text-muted);">@${escapeHtml(u.username)}</div>
            </div>
            <button class="small-btn" style="padding:2px 10px;font-size:10px;" onclick="window.showUserProfile('${u.id}')">Профиль</button>
        </div>
    `).join('');
}
let __searchDebounce = null;
searchInput.addEventListener('input', e => {
    const v = e.target.value;
    if (__searchDebounce) clearTimeout(__searchDebounce);
    __searchDebounce = setTimeout(() => searchUsers(v), 250);
});


async function loadProfileUI(uid) {
    let data = null;
    try {
        const doc = await db.collection('users').doc(uid).get();
        data = doc.data() || null;
    } catch (e) { console.warn('Профиль не загрузился:', e); }
    if (!data) {
        // Данные недоступны (сеть, права): показываем хотя бы имя из аккаунта,
        // чтобы в шапке и шторке не висели заглушки «OSANTIX / @username».
        try {
            const u = (auth.currentUser) || {};
            const fallbackName = (u.displayName || (u.email || '').split('@')[0] || 'Пользователь');
            const el = document.getElementById('displayNameText');
            if (el && (!el.innerText || el.innerText === 'Загрузка...')) el.innerText = fallbackName;
            const un = document.getElementById('usernameText');
            if (un && un.innerText === '@username') un.innerText = '@' + fallbackName.toLowerCase().replace(/[^a-z0-9]/g, '');
            const av = document.getElementById('avatarImg');
            if (av && !av.getAttribute('src')) av.src = 'https://placehold.co/80x80/5865f2/white?text=' + encodeURIComponent(fallbackName.charAt(0).toUpperCase());
        } catch (e) {}
        hideLoadingScreen();
        return;
    }
    if (data) {
        currentUserData = data;
        try { if (data && data.username) { localStorage.setItem('osantix_last_username', data.username); var __lg = document.getElementById('loadingGreet'); if (__lg) __lg.textContent = '👋 Привет, @' + data.username + '!'; } } catch (e) {}
        document.getElementById('displayNameText').innerText = data.displayName || 'User';
        document.getElementById('usernameText').innerText = '@' + (data.username || 'user');
        document.getElementById('bioText').innerText = data.bio || '';
        document.getElementById('avatarImg').src = data.photoURL || 'https://placehold.co/80x80/5865f2/white?text=U';
        document.getElementById('bannerArea').style.backgroundImage = 'url(' + (data.bannerURL || 'https://placehold.co/400x100/2b2d31/2b2d31') + ')';
        document.getElementById('profileCustomPrefix').innerText = data.customPrefix || '';
        document.getElementById('profileCustomPrefix').style.display = data.customPrefix ? 'inline-block' : 'none';
        document.getElementById('modalDisplayName').value = data.displayName || '';
        document.getElementById('modalUsername').value = data.username || '';
        document.getElementById('modalCustomPrefix').value = data.customPrefix || '';
        document.getElementById('modalBio').value = data.bio || '';
        document.getElementById('profileStatusCircle').className = 'status-circle ' + (isUserOnline(data) ? 'online' : 'offline');
        
        document.title = `OSANTIX - ${data.displayName || 'User'}`;
        
        if (data.photoURL && data.photoURL.startsWith('data:image')) {
            updateFavicon(data.photoURL);
        }
    }
    hideLoadingScreen();
}

/* ===== Меню «⋮» у строки чата (вместо отдельных кнопок) ===== */
window.__openChatRowMenu = function (pid, anchor) {
    if (!pid || !currentUser) return;
    var old = document.getElementById('osxChatRowMenu');
    if (old) old.remove();

    var lsArr = function (key) { try { return JSON.parse(localStorage.getItem(key + currentUser.uid) || '[]'); } catch (e) { return []; } };
    var lsSet = function (key, arr) { try { localStorage.setItem(key + currentUser.uid, JSON.stringify(arr)); } catch (e) {} };
    var isP = lsArr('osantix_pinned_').indexOf(pid) >= 0;
    var isA = lsArr('osantix_archived_').indexOf(pid) >= 0;
    var isM = lsArr('osantix_muted_').indexOf(pid) >= 0;

    var actions = [
        { ic: 'fa-thumbtack', label: isP ? 'Открепить' : 'Закрепить', run: function () { var a = lsArr('osantix_pinned_'); var i = a.indexOf(pid); if (i >= 0) a.splice(i, 1); else a.unshift(pid); lsSet('osantix_pinned_', a); } },
        { ic: 'fa-box-archive', label: isA ? 'Вернуть из архива' : 'В архив', run: function () { var a = lsArr('osantix_archived_'); var i = a.indexOf(pid); if (i >= 0) a.splice(i, 1); else a.push(pid); lsSet('osantix_archived_', a); } },
        { ic: 'fa-folder-open', label: 'В папку…', run: function () { if (window.__openFolderPicker) window.__openFolderPicker(pid); } },
        { ic: isM ? 'fa-bell' : 'fa-bell-slash', label: isM ? 'Включить звук' : 'Без звука', run: function () { var a = lsArr('osantix_muted_'); var i = a.indexOf(pid); if (i >= 0) a.splice(i, 1); else a.push(pid); lsSet('osantix_muted_', a); } }
    ];

    var menu = document.createElement('div');
    menu.id = 'osxChatRowMenu';
    menu.className = 'osx-ctx-menu osx-chat-row-menu';
    menu.innerHTML = actions.map(function (a, i) {
        return '<button type="button" data-i="' + i + '"><span class="ic"><i class="fas ' + a.ic + '"></i></span>' + escapeHtml(a.label) + '</button>';
    }).join('');

    menu.addEventListener('click', function (e) {
        var b = e.target.closest('button[data-i]');
        if (!b) return;
        try { actions[+b.dataset.i].run(); } catch (err) { console.warn('row menu', err); }
        menu.remove();
        renderChatList();
    });

    document.body.appendChild(menu);
    var r = anchor.getBoundingClientRect();
    var mw = menu.offsetWidth, mh = menu.offsetHeight;
    var left = Math.min(r.right - mw, window.innerWidth - mw - 8);
    var top = r.bottom + 6;
    if (top + mh > window.innerHeight - 8) top = Math.max(8, r.top - mh - 6);
    menu.style.left = Math.max(8, left) + 'px';
    menu.style.top = top + 'px';

    setTimeout(function () {
        var close = function (ev) { if (!menu.contains(ev.target)) { menu.remove(); document.removeEventListener('click', close); } };
        document.addEventListener('click', close);
    }, 0);
};

/* ===== Живое присутствие собеседников в списке чатов =====
   Статус берём из Realtime Database (без квоты, гаснет мгновенно).
   Firestore-документ больше не слушаем: это экономит чтения. */
window.__peerPresenceUnsubs = window.__peerPresenceUnsubs || {};
function watchPeerPresence(pids) {
    if (!currentUser) return;
    var unsubs = window.__peerPresenceUnsubs;
    pids.forEach(function (pid) {
        if (!pid || unsubs[pid]) return;
        // RTDB: живая подписка на присутствие собеседника
        if (window.__osxPresence) {
            try {
                unsubs[pid] = window.__osxPresence.watch(pid, function (p /*, online */) {
                    var cached = window.__chatsCache || [];
                    var changed = false;
                    for (var i = 0; i < cached.length; i++) {
                        if (cached[i].pid === pid) {
                            cached[i].presence = { online: (p && p.online), lastSeen: (p && p.lastSeen) || null };
                            cached[i].device = (p && p.device) || null;
                            cached[i].lastSeen = (p && p.lastSeen) ? new Date(p.lastSeen) : null;
                            cached[i].online = !!(p && window.__osxPresence.isOnline(p));
                            changed = true;
                        }
                    }
                    if (changed) { try { renderChatList(); } catch (e) {} }
                });
                if (unsubs[pid]) return;
            } catch (e) { /* падаем в Firestore-ветку ниже */ }
        }
        // Запасной путь, если RTDB недоступна
        try {
            unsubs[pid] = db.collection('users').doc(pid).onSnapshot(function (doc) {
                if (!doc.exists) return;
                var data = doc.data() || {};
                window.__uDocCache = window.__uDocCache || {};
                window.__uDocCache[pid] = { data: data, t: Date.now() };
                var cached = window.__chatsCache || [];
                for (var i = 0; i < cached.length; i++) {
                    if (cached[i].pid === pid) {
                        cached[i].presence = { online: data.online, lastSeen: data.lastSeen || null };
                        cached[i].device = data.device || null;
                        cached[i].showDevice = data.showDevice !== false;
                        cached[i].lastSeen = data.lastSeen && data.lastSeen.toDate ? data.lastSeen.toDate() : null;
                        cached[i].online = isUserOnline(data);
                    }
                }
                renderChatList();
            }, function () { /* нет прав/сети - тихо */ });
        } catch (e) { /* no-op */ }
    });
}
