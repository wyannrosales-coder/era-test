/* The fixed corner pieces (emblem, header links, Scroll label, chevron buttons) switch between light and dark type to
   suit what's behind them, the moment a section's edge passes under them.

   What's behind is read from the page itself, nearest first: a solid background on the way up from the point under the
   piece decides; failing that, the section's declared tone (data-bg="light|dark|color", or its theme_on-* class).
   Photos and video count as dark (their sections darken them for white type). The ring's white stage, while it's up,
   counts as light. No pixels are read back from video, which stalled the page while scrolling. */
(function () {
  var sel = ['.header-logo', '.header-nav', '.s-down', '.ep-nav_btns'];
  var html = document.documentElement, els = [];
  function find() { els = sel.map(function (s) { return document.querySelector(s); }).filter(Boolean); }

  // true: light behind (so dark type); false: dark behind
  function lightAt(x, y) {
    // the ring's white stage, once it has mostly come in (before that the dark video still fills the screen)
    if (html.classList.contains('ep-in-ring') && window.__epRing && window.__epRing.t() > 0.5) return true;
    var el = document.elementFromPoint(x, y);
    while (el && el !== html && el !== document.body) {
      var t = el.tagName;
      if (t === 'VIDEO' || t === 'IMG' || t === 'CANVAS') {
        // media: dark, unless its section says otherwise
        var s = el.closest('[data-bg]');
        return !!s && s.getAttribute('data-bg') === 'light' && !el.closest('.ep-rv_win, .ep-fly_pin');
      }
      var bg = el.getAttribute('data-bg');
      if (bg) return bg === 'light';
      var cls = el.classList;
      if (cls.contains('theme_on-light') || cls.contains('theme_on-brand')) return true;
      if (cls.contains('theme_on-dark') || cls.contains('theme_on-color')) return false;
      var cs = getComputedStyle(el), m = cs.backgroundColor.match(/rgba?\(([^)]+)\)/);
      if (cs.backgroundImage && /url\(/.test(cs.backgroundImage)) return false;
      // a painted gradient (e.g. the map's white-to-blue sky): judged by its visible colour stops
      if (cs.backgroundImage && /gradient/.test(cs.backgroundImage)) {
        var stops = cs.backgroundImage.match(/rgba?\([^)]+\)/g) || [], sum = 0, n = 0;
        stops.forEach(function (c) { var q = c.slice(c.indexOf('(') + 1, -1).split(',').map(parseFloat); if ((q.length > 3 ? q[3] : 1) > 0.3) { sum += 0.299 * q[0] + 0.587 * q[1] + 0.114 * q[2]; n++; } });
        if (n) return sum / n > 150;
      }
      if (m) {
        var v = m[1].split(',').map(parseFloat), a = v.length > 3 ? v[3] : 1;
        if (a > 0.6) return 0.299 * v[0] + 0.587 * v[1] + 0.114 * v[2] > 150;
      }
      el = el.parentElement;
      if (el && (el.tagName === 'MAIN' || el.classList.contains('transition-container'))) break;
    }
    // nothing decisive under the point (layers that let the pointer through, such as the full-screen video windows):
    // the section that covers the point decides, by its declared tone
    var secs = document.querySelectorAll('section'), hit = null;
    for (var i = 0; i < secs.length; i++) {
      var r = secs[i].getBoundingClientRect();
      if (r.top <= y && r.bottom > y && r.height > 0) hit = secs[i];        // the last match is the one painted on top
    }
    if (hit) {
      var b = hit.getAttribute('data-bg');
      if (b) return b === 'light';
      if (hit.classList.contains('theme_on-light') || hit.classList.contains('theme_on-brand')) return true;
      if (hit.classList.contains('theme_on-dark') || hit.classList.contains('theme_on-color')) return false;
    }
    return true;
  }

  var applying = false;
  function apply() {
    if (!els.length) find();
    // let the page's own elements, not ours, answer elementFromPoint
    els.forEach(function (e) { e.style.pointerEvents = 'none'; });
    var res = els.map(function (e) {
      var r = e.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return null;
      return lightAt(Math.min(window.innerWidth - 2, Math.max(2, r.left + r.width / 2)), Math.min(window.innerHeight - 2, Math.max(2, r.top + r.height / 2)));
    });
    els.forEach(function (e) { e.style.pointerEvents = ''; });
    applying = true;
    els.forEach(function (e, i) {
      if (res[i] == null) return;
      var want = res[i] ? 'theme_on-light' : 'theme_on-dark';
      if (!e.classList.contains(want)) { e.classList.remove('theme_on-light', 'theme_on-dark', 'theme_on-color'); e.classList.add(want); }
    });
    applying = false;
    // the ring keeps gliding after the scroll stops: look again until it settles
    var rt = window.__epRing ? window.__epRing.t() : 0;
    if (html.classList.contains('ep-in-ring') && rt > 0.02 && rt < 0.98) tick();
  }

  // once a frame while the page moves (the shared frame scheduler), so the switch lands as the edge passes
  var queued = false;
  function tick() { if (!queued) { queued = true; requestAnimationFrame(function () { queued = false; apply(); }); } }
  window.__epFrame.on(tick);
  window.addEventListener('resize', tick);
  window.addEventListener('load', tick);
  // the page's own theming also edits these classes, and the ring coming and going changes what's behind: put ours back
  var mo = new MutationObserver(function () { if (!applying) tick(); });
  setTimeout(function () {
    find();
    els.forEach(function (e) { mo.observe(e, { attributes: true, attributeFilter: ['class'] }); });
    mo.observe(html, { attributes: true, attributeFilter: ['class'] });
    tick();
  }, 600);
  // a safety net while the page settles (late fonts, images), then scrolling alone drives it
  var nT = 0, ivT = setInterval(function () { tick(); if (++nT > 12) clearInterval(ivT); }, 1200);
})();
