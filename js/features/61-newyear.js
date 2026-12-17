/* OSANTIX · Новогоднее оформление (системно)
   Включается само в праздничный сезон: весь декабрь и до 14 января.
   После сезона ничего не создаёт. Выключить в сезон можно так:
   localStorage.setItem('osx_newyear', '0'). */
(function () {
    'use strict';
    try {
        if (localStorage.getItem('osx_newyear') === '0') return;
        var now = new Date();
        var m = now.getMonth() + 1, d = now.getDate();
        var inSeason = (m === 12) || (m === 1 && d <= 14);
        if (!inSeason) return;

        document.documentElement.classList.add('osx-newyear');

        function build() {
            if (!document.body || document.getElementById('osxGarland')) return;

            var garland = document.createElement('div');
            garland.id = 'osxGarland';
            garland.className = 'osx-garland';
            garland.setAttribute('aria-hidden', 'true');
            document.body.appendChild(garland);

            // Снег: немного флаконов, чтобы не жечь батарею на телефоне
            var snow = document.createElement('div');
            snow.id = 'osxSnow';
            snow.className = 'osx-snow';
            snow.setAttribute('aria-hidden', 'true');
            var count = window.innerWidth < 900 ? 18 : 34;
            var flakes = ['❄', '❅', '❆', '·', '•', '❄'];
            var html = '';
            for (var i = 0; i < count; i++) {
                var size = 8 + Math.random() * 10;
                var dur = 9 + Math.random() * 14;
                var delay = -Math.random() * dur;
                var left = Math.random() * 100;
                var flake = flakes[(Math.random() * flakes.length) | 0];
                html += '<i style="left:' + left.toFixed(2) + '%;font-size:' + size.toFixed(1) + 'px;' +
                    'opacity:' + (0.35 + Math.random() * 0.5).toFixed(2) + ';' +
                    'animation-duration:' + dur.toFixed(1) + 's;animation-delay:' + delay.toFixed(1) + 's;">' + flake + '</i>';
            }
            snow.innerHTML = html;
            document.body.appendChild(snow);
        }

        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
        else build();
    } catch (e) { /* оформление не должно ломать приложение */ }
})();
