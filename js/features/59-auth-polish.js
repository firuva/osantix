/* OSANTIX · Экран входа: логотип, плавающие подписи, «показать пароль», Enter
   Только визуальная полировка; обработчики входа/регистрации остаются
   в js/core/09-auth-profile.js без изменений. */
(function () {
    'use strict';

    var AUTH_SCREEN_ID = 'authScreen';
    var STYLE_LINK_ID = 'osxAuthLook';

    function $(id) { return document.getElementById(id); }

    /** Приводит поле к виду «плавающая подпись + кнопка показать пароль». */
    function decorate(input, labelText, isPassword) {
        if (!input || input.dataset.osxDecorated === '1') return;
        input.dataset.osxDecorated = '1';

        var wrap = document.createElement('div');
        wrap.className = 'osx-fld';

        var label = document.createElement('label');
        label.setAttribute('for', input.id);
        label.textContent = labelText;

        // placeholder нужен непустым для CSS :placeholder-shown
        input.setAttribute('placeholder', ' ');

        input.parentNode.insertBefore(wrap, input);
        wrap.appendChild(input);
        wrap.appendChild(label);

        if (isPassword) {
            var eye = document.createElement('button');
            eye.type = 'button';
            eye.className = 'osx-eye';
            eye.setAttribute('aria-label', 'Показать пароль');
            eye.setAttribute('title', 'Показать пароль');
            eye.innerHTML = '<i class="far fa-eye" aria-hidden="true"></i>';
            eye.addEventListener('click', function () {
                var shown = input.type === 'text';
                input.type = shown ? 'password' : 'text';
                eye.innerHTML = '<i class="far ' + (shown ? 'fa-eye' : 'fa-eye-slash') + '" aria-hidden="true"></i>';
                eye.setAttribute('aria-label', shown ? 'Показать пароль' : 'Скрыть пароль');
            });
            wrap.appendChild(eye);
        }
    }

    /** Добавляет круглый логотип и подзаголовок над полями. */
    function addBranding(card) {
        if (!card || card.dataset.osxBranded === '1') return;
        card.dataset.osxBranded = '1';

        var logo = document.createElement('div');
        logo.className = 'osx-auth-logo';
        logo.setAttribute('aria-hidden', 'true');
        logo.innerHTML = '<i class="fas fa-paper-plane"></i>';

        var sub = document.createElement('div');
        sub.className = 'osx-auth-sub';
        sub.textContent = 'Войдите, чтобы продолжить общение';

        card.insertBefore(sub, card.firstChild);
        card.insertBefore(logo, card.firstChild);

        var h2 = card.querySelector('h2');
        if (h2) {
            h2.setAttribute('aria-label', 'OSANTIX');
            // «✦ Osantix» в заголовке дублирует логотип — оставляем только название
            h2.textContent = 'OSANTIX';
        }
    }

    /** Enter в полях = нажать «Войти». */
    function bindEnter(email, password) {
        function submit() {
            var btn = $('loginBtn');
            if (btn && !btn.disabled) btn.click();
        }
        ['keydown'].forEach(function () {});
        [email, password].forEach(function (input) {
            if (!input || input.dataset.osxEnterBound === '1') return;
            input.dataset.osxEnterBound = '1';
            input.addEventListener('keydown', function (e) {
                if (e.key === 'Enter' && !e.isComposing) {
                    e.preventDefault();
                    submit();
                }
            });
        });
    }

    /** Пока идёт вход — кнопки неактивны (authLoading.active). */
    function watchBusy() {
        var loading = $('authLoading');
        if (!loading || loading.dataset.osxBusyBound === '1') return;
        loading.dataset.osxBusyBound = '1';
        var login = $('loginBtn'), reg = $('registerBtn');
        var sync = function () {
            var busy = loading.classList.contains('active');
            [login, reg].forEach(function (b) {
                if (!b) return;
                b.disabled = busy;
                b.setAttribute('aria-busy', busy ? 'true' : 'false');
            });
            if (busy && login) login.textContent = 'Вход…';
            else if (login) login.textContent = 'Войти';
        };
        new MutationObserver(sync).observe(loading, { attributes: true, attributeFilter: ['class'] });
        sync();
    }

    /** Фокус в первое пустое поле — удобно с телефона. */
    function focusFirst(email, password) {
        if (window.matchMedia && window.matchMedia('(hover: none)').matches) return; // на тач не поднимаем клавиатуру
        if (email && !email.value) email.focus();
        else if (password && !password.value) password.focus();
    }

    function init() {
        var screen = $(AUTH_SCREEN_ID);
        if (!screen) return;

        var email = $('authEmail');
        var password = $('authPassword');
        var card = screen.querySelector('.auth-card');
        if (!card) return;

        addBranding(card);
        decorate(email, 'Email', false);
        decorate(password, 'Пароль', true);
        bindEnter(email, password);
        watchBusy();
        focusFirst(email, password);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
}());
