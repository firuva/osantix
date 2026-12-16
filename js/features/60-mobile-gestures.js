/* OSANTIX · Мобильные жесты и мелочи для телефона
   · свайп вправо по переписке = назад к списку чатов;
   · кнопка «назад» браузера закрывает чат, а не выходит с сайта;
   · анимация появления строк списка;
   · поддерживаем высоту с учётом клавиатуры (visualViewport). */
(function () {
    'use strict';

    function isMobile() { return window.matchMedia('(max-width: 900px)').matches; }

    /* ---------- 1. Свайп вправо: закрыть чат ---------- */
    function bindSwipeBack() {
        var panel = document.getElementById('rightPanel');
        if (!panel || panel.dataset.osxSwipe === '1') return;
        panel.dataset.osxSwipe = '1';

        var startX = 0, startY = 0, tracking = false, dx = 0;
        var THRESHOLD = 72;

        panel.addEventListener('touchstart', function (e) {
            if (!isMobile() || e.touches.length !== 1) return;
            var t = e.touches[0];
            var el = e.target;
            // не мешаем горизонтальным скроллам картинок и галерее
            if (el.closest && el.closest('img, video, audio, .message-media, .lightbox, .osx-ctx-menu')) return;
            startX = t.clientX; startY = t.clientY; tracking = true; dx = 0;
        }, { passive: true });

        panel.addEventListener('touchmove', function (e) {
            if (!tracking) return;
            var t = e.touches[0];
            dx = t.clientX - startX;
            var dy = Math.abs(t.clientY - startY);
            if (dy > Math.abs(dx)) { tracking = false; return; }        // вертикальный скролл
            if (dx > 0 && e.cancelable) e.preventDefault();             // гасим нативный «свайп назад»
            panel.style.transition = 'none';
            panel.style.transform = 'translate3d(' + Math.max(0, dx) + 'px,0,0)';
        }, { passive: false });

        function end() {
            if (!tracking) return;
            tracking = false;
            panel.style.transition = '';
            panel.style.transform = '';
            if (dx > THRESHOLD) {
                var ui = document.getElementById('messengerUI');
                if (ui) ui.classList.remove('chat-open');
                document.body.classList.remove('osx-chat-open');
                if (window.osxBackToChats) window.osxBackToChats();
            }
        }
        panel.addEventListener('touchend', end);
        panel.addEventListener('touchcancel', end);
    }

    /* ---------- 2. Кнопка «назад» закрывает чат ---------- */
    function bindBackButton() {
        var ui = document.getElementById('messengerUI');
        if (!ui || ui.dataset.osxBackBound === '1') return;
        ui.dataset.osxBackBound = '1';

        // при открытии чата кладём «маркер» в историю
        var pushMarker = function () {
            if (!isMobile()) return;
            try { history.pushState({ osxChat: 1 }, ''); } catch (e) {}
        };

        var origOpen = window.openChat;
        if (typeof origOpen === 'function') {
            window.openChat = function () {
                pushMarker();
                return origOpen.apply(this, arguments);
            };
        }

        window.addEventListener('popstate', function () {
            if (!isMobile()) return;
            if (ui.classList.contains('chat-open')) {
                ui.classList.remove('chat-open');
                document.body.classList.remove('osx-chat-open');
            }
        });
    }

    /* ---------- 3. Анимация строк списка ---------- */
    function animateList() {
        var list = document.getElementById('chatsList');
        if (!list || list.dataset.osxAnim === '1') return;
        list.dataset.osxAnim = '1';
        var mo = new MutationObserver(function () {
            if (!list.children.length) return;
            list.classList.remove('osx-list-enter');
            void list.offsetWidth;
            list.classList.add('osx-list-enter');
            setTimeout(function () { list.classList.remove('osx-list-enter'); }, 600);
        });
        mo.observe(list, { childList: true });
    }

    /* ---------- 4. Клавиатура не должна перекрывать ввод ---------- */
    function fixViewport() {
        if (!window.visualViewport) return;
        var apply = function () {
            if (!isMobile()) { document.documentElement.style.removeProperty('--osx-vvh'); return; }
            document.documentElement.style.setProperty('--osx-vvh', window.visualViewport.height + 'px');
        };
        window.visualViewport.addEventListener('resize', apply);
        window.visualViewport.addEventListener('scroll', apply);
        apply();
    }

    function start() {
        if (!isMobile()) return;
        bindSwipeBack();
        bindBackButton();
        animateList();
        fixViewport();
        // элементы могут появиться позже (ленивая инициализация чата)
        setTimeout(bindSwipeBack, 1500);
        setTimeout(bindBackButton, 1500);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', start);
    } else {
        start();
    }
    window.addEventListener('resize', function () {
        if (isMobile()) { bindSwipeBack(); bindBackButton(); }
    });
}());
