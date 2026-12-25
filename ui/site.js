/* KEERAE. Small on purpose: pictures that move only while you can see them, one calm switch, a trailer button and bigger screenshots. */
(function () {
  'use strict';
  var doc = document, root = doc.documentElement;
  function store(v) { try { if (v === undefined) return localStorage.getItem('keerae-calm'); if (v === null) localStorage.removeItem('keerae-calm'); else localStorage.setItem('keerae-calm', v); } catch (e) {} return null; }
  var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches, saver = navigator.connection && navigator.connection.saveData;
  var calm = store() === '1' || (still && store() !== '0');
  root.classList.toggle('calm', calm);

  var loops = [].map.call(doc.querySelectorAll('.loop[data-src]'), function (el) {
    var o = { el: el, v: null, seen: false, off: calm || saver, btn: el.querySelector('.loop-btn') };
    if (o.btn) { o.btn.addEventListener('click', function (e) { e.preventDefault(); o.off = !o.off; sync(o); }); label(o); }
    return o;
  });
  function label(o) { if (!o.btn) return; o.btn.setAttribute('aria-pressed', o.off ? 'true' : 'false'); o.btn.setAttribute('aria-label', o.off ? 'Play the moving picture' : 'Pause the moving picture'); }
  function sync(o) {
    label(o);
    var go = o.seen && !o.off && !doc.hidden;
    if (go && !o.v) {
      var v = o.v = doc.createElement('video');
      v.muted = v.loop = v.playsInline = true; v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true'); v.tabIndex = -1; v.disableRemotePlayback = true;
      v.src = o.el.getAttribute('data-src'); v.style.opacity = 0; v.addEventListener('playing', function () { v.style.opacity = 1; });
      o.el.insertBefore(v, o.el.children[1] || null);
    }
    if (!o.v) return;
    if (go) { var p = o.v.play(); if (p && p.catch) p.catch(function () {}); } else o.v.pause();
  }
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { loops.forEach(function (o) { if (o.el === e.target) { o.seen = e.isIntersecting; sync(o); } }); }); }, { threshold: .25 });
    // Let the page settle first, so the pictures and the text win the race.
    var begin = function () { loops.forEach(function (o) { io.observe(o.el); }); };
    if (doc.readyState === 'complete') begin(); else window.addEventListener('load', begin);
  }
  doc.addEventListener('visibilitychange', function () { loops.forEach(sync); });

  var sw = doc.getElementById('calm');
  if (sw) {
    var show = function () { sw.setAttribute('aria-pressed', calm ? 'true' : 'false'); }; show();
    sw.addEventListener('click', function () { calm = !calm; store(calm ? '1' : (still ? '0' : null)); root.classList.toggle('calm', calm); show(); loops.forEach(function (o) { o.off = calm; sync(o); }); });
  }

  [].forEach.call(doc.querySelectorAll('.trailer'), function (t) {
    var b = t.querySelector('button'); if (!b) return;
    b.addEventListener('click', function () {
      var v = doc.createElement('video'); v.controls = true; v.autoplay = true; v.playsInline = true; v.src = t.getAttribute('data-src'); v.setAttribute('aria-label', t.getAttribute('data-title'));
      loops.forEach(function (o) { o.off = true; sync(o); });
      t.replaceChild(v, b); v.focus(); var p = v.play(); if (p && p.catch) p.catch(function () {});
    });
  });

  var links = doc.querySelectorAll('.shots a'), dlg = null;
  if (window.HTMLDialogElement) [].forEach.call(links, function (a) {
    a.addEventListener('click', function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      if (!dlg) {
        dlg = doc.createElement('dialog'); dlg.className = 'big'; dlg.innerHTML = '<img alt=""><p></p><button type="button" aria-label="Close">\u00d7</button>'; doc.body.appendChild(dlg);
        dlg.addEventListener('click', function (ev) { if (ev.target === dlg || ev.target.tagName === 'BUTTON') dlg.close(); });
      }
      var im = dlg.querySelector('img'), src = a.querySelector('img'); im.src = a.href; im.alt = src.alt; dlg.querySelector('p').textContent = src.alt; dlg.setAttribute('aria-label', 'Screenshot'); dlg.showModal();
    });
  });
})();
