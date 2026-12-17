/* OSANTIX · Мобильная нижняя навигация (таб-бар)
   Экран телефона: Чаты · Контакты · Настройки · Профиль.
   Только на <=900px. На десктопе модуль ничего не создаёт. */
(function () {
    'use strict';

    var TABS = [
        { id: 'chats',    icon: 'fa-comment-dots', label: 'Чаты',      act: 'chats' },
        { id: 'contacts', icon: 'fa-user-friends', label: 'Контакты',  act: 'contacts' },
        { id: 'settings', icon: 'fa-gear',         label: 'Настройки', act: 'settings' },
        { id: 'profile',  icon: 'fa-user',         label: 'Профиль',   act: 'profile' }
    ];

    var bar = null;
    var current = 'chats';

    function isMobile() {
        return window.matchMedia('(max-width: 900px)').matches;
    }

    function $(id) { return document.getElementById(id); }

    function clickHidden(id) {
        var b = $(id);
        if (b) { b.click(); return true; }
        return false;
    }

    function closeChatPane() {
        var ui = $('messengerUI');
        if (ui) ui.classList.remove('chat-open');
        document.body.classList.remove('osx-chat-open');
    }

    function setActive(id) {
        current = id;
        if (!bar) return;
        Array.prototype.forEach.call(bar.querySelectorAll('.osx-tab'), function (b) {
            var on = b.dataset.tab === id;
            b.classList.toggle('active', on);
            b.setAttribute('aria-selected', on ? 'true' : 'false');
        });
    }

    function onTab(id) {
        setActive(id);
        switch (id) {
            case 'chats':
                closeChatPane();
                if (window.osxBackToChats) window.osxBackToChats();
                else {
                    var tb = document.querySelector('#mainTabs .tab-btn[data-tab="chats"]');
                    if (tb) tb.click();
                }
                break;
            case 'contacts':
                closeChatPane();
                if (window.openFriendsPanel) window.openFriendsPanel();
                break;
            case 'settings':
                clickHidden('settingsBtn');
                var sm = $('settingsModal');
                if (sm && !sm.classList.contains('active')) sm.classList.add('active');
                break;
            case 'profile':
                clickHidden('editProfileBtn');
                break;
        }
    }

    function build() {
        if (bar || !isMobile()) return;
        if (!document.body.classList.contains('osx-authed')) return; // только после входа

        bar = document.createElement('nav');
        bar.className = 'osx-tabbar';
        bar.setAttribute('role', 'tablist');
        bar.setAttribute('aria-label', 'Основная навигация');

        bar.innerHTML = TABS.map(function (t) {
            return '<button class="osx-tab" role="tab" data-tab="' + t.id + '" ' +
                'aria-selected="false" aria-label="' + t.label + '">' +
                '<i class="fas ' + t.icon + '" aria-hidden="true"></i>' +
                '<span>' + t.label + '</span>' +
                '<span class="osx-tab-badge" data-badge="' + t.id + '"></span>' +
                '</button>';
        }).join('');

        bar.addEventListener('click', function (e) {
            var b = e.target.closest('.osx-tab');
            if (b) onTab(b.dataset.tab);
        });

        document.body.appendChild(bar);
        setActive(current);
        updateBadge();
    }

    /** Бейдж непрочитанного на вкладке «Чаты». */
    function updateBadge() {
        if (!bar) return;
        var slot = bar.querySelector('[data-badge="chats"]');
        if (!slot) return;
        var n = 0;
        var list = document.getElementById('chatsList');
        if (list) {
            var badges = list.querySelectorAll('.chat-unread-badge');
            Array.prototype.forEach.call(badges, function (b) {
                var v = parseInt((b.textContent || '').replace(/\D/g, ''), 10);
                // в строке чата бейдж может быть точкой без цифры — считаем как 1
                n += (!isNaN(v) && v > 0) ? v : 1;
            });
        }
        slot.textContent = n > 99 ? '99+' : String(n);
        slot.classList.toggle('show', n > 0);
    }

    /** Следим за состоянием приложения: вход, открытый чат, смена темы. */
    function syncState() {
        var auth = $('authScreen');
        var authed = auth ? !auth.classList.contains('active') : false;
        document.body.classList.toggle('osx-authed', authed);

        var ui = $('messengerUI');
        var chatOpen = ui ? ui.classList.contains('chat-open') : false;
        document.body.classList.toggle('osx-chat-open', chatOpen);

        // Стили таб-бара живут только в медиа-запросе <=900px.
        // На широком экране панель надо убирать из DOM, иначе она
        // превращается в серую полосу внизу страницы.
        if (!isMobile()) {
            if (bar) { bar.remove(); bar = null; }
            document.body.classList.remove('osx-has-tabbar');
            return;
        }

        if (authed) { build(); document.body.classList.add('osx-has-tabbar'); }
        else if (bar) { bar.remove(); bar = null; document.body.classList.remove('osx-has-tabbar'); }
    }

    function start() {
        syncState();
        // app-container меняет display/классы асинхронно — следим за DOM
        var mo = new MutationObserver(function () { syncState(); });
        mo.observe(document.documentElement, {
            childList: true, subtree: true, attributes: true,
            attributeFilter: ['class']
        });
        setInterval(function () {
            syncState();
            updateBadge();
        }, 1200);
        window.addEventListener('resize', syncState);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', start);
    } else {
        start();
    }
}());
