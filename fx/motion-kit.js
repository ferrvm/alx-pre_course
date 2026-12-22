/* SPDX-License-Identifier: MIT · Copyright (c) 2026 TaoDX · PeakMind web-design kit */
/* motion-kit.js: Bewegung über Datenattribute, ohne Build-Schritt (Webdesign-Skill von PeakMind).
 *
 *   <script src="fx/motion-kit.js" defer></script>  + <link rel="stylesheet" href="fx/motion-kit.css">
 *
 *   data-reveal="up|fade|scale|left|right"  blendet beim Scrollen ein (data-delay="120" in ms)
 *   data-stagger="80"                       auf dem Eltern-Element: Kinder mit data-reveal nacheinander
 *   data-split                              Überschrift: Wörter blenden einzeln ein
 *   data-parallax="0.15"                    bewegt sich beim Scrollen langsamer/schneller (-0.5 … 0.5)
 *   data-count="9.5" data-decimals="2" data-prefix="" data-suffix=" €"   zählt hoch, Endwert exakt
 *   data-tilt                               neigt sich leicht unter Maus (nur feiner Zeiger)
 *   data-marquee="40"                       Laufband, Sekunden je Durchlauf
 *   data-steps                              Abschnitt mit Schritten: setzt data-active="n" am Abschnitt
 *   data-scroll-progress                    Balken, der den Lesefortschritt zeigt
 *   <html data-smooth>                      weiches Scrollen mit Lenis (wenn fx/lenis geladen ist)
 *
 * Wer „Bewegung reduzieren“ eingestellt hat, sieht alles sofort und ohne Bewegung. Ohne JavaScript ist alles
 * sichtbar: die Klasse .mk setzt erst dieses Skript.
 */
(function () {
  'use strict';
  var doc = document.documentElement;
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  doc.classList.add('mk');
  if (reduced) doc.classList.add('mk-reduced');

  function ready(fn) {
    if (document.readyState !== 'loading') fn(); else document.addEventListener('DOMContentLoaded', fn);
  }

  function splitWords(el) {
    if (el.dataset.splitDone) return;
    el.dataset.splitDone = '1';
    var text = el.textContent;
    el.setAttribute('aria-label', text.trim());
    var parts = text.split(/(\s+)/);
    el.textContent = '';
    var i = 0;
    parts.forEach(function (part) {
      if (/^\s+$/.test(part) || !part) { el.appendChild(document.createTextNode(part)); return; }
      var span = document.createElement('span');
      span.className = 'mk-word';
      span.setAttribute('aria-hidden', 'true');
      span.style.setProperty('--mk-i', i++);
      span.textContent = part;
      el.appendChild(span);
    });
  }

  function formatNumber(value, el) {
    var decimals = parseInt(el.dataset.decimals || '0', 10);
    var lang = doc.lang || 'de';
    var text = new Intl.NumberFormat(lang, { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(value);
    return (el.dataset.prefix || '') + text + (el.dataset.suffix || '');
  }

  function countUp(el) {
    var target = parseFloat(el.dataset.count);
    if (!isFinite(target)) return;
    if (reduced) { el.textContent = formatNumber(target, el); return; }
    var start = performance.now(), duration = 1200;
    function frame(now) {
      var t = Math.min(1, (now - start) / duration);
      var eased = 1 - Math.pow(1 - t, 3);
      el.textContent = formatNumber(t < 1 ? target * eased : target, el);
      if (t < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  ready(function () {
    // Reihenfolge für data-stagger
    document.querySelectorAll('[data-stagger]').forEach(function (parent) {
      var step = parseInt(parent.dataset.stagger || '80', 10);
      parent.querySelectorAll(':scope > [data-reveal]').forEach(function (child, i) {
        if (!child.dataset.delay) child.dataset.delay = String(i * step);
      });
    });
    document.querySelectorAll('[data-split]').forEach(splitWords);
    document.querySelectorAll('[data-reveal]').forEach(function (el) {
      if (el.dataset.delay) el.style.transitionDelay = el.dataset.delay + 'ms';
    });

    // Einblenden, Zählen und Schritte, sobald sichtbar
    var targets = document.querySelectorAll('[data-reveal], [data-split], [data-count]');
    function show(el) {
      el.classList.add('is-in');
      if (el.hasAttribute('data-count') && !el.dataset.counted) { el.dataset.counted = '1'; countUp(el); }
    }
    if (reduced || !('IntersectionObserver' in window)) {
      targets.forEach(show);
    } else {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) { show(entry.target); io.unobserve(entry.target); }
        });
      }, { threshold: 0.15, rootMargin: '0px 0px -5% 0px' });
      targets.forEach(function (el) { io.observe(el); });
    }

    document.querySelectorAll('[data-steps]').forEach(function (section) {
      var steps = section.querySelectorAll('[data-step]');
      if (!('IntersectionObserver' in window)) return;
      var so = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) section.dataset.active = entry.target.dataset.step;
        });
      }, { threshold: 0.6 });
      steps.forEach(function (s) { so.observe(s); });
    });

    // Laufband: Inhalt einmal verdoppeln, damit es nahtlos läuft
    document.querySelectorAll('[data-marquee]').forEach(function (el) {
      if (reduced || el.dataset.marqueeDone) return;
      el.dataset.marqueeDone = '1';
      var track = document.createElement('div');
      track.className = 'mk-marquee-track';
      track.style.animationDuration = (parseFloat(el.dataset.marquee) || 40) + 's';
      while (el.firstChild) track.appendChild(el.firstChild);
      var copy = track.cloneNode(true);
      el.appendChild(track);
      Array.prototype.slice.call(copy.childNodes).forEach(function (n) {
        if (n.nodeType === 1) n.setAttribute('aria-hidden', 'true');   // die Kopie liest kein Screenreader vor
        track.appendChild(n);
      });
    });

    // Neigen unter der Maus
    if (!reduced && window.matchMedia('(pointer: fine)').matches) {
      document.querySelectorAll('[data-tilt]').forEach(function (el) {
        el.addEventListener('pointermove', function (e) {
          var r = el.getBoundingClientRect();
          var x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
          el.style.transform = 'perspective(800px) rotateX(' + (-y * 6) + 'deg) rotateY(' + (x * 6) + 'deg)';
        });
        el.addEventListener('pointerleave', function () { el.style.transform = ''; });
      });
    }

    // Parallaxe und Fortschritt: nur Transformationen, einmal je Bild
    var parallax = reduced ? [] : Array.prototype.slice.call(document.querySelectorAll('[data-parallax]'));
    var progress = document.querySelectorAll('[data-scroll-progress]');
    var queued = false;
    function update() {
      queued = false;
      var vh = window.innerHeight;
      parallax.forEach(function (el) {
        var speed = Math.max(-0.5, Math.min(0.5, parseFloat(el.dataset.parallax) || 0));
        var r = el.getBoundingClientRect();
        var offset = (r.top + r.height / 2 - vh / 2) * speed;
        el.style.transform = 'translate3d(0,' + offset.toFixed(1) + 'px,0)';
      });
      if (progress.length) {
        var max = document.documentElement.scrollHeight - vh;
        var p = max > 0 ? window.scrollY / max : 0;
        progress.forEach(function (bar) { bar.style.transform = 'scaleX(' + p.toFixed(4) + ')'; });
      }
    }
    function queue() { if (!queued) { queued = true; requestAnimationFrame(update); } }
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    update();

    // Weiches Scrollen
    if (!reduced && doc.hasAttribute('data-smooth') && window.Lenis) {
      var lenis = new window.Lenis({ autoRaf: true });
      lenis.on('scroll', queue);
      window.mkLenis = lenis;
    }
  });
})();
