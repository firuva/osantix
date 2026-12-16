/* OSANTIX · Расширения 1: акцент, блокировки, бэкап ключей, невидимка, глобальный поиск, настройки ч.1
   Модуль выделен из основного скрипта без изменения логики. */
(function OsantixExtensions() {
    'use strict';
    var D = document;
    function $(id) { return D.getElementById(id); }
    function myUid() { return (auth.currentUser && auth.currentUser.uid) || 'anon'; }
    function lsGet(k, def) { try { var v = localStorage.getItem(k); return v === null ? def : v; } catch (e) { return def; } }
    function lsJSON(k, def) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v === null ? def : v; } catch (e) { return def; } }
    function lsSet(k, v) { try { localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); } catch (e) {} }
    function toast(m, ok) { if (window.showToast) window.showToast(m, ok); }
    function esc(s) { return (window.escapeHtml ? window.escapeHtml(s) : String(s == null ? '' : s)); }

    var ACCENT_KEY = 'osantix-accent';
    var ACCENT_PRESETS = ['#5865f2', '#3ba55d', '#eb459e', '#faa61a', '#ed4245', '#1abc9c', '#9b59b6', '#e67e22', '#00b8d4', '#607d8b', '#7c5cff', '#ff7597', '#facc15', '#14b8a6'];
    function clampHex(h) { return /^#?[0-9a-fA-F]{6}$/.test(h || '') ? (h.charAt(0) === '#' ? h : '#' + h) : null; }
    function shade(hex, p) {
        var c = clampHex(hex); if (!c) return hex;
        var r = parseInt(c.substr(1, 2), 16), g = parseInt(c.substr(3, 2), 16), b = parseInt(c.substr(5, 2), 16);
        function adj(x) { return Math.max(0, Math.min(255, Math.round(x + (x * p / 100)))); }
        return '#' + [adj(r), adj(g), adj(b)].map(function (x) { return x.toString(16).padStart(2, '0'); }).join('');
    }
    function applyAccent(color) {
        var c = clampHex(color); if (!c) return;
        D.documentElement.style.setProperty('--accent', c);
        D.documentElement.style.setProperty('--accent-hover', shade(c, -16));
    }
    function resetAccent() {
        try { localStorage.removeItem(ACCENT_KEY); } catch (e) {}
        D.documentElement.style.removeProperty('--accent');
        D.documentElement.style.removeProperty('--accent-hover');
    }
    (function () { var a = lsGet(ACCENT_KEY, null); if (a) applyAccent(a); })();

    function blockedKey() { return 'osantix_blocked_' + myUid(); }
    window.isBlocked = function (u) { return lsJSON(blockedKey(), []).indexOf(u) >= 0; };
    window.toggleBlock = function (u) {
        if (!u) return false;
        var a = lsJSON(blockedKey(), []);
        var i = a.indexOf(u);
        var nowBlocked;
        if (i >= 0) { a.splice(i, 1); nowBlocked = false; toast('Пользователь разблокирован', true); }
        else { a.push(u); nowBlocked = true; toast('🚫 Пользователь заблокирован'); }
        lsSet(blockedKey(), a);
        applyBlockFilter();
        renderBlockedList();
        try { if (window.renderChatList) window.renderChatList(); } catch (e) {}
        return nowBlocked;
    };
    function applyBlockFilter() {
        var list = $('chatsList'); if (!list) return;
        var items = list.querySelectorAll('.chat-item[data-chat-id]');
        for (var i = 0; i < items.length; i++) {
            var peer = items[i].getAttribute('data-chat-id');
            items[i].style.display = (peer && window.isBlocked(peer)) ? 'none' : '';
        }
    }
    (function () {
        var list = $('chatsList'); if (!list || !window.MutationObserver) return;
        var mo = new MutationObserver(function () { applyBlockFilter(); });
        mo.observe(list, { childList: true });
    })();

    (function injectHeaderBlockBtn() {
        var closeBtn = $('closeChatBtn'); if (!closeBtn || !closeBtn.parentNode) return;
        if ($('blockToggleBtn')) return;
        var b = D.createElement('button');
        b.id = 'blockToggleBtn'; b.className = 'close-chat-btn'; b.title = 'Заблокировать собеседника';
        b.style.display = 'none'; b.innerHTML = '<i class="fas fa-ban"></i>';
        b.addEventListener('click', function () {
            if (!window.currentChatWith) return;
            var nb = window.toggleBlock(window.currentChatWith);
            updateHeaderBlockBtn();
            if (nb && window.closeChat) window.closeChat();
        });
        closeBtn.parentNode.insertBefore(b, closeBtn);
    })();
    function updateHeaderBlockBtn() {
        var b = $('blockToggleBtn'); if (!b) return;
        var me = (auth.currentUser && auth.currentUser.uid);
        var isDM = window.currentMode !== 'group' && window.currentChatWith && window.currentChatWith !== me;
        if (!isDM) { b.style.display = 'none'; return; }
        b.style.display = '';
        var blk = window.isBlocked(window.currentChatWith);
        b.title = blk ? 'Разблокировать собеседника' : 'Заблокировать собеседника';
        b.style.color = blk ? 'var(--red)' : '';
    }

    (function wrapOpenChat() {
        if (typeof window.openChat !== 'function' || window.openChat.__osantixWrapped) return;
        var orig = window.openChat;
        window.openChat = function (pid) {
            var me = (auth.currentUser && auth.currentUser.uid);
            if (pid && pid !== me && window.isBlocked(pid)) {
                toast('Пользователь заблокирован. Снимите блокировку, чтобы открыть чат.');
                return;
            }
            var r = orig.apply(this, arguments);
            try { ['osxChannelsModal','osxChViewModal'].forEach(function(id){ var el=document.getElementById(id); if(el) el.classList.remove('active'); }); } catch(e){}
            setTimeout(updateHeaderBlockBtn, 120);
            return r;
        };
        window.openChat.__osantixWrapped = true;
    })();
    (function wrapOpenGroup() {
        if (typeof window.openGroupChat !== 'function' || window.openGroupChat.__osantixWrapped) return;
        var orig = window.openGroupChat;
        window.openGroupChat = function () {
            var r = orig.apply(this, arguments);
            try { ['osxChannelsModal','osxChViewModal'].forEach(function(id){ var el=document.getElementById(id); if(el) el.classList.remove('active'); }); } catch(e){}
            setTimeout(updateHeaderBlockBtn, 120);
            return r;
        };
        window.openGroupChat.__osantixWrapped = true;
    })();

    async function backupKeys() {
        var u = auth.currentUser && auth.currentUser.uid;
        if (!u) { toast('Сначала войдите в аккаунт'); return; }
        if (!OsantixCrypto || !OsantixCrypto.supported) { toast('E2EE недоступен в этом браузере'); return; }
        try {
            var wrapped = lsJSON('osantix_priv_' + u, null);
            var pub = lsJSON('osantix_pub_' + u, null);
            if (!wrapped) { toast('Ключ не найден на этом устройстве'); return; }
            var deviceKey = await OsantixCrypto.getDeviceKey();
            var privJwkStr = await OsantixCrypto.decryptString(deviceKey, wrapped.ciphertext, wrapped.iv);
            var backup = {
                app: 'OSANTIX', kind: 'e2ee-key-backup', version: (typeof APP_VERSION !== 'undefined' ? APP_VERSION : ''),
                uid: u, email: (auth.currentUser.email || ''), exportedAt: new Date().toISOString(),
                publicKeyJwk: pub, privateKeyJwk: JSON.parse(privJwkStr)
            };
            var blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
            var a = D.createElement('a'); a.href = URL.createObjectURL(blob);
            a.download = 'osantix_keys_' + u + '.json';
            D.body.appendChild(a); a.click();
            setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
            toast('🔑 Резервная копия ключей сохранена', true);
        } catch (e) { toast('❌ Не удалось создать резервную копию'); }
    }
    function restoreKeys() {
        var u = auth.currentUser && auth.currentUser.uid;
        if (!u) { toast('Сначала войдите в аккаунт'); return; }
        var inp = D.createElement('input'); inp.type = 'file'; inp.accept = 'application/json,.json';
        inp.onchange = async function (e) {
            var f = e.target.files && e.target.files[0]; if (!f) return;
            try {
                var txt = await f.text();
                var data = JSON.parse(txt);
                if (!data || !data.privateKeyJwk || !data.publicKeyJwk) { toast('❌ Неверный файл ключей'); return; }
                if (data.uid && data.uid !== u && !confirm('Ключи принадлежат другому аккаунту. Всё равно импортировать? Старые сообщения могут стать нечитаемыми.')) return;
                var deviceKey = await OsantixCrypto.getDeviceKey();
                var wrapped = await OsantixCrypto.encryptString(deviceKey, JSON.stringify(data.privateKeyJwk));
                lsSet('osantix_priv_' + u, wrapped);
                lsSet('osantix_pub_' + u, data.publicKeyJwk);
                try {
                    myKeyPair = { privateKey: await OsantixCrypto.importPrivateJwk(data.privateKeyJwk), publicKey: await OsantixCrypto.importPublicJwk(data.publicKeyJwk) };
                    myPublicJwk = data.publicKeyJwk;
                    Object.keys(sharedKeyCache).forEach(function (k) { delete sharedKeyCache[k]; });
                } catch (e2) {}
                try { await db.collection('users').doc(u).set({ publicKeyJwk: JSON.stringify(data.publicKeyJwk) }, { merge: true }); } catch (e3) {}
                toast('🔑 Ключи восстановлены. Перезагрузка…', true);
                setTimeout(function () { location.reload(); }, 1200);
            } catch (err) { toast('❌ Ошибка импорта ключей'); }
        };
        inp.click();
    }

    function invisKey() { return 'osantix_invisible_' + myUid(); }
    function isInvisible() { return lsGet(invisKey(), '0') === '1'; }
    async function setInvisible(on) {
        lsSet(invisKey(), on ? '1' : '0');
        var me = auth.currentUser && auth.currentUser.uid;
        if (on) {
            try { if (typeof presenceInterval !== 'undefined' && presenceInterval) { clearInterval(presenceInterval); presenceInterval = null; } } catch (e) {}
            if (me) { try { await db.collection('users').doc(me).update({ online: false, lastSeen: new Date() }); } catch (e) {} }
            if (!window.__invisGuard) {
                window.__invisGuard = setInterval(function () {
                    if (!isInvisible()) return;
                    try { if (typeof presenceInterval !== 'undefined' && presenceInterval) { clearInterval(presenceInterval); presenceInterval = null; } } catch (e) {}
                    var u = auth.currentUser && auth.currentUser.uid;
                    if (u) db.collection('users').doc(u).update({ online: false }).catch(function () {});
                }, 30000);
            }
            toast('🕶️ Режим невидимки включён', true);
        } else {
            if (window.__invisGuard) { clearInterval(window.__invisGuard); window.__invisGuard = null; }
            if (me) { try { await db.collection('users').doc(me).update(osxPresenceFields()); } catch (e) {} }
            try {
                if (typeof presenceInterval !== 'undefined' && !presenceInterval) {
                    presenceInterval = setInterval(function () {
                        var u = auth.currentUser && auth.currentUser.uid;
                        if (u && !isInvisible()) db.collection('users').doc(u).update(osxPresenceFields()).catch(function () {});
                    }, 35000);
                }
            } catch (e) {}
            toast('Режим невидимки выключен', true);
        }
        updateInvisBtn();
    }
    function updateInvisBtn() {
        var b = $('invisToggleBtn'); if (!b) return;
        var on = isInvisible();
        b.className = 'osx-itoggle' + (on ? ' osx-on' : '');
        b.innerHTML = on ? '🕶️' : '🟢';
        b.title = on ? 'Невидимка включена — нажмите, чтобы выключить' : 'Невидимка выключена — нажмите, чтобы включить';
    }
    try { auth.onAuthStateChanged(function (u) { if (u && isInvisible()) setTimeout(function () { setInvisible(true); }, 2600); }); } catch (e) {}

    function clearAllDrafts() {
        var keys = [];
        for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && k.indexOf('osantix_draft_') === 0) keys.push(k); }
        keys.forEach(function (k) { try { localStorage.removeItem(k); } catch (e) {} });
        toast('Удалено черновиков: ' + keys.length, true);
    }

    function updateTitleUnread() {
        if (!auth.currentUser) return;
        var n = D.querySelectorAll('#chatsList .chat-unread-badge, #groupsList .chat-unread-badge').length;
        var base = D.title.replace(/^\(\d+\)\s*/, '');
        D.title = n > 0 ? '(' + n + ') ' + base : base;
    }
    setInterval(function () { try { if (!D.hidden) updateTitleUnread(); } catch (e) {} }, 3000);

    var __lastNotified = {};
    function initGlobalMsgNotifications() {
        var me = auth.currentUser && auth.currentUser.uid; if (!me) return;
        if (window.__globalMsgUnsub) { try { window.__globalMsgUnsub(); } catch (e) {} }
        var first = true;
        window.__globalMsgUnsub = db.collection('chats').where('participants', 'array-contains', me).onSnapshot(function (snap) {
            snap.docChanges().forEach(async function (ch) {
                if (ch.type === 'removed') return;
                var cid = ch.doc.id; var data = ch.doc.data() || {};
                var upd = (data.updatedAt && data.updatedAt.toDate) ? data.updatedAt.toDate().getTime() : 0;
                if (first) { __lastNotified[cid] = upd; return; }
                if (!upd || upd <= (__lastNotified[cid] || 0)) return;
                __lastNotified[cid] = upd;
                var parts = cid.split('_');
                var peer = null;
                for (var i = 0; i < parts.length; i++) { if (parts[i] !== me) { peer = parts[i]; break; } }
                if (!peer || peer === me) return;
                if (window.isBlocked && window.isBlocked(peer)) return;
                if (window.__isMuted && window.__isMuted(peer)) return;
                if (window.currentChatWith === peer && !D.hidden) return;
                try {
                    var last = await ch.doc.ref.collection('messages').orderBy('timestamp', 'desc').limit(1).get();
                    if (last.empty) return;
                    if ((last.docs[0].data() || {}).from === me) return;
                } catch (e) {}
                try { if (window.__flashUnread) window.__flashUnread(); } catch (e) {}
                if (typeof notificationEnabled !== 'undefined' && notificationEnabled && ('Notification' in window) && Notification.permission === 'granted') {
                    try {
                        var nm = 'Новое сообщение';
                        try { var ud = await db.collection('users').doc(peer).get(); nm = (ud.data() && ud.data().displayName) || nm; } catch (e) {}
                        var __body = '💬 ' + nm; try { var __md = (last && !last.empty) ? last.docs[0].data() : null; var __pv = window.__previewFromMsg ? await window.__previewFromMsg(peer, __md) : ((__md && __md.text) || ''); if (__pv) __body = nm + ': ' + String(__pv).slice(0,120); } catch (e) {} var n = new Notification('OSANTIX', { body: __body, tag: 'osantix_' + cid });
                        n.onclick = function () { try { window.focus(); window.openChat(peer); } catch (e) {} n.close(); };
                    } catch (e) {}
                }
            });
            first = false;
        }, function (err) { console.warn('global msg notif', err); });
    }
    try {
        auth.onAuthStateChanged(function (u) {
            if (u) { setTimeout(function () { try { initGlobalMsgNotifications(); } catch (e) {} }, 2300); }
            else if (window.__globalMsgUnsub) { try { window.__globalMsgUnsub(); } catch (e) {} window.__globalMsgUnsub = null; }
        });
    } catch (e) {}

    var __nameCache = {};
    async function peerName(uid) {
        if (__nameCache[uid]) return __nameCache[uid];
        try { var d = await db.collection('users').doc(uid).get(); var nm = (d.data() && d.data().displayName) || 'Пользователь'; __nameCache[uid] = nm; return nm; }
        catch (e) { return 'Пользователь'; }
    }
    function buildGlobalSearchModal() {
        if ($('globalSearchModal')) return;
        var m = D.createElement('div');
        m.id = 'globalSearchModal'; m.className = 'modal';
        m.innerHTML = '<div class="modal-content" style="max-width:560px;">' +
            '<h2><i class="fas fa-magnifying-glass"></i> Поиск по всем чатам</h2>' +
            '<input type="text" id="globalSearchInput" class="search-input" placeholder="Поиск…" style="width:100%;box-sizing:border-box;margin:6px 0;">' +
            '<div id="globalSearchResults" style="max-height:60vh;overflow-y:auto;display:flex;flex-direction:column;gap:6px;margin-top:6px;"><div style="opacity:0.6;text-align:center;padding:20px;">Введите запрос — ищем в личных чатах и группах (с расшифровкой E2EE на этом устройстве).</div></div>' +
            '<div class="modal-footer"><button id="closeGlobalSearchBtn" class="small-btn">Закрыть</button></div>' +
            '</div>';
        D.body.appendChild(m);
        m.addEventListener('click', function (e) { if (e.target === m) m.classList.remove('active'); });
        $('closeGlobalSearchBtn').addEventListener('click', function () { m.classList.remove('active'); });
        var inp = $('globalSearchInput');
        var t = null;
        inp.addEventListener('input', function () { clearTimeout(t); t = setTimeout(function () { runGlobalSearch(inp.value); }, 350); });
    }
    function openGlobalSearch() { buildGlobalSearchModal(); var m = $('globalSearchModal'); if (m) m.classList.add('active'); var i = $('globalSearchInput'); if (i) { i.value = ''; setTimeout(function () { i.focus(); }, 50); } var r = $('globalSearchResults'); if (r) r.innerHTML = '<div style="opacity:0.6;text-align:center;padding:20px;">Введите запрос — ищем в личных чатах и группах.</div>'; }
    function gsJump(res) {
        var m = $('globalSearchModal'); if (m) m.classList.remove('active');
        try { if (res.type === 'group') window.openGroupChat(res.cid); else window.openChat(res.cid); } catch (e) { toast('Не удалось открыть чат'); return; }
        setTimeout(function () {
            var sel = (window.CSS && CSS.escape) ? CSS.escape(String(res.mid)) : String(res.mid);
            var tgt = D.querySelector('#messagesContainer .message[data-mid="' + sel + '"]');
            if (tgt) { tgt.scrollIntoView({ behavior: 'smooth', block: 'center' }); tgt.classList.add('msg-flash'); setTimeout(function () { tgt.classList.remove('msg-flash'); }, 1600); }
            else toast('Сообщение пока не загружено — прокрутите чат вверх');
        }, 800);
    }
    async function runGlobalSearch(term) {
        var res = $('globalSearchResults'); if (!res) return;
        term = (term || '').trim().toLowerCase();
        if (term.length < 2) { res.innerHTML = '<div style="opacity:0.6;text-align:center;padding:20px;">Введите минимум 2 символа.</div>'; return; }
        var me = auth.currentUser && auth.currentUser.uid;
        if (!me) { res.innerHTML = '<div style="opacity:0.6;text-align:center;padding:20px;">Войдите в аккаунт.</div>'; return; }
        res.innerHTML = '<div style="opacity:0.6;text-align:center;padding:20px;">🔍 Ищем…</div>';
        var out = [];
        try {
            var chatsSnap = await db.collection('chats').where('participants', 'array-contains', me).get();
            for (var ci = 0; ci < chatsSnap.docs.length; ci++) {
                var cd = chatsSnap.docs[ci];
                var parts = cd.id.split('_');
                var peer = null;
                for (var pi = 0; pi < parts.length; pi++) { if (parts[pi] !== me) { peer = parts[pi]; break; } }
                if (!peer) peer = me;
                if (window.isBlocked && window.isBlocked(peer)) continue;
                var key = null; try { key = await getConversationKey(peer); } catch (e) {}
                var nm = (peer === me) ? '⭐ Избранное' : await peerName(peer);
                var msgs = await cd.ref.collection('messages').orderBy('timestamp', 'desc').limit(60).get();
                for (var mi = 0; mi < msgs.docs.length; mi++) {
                    var data = msgs.docs[mi].data();
                    var txt = data.text || '';
                    if (data.enc && key && data.encText) { try { txt = await OsantixCrypto.decryptString(key, data.encText, data.encIv); } catch (e) { txt = ''; } }
                    if (txt && txt.toLowerCase().indexOf(term) >= 0) out.push({ type: 'dm', cid: peer, mid: msgs.docs[mi].id, text: txt, name: nm, when: (data.timestamp && data.timestamp.toDate) ? data.timestamp.toDate() : null });
                }
            }
        } catch (e) { console.warn('global search dm', e); }
        try {
            var gSnap = await db.collection('groups').where('members', 'array-contains', me).get();
            for (var gi = 0; gi < gSnap.docs.length; gi++) {
                var gd = gSnap.docs[gi]; var gdata = gd.data() || {};
                var gkey = null; try { gkey = await getGroupKey(gd.id, gdata); } catch (e) {}
                var gname = '👥 ' + (gdata.name || 'Группа');
                var gmsgs = await gd.ref.collection('messages').orderBy('timestamp', 'desc').limit(60).get();
                for (var gm = 0; gm < gmsgs.docs.length; gm++) {
                    var gdoc = gmsgs.docs[gm].data();
                    var gtxt = gdoc.text || '';
                    if (gdoc.enc && gkey && gdoc.encText) { try { gtxt = await OsantixCrypto.decryptString(gkey, gdoc.encText, gdoc.encIv); } catch (e) { gtxt = ''; } }
                    if (gtxt && gtxt.toLowerCase().indexOf(term) >= 0) out.push({ type: 'group', cid: gd.id, mid: gmsgs.docs[gm].id, text: gtxt, name: gname, when: (gdoc.timestamp && gdoc.timestamp.toDate) ? gdoc.timestamp.toDate() : null });
                }
            }
        } catch (e) { console.warn('global search groups', e); }
        out.sort(function (a, b) { return (b.when ? b.when.getTime() : 0) - (a.when ? a.when.getTime() : 0); });
        if (!out.length) { res.innerHTML = '<div style="opacity:0.6;text-align:center;padding:20px;">Ничего не найдено по запросу «' + esc(term) + '».</div>'; return; }
        res.innerHTML = '';
        out.slice(0, 80).forEach(function (r) {
            var item = D.createElement('div');
            item.className = 'forward-item';
            item.style.cssText = 'display:flex;flex-direction:column;gap:2px;cursor:pointer;text-align:left;';
            var stamp = '';
            if (r.when) { var p = function (n) { return ('0' + n).slice(-2); }; stamp = p(r.when.getDate()) + '.' + p(r.when.getMonth() + 1) + ' ' + p(r.when.getHours()) + ':' + p(r.when.getMinutes()); }
            var preview = r.text.length > 160 ? r.text.slice(0, 160) + '…' : r.text;
            item.innerHTML = '<div style="font-size:12px;opacity:0.7;">' + esc(r.name) + ' · ' + stamp + '</div><div style="white-space:pre-wrap;word-break:break-word;">' + esc(preview) + '</div>';
            item.addEventListener('click', function () { gsJump(r); });
            res.appendChild(item);
        });
    }
    
    (function injectGlobalSearchBtn() {
        var ng = $('newGroupBtn'); if (!ng || !ng.parentNode) return;
        if ($('globalSearchBtn')) return;
        var b = D.createElement('button');
        b.id = 'globalSearchBtn'; b.className = 'new-group-btn';
        b.style.cssText = 'background:var(--bg-tertiary);margin-top:6px;';
        b.innerHTML = '<i class="fas fa-magnifying-glass"></i> Поиск по всем чатам';
        b.addEventListener('click', openGlobalSearch);
        ng.parentNode.insertBefore(b, ng.nextSibling);
    })();

    function renderBlockedList() {
        var box = $('blockedListBox'); if (!box) return;
        var arr = lsJSON(blockedKey(), []);
        if (!arr.length) { box.innerHTML = '<div style="font-size:12px;color:var(--text-muted);">Список пуст.</div>'; return; }
        box.innerHTML = '';
        arr.forEach(function (uid) {
            var row = D.createElement('div');
            row.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 8px;border-radius:8px;background:var(--bg-tertiary);margin-bottom:6px;';
            var label = D.createElement('span'); label.style.cssText = 'font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;'; label.textContent = uid;
            peerName(uid).then(function (nm) { label.textContent = nm; });
            var btn = D.createElement('button'); btn.className = 'small-btn'; btn.textContent = 'Разблокировать';
            btn.addEventListener('click', function () { window.toggleBlock(uid); });
            row.appendChild(label); row.appendChild(btn); box.appendChild(row);
        });
    }

    (function injectSettings() {
        var closeBtn = $('closeSettingsBtn'); if (!closeBtn) return;
        var footer = closeBtn.closest ? closeBtn.closest('.modal-footer') : null;
        if (!footer || !footer.parentNode) return;
        if ($('extSettingsBlock')) return;
        var wrap = D.createElement('div');
        wrap.id = 'extSettingsBlock';
        var swatches = ACCENT_PRESETS.map(function (c) {
            return '<button class="ext-accent-swatch" data-color="' + c + '" title="' + c + '" style="width:26px;height:26px;border-radius:50%;border:2px solid var(--border-color);background:' + c + ';cursor:pointer;"></button>';
        }).join('');
        wrap.innerHTML =
            '<div class="form-group"><label>🎨 Акцентный цвет</label>' +
            '<div style="font-size:12px;color:var(--text-muted);margin:2px 0 8px;">Подберите цвет интерфейса под себя.</div>' +
            '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">' + swatches +
            '<input type="color" id="accentColorInput" value="#5865f2" style="width:34px;height:30px;border:none;background:none;cursor:pointer;" title="Свой цвет">' +
            '<button id="accentResetBtn" class="osx-icon-btn osx-reset-btn" title="Сбросить цвет" aria-label="Сбросить цвет"><i class="fas fa-rotate-left"></i></button></div></div>' +
            '<div class="form-group osx-row-group"><div class="osx-rg-text"><label>🕶️ Приватность статуса</label><div class="osx-rg-desc">В режиме невидимки вы выглядите «не в сети», но можете писать и читать.</div></div><button id="invisToggleBtn" class="osx-itoggle" title="Невидимка">🟢</button></div>' +
            '<div class="form-group"><label>🔑 Резервная копия ключей</label>' +
            '<div style="font-size:12px;color:var(--text-muted);margin:2px 0 8px;">Сохраните ключи, чтобы читать переписку на другом устройстве. Файл храните в надёжном месте.</div>' +
            '<div style="display:flex;flex-direction:column;gap:8px;"><button id="backupKeysBtn" class="small-btn" style="text-align:left;">⬇️ Сохранить копию ключей</button>' +
            '<button id="restoreKeysBtn" class="small-btn" style="text-align:left;">⬆️ Восстановить ключи из файла</button></div></div>' +
            '<div class="form-group"><label>🚫 Заблокированные пользователи</label>' +
            '<div id="blockedListBox" style="margin-top:6px;"></div></div>' +
            '<div class="form-group"><label>🧹 Обслуживание</label>' +
            '<button id="clearDraftsBtn" class="small-btn" style="text-align:left;">Очистить все черновики</button></div>';
        footer.parentNode.insertBefore(wrap, footer);
        
        wrap.querySelectorAll('.ext-accent-swatch').forEach(function (sw) {
            sw.addEventListener('click', function () { var c = sw.getAttribute('data-color'); applyAccent(c); lsSet(ACCENT_KEY, c); });
        });
        var ci = $('accentColorInput');
        if (ci) { var cur = lsGet(ACCENT_KEY, null); if (cur) ci.value = clampHex(cur) || '#5865f2'; ci.addEventListener('input', function () { applyAccent(ci.value); lsSet(ACCENT_KEY, ci.value); }); }
        var rb = $('accentResetBtn'); if (rb) rb.addEventListener('click', function () { resetAccent(); toast('Цвет сброшен', true); });
        var ib = $('invisToggleBtn'); if (ib) ib.addEventListener('click', function () { setInvisible(!isInvisible()); });
        var bk = $('backupKeysBtn'); if (bk) bk.addEventListener('click', backupKeys);
        var rk = $('restoreKeysBtn'); if (rk) rk.addEventListener('click', restoreKeys);
        var cd = $('clearDraftsBtn'); if (cd) cd.addEventListener('click', clearAllDrafts);
        updateInvisBtn();
        renderBlockedList();
        
        var sBtn = $('settingsBtn');
        if (sBtn) sBtn.addEventListener('click', function () { setTimeout(function () { renderBlockedList(); updateInvisBtn(); }, 60); });
    })();

    window.OsantixExt = {
        openGlobalSearch: openGlobalSearch,
        backupKeys: backupKeys,
        restoreKeys: restoreKeys,
        setInvisible: setInvisible,
        isInvisible: isInvisible,
        applyAccent: applyAccent
    };
    console.log('✅ OSANTIX расширения beta 0.2 загружены');
})();
