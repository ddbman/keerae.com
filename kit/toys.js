/* KEERAE: the game toys. Each one is a small taste of how its game plays,
   drawn in that game's own colors. KIT.toys[id](host, opts) fills host with a canvas
   and returns { stop }. opts.bg === false skips the toy's own background so the world shows through. */
(function () {
  'use strict';
  var K = window.KIT, TAU = Math.PI * 2, rnd = K.rnd, clamp = K.clamp;
  var PLUM = '#4B3A5A', CREAM = '#FFF6E5';

  // ---------------------------------------------------------- runner
  function runner(host, impl, opts) {
    var cv = document.createElement('canvas');
    cv.className = 'k-toy-canvas k-toy-fade';
    cv.setAttribute('aria-hidden', 'true');
    cv.style.touchAction = 'pan-y';
    host.appendChild(cv);
    var g = cv.getContext('2d'), dpr = Math.min(2, window.devicePixelRatio || 1);
    var S = { W: 0, H: 0, g: g, cv: cv, host: host, opts: opts || {}, t: 0, pointer: null, down: false, dpr: dpr };
    var game = null;
    function size() {
      var w = host.clientWidth, h = host.clientHeight;
      if (!w || !h || (w === S.W && h === S.H)) return;
      S.W = w; S.H = h; cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      cv.style.width = w + 'px'; cv.style.height = h + 'px';
      if (game && game.resize) game.resize(w, h);
    }
    size();
    game = impl(S);
    var ro = window.ResizeObserver ? new ResizeObserver(size) : null; if (ro) ro.observe(host);
    var visible = true, io = window.IntersectionObserver ? new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }) : null; if (io) io.observe(host);
    var raf = 0, last = performance.now(), alive = true;
    function frame(now) {
      if (!alive) return;
      raf = requestAnimationFrame(frame);
      var dt = Math.min(.05, (now - last) / 1000); last = now;
      if (!visible || document.hidden || !S.W) return;
      S.t += dt; game.step(dt);
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, S.W, S.H);
      game.draw(g);
    }
    raf = requestAnimationFrame(frame);
    function at(e) { var r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * S.W / r.width, y: (e.clientY - r.top) * S.H / r.height }; }
    var offs = [];
    function on(t, type, fn, o) { t.addEventListener(type, fn, o); offs.push(function () { t.removeEventListener(type, fn, o); }); }
    on(cv, 'pointerdown', function (e) { e.stopPropagation(); var p = at(e); S.pointer = p; S.down = true; if (game.tap) game.tap(p.x, p.y, e); });
    on(cv, 'pointermove', function (e) { S.pointer = at(e); if (game.move) game.move(S.pointer.x, S.pointer.y, e); });
    on(cv, 'pointerleave', function () { S.pointer = null; });
    on(window, 'pointerup', function () { S.down = false; if (game.up) game.up(); });
    on(window, 'pointercancel', function () { S.down = false; if (game.up) game.up(); });
    on(cv, 'click', function (e) { e.stopPropagation(); });
    on(window, 'keydown', function (e) { if (game.key && !e.metaKey && !e.ctrlKey && game.key(e, true)) e.preventDefault(); });
    on(window, 'keyup', function (e) { if (game.key) game.key(e, false); });
    return {
      canvas: cv, state: S,
      peek: function () { return game.peek ? game.peek() : null; },
      stop: function () {
        alive = false; cancelAnimationFrame(raf); if (ro) ro.disconnect(); if (io) io.disconnect(); offs.forEach(function (f) { f(); }); if (game.stop) game.stop(); cv.remove();
        [].slice.call(host.querySelectorAll('.k-secret')).forEach(function (e) { e.remove(); });
      }
    };
  }

  // ------------------------------------------------- shared drawing
  // Squish in canvas form: the same outline and face as the SVG in kit.js, drawn in its
  // viewBox units. (x, y) is the bottom centre, or the centre when o.center. h is the body's
  // height in px (it is a touch wider than tall).
  var SQP;
  function sqPaths() {
    if (SQP) return SQP;
    var P = function (d) { return new Path2D(d); };
    return (SQP = {
      body: P(K.SQ.body), hi: P(K.SQ.hi),
      smile: P('M56.5 73Q64 80.5 71.5 73'),
      lids: P('M32 57.6Q42 61.2 52 57.6M76 57.6Q86 61.2 96 57.6'), lidFill: P('M31 44H53V57.5Q42 61 31 57.5ZM75 44H97V57.5Q86 61 75 57.5Z'),
      shut: P('M32 55Q42 63 52 55M76 55Q86 63 96 55'),
      joy: P('M32 58Q42 47 52 58M76 58Q86 47 96 58'), grin: P('M53 68Q64 88 75 68Z'), tongue: P('M58.5 78.5Q64 74.5 69.5 78.5Q64 82.5 58.5 78.5Z'),
      squint: P('M33 48L47 55L33 62M95 48L81 55L95 62'),
      xs: P('M35 48L49 62M49 48L35 62M79 48L93 62M93 48L79 62'), wave: P('M53 76Q58.5 70.5 64 76T75 76')
    });
  }
  function oval(g, x, y, rx, ry, fill) { g.fillStyle = fill; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill(); }
  function drawSquish(g, x, y, h, o) {
    o = o || {};
    var mood = o.mood || 'awake', s = h / 100, P = sqPaths(), px = 1 / s, MOUTH = '#7A4A5E';
    g.save(); g.translate(x, y); if (o.rot) g.rotate(o.rot); g.scale((o.sx || 1) * s, (o.sy || 1) * s);
    g.translate(-64, o.center ? -60 : -110);
    g.fillStyle = CREAM; g.fill(P.body);
    g.save(); g.clip(P.body); oval(g, 120, 64, 17, 58, '#E7DDF4'); oval(g, 64, 119, 64, 13, '#EFE7F8'); g.restore();
    g.lineCap = 'round'; g.lineJoin = 'round';
    if (h > 30) { g.strokeStyle = '#fff'; g.lineWidth = 5.5; g.stroke(P.hi); }
    oval(g, 26.5, 73, 9.5, 5.4, 'rgba(246,166,190,.9)'); oval(g, 101.5, 73, 9.5, 5.4, 'rgba(246,166,190,.9)');
    g.strokeStyle = PLUM; g.lineWidth = Math.max(3.6, 1.2 * px);
    if (mood === 'asleep') { g.stroke(P.shut); oval(g, 64, 74, 2.9, 3.4, MOUTH); }
    else if (mood === 'happy') { g.stroke(P.joy); g.fillStyle = MOUTH; g.fill(P.grin); g.lineWidth = Math.max(2.8, px); g.stroke(P.grin); g.fillStyle = '#F6A6BE'; g.fill(P.tongue); }
    else if (mood === 'yawn') { g.stroke(P.squint); oval(g, 64, 78, 7.5, 9.5, MOUTH); g.lineWidth = Math.max(2.8, px); g.stroke(); oval(g, 64, 83.5, 4.4, 2.8, '#F6A6BE'); }
    else if (mood === 'dizzy') { g.stroke(P.xs); g.lineWidth = Math.max(3.2, px); g.stroke(P.wave); }
    else {
      var sur = mood === 'surprised', dr = mood === 'drowsy', lx = (o.look || 0) * 3, ey = sur ? 54 : dr ? 56 : 55, rx = sur ? 9.5 : 8.5, ry = sur ? 12.5 : dr ? 10 : 11;
      g.save(); g.translate(lx, 0);
      for (var e = 42; e <= 86; e += 44) {
        oval(g, e, ey, rx, ry, PLUM);
        if (h > 26 && dr) oval(g, e - 2.5, 61.2, 1.9, 1.9, '#fff');
        else if (h > 26) { oval(g, e - (sur ? 3.6 : 3.2), ey - (sur ? 5.4 : 4.6), sur ? 4 : 3.5, sur ? 4 : 3.5, '#fff'); if (h > 60) oval(g, e + (sur ? 3.6 : 3), ey + (sur ? 6.4 : 5), 1.6, 1.6, '#fff'); }
      }
      g.restore();
      if (dr) { g.fillStyle = CREAM; g.fill(P.lidFill); g.stroke(P.lids); oval(g, 64, 75, 2.8, 3.3, MOUTH); }
      else if (sur) { oval(g, 64, 77, 4.2, 5, MOUTH); g.lineWidth = Math.max(2.4, px); g.stroke(); }
      else { g.lineWidth = Math.max(3.4, 1.1 * px); g.stroke(P.smile); }
    }
    g.lineWidth = Math.max(5, 1.5 * px); g.stroke(P.body);
    g.restore();
  }
  K.drawSquish = drawSquish;

  function star4(g, x, y, r, rot) {
    g.save(); g.translate(x, y); g.rotate(rot || 0); g.beginPath();
    for (var i = 0; i < 4; i++) { var a = i * Math.PI / 2; g.quadraticCurveTo(0, 0, Math.cos(a) * r, Math.sin(a) * r); g.quadraticCurveTo(0, 0, Math.cos(a + Math.PI / 4) * r * .22, Math.sin(a + Math.PI / 4) * r * .22); }
    g.closePath(); g.fill(); g.restore();
  }
  // A real crescent: the disc minus a bite up and to the right, meeting in two clean tips.
  function moon(g, x, y, R) {
    var phi = -.75, d = R * .55, r = R * .82, a = (R * R - r * r + d * d) / (2 * d), h = Math.sqrt(R * R - a * a);
    var al = Math.atan2(h, a), be = Math.atan2(h, a - d);
    g.save(); g.fillStyle = '#FFE9B8'; g.strokeStyle = PLUM; g.lineWidth = Math.max(1.5, R * .12); g.lineJoin = 'round';
    g.beginPath(); g.arc(x, y, R, phi + al, phi - al, false); g.arc(x + d * Math.cos(phi), y + d * Math.sin(phi), r, phi - be, phi + be, true); g.closePath();
    g.fill(); g.stroke(); g.restore();
  }
  function burstBits(list, x, y, n, cols, sp, life) {
    for (var i = 0; i < n; i++) { var a = Math.random() * TAU, v = rnd(sp * .35, sp); list.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - sp * .3, life: life || 1, c: cols[i % cols.length], r: rnd(1.8, 4.2) }); }
  }
  function stepBits(list, dt, grav) {
    for (var j = list.length - 1; j >= 0; j--) { var p = list[j]; p.vy += grav * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt * 1.6; if (p.life <= 0) list.splice(j, 1); }
  }
  function drawBits(g, list) {
    for (var j = 0; j < list.length; j++) { var p = list[j]; g.globalAlpha = Math.max(0, p.life); g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, p.r, 0, TAU); g.fill(); }
    g.globalAlpha = 1;
  }

  // A secret found: a little gold card drops into the toy for a few seconds.
  var STAR_D = 'M0-11Q1.6-1.6 11 0Q1.6 1.6 0 11Q-1.6 1.6-11 0Q-1.6-1.6 0-11Z';
  function secretCard(S, id, line) {
    var r = K.findSecret(id), el = document.createElement('div');
    el.className = 'k-secret'; el.setAttribute('role', 'status');
    el.innerHTML = '<svg class="k-secret-star" viewBox="-12 -12 24 24" aria-hidden="true" focusable="false"><path d="' + STAR_D + '"/></svg><b></b><small></small>';
    el.querySelector('b').textContent = K.SECRETS[id];
    el.querySelector('small').textContent = !r.fresh ? line : r.all ? 'That\u2019s all ' + K.NUM[r.total] + '. Squish is throwing a party up top.' : 'Secret ' + r.n + ' of ' + r.total + '. ' + line;
    var old = S.host.querySelector('.k-secret'); if (old) old.remove();
    S.host.appendChild(el);
    setTimeout(function () { el.classList.add('k-out'); setTimeout(function () { el.remove(); }, 450); }, r.fresh && r.all ? 7000 : 4500);
    return r;
  }

  // ===================================================== SQUISH N POPS
  // Bubbles bounce to the same height every time. Tap one and it splits in two.
  function bubble(g, x, y, R, s, wob, gold) {
    var fill = gold ? '#FFD45E' : s === 3 ? '#A6E9C6' : s === 2 ? '#FFE3A3' : '#F6A6BE';
    var sx = 1 + (wob || 0), sy = 1 - (wob || 0);
    g.save(); g.translate(x, y); g.scale(sx, sy);
    g.fillStyle = CREAM; g.beginPath(); g.arc(0, 0, R * 1.1, 0, TAU); g.fill();
    g.fillStyle = PLUM; g.beginPath(); g.arc(0, 0, R * 1.02, 0, TAU); g.fill();
    g.fillStyle = fill; g.beginPath(); g.arc(0, 0, R * .93, 0, TAU); g.fill();
    g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.ellipse(-R * .4, -R * .42, R * .26, R * .14, -.7, 0, TAU); g.fill();
    if (R >= 9) {
      g.fillStyle = PLUM;
      if (gold) { // the golden one is very pleased with itself
        g.strokeStyle = PLUM; g.lineWidth = Math.max(1.4, R * .07); g.lineCap = 'round';
        g.beginPath(); g.arc(-R * .28, R * .02, R * .13, 1.15 * Math.PI, 1.85 * Math.PI); g.stroke();
        g.beginPath(); g.arc(R * .28, R * .02, R * .13, 1.15 * Math.PI, 1.85 * Math.PI); g.stroke();
        g.fillStyle = 'rgba(246,166,190,.85)'; g.beginPath(); g.ellipse(-R * .5, R * .2, R * .12, R * .07, 0, 0, TAU); g.ellipse(R * .5, R * .2, R * .12, R * .07, 0, 0, TAU); g.fill();
        g.fillStyle = '#7A4A5E'; g.beginPath(); g.moveTo(-R * .17, R * .17); g.quadraticCurveTo(0, R * .5, R * .17, R * .17); g.closePath(); g.fill(); g.stroke();
      } else if (s === 1) { // the little ones look cross about it
        g.lineWidth = Math.max(1.2, R * .1); g.strokeStyle = PLUM; g.lineCap = 'round';
        g.beginPath(); g.moveTo(-R * .42, -R * .22); g.lineTo(-R * .14, -R * .1); g.moveTo(R * .42, -R * .22); g.lineTo(R * .14, -R * .1); g.stroke();
        g.beginPath(); g.arc(-R * .27, R * .05, R * .1, 0, TAU); g.arc(R * .27, R * .05, R * .1, 0, TAU); g.fill();
      } else {
        g.beginPath(); g.ellipse(-R * .28, -R * .02, R * .11, R * .14, 0, 0, TAU); g.fill();
        g.beginPath(); g.ellipse(R * .28, -R * .02, R * .11, R * .14, 0, 0, TAU); g.fill();
        g.fillStyle = '#fff'; g.beginPath(); g.arc(-R * .25, -R * .07, R * .04, 0, TAU); g.arc(R * .31, -R * .07, R * .04, 0, TAU); g.fill();
        g.strokeStyle = PLUM; g.lineWidth = Math.max(1.4, R * .06); g.lineCap = 'round';
        g.beginPath(); g.arc(0, R * .12, R * .16, .2 * Math.PI, .8 * Math.PI); g.stroke();
      }
    }
    g.restore();
  }
  K.drawBubble = bubble;

  function squish(host, opts) {
    return runner(host, function (S) {
      var o = S.opts, bubbles = [], bits = [], stars = [], R, APEX, VX, G = 1100, floor, top = 4, span, cleared = 0;
      var hero = { x: 0, look: 0, mood: 'awake', moodT: 0 };
      function dims() {
        floor = S.H - (o.floor != null ? o.floor : Math.max(16, S.H * .1));
        span = Math.max(110, floor - top);
        var base = clamp(Math.min(S.W * .9, span) * .09, 15, 46);
        R = [0, base * .44, base * .68, base];
        APEX = [0, span * .42, span * .6, span * .8];
        var sc = clamp(S.W / 640, .55, 1.25);
        VX = [0, 122 * sc, 106 * sc, 90 * sc];
        stars = []; for (var i = 0; i < Math.round(S.W * S.H / 5200); i++) stars.push({ x: rnd(0, S.W), y: rnd(0, floor * .85), r: rnd(.5, 1.5), p: rnd(0, TAU) });
        if (!hero.x) hero.x = S.W / 2;
      }
      dims();
      function spawn() {
        bubbles.push({ x: S.W * .28, y: top + R[3] + 6, vx: VX[3], vy: 0, s: 3, w: 0 });
        bubbles.push({ x: S.W * .72, y: top + R[3] + 30, vx: -VX[3], vy: 0, s: 3, w: 0 });
      }
      // The secret: clear the screen and a golden bubble drops in. Pop that too.
      function goldBubble() {
        var x = S.W * rnd(.35, .65);
        bubbles.push({ x: x, y: top + R[3] + 6, vx: (Math.random() < .5 ? -1 : 1) * VX[3] * .8, vy: 0, s: 3, w: 0, gold: true });
        burstBits(bits, x, top + R[3], 16, ['#FFD45E', '#FFF1C4', CREAM], 200); K.sfx('chime');
      }
      spawn();
      return {
        resize: function () { dims(); bubbles.forEach(function (b) { b.x = clamp(b.x, R[b.s], S.W - R[b.s]); b.y = Math.min(b.y, floor - R[b.s]); }); },
        step: function (dt) {
          var ax = K.tilt.live ? K.tilt.x * 600 : 0;
          for (var i = 0; i < bubbles.length; i++) {
            var b = bubbles[i], r = R[b.s];
            if (ax) b.vx = clamp(b.vx + ax * dt, -VX[b.s] * 2.2, VX[b.s] * 2.2);
            b.vy += G * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.w *= Math.pow(.02, dt);
            if (b.y + r > floor) { b.y = floor - r; b.vy = -Math.sqrt(2 * G * Math.max(26, APEX[b.s] - r)); b.w = .12; }
            if (b.x - r < 0) { b.x = r; b.vx = Math.abs(b.vx); }
            if (b.x + r > S.W) { b.x = S.W - r; b.vx = -Math.abs(b.vx); }
          }
          stepBits(bits, dt, 650);
          var tx = S.pointer ? S.pointer.x : S.W / 2;
          hero.x += (clamp(tx, 20, S.W - 20) - hero.x) * Math.min(1, dt * 3);
          var near = null, nd = 1e9;
          bubbles.forEach(function (b) { var d = Math.abs(b.x - hero.x); if (d < nd) { nd = d; near = b; } });
          hero.look += ((near ? clamp((near.x - hero.x) / 120, -1, 1) : 0) - hero.look) * Math.min(1, dt * 6);
          hero.moodT -= dt; if (hero.moodT <= 0) hero.mood = 'awake';
        },
        tap: function (x, y) {
          for (var i = bubbles.length - 1; i >= 0; i--) {
            var b = bubbles[i], r = R[b.s] + (K.touch ? 12 : 5);
            if ((x - b.x) * (x - b.x) + (y - b.y) * (y - b.y) > r * r) continue;
            bubbles.splice(i, 1);
            if (b.gold) {
              for (var k = 0; k < 4; k++) burstBits(bits, b.x + rnd(-.5, .5) * R[3], b.y + rnd(-.5, .5) * R[3], 14, ['#FFD45E', '#FFF1C4', '#FFE08A', CREAM], 360);
              K.sfx('pop', 1); hero.mood = 'happy'; hero.moodT = 2.4;
              secretCard(S, 'squish', 'Every bubble, even the gold one.');
              setTimeout(function () { if (!bubbles.length) spawn(); }, 1800);
              return true;
            }
            burstBits(bits, b.x, b.y, 8 + b.s * 5, [CREAM, '#A6E9C6', '#F6A6BE', PLUM, '#FFE3A3'], 260 + b.s * 40);
            K.sfx('pop', b.s / 3);
            if (b.s > 1) {
              var hop = -Math.sqrt(2 * G * span * .17);
              bubbles.push({ x: b.x - R[b.s] * .3, y: b.y, vx: -VX[b.s - 1], vy: hop, s: b.s - 1, w: .2 });
              bubbles.push({ x: b.x + R[b.s] * .3, y: b.y, vx: VX[b.s - 1], vy: hop, s: b.s - 1, w: .2 });
            }
            hero.mood = 'surprised'; hero.moodT = .35;
            if (!bubbles.length) { cleared++; hero.mood = 'happy'; hero.moodT = 1.3; K.sfx('chime'); setTimeout(function () { if (!bubbles.length) goldBubble(); }, 1000); }
            return true;
          }
          return false;
        },
        draw: function (g) {
          if (o.bg !== false) {
            var gr = g.createLinearGradient(0, 0, 0, S.H); gr.addColorStop(0, '#13152A'); gr.addColorStop(1, '#2A2348');
            g.fillStyle = gr; g.fillRect(0, 0, S.W, S.H);
            g.fillStyle = '#FFF6E5';
            for (var i = 0; i < stars.length; i++) { var st = stars[i]; g.globalAlpha = .35 + .4 * Math.sin(S.t * 1.6 + st.p); g.beginPath(); g.arc(st.x, st.y, st.r, 0, TAU); g.fill(); }
            g.globalAlpha = 1;
            moon(g, S.W - Math.min(70, S.W * .12), Math.min(48, S.H * .14), clamp(S.H * .07, 9, 22));
          }
          if (o.floorBar !== false) {
            g.fillStyle = 'rgba(201,184,240,.5)'; g.fillRect(0, floor, S.W, 3);
            g.fillStyle = 'rgba(201,184,240,.18)'; g.fillRect(0, floor + 3, S.W, S.H - floor);
          }
          for (var j = 0; j < bubbles.length; j++) {
            var bb = bubbles[j];
            if (bb.gold) { // a warm glow, and sparkles circling the golden one
              var gg = g.createRadialGradient(bb.x, bb.y, R[3] * .8, bb.x, bb.y, R[3] * 2.1);
              gg.addColorStop(0, 'rgba(255,212,94,.45)'); gg.addColorStop(1, 'rgba(255,212,94,0)');
              g.fillStyle = gg; g.beginPath(); g.arc(bb.x, bb.y, R[3] * 2.1, 0, TAU); g.fill();
              g.fillStyle = '#FFE08A';
              for (var q = 0; q < 4; q++) { var qa = S.t * 1.4 + q * TAU / 4; star4(g, bb.x + Math.cos(qa) * R[3] * 1.55, bb.y + Math.sin(qa) * R[3] * 1.55, R[3] * (.3 + .1 * Math.sin(S.t * 5 + q)), S.t); }
            }
            bubble(g, bb.x, bb.y, R[bb.s], bb.s, bb.w, bb.gold);
          }
          drawBits(g, bits);
          drawSquish(g, hero.x, floor + 1, clamp(R[3] * 1.6, 22, 60), { mood: hero.mood, look: hero.look });
        },
        peek: function () { return { bubbles: bubbles, R: R, cleared: cleared }; }
      };
    }, opts);
  }

  // ===================================================== INTO EMBER DEPTHS
  // Three bosses from the game's own sprites wake up and fire rings, spirals and aimed shots.
  function ember(host, opts) {
    return runner(host, function (S) {
      var o = S.opts, sheet = K.img('ember-bosses-cells.png'), CELL = 69, shots = [], embers = [], bosses = [], wakeT = .7, lastPew = 0;
      // The secret: the cursor (or a finger held down) is the player. Twenty seconds in the arena without a scratch.
      var dodge = { t: 0, hit: 0, calm: 0 }, sparks = [];
      S.cv.style.cursor = 'none';
      function player() {
        if (!S.pointer || (K.touch && !S.down)) return null;
        return K.touch ? { x: S.pointer.x, y: Math.max(8, S.pointer.y - 44) } : S.pointer;
      }
      function untouchable() {
        dodge.t = 0; dodge.calm = 4.5; wakeT = 4.5;
        shots.forEach(function (q) { burstBits(sparks, q.x, q.y, 2, ['#FFB347', '#FF7A2F', '#FFE08A'], 70, 1.4); });
        shots.length = 0;
        bosses.forEach(function (b) { b.spiral = null; b.flash = .6; });
        secretCard(S, 'ember', 'Twenty seconds without a scratch. They need a nap.');
      }
      var COLS = ['#FF7A2F', '#FFB347', '#A06BFF', '#5FE0FF', '#FF4D6D'];
      var cells = []; for (var c = 0; c < 34; c++) cells.push(c); // ember-bosses-cells.png holds 34 of them, 11 to a row
      cells.sort(function () { return Math.random() - .5; });
      function layout() {
        var n = S.W < 360 ? 2 : 3, sc = Math.max(1, Math.floor(Math.min(S.W / (n * 92), S.H / 190)));
        var keep = bosses.slice();
        bosses = [];
        for (var i = 0; i < n; i++) {
          var b = keep[i] || { cell: cells[i], t: .9 + i * .35, flash: 0, kind: ['ring', 'spiral', 'aim'][i % 3], spiral: null, bob: rnd(0, TAU), shake: 0 };
          b.x = S.W * (n === 2 ? (.3 + i * .4) : (.2 + i * .3)); b.y = S.H * .32; b.sc = sc; b.size = CELL * sc;
          bosses.push(b);
        }
      }
      layout();
      function shoot(x, y, a, sp, col) { if (shots.length < 650) shots.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 6, c: col, r: rnd(2.6, 3.9) }); }
      function fire(b, kind) {
        var col = K.pick(COLS), sp = clamp(S.H / 3, 90, 170);
        b.flash = .3; b.shake = .18;
        if (kind === 'ring') { var n = 16, off = Math.random() * TAU; for (var i = 0; i < n; i++) shoot(b.x, b.y, off + i * TAU / n, sp, col); }
        else if (kind === 'spiral') b.spiral = { left: 24, ang: Math.random() * TAU, every: .05, acc: 0, col: col };
        else { var p = player() || S.pointer || { x: S.W / 2, y: S.H * .92 }, a0 = Math.atan2(p.y - b.y, p.x - b.x); for (var j = -2; j <= 2; j++) shoot(b.x, b.y, a0 + j * .13, sp * 1.6, col); }
        var now = performance.now(); if (now - lastPew > 150) { K.sfx('pew'); lastPew = now; }
      }
      for (var e = 0; e < 26; e++) embers.push({ x: rnd(0, 1), y: rnd(0, 1), v: rnd(.02, .07), s: Math.random() < .3 ? 3 : 2 });
      return {
        resize: layout,
        step: function (dt) {
          wakeT -= dt;
          for (var i = 0; i < bosses.length; i++) {
            var b = bosses[i];
            b.bob += dt * 1.6; b.flash = Math.max(0, b.flash - dt); b.shake = Math.max(0, b.shake - dt);
            if (wakeT > 0) continue;
            b.t -= dt;
            if (b.t <= 0) { fire(b, b.kind); b.kind = K.pick(['ring', 'spiral', 'aim']); b.t = rnd(1.2, 2); }
            if (b.spiral) {
              b.spiral.acc += dt;
              while (b.spiral.acc >= b.spiral.every && b.spiral.left > 0) {
                b.spiral.acc -= b.spiral.every; b.spiral.left--; b.spiral.ang += .42;
                var sp = clamp(S.H / 2.6, 100, 190);
                shoot(b.x, b.y, b.spiral.ang, sp, b.spiral.col); shoot(b.x, b.y, b.spiral.ang + Math.PI, sp, b.spiral.col);
              }
              if (b.spiral.left <= 0) b.spiral = null;
            }
          }
          for (var j = shots.length - 1; j >= 0; j--) {
            var s = shots[j]; s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
            if (s.life <= 0 || s.x < -20 || s.x > S.W + 20 || s.y < -20 || s.y > S.H + 20) shots.splice(j, 1);
          }
          embers.forEach(function (m) { m.y -= m.v * dt; if (m.y < -.02) { m.y = 1.02; m.x = Math.random(); } });
          var pl = player();
          dodge.hit = Math.max(0, dodge.hit - dt); dodge.calm = Math.max(0, dodge.calm - dt);
          if (!pl || wakeT > 0 || dodge.calm > 0) dodge.t = 0;
          else {
            var hitR = K.touch ? 9 : 5, hit = false;
            for (var h = shots.length - 1; h >= 0; h--) {
              var q = shots[h], qx = q.x - pl.x, qy = q.y - pl.y, rr = q.r + hitR;
              if (qx * qx + qy * qy < rr * rr) { hit = true; burstBits(sparks, q.x, q.y, 5, [q.c, '#FFF4E0'], 120, .8); shots.splice(h, 1); }
            }
            if (hit) { dodge.t = 0; dodge.hit = .45; K.sfx('blip'); }
            else { dodge.t += dt; if (dodge.t >= 20) untouchable(); }
          }
          stepBits(sparks, dt, -50);
        },
        tap: function (x, y) {
          for (var i = 0; i < bosses.length; i++) {
            var b = bosses[i];
            if (Math.abs(x - b.x) < b.size * .6 && Math.abs(y - b.y) < b.size * .6) { wakeT = 0; fire(b, 'ring'); fire(b, 'aim'); return true; }
          }
          return false;
        },
        draw: function (g) {
          if (o.bg !== false) {
            var gr = g.createLinearGradient(0, 0, 0, S.H); gr.addColorStop(0, '#170E26'); gr.addColorStop(1, '#0A0812');
            g.fillStyle = gr; g.fillRect(0, 0, S.W, S.H);
          }
          for (var m = 0; m < embers.length; m++) {
            var em = embers[m]; g.globalAlpha = .35 + .5 * Math.sin(S.t * 3 + m);
            g.fillStyle = m % 3 ? '#FF7A2F' : '#FFB347'; g.fillRect(Math.round(em.x * S.W), Math.round(em.y * S.H), em.s, em.s);
          }
          g.globalAlpha = 1;
          g.imageSmoothingEnabled = false;
          for (var i = 0; i < bosses.length; i++) {
            var b = bosses[i], dx = b.shake ? rnd(-3, 3) : 0, by = b.y + Math.sin(b.bob) * 4;
            g.fillStyle = 'rgba(255,122,47,' + (.1 + b.flash).toFixed(2) + ')';
            g.beginPath(); g.ellipse(b.x, by + b.size * .48, b.size * .42, b.size * .08, 0, 0, TAU); g.fill();
            if (sheet.complete && sheet.naturalWidth) {
              var col = b.cell % 11, row = Math.floor(b.cell / 11);
              if (wakeT > 0) g.globalAlpha = .55;
              g.drawImage(sheet, col * CELL, row * CELL, CELL, CELL, Math.round(b.x - b.size / 2 + dx), Math.round(by - b.size / 2), b.size, b.size);
              g.globalAlpha = 1;
            }
            if (wakeT > 0) { g.fillStyle = '#C9B8F0'; g.font = '700 ' + Math.round(12 + b.sc * 3) + 'px DynaPuff, sans-serif'; g.fillText('z', b.x + b.size * .4, by - b.size * .4 - Math.sin(S.t * 3) * 3); }
          }
          g.imageSmoothingEnabled = true;
          g.globalCompositeOperation = 'lighter';
          for (var j = 0; j < shots.length; j++) {
            var s = shots[j];
            g.globalAlpha = .28; g.fillStyle = s.c; g.beginPath(); g.arc(s.x, s.y, s.r * 2.3, 0, TAU); g.fill();
            g.globalAlpha = 1; g.beginPath(); g.arc(s.x, s.y, s.r, 0, TAU); g.fill();
            g.fillStyle = '#FFF4E0'; g.beginPath(); g.arc(s.x, s.y, s.r * .45, 0, TAU); g.fill();
          }
          drawBits(g, sparks);
          g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
          var pl = player();
          if (pl) { // you: a little cream heart of a dot, and a gold ring that fills as you last
            var pr = K.touch ? 7 : 5;
            if (dodge.hit > 0) { g.strokeStyle = 'rgba(255,77,109,' + Math.min(1, dodge.hit * 2.2).toFixed(2) + ')'; g.lineWidth = 3; g.beginPath(); g.arc(pl.x, pl.y, pr + (.45 - dodge.hit) * 50, 0, TAU); g.stroke(); }
            g.fillStyle = 'rgba(255,246,229,.22)'; g.beginPath(); g.arc(pl.x, pl.y, pr * 2.2, 0, TAU); g.fill();
            g.fillStyle = CREAM; g.beginPath(); g.arc(pl.x, pl.y, pr, 0, TAU); g.fill();
            g.fillStyle = '#F6A6BE'; g.beginPath(); g.arc(pl.x, pl.y, pr * .55, 0, TAU); g.fill();
            if (dodge.t > 2) { g.strokeStyle = '#FFE08A'; g.lineWidth = 2.5; g.lineCap = 'round'; g.beginPath(); g.arc(pl.x, pl.y, pr * 2.7, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, dodge.t / 20)); g.stroke(); }
          }
        },
        peek: function () { return { shots: shots, bosses: bosses, dodge: dodge, wake: function () { return wakeT; } }; }
      };
    }, opts);
  }

  // ===================================================== RATTLECUP
  // The Vault (the game's look since its Floor Show): velvet that changes colour as the table heats up,
  // three faces in gilt frames, a candle (which is you, and a little bit alive), five bone dice, the claim in gold.
  var VAULT = {
    jewel: ['#0B4A3D', '#123B78', '#3D1B7A', '#741237', '#7A400A'],   // emerald, sapphire, amethyst, ruby, topaz
    heat: ['#2FE0A8', '#3F8CFF', '#B05CFF', '#FF3B6A', '#FFC04A'],
    seat: { you: '#FFE2A0', rock: '#5B8CFF', peacock: '#21D4C4', owl: '#FFB52E', king: '#C45BFF' },
    cast: { rock: 0, peacock: 1, owl: 2, king: 3 }, cellW: 280, cellH: 350,
    gold: '#F5C84B', blood: '#FF3B5C', dark: '#1D0E06',
    confetti: ['#18D38B', '#2F7DFF', '#A65CFF', '#FF3B5C', '#FFB31F', '#F5C84B', '#F4ECDC']
  };
  var SLAM = '"Fraunces Black", Georgia, "Times New Roman", serif';
  function rgb(h) { var n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function ramp(list, t) { t = clamp(t, 0, 1) * (list.length - 1); var i = Math.min(list.length - 2, Math.floor(t)); return mix(rgb(list[i]), rgb(list[i + 1]), t - i); }
  function rgba(c, a) { return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + (a == null ? 1 : Math.max(0, +a).toFixed(3)) + ')'; }
  function darker(c, k) { return [c[0] * k, c[1] * k, c[2] * k]; }
  function lighter(c, k) { return mix(c, [255, 255, 255], k); }
  function outBack(u) { var c = 1.7; u = clamp(u, 0, 1) - 1; return 1 + (c + 1) * u * u * u + c * u * u; }
  function outQuart(u) { u = 1 - clamp(u, 0, 1); return 1 - u * u * u * u; }
  // A soft ellipse of light.
  function glowE(g, x, y, rx, ry, c, a) {
    if (!(a > 0) || rx <= 0 || ry <= 0) return;
    g.save(); g.translate(x, y); g.scale(1, ry / rx);
    var gr = g.createRadialGradient(0, 0, 0, 0, 0, rx);
    gr.addColorStop(0, rgba(c, a)); gr.addColorStop(.45, rgba(c, a * .42)); gr.addColorStop(1, rgba(c, 0));
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, rx, 0, TAU); g.fill(); g.restore();
  }
  // The velvet's nap: a small tile of soft noise, laid over the room in overlay.
  var napTile = null;
  function napCanvas() {
    if (napTile) return napTile;
    var c = document.createElement('canvas'); c.width = c.height = 96;
    var x = c.getContext('2d'), id = x.createImageData(96, 96), s = 7;
    for (var i = 0; i < id.data.length; i += 4) { s = (s * 16807) % 2147483647; var v = s % 256; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 26; }
    x.putImageData(id, 0, 0);
    return (napTile = c);
  }
  // The room itself: the jewel of the moment, lit from the middle. Still, so the dream can cache it.
  function vaultRoom(g, x, y, w, h, heat) {
    var jewel = ramp(VAULT.jewel, heat), cx = x + w / 2, cy = y + h * .42, big = Math.max(w, h);
    var gr = g.createRadialGradient(cx, cy, big * .04, cx, cy + h * .06, big * .86);
    gr.addColorStop(0, rgba(lighter(jewel, .14 + heat * .06))); gr.addColorStop(.55, rgba(jewel)); gr.addColorStop(1, rgba(darker(jewel, .3)));
    g.fillStyle = gr; g.fillRect(x, y, w, h);
    try { g.save(); g.globalCompositeOperation = 'overlay'; g.fillStyle = g.createPattern(napCanvas(), 'repeat'); g.fillRect(x, y, w, h); } catch (e) {}
    g.restore();
  }
  // What moves in it: slow caustic light, the lamp over the table, and the heat rising off the floor.
  function vaultLight(g, x, y, w, h, heat, t, inten) {
    var cc = mix(rgb('#9FF6E4'), rgb('#FFE0A0'), heat), hc = ramp(VAULT.heat, heat), k = inten == null ? 1 : inten;
    g.save(); g.globalCompositeOperation = 'lighter';
    for (var i = 0; i < 4; i++) {
      var ph = t * (.18 + i * .04) + i * 1.9;
      glowE(g, x + w * (.5 + Math.sin(ph) * .4), y + h * (.14 + i * .25) + Math.cos(ph * .7) * h * .05,
        w * (.34 + .09 * Math.sin(ph * 1.3)), h * .075, cc, (.07 + heat * .06) * k);
    }
    glowE(g, x + w / 2, y + h * .4, w * .6, h * .5, mix(rgb('#FFF1C8'), hc, .4), (.15 + heat * .2) * k);
    glowE(g, x + w / 2, y + h * 1.04, w * .72, h * .38, hc, heat * .34 * k);
    g.restore();
  }
  function vaultSparkle(g, x, y, w, h, t, n, inten) {
    var k = inten == null ? 1 : inten;
    for (var i = 0; i < n; i++) {
      var sx = (i * .6180339 + .13) % 1, sy = (i * .3819 + .71) % 1, sp = 6 + (i % 5) * 2;
      var yy = (((sy * h - t * sp) % h) + h) % h, tw = Math.max(0, Math.sin(t * (1.5 + (i % 4) * .5) + i));
      if (tw < .05) continue;
      g.globalAlpha = .42 * tw * k; g.fillStyle = i % 3 ? '#FFE9B0' : '#BFF7FF';
      star4(g, x + sx * w, y + yy, 2 + 4.5 * tw, 0);
    }
    g.globalAlpha = 1;
  }
  // A bone die. The one is wild, so it wears the gold ring the game gives it.
  function vaultDie(g, x, y, D, ang, v, o) {
    o = o || {};
    var h = D / 2, r = D * .22;
    g.save(); g.translate(x, y); g.rotate(ang || 0);
    if (o.glow) glowE(g, 0, 0, D * 1.15, D * 1.15, rgb('#FFD45E'), .6 * o.glow);
    g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = D * .28; g.shadowOffsetY = D * .1;
    g.beginPath(); g.moveTo(-h + r, -h); g.arcTo(h, -h, h, h, r); g.arcTo(h, h, -h, h, r); g.arcTo(-h, h, -h, -h, r); g.arcTo(-h, -h, h, -h, r); g.closePath();
    var gr = g.createLinearGradient(0, -h, 0, h); gr.addColorStop(0, o.glow ? '#FFFBF0' : '#FFF8EA'); gr.addColorStop(1, '#E4D6BA');
    g.fillStyle = gr; g.fill(); g.shadowColor = 'transparent';
    g.lineWidth = Math.max(1, D * .045); g.strokeStyle = 'rgba(146,104,44,.7)'; g.stroke();
    if (v === 1 && o.wild !== false) {
      g.strokeStyle = VAULT.gold; g.lineWidth = Math.max(1.2, D * .065); g.beginPath(); g.arc(0, 0, D * .22, 0, TAU); g.stroke();
      g.fillStyle = '#C9921F'; g.beginPath(); g.arc(0, 0, D * .1, 0, TAU); g.fill();
    } else {
      g.fillStyle = '#2A1B10';
      PIPS[v].forEach(function (q) { g.beginPath(); g.arc(q[0] * D * .25, q[1] * D * .25, D * .085, 0, TAU); g.fill(); });
    }
    g.restore();
  }
  // Words slammed down the way the game does it: Fraunces, a gold edge, a dark outline, a glow.
  function vaultSlam(g, text, x, y, size, col, a, o) {
    if (!(a > 0)) return 0;
    o = o || {};
    var c = rgb(col);
    g.save(); g.globalAlpha *= a; g.textAlign = o.align || 'center'; g.textBaseline = 'middle';
    g.font = Math.round(size) + 'px ' + SLAM; g.lineJoin = 'round';
    if (g.letterSpacing !== undefined) g.letterSpacing = (o.track || 0) + 'px';
    var w = g.measureText(text).width;
    g.shadowColor = rgba(c, .7); g.shadowBlur = size * .3;
    g.strokeStyle = VAULT.dark; g.lineWidth = size * .19; g.strokeText(text, x, y);
    g.shadowColor = 'transparent';
    g.strokeStyle = VAULT.gold; g.lineWidth = size * .07; g.strokeText(text, x, y);
    var gr = g.createLinearGradient(0, y - size * .42, 0, y + size * .38);
    gr.addColorStop(0, rgba(lighter(c, .62))); gr.addColorStop(.55, rgba(c)); gr.addColorStop(1, rgba(darker(c, .7)));
    g.fillStyle = gr; g.fillText(text, x, y);
    g.restore();
    return w;
  }
  function slamWidth(g, text, size) { g.save(); g.font = Math.round(size) + 'px ' + SLAM; var w = g.measureText(text).width; g.restore(); return w; }
  // A face from the game, in its gilt frame. (x, y) is the centre, w the width.
  function vaultFace(g, who, x, y, w, a) {
    var im = K.img('rattlecup-cast.webp');
    if (!im.complete || !im.naturalWidth || !(a > 0)) return;
    var h = w * VAULT.cellH / VAULT.cellW, i = VAULT.cast[who];
    g.save(); g.globalAlpha *= a;
    g.drawImage(im, i * VAULT.cellW, 0, VAULT.cellW, VAULT.cellH, x - w / 2, y - h / 2, w, h);
    g.restore();
  }
  // The candle: you, at the table. Two sleepy dots on the flame.
  function vaultCandle(g, x, base, ch, t, flare, faces) {
    var cw = ch * .4, top = base - ch, fl = 1 + Math.sin(t * 11) * .04 + Math.sin(t * 17) * .03;
    var fh = ch * .55 * fl * (1 + flare * .45), fw = fh * .48, fy = top - ch * .07;
    glowE(g, x, fy - fh * .5, fh * 2.4, fh * 2.4, rgb('#FFD88C'), .5 + flare * .25);
    g.fillStyle = '#8A6A33'; g.beginPath(); g.ellipse(x, base, cw * 1.1, cw * .28, 0, 0, TAU); g.fill();
    var bd = g.createLinearGradient(x - cw / 2, 0, x + cw / 2, 0); bd.addColorStop(0, '#F4E8CF'); bd.addColorStop(1, '#D9C59E');
    g.fillStyle = bd; g.beginPath(); if (g.roundRect) g.roundRect(x - cw / 2, top, cw, ch, cw * .18); else g.rect(x - cw / 2, top, cw, ch); g.fill();
    g.fillStyle = '#FFF6E3'; g.beginPath(); g.ellipse(x - cw * .18, top + ch * .22, cw * .1, ch * .14, 0, 0, TAU); g.fill();
    g.strokeStyle = '#2A1E12'; g.lineWidth = Math.max(1.2, ch * .025); g.beginPath(); g.moveTo(x, top); g.lineTo(x, fy); g.stroke();
    g.fillStyle = '#FFC861'; g.beginPath(); g.moveTo(x, fy - fh); g.quadraticCurveTo(x + fw, fy - fh * .35, x, fy); g.quadraticCurveTo(x - fw, fy - fh * .35, x, fy - fh); g.fill();
    g.fillStyle = '#FFF1C4'; g.beginPath(); g.ellipse(x, fy - fh * .3, fw * .32, fh * .26, 0, 0, TAU); g.fill();
    if (faces !== false && fh > 12) {
      var blink = (t % 4.2) < .12 ? .25 : 1;
      g.fillStyle = '#7A3E12';
      g.beginPath(); g.ellipse(x - fw * .2, fy - fh * .3, fw * .065, fw * .085 * blink, 0, 0, TAU); g.ellipse(x + fw * .2, fy - fh * .3, fw * .065, fw * .085 * blink, 0, 0, TAU); g.fill();
    }
  }
  // Rainbow rays turning slowly, as when a box bursts open.
  function vaultRays(g, x, y, R, t, a) {
    if (!(a > 0)) return;
    g.save(); g.globalCompositeOperation = 'lighter'; g.translate(x, y); g.rotate(K.reduce ? 0 : t * .22);
    for (var i = 0; i < 14; i++) {
      var an = i / 14 * TAU, gr = g.createRadialGradient(0, 0, R * .05, 0, 0, R);
      gr.addColorStop(0, rgba(rgb(VAULT.confetti[i % 6]), .3 * a)); gr.addColorStop(1, rgba(rgb(VAULT.confetti[i % 6]), 0));
      g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, R, an - .075, an + .075); g.closePath(); g.fill();
    }
    g.restore();
  }
  function ringFx(g, x, y, u, R, c, w) {
    if (u < 0 || u > 1) return;
    g.strokeStyle = rgba(c, (1 - u) * .9); g.lineWidth = Math.max(1, (w || 4) * (1 - u));
    g.beginPath(); g.arc(x, y, R * (.12 + .88 * outQuart(u)), 0, TAU); g.stroke();
  }
  function confetti(list, x, y, n, sp) {
    for (var i = 0; i < n; i++) {
      var a = -Math.PI / 2 + rnd(-1.25, 1.25), v = rnd(sp * .4, sp);
      list.push({ x: x + rnd(-10, 10), y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: rnd(0, TAU), vr: rnd(-9, 9), w: rnd(4, 8), h: rnd(2, 4), c: VAULT.confetti[i % 7], life: rnd(1.8, 2.8) });
    }
  }
  function stepConfetti(list, dt) {
    for (var j = list.length - 1; j >= 0; j--) { var p = list[j]; p.vy += 420 * dt; p.vx *= 1 - dt * .8; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; p.life -= dt; if (p.life <= 0) list.splice(j, 1); }
  }
  function drawConfetti(g, list) {
    for (var j = 0; j < list.length; j++) {
      var p = list[j]; g.save(); g.globalAlpha = clamp(p.life, 0, 1); g.translate(p.x, p.y); g.rotate(p.r);
      g.fillStyle = p.c; g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * (.6 + .4 * Math.abs(Math.sin(p.r * 1.7)))); g.restore();
    }
  }
  // The claim the dice make, ones wild, the way the game counts it.
  function claimOf(vals) {
    var count = [0, 0, 0, 0, 0, 0, 0], face = 6, n = 0;
    vals.forEach(function (v) { count[v]++; });
    if (count[1] === vals.length) return { n: vals.length, face: 1 };
    for (var f = 6; f >= 2; f--) if (count[f] + count[1] > n) { n = count[f] + count[1]; face = f; }
    return { n: n, face: face };
  }
  K.vault = { C: VAULT, room: vaultRoom, light: vaultLight, sparkle: vaultSparkle, die: vaultDie, slam: vaultSlam, slamWidth: slamWidth,
    face: vaultFace, candle: vaultCandle, glow: glowE, ring: ringFx, rgb: rgb, ramp: ramp, claimOf: claimOf, outBack: outBack };

  var PIPS = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
  var WORD = ['', 'One', 'Two', 'Three', 'Four', 'Five'], FACE = ['', 'ones', 'twos', 'threes', 'fours', 'fives', 'sixes'];
  var SEATS = ['rock', 'peacock', 'owl'];
  var REPLY = [
    { who: 'rock', line: 'The Rock calls it.', liar: true },
    { who: 'owl', line: 'The Owl lets it go.' },
    { who: 'peacock', line: 'The Peacock raises.' },
    { who: 'rock', line: 'The Rock squints at you.' },
    { who: 'owl', line: 'The Owl believes you. For now.' }
  ];
  function rattlecup(host, opts) {
    return runner(host, function (S) {
      var o = S.opts, dice = [], D, floor, claim = null, claimT = 0, reply = null, settledOnce = false;
      // The secret: five of a kind, ones wild. Until someone finds it, the dice get kinder the longer they keep throwing.
      var throws = 0, five = false, fiveT = 0, sparks = [], conf = [], heat = 0, heatTo = 0, liarT = -1;
      if (document.fonts && document.fonts.load) { try { document.fonts.load('48px "Fraunces Black"'); } catch (e) {} }
      K.img('rattlecup-cast.webp');
      function dims() { D = clamp(Math.min(S.W / 10, S.H / 5.6), 22, 58); floor = S.H * .9; }
      dims();
      for (var i = 0; i < 5; i++) dice.push({ x: S.W * (.3 + i * .1), y: floor - D / 2, vx: 0, vy: 0, a: 0, av: 0, v: 1 + Math.floor(Math.random() * 6), rest: true, flip: 0 });
      function lay() { // where everything sits, for this size
        var fw = clamp(S.H * .2, 40, 92), fh = fw * VAULT.cellH / VAULT.cellW;
        return { fw: fw, fy: S.H * .05 + fh / 2, gap: clamp(S.W * .26, fw * 1.25, fw * 2.4), cy: S.H * .53, fs: clamp(S.H * .16, 26, 60) };
      }
      function throwAll() {
        claim = null; claimT = 0; settledOnce = false; reply = null; liarT = -1; five = false; throws++;
        var fin = null;
        if (!K.found('rattlecup') && (throws >= 20 || Math.random() < Math.pow(clamp((throws - 5) / 15, 0, 1), 2))) {
          var face = 2 + Math.floor(Math.random() * 5), wild = Math.floor(Math.random() * 3);
          fin = []; for (var k = 0; k < 5; k++) fin.push(k < wild ? 1 : face);
          fin.sort(function () { return Math.random() - .5; });
        }
        dice.forEach(function (d, i) {
          d.rest = false; d.vy = -rnd(520, 760) * (S.H / 420); d.vx = rnd(-170, 170) + (S.W * (.3 + i * .1) - d.x) * 1.4;
          d.av = rnd(-13, 13); d.flip = 0; d.final = fin ? fin[i] : 0;
        });
        K.sfx('clack', .5);
      }
      setTimeout(throwAll, 180);
      function makeClaim() {
        claim = claimOf(dice.map(function (d) { return d.v; }));
        claim.text = (claim.n === 1 ? 'One ' + FACE[claim.face].replace(/s$/, '') : WORD[claim.n] + ' ' + FACE[claim.face]).toUpperCase();
        claimT = 0; heatTo = (claim.n - 1) / 4;
        if (claim.n === 5) {
          five = true; fiveT = 0; throws = 0; heatTo = 1;
          reply = { who: 'king', line: 'The Blind King stands up.' };
          secretCard(S, 'rattlecup', 'Ones wild. The House noticed you.');
          confetti(conf, S.W * .3, S.H * .62, K.reduce ? 14 : 34, 620); confetti(conf, S.W * .7, S.H * .62, K.reduce ? 14 : 34, 620);
        } else reply = K.pick(REPLY);
        K.sfx('thud', claim.n / 5);
      }
      return {
        resize: function () { dims(); dice.forEach(function (d) { d.x = clamp(d.x, D, S.W - D); if (d.rest) d.y = floor - D / 2; }); },
        step: function (dt) {
          heat += (heatTo - heat) * Math.min(1, dt * 2.4);
          var G = 2300 * (S.H / 420), all = true;
          dice.forEach(function (d) {
            if (d.rest) return;
            all = false;
            d.vy += G * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.a += d.av * dt;
            d.flip -= dt; if (d.flip <= 0) { d.v = 1 + Math.floor(Math.random() * 6); d.flip = .07; }
            if (d.x < D * .6) { d.x = D * .6; d.vx = Math.abs(d.vx) * .6; }
            if (d.x > S.W - D * .6) { d.x = S.W - D * .6; d.vx = -Math.abs(d.vx) * .6; }
            if (d.y > floor - D / 2) {
              d.y = floor - D / 2;
              if (Math.abs(d.vy) > 140) { K.sfx('clack', clamp(Math.abs(d.vy) / 900, 0, 1)); d.vy *= -.34; d.vx *= .72; d.av *= .6; }
              else { d.vy = 0; d.vx *= .6; d.av *= .5; if (Math.abs(d.vx) < 18) { d.rest = true; d.vx = 0; d.a = Math.round(d.a / (Math.PI / 2)) * (Math.PI / 2) + rnd(-.1, .1); if (d.final) d.v = d.final; } }
            }
          });
          for (var i = 0; i < dice.length; i++) for (var j = i + 1; j < dice.length; j++) {
            var a = dice[i], b = dice[j], dx = b.x - a.x, dy = b.y - a.y, dist = Math.sqrt(dx * dx + dy * dy) || 1, min = D * 1.05;
            if (dist < min) { var push = (min - dist) / 2, nx = dx / dist, ny = dy / dist; a.x -= nx * push; b.x += nx * push; if (!a.rest) a.y -= ny * push; if (!b.rest) b.y += ny * push; }
          }
          if (all && !settledOnce) { settledOnce = true; makeClaim(); }
          if (claim) claimT += dt;
          if (reply && reply.liar && claimT > .9 && liarT < 0) { liarT = 0; heatTo = 0; K.sfx('thud', 1); }
          if (liarT >= 0) liarT += dt;
          if (five) {
            fiveT += dt;
            if (Math.random() < dt * 12) { var d0 = K.pick(dice); burstBits(sparks, d0.x + rnd(-D * .4, D * .4), d0.y - D * .4, 1, ['#FFE08A', '#FFF1C4', '#FFC861'], 80, 1.2); }
          }
          stepBits(sparks, dt, -60); stepConfetti(conf, dt);
        },
        tap: function () { throwAll(); return true; },
        key: function (e, down) { if (down && (e.key === ' ' || e.key === 'Enter') && e.target === document.body) { throwAll(); return true; } return false; },
        draw: function (g) {
          var L = lay(), t = S.t;
          if (o.bg !== false) vaultRoom(g, 0, 0, S.W, S.H, heat);
          vaultLight(g, 0, 0, S.W, S.H, heat, K.reduce ? 0 : t, 1);
          vaultSparkle(g, 0, 0, S.W, S.H * .86, t, 16, 1);
          // the Blind King, standing up out of the dark behind the table
          var up = five ? outBack(fiveT / .75) : 0, kw = L.fw * 1.55;
          if (five) {
            vaultRays(g, S.W / 2, S.H * .5, Math.max(S.W, S.H) * .9, t, clamp(fiveT / .4, 0, 1));
            var ky = floor + kw - (floor + kw - S.H * .5) * up;
            glowE(g, S.W / 2, ky, kw * 1.3, kw * 1.4, rgb(VAULT.seat.king), .5 * clamp(fiveT / .5, 0, 1));
            vaultFace(g, 'king', S.W / 2, ky, kw, 1);
            ringFx(g, S.W / 2, S.H * .5, (fiveT - .6) / .7, kw * 1.6, rgb(VAULT.seat.king), 5);
          }
          // the three at the table, the one who answers lit up
          var talk = reply && claimT > .9 ? reply.who : null;
          SEATS.forEach(function (who, i) {
            var x = S.W / 2 + (i - 1) * L.gap, y = L.fy, lit = talk === who;
            if (lit) {
              var liar = reply.liar && liarT >= 0, sh = liar && !K.reduce ? Math.sin(liarT * 70) * 3 * Math.max(0, 1 - liarT / .4) : 0;
              x += sh; y -= 3;
              glowE(g, x, y + L.fw * .1, L.fw * .95, L.fw * 1.1, rgb(liar ? VAULT.blood : VAULT.seat[who]), .55);
            }
            vaultFace(g, who, x, y, L.fw, five ? .4 : 1);
          });
          // your claim: the candle, the count, the face
          var fs = L.fs, nw = slamWidth(g, '5', fs), cd = fs * .82, ch = fs * 1.15, gap = fs * .32;
          var total = ch * .45 + gap + nw + gap + cd, x0 = S.W / 2 - total / 2, cy = L.cy;
          var k = claim ? clamp(claimT / .2, 0, 1) : 0, sc = claim ? 1.45 - .45 * outQuart(claimT / .2) : 1, dim = liarT >= 0 ? .35 : five ? Math.max(0, 1 - fiveT * 6) : 1;
          vaultCandle(g, x0 + ch * .22 - (five ? up * kw * .62 : 0), cy + ch * .5, ch, t, claim ? Math.max(0, 1 - claimT * 1.6) : 0, o.faces);
          if (claim && dim > 0) {
            var nx = x0 + ch * .45 + gap + nw / 2, dx = nx + nw / 2 + gap + cd / 2;
            g.save(); g.translate(nx, cy); g.scale(sc, sc); vaultSlam(g, String(claim.n), 0, 0, fs, VAULT.seat.you, k * dim); g.restore();
            g.save(); g.globalAlpha = k * dim; vaultDie(g, dx, cy, cd * (sc * .5 + .5), 0, claim.face); g.restore();
            ringFx(g, nx, cy, claimT / .6, fs * 1.6, rgb(VAULT.gold), 3);
          }
          if (liarT >= 0) {
            var lk = clamp(liarT / .16, 0, 1), ls = 1.6 - .6 * outQuart(liarT / .16);
            if (!K.reduce) { g.fillStyle = rgba(rgb(VAULT.blood), .2 * Math.max(0, 1 - liarT / .35)); g.fillRect(0, 0, S.W, S.H); }
            g.save(); g.translate(x0 + ch * .45 + gap + (nw + gap + cd) / 2, cy); g.scale(ls, ls); vaultSlam(g, 'LIAR!', 0, 0, fs * .95, VAULT.blood, lk); g.restore();
          }
          if (reply && claimT > .9) {
            var ra = clamp((claimT - .9) / .4, 0, 1) * .92;
            g.save(); g.globalAlpha = ra; g.textAlign = 'center'; g.textBaseline = 'middle';
            g.font = 'italic 500 ' + Math.round(clamp(fs * .42, 13, 22)) + 'px Georgia, "Times New Roman", serif';
            g.shadowColor = 'rgba(0,0,0,.85)'; g.shadowBlur = 8;
            g.fillStyle = reply.who === 'king' ? '#FFE9A8' : reply.liar ? '#FFC2C2' : '#FFF4DE';
            g.fillText(reply.line, S.W / 2, reply.who === 'king' ? floor + (S.H - floor) * .5 + 1 : cy + fs * .98);
            g.restore();
          }
          drawBits(g, sparks);
          dice.forEach(function (d) { vaultDie(g, d.x, d.y, D, d.a, d.v, { glow: five ? .9 : 0 }); });
          drawConfetti(g, conf);
        },
        peek: function () { return { dice: dice, five: function () { return five; }, throws: function () { return throws; }, claim: function () { return claim ? claim.text : null; }, heat: function () { return heat; } }; }
      };
    }, opts);
  }

  // ================================================ SQUISH ON A ROLL (codename Rollaway)
  // Squish on a floating island. Tilt it (or use the arrow keys) and it rolls. Tap Squish to hop.
  function rollaway(host, opts) {
    var t = runner(host, function (S) {
      S.cv.style.touchAction = 'none';
      var o = S.opts, keys = { l: 0, r: 0 }, tilt = 0, ang = 0, isl, sq, stars = [], bits = [], foe, got = 0, clouds = [], skyStars = [];
      // The secret: ten stars in a row without falling off. A rainbow comes out.
      var streak = 0, rainbow = 0;
      function dims() {
        var w = clamp(S.W * .62, 180, 560);
        isl = { cx: S.W / 2, y: S.H * .6, w: w, th: clamp(w * .05, 8, 20), dirt: clamp(w * .16, 26, 70) };
        sq = sq || { u: 0, v: 0, h: 0, vh: 0, air: false, rot: 0, falling: false, fx: 0, fy: 0, fvx: 0, fvy: 0, bubble: 0, mood: 'awake', moodT: 0 };
        sq.size = clamp(w * .13, 24, 58);
        foe = foe || { u: w * .28, dir: -1, hit: 0 };
        clouds = []; for (var i = 0; i < 7; i++) clouds.push({ x: rnd(0, S.W), y: S.H * rnd(.84, 1.02), r: rnd(30, 70) * clamp(S.W / 700, .6, 1.3), v: rnd(4, 10) });
        skyStars = []; for (var k = 0; k < 40; k++) skyStars.push({ x: rnd(0, S.W), y: rnd(0, S.H * .7), r: rnd(.5, 1.5), p: rnd(0, TAU) });
        if (!stars.length) for (var j = 0; j < 3; j++) spawnStar(j);
      }
      function spawnStar(j) { stars[j] = { u: rnd(-.42, .42), lift: rnd(.9, 1.7), p: rnd(0, TAU), alive: true, t: 0 }; }
      dims();
      function world(u, lift) { // island-local to screen
        var ca = Math.cos(ang), sa = Math.sin(ang), x = u, y = -lift;
        return { x: isl.cx + x * ca - y * sa, y: isl.y + x * sa + y * ca };
      }
      function hop() { if (!sq.air && !sq.falling) { sq.air = true; sq.vh = 520 * clamp(S.H / 420, .7, 1.3); K.sfx('boing'); } }
      return {
        resize: function () { dims(); },
        step: function (dt) {
          var input = keys.r - keys.l;
          if (!input && S.down && S.pointer) input = S.pointer.x < S.W / 2 ? -1 : 1;
          if (!input && K.tilt.live) input = K.tilt.x;
          tilt += (clamp(input, -1, 1) - tilt) * Math.min(1, dt * 6);
          ang = tilt * .2;
          var half = isl.w / 2;
          if (!sq.falling) {
            var g = 1500;
            sq.v += Math.sin(ang) * g * dt * 1.4;
            sq.v *= Math.pow(sq.air ? .7 : .35, dt);
            sq.u += sq.v * dt;
            sq.rot += sq.v * dt / (sq.size * .45);
            if (sq.air) { sq.vh -= 1500 * dt; sq.h += sq.vh * dt; if (sq.h <= 0) { sq.h = 0; sq.air = false; sq.vh = 0; } }
            if (Math.abs(sq.u) > half + sq.size * .2) { // rolled off the edge
              var p = world(sq.u, sq.h + sq.size * .5);
              sq.falling = true; sq.fx = p.x; sq.fy = p.y; sq.fvx = sq.v * Math.cos(ang); sq.fvy = sq.v * Math.sin(ang) - 60; sq.mood = 'surprised'; K.sfx('whoosh'); streak = 0;
            }
            // the cross little cube
            foe.u += foe.dir * 40 * dt; if (Math.abs(foe.u) > half * .7) { foe.dir *= -1; foe.u = clamp(foe.u, -half * .7, half * .7); }
            foe.hit = Math.max(0, foe.hit - dt);
            if (!sq.air && Math.abs(sq.u - foe.u) < sq.size * .8 && !foe.hit) { sq.v = (sq.u < foe.u ? -1 : 1) * 380; foe.hit = .8; sq.mood = 'dizzy'; sq.moodT = .9; K.sfx('boing'); }
            stars.forEach(function (st, j) {
              if (!st.alive) { st.t -= dt; if (st.t <= 0) spawnStar(j); return; }
              var sx = st.u * isl.w, sy = sq.size * st.lift;
              if (Math.abs(sx - sq.u) < sq.size * .6 && Math.abs(sy - (sq.h + sq.size * .5)) < sq.size * .8) {
                st.alive = false; st.t = 1.6; got++; streak++; var pp = world(sx, sy); burstBits(bits, pp.x, pp.y, 14, ['#FFE08A', '#FFF6E5', '#FFC861'], 240); K.sfx('chime');
                sq.mood = 'happy'; sq.moodT = .8;
                if (streak === 10) {
                  rainbow = 9; sq.moodT = 2.5;
                  var sp = world(sq.u, sq.h + sq.size * .5);
                  for (var k = 0; k < 3; k++) burstBits(bits, sp.x + rnd(-30, 30), sp.y - rnd(0, 30), 16, ['#F6A6BE', '#FFE08A', '#A6E9C6', '#BFD3F7', '#C9B8F0'], 300);
                  secretCard(S, 'rollaway', 'Ten stars without falling once.');
                }
              }
            });
          } else {
            sq.fvy += 1300 * dt; sq.fx += sq.fvx * dt; sq.fy += sq.fvy * dt; sq.rot += sq.fvx * dt / 30;
            if (sq.fy > S.H + sq.size * 2) { sq.falling = false; sq.u = 0; sq.v = 0; sq.h = S.H * .55; sq.vh = 0; sq.air = true; sq.bubble = 1; sq.mood = 'asleep'; }
          }
          if (sq.bubble && sq.air) { sq.vh = Math.max(sq.vh, -90); } // drifting down in a bubble, no hurry
          if (sq.bubble && !sq.air) { sq.bubble = 0; var bp = world(sq.u, sq.size * .5); burstBits(bits, bp.x, bp.y, 12, ['#CFEAFF', '#FFF6E5'], 200); K.sfx('pop', .5); sq.mood = 'awake'; }
          sq.moodT -= dt; if (sq.moodT <= 0 && !sq.bubble && !sq.falling) sq.mood = 'awake';
          stepBits(bits, dt, 420);
          rainbow = Math.max(0, rainbow - dt);
          clouds.forEach(function (c) { c.x += c.v * dt; if (c.x - c.r > S.W) c.x = -c.r; });
        },
        tap: function (x, y) {
          var p = sq.falling ? { x: sq.fx, y: sq.fy } : world(sq.u, sq.h + sq.size * .5);
          if (Math.abs(x - p.x) < sq.size && Math.abs(y - p.y) < sq.size * 1.1) { hop(); S.down = false; return true; }
          return false;
        },
        key: function (e, down) {
          var k = e.key;
          if (k === 'ArrowLeft' || k === 'a' || k === 'A') { keys.l = down ? 1 : 0; return true; }
          if (k === 'ArrowRight' || k === 'd' || k === 'D') { keys.r = down ? 1 : 0; return true; }
          if ((k === 'ArrowUp' || k === 'w' || k === 'W' || (k === ' ' && e.target === document.body)) && down) { hop(); return true; }
          return false;
        },
        draw: function (g) {
          var night = K.night;
          if (o.bg !== false) {
            var gr = g.createLinearGradient(0, 0, 0, S.H);
            if (night) { gr.addColorStop(0, '#1B1E3A'); gr.addColorStop(1, '#3A2F66'); } else { gr.addColorStop(0, '#AFC8F5'); gr.addColorStop(1, '#E9E1F8'); }
            g.fillStyle = gr; g.fillRect(0, 0, S.W, S.H);
            if (night) { g.fillStyle = '#FFF6E5'; skyStars.forEach(function (s) { g.globalAlpha = .4 + .4 * Math.sin(S.t * 1.5 + s.p); g.beginPath(); g.arc(s.x, s.y, s.r, 0, TAU); g.fill(); }); g.globalAlpha = 1; }
            g.fillStyle = night ? 'rgba(200,190,240,.35)' : 'rgba(255,255,255,.9)';
            clouds.forEach(function (c) { g.beginPath(); g.arc(c.x, c.y, c.r, 0, TAU); g.arc(c.x + c.r * .9, c.y + c.r * .15, c.r * .75, 0, TAU); g.arc(c.x - c.r * .9, c.y + c.r * .2, c.r * .65, 0, TAU); g.fill(); });
          }
          if (rainbow > 0) { // the secret's rainbow, arched over the island
            var RC = ['#F6A6BE', '#FFC9A3', '#FFE08A', '#A6E9C6', '#BFD3F7', '#C9B8F0'], bw = clamp(isl.w * .035, 5, 14), r0 = isl.w * .64;
            g.save(); g.globalAlpha = Math.min(1, (9 - rainbow) / .8, rainbow / 1.2) * .85; g.lineWidth = bw;
            for (var rc = 0; rc < RC.length; rc++) { g.strokeStyle = RC[rc]; g.beginPath(); g.arc(isl.cx, isl.y + isl.th, r0 - rc * bw, Math.PI, TAU); g.stroke(); }
            g.restore();
          }
          // island
          g.save(); g.translate(isl.cx, isl.y); g.rotate(ang);
          var w = isl.w, hw = w / 2, th = isl.th, dh = isl.dirt;
          g.fillStyle = '#7D6BC9'; g.beginPath(); g.moveTo(-hw * .7, dh); g.lineTo(-hw * .12, dh + w * .2); g.lineTo(hw * .18, dh + w * .13); g.lineTo(hw * .62, dh); g.closePath(); g.fill();
          g.fillStyle = '#9B8BE0'; g.beginPath(); g.moveTo(-hw * .7, dh); g.lineTo(-hw * .12, dh + w * .2); g.lineTo(-hw * .25, dh); g.closePath(); g.fill();
          var bands = ['#D98B4E', '#E8A060', '#C9783F', '#E09356'];
          for (var b = 0; b < 4; b++) { g.fillStyle = bands[b]; g.fillRect(-hw, th + (dh - th) * b / 4, w, (dh - th) / 4 + 1); }
          g.fillStyle = '#8FCF6A'; g.beginPath(); g.roundRect ? g.roundRect(-hw - 4, -2, w + 8, th + 6, 6) : g.rect(-hw - 4, -2, w + 8, th + 6); g.fill();
          g.fillStyle = '#A9E07F'; g.fillRect(-hw - 2, -2, w + 4, th * .45);
          for (var gx = -hw + 10; gx < hw - 6; gx += 22) { g.fillStyle = '#6FB552'; g.beginPath(); g.moveTo(gx, th + 4); g.quadraticCurveTo(gx + 5, th + 12, gx + 10, th + 4); g.fill(); }
          // the cube that does not like you
          var fx = foe.u, fs = sq.size * .62;
          g.fillStyle = '#E8595B'; g.strokeStyle = '#7A2E34'; g.lineWidth = 2;
          g.beginPath(); g.roundRect ? g.roundRect(fx - fs / 2, -fs - 1, fs, fs, fs * .18) : g.rect(fx - fs / 2, -fs - 1, fs, fs); g.fill(); g.stroke();
          g.strokeStyle = '#4B2030'; g.lineWidth = Math.max(1.4, fs * .07); g.lineCap = 'round';
          var fd = foe.dir;
          g.beginPath(); g.moveTo(fx - fs * .3 + fd * 3, -fs * .72); g.lineTo(fx - fs * .08 + fd * 3, -fs * .62); g.moveTo(fx + fs * .3 + fd * 3, -fs * .72); g.lineTo(fx + fs * .08 + fd * 3, -fs * .62); g.stroke();
          g.fillStyle = '#4B2030'; g.beginPath(); g.arc(fx - fs * .17 + fd * 3, -fs * .5, fs * .06, 0, TAU); g.arc(fx + fs * .17 + fd * 3, -fs * .5, fs * .06, 0, TAU); g.fill();
          // sparkles to collect
          g.fillStyle = '#FFE08A';
          stars.forEach(function (st) { if (!st.alive) return; var bob = Math.sin(S.t * 2.4 + st.p) * 4; g.save(); g.shadowColor = 'rgba(255,224,138,.9)'; g.shadowBlur = 10; star4(g, st.u * w, -sq.size * st.lift + bob, sq.size * .3, S.t * .6 + st.p); g.restore(); });
          if (!sq.falling) {
            var sqy = -sq.h - sq.size * .5;
            if (sq.bubble) { g.fillStyle = 'rgba(206,236,255,.45)'; g.strokeStyle = 'rgba(75,58,90,.6)'; g.lineWidth = 2; g.beginPath(); g.arc(sq.u, sqy, sq.size * .95, 0, TAU); g.fill(); g.stroke(); }
            drawSquish(g, sq.u, sqy, sq.size, { center: true, rot: sq.air && !sq.bubble ? sq.rot * .2 : sq.rot, mood: sq.mood, sx: sq.air ? .95 : 1.03, sy: sq.air ? 1.05 : .97 });
          }
          g.restore();
          if (sq.falling) drawSquish(g, sq.fx, sq.fy, sq.size, { center: true, rot: sq.rot, mood: 'surprised' });
          drawBits(g, bits);
          if (streak) { g.font = '700 ' + clamp(S.W / 30, 13, 18) + 'px Fredoka, sans-serif'; g.fillStyle = night ? '#FFF6E5' : PLUM; g.textAlign = 'left'; g.fillText('★ ' + streak, 16, 26); }
        },
        peek: function () { return { sq: sq, stars: stars, isl: isl, streak: function () { return streak; }, rainbow: function () { return rainbow; } }; }
      };
    }, opts);
    return t;
  }

  // ===================================================== HALF-COCKED
  // A snowy valley in the game's own low-poly colours: teal pines with snow on their tips, a white
  // stag, a paper target on a post, and hunters with googly eyes. K.hc holds the pieces the dream
  // (index.html) and the toy share. Nothing here is a crosshair: the barrel is the only aim there is.
  var HC = {
    day: ['#4F86DB', '#8DB6EE', '#D3E3F7'], dusk: ['#232C6A', '#5B4F9E', '#E7A9A6'],
    pine: '#2E7C74', pineDark: '#22665F', pineDusk: '#244F5A', pineDuskDark: '#1A3D47', trunk: '#7A4A3A', trunkDusk: '#4C3442',
    stag: '#F3F1F8', stagShade: '#D6CFE4', coat: '#F29A38', coatDark: '#CF7A22', pants: '#3B5B5F', skin: '#9FB4BE', ink: '#2A2730'
  };
  function hcPine(g, x, y, h, night) { // (x, y) is the foot of the trunk, h the tree's height
    var w = h * .5, tr = Math.max(1.5, h * .08);
    g.fillStyle = night ? HC.trunkDusk : HC.trunk; g.fillRect(x - tr / 2, y - h * .17, tr, h * .17);
    for (var i = 0; i < 3; i++) {
      var by = y - h * (.12 + i * .24), ay = by - h * (.42 - i * .04), hw = w * (1 - i * .22) / 2, dip = h * .025;
      g.fillStyle = night ? HC.pineDusk : HC.pine;
      g.beginPath(); g.moveTo(x, ay); g.lineTo(x - hw, by); g.lineTo(x, by + dip); g.closePath(); g.fill();
      g.fillStyle = night ? HC.pineDuskDark : HC.pineDark;
      g.beginPath(); g.moveTo(x, ay); g.lineTo(x + hw, by); g.lineTo(x, by + dip); g.closePath(); g.fill();
      var sy = ay + (by - ay) * .36, sw = hw * .36; // snow on the tier's tip
      g.fillStyle = night ? '#DAD3EC' : '#FAFCFF';
      g.beginPath(); g.moveTo(x, ay); g.lineTo(x - sw, sy); g.lineTo(x - sw * .35, sy - h * .016); g.lineTo(x, sy + h * .012); g.lineTo(x + sw * .4, sy - h * .014); g.lineTo(x + sw, sy); g.closePath(); g.fill();
    }
  }
  // The white stag, side on and facing left. (x, y) is the ground under its middle, s its length.
  // o.head lifts the head (0 to 1), o.step swings the legs, o.ear and o.tail twitch, o.flip faces it right.
  // o.doe draws a brown doe instead: no antlers, bigger ears.
  function hcStag(g, x, y, s, o) {
    o = o || {};
    var night = o.night, doe = o.doe;
    var body = doe ? (night ? '#A07E77' : '#B98A5E') : night ? '#ECE6F5' : HC.stag;
    var shade = doe ? (night ? '#7C5E60' : '#8E6646') : night ? '#C2B8DA' : HC.stagShade;
    var pale = doe ? (night ? '#D9C9C2' : '#F4EADF') : night ? '#FFFFFF' : '#FFFFFF';
    var leg = s * .5, bh = s * .3, bt = y - leg - bh, look = clamp(o.head || 0, 0, 1), sw = Math.sin(o.step || 0) * s * .05;
    function P(pts, col) { g.fillStyle = col; g.beginPath(); g.moveTo(pts[0], pts[1]); for (var i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); g.fill(); }
    g.save(); g.translate(x, 0); if (o.flip) g.scale(-1, 1);
    if (o.glow) { var gc = bt - s * .05, gl = g.createRadialGradient(-s * .1, gc, 0, -s * .1, gc, s); gl.addColorStop(0, 'rgba(255,250,230,' + (.42 * o.glow) + ')'); gl.addColorStop(1, 'rgba(255,250,230,0)'); g.fillStyle = gl; g.beginPath(); g.arc(-s * .1, gc, s, 0, TAU); g.fill(); }
    function legAt(lx, swing, col) {
      P([lx - s * .04, bt + bh * .7, lx + s * .035, bt + bh * .7, lx + s * .02 + swing, y - s * .03, lx - s * .02 + swing, y - s * .03], col);
      g.fillStyle = '#5E5566'; g.fillRect(lx - s * .024 + swing, y - s * .035, s * .048, s * .035);
    }
    legAt(s * .3, -sw, shade); legAt(-s * .26, sw, shade); legAt(s * .38, sw, body); legAt(-s * .18, -sw, body);
    // the body: a little hump at the shoulder, a round rump, the belly in shade
    P([-s * .42, bt + bh * .3, -s * .3, bt, -s * .1, bt + bh * .08, s * .34, bt + bh * .02, s * .48, bt + bh * .3, s * .44, bt + bh * .9, -s * .36, bt + bh, -s * .44, bt + bh * .62], body);
    P([-s * .44, bt + bh * .62, s * .46, bt + bh * .6, s * .44, bt + bh * .9, -s * .36, bt + bh], shade);
    P([s * .44, bt + bh * .06, s * .52, bt - bh * (.05 + (o.tail || 0) * .35), s * .5, bt + bh * .3], pale); // the tail
    // the neck, leaning forward, and the head
    var hx = -s * .5, hy = bt - s * (.14 + .1 * look);
    P([-s * .24, bt + bh * .04, -s * .43, bt + bh * .6, hx - s * .05, hy + s * .1, hx + s * .08, hy - s * .01], body);
    P([-s * .43, bt + bh * .6, hx - s * .05, hy + s * .1, hx - s * .01, hy + s * .12, -s * .36, bt + bh * .55], shade);
    P([hx + s * .09, hy - s * .02, hx - s * .14, hy + s * .05, hx - s * .16, hy + s * .09, hx + s * .02, hy + s * .12], body);
    P([hx - s * .16, hy + s * .09, hx + s * .02, hy + s * .12, hx - s * .02, hy + s * .085], shade);
    P([hx - s * .16, hy + s * .05, hx - s * .12, hy + s * .045, hx - s * .12, hy + s * .085, hx - s * .16, hy + s * .09], '#3D3346'); // the nose
    var el = doe ? 1.45 : 1, et = (o.ear || 0) * .05;
    P([hx + s * .05, hy, hx + s * (.07 + .12 * el), hy - s * (.04 * el + et), hx + s * .1, hy + s * .045], body);
    P([hx + s * .07, hy + s * .005, hx + s * (.07 + .1 * el), hy - s * (.03 * el + et), hx + s * .095, hy + s * .03], pale);
    g.fillStyle = '#3D3346'; g.beginPath(); g.arc(hx - s * .02, hy + s * .035, Math.max(1, s * .014), 0, TAU); g.fill();
    if (!doe) { // the antlers: two beams back and up, three tines each
      g.strokeStyle = night ? '#F1EAF8' : '#F3EBDD'; g.lineWidth = Math.max(1.3, s * .024); g.lineCap = 'round'; g.lineJoin = 'round';
      [[0, 1], [s * .04, .82]].forEach(function (b) {
        var bx = hx + s * .04 + b[0], by = hy - s * .01, k = b[1];
        g.beginPath();
        g.moveTo(bx, by); g.lineTo(bx + s * .05 * k, by - s * .12 * k); g.lineTo(bx + s * .14 * k, by - s * .24 * k); g.lineTo(bx + s * .2 * k, by - s * .3 * k);
        g.moveTo(bx + s * .02 * k, by - s * .06 * k); g.lineTo(bx - s * .06 * k, by - s * .12 * k);
        g.moveTo(bx + s * .05 * k, by - s * .12 * k); g.lineTo(bx - s * .01 * k, by - s * .22 * k);
        g.moveTo(bx + s * .14 * k, by - s * .24 * k); g.lineTo(bx + s * .1 * k, by - s * .33 * k);
        g.stroke();
      });
      g.lineCap = 'butt';
    }
    g.restore();
  }
  // A hunter with googly eyes, from the front. (x, y) is between the boots, s the hunter's height.
  // o.eyes is where each pupil has rolled to ([[x, y], [x, y]], -1 to 1 each way; o.eye for both),
  // o.mouth how far the mouth is open (0 to 1), o.gun tips the flintlock, o.tag a name over the head.
  function hcHunter(g, x, y, s, o) {
    o = o || {};
    var u = s / 100, coat = o.coat || HC.coat, dark = o.dark || HC.coatDark;
    g.save(); g.translate(x, y); if (o.lean) g.rotate(o.lean);
    if (o.long) { g.fillStyle = 'rgba(70,90,170,.16)'; g.beginPath(); g.moveTo(-14 * u, 0); g.lineTo(14 * u, 0); g.lineTo((14 + 60 * o.long) * u, 22 * o.long * u); g.lineTo((-2 + 60 * o.long) * u, 26 * o.long * u); g.closePath(); g.fill(); }
    g.fillStyle = 'rgba(60,70,120,.16)'; g.beginPath(); g.ellipse(0, 0, 22 * u, 4 * u, 0, 0, TAU); g.fill();
    g.fillStyle = '#4A3528'; g.fillRect(-14 * u, -6 * u, 11 * u, 6 * u); g.fillRect(3 * u, -6 * u, 11 * u, 6 * u);
    g.fillStyle = HC.pants; g.fillRect(-13 * u, -40 * u, 10 * u, 35 * u); g.fillRect(3 * u, -40 * u, 10 * u, 35 * u);
    g.fillStyle = coat; g.fillRect(-17 * u, -72 * u, 34 * u, 36 * u);
    g.fillStyle = dark; g.fillRect(5 * u, -72 * u, 12 * u, 36 * u);
    g.fillStyle = '#3B2B24'; g.fillRect(-17 * u, -45 * u, 34 * u, 5 * u);
    g.fillStyle = HC.skin; g.fillRect(-11 * u, -94 * u, 22 * u, 22 * u);
    g.fillStyle = 'rgba(30,40,60,.12)'; g.fillRect(4 * u, -94 * u, 7 * u, 22 * u);
    g.fillStyle = coat; g.fillRect(-12 * u, -102 * u, 24 * u, 10 * u);
    g.fillStyle = dark; g.fillRect(-12 * u, -94 * u, 31 * u, 3.4 * u);
    var E = o.eyes || [o.eye || [0, 0], o.eye || [0, 0]];
    for (var e = 0; e < 2; e++) {
      var cx = (e ? 5.6 : -5.6) * u, cy = -85.5 * u, pe = E[e];
      g.fillStyle = '#fff'; g.beginPath(); g.arc(cx, cy, 4.8 * u, 0, TAU); g.fill();
      g.strokeStyle = HC.ink; g.lineWidth = Math.max(1, u); g.stroke();
      g.fillStyle = '#1C1920'; g.beginPath(); g.arc(cx + pe[0] * 2.3 * u, cy + pe[1] * 2.3 * u, 2.2 * u, 0, TAU); g.fill();
    }
    g.fillStyle = '#5A3340'; g.beginPath(); g.ellipse(0, -77.5 * u, 2.6 * u, (1.3 + 2 * clamp(+o.mouth || 0, 0, 1)) * u, 0, 0, TAU); g.fill();
    g.save(); g.translate(2 * u, -55 * u); g.rotate(-2.3 + (o.gun || 0));
    g.fillStyle = '#6E4630'; g.beginPath(); g.moveTo(-24 * u, -4 * u); g.lineTo(6 * u, -3 * u); g.lineTo(6 * u, 3 * u); g.lineTo(-24 * u, 6 * u); g.closePath(); g.fill();
    g.fillStyle = '#4A4E57'; g.fillRect(4 * u, -2.2 * u, 56 * u, 4.4 * u);
    g.fillStyle = '#2E3138'; g.fillRect(58 * u, -2.6 * u, 3 * u, 5.2 * u);
    g.fillStyle = '#8C8F99'; g.fillRect(-2 * u, -4.6 * u, 6 * u, 2.6 * u);
    g.restore();
    g.fillStyle = dark; g.beginPath(); g.arc(-9 * u, -61 * u, 5 * u, 0, TAU); g.arc(9 * u, -51 * u, 5 * u, 0, TAU); g.fill();
    if (o.tag) {
      var fs = Math.max(9, 13 * u);
      g.font = '700 ' + fs.toFixed(1) + 'px Fredoka, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
      g.strokeStyle = 'rgba(30,27,34,.85)'; g.lineWidth = Math.max(2, fs * .22); g.strokeText(o.tag, 0, -110 * u);
      g.fillStyle = '#fff'; g.fillText(o.tag, 0, -110 * u);
    }
    g.restore();
  }
  // The paper target: (x, y) the middle of the black, r the outer ring. holes in units of r.
  var BLACK = .32;
  function hcTarget(g, x, y, r, holes, night) {
    g.fillStyle = night ? '#5A3E39' : '#7A5038'; g.fillRect(x - r * .11, y + r * 1.02, r * .22, r * 2.4);
    g.fillStyle = 'rgba(40,50,90,.14)'; g.fillRect(x - r * 1.06 + r * .08, y - r * 1.06 + r * .1, r * 2.12, r * 2.12);
    g.fillStyle = night ? '#E6DCCB' : '#FBF4E4'; g.fillRect(x - r * 1.06, y - r * 1.06, r * 2.12, r * 2.12);
    g.strokeStyle = HC.ink; g.lineWidth = Math.max(1, r * .032);
    [1, .78, .55].forEach(function (k) { g.beginPath(); g.arc(x, y, r * k, 0, TAU); g.stroke(); });
    g.fillStyle = HC.ink; g.beginPath(); g.arc(x, y, r * BLACK, 0, TAU); g.fill();
    g.strokeStyle = night ? '#E6DCCB' : '#FBF4E4'; g.lineWidth = Math.max(1, r * .024); g.beginPath(); g.arc(x, y, r * BLACK * .5, 0, TAU); g.stroke();
    (holes || []).forEach(function (h) {
      var hr = Math.max(1.8, r * .05), hx = x + h.x * r, hy = y + h.y * r;
      g.fillStyle = h.inBlack ? (night ? '#CFC3DD' : '#E3EBF8') : '#1C181F'; g.beginPath(); g.arc(hx, hy, hr, 0, TAU); g.fill();
      g.strokeStyle = h.inBlack ? 'rgba(255,255,255,.55)' : 'rgba(110,80,50,.5)'; g.lineWidth = 1; g.stroke();
    });
  }
  // The cabin: red walls, a snowy roof and a chimney. (x, y) is the middle of its foot, w its width.
  // Returns where the chimney's top is, for the smoke.
  function hcCabin(g, x, y, w, night) {
    var h = w * .5, rh = w * .3, ew = w * .62;
    g.fillStyle = 'rgba(40,50,110,.14)'; g.beginPath(); g.ellipse(x + w * .18, y, w * .66, w * .07, 0, 0, TAU); g.fill();
    g.fillStyle = night ? '#8E3E55' : '#BF4B43'; g.fillRect(x - w / 2, y - h, w, h);
    g.fillStyle = night ? '#6C2E46' : '#9A3A34'; g.fillRect(x + w * .14, y - h, w * .36, h);
    g.fillStyle = night ? '#3B2433' : '#5A2A26'; g.fillRect(x - w * .1, y - h * .64, w * .16, h * .64);
    g.fillStyle = night ? '#FFD98A' : '#CFE3F5'; g.fillRect(x - w * .38, y - h * .7, w * .17, h * .3);
    g.fillStyle = night ? '#FFE9B0' : '#EEF5FC'; g.fillRect(x - w * .38, y - h * .7, w * .17, h * .07);
    var cx = x + w * .26, cy = y - h - rh * 1.25;
    g.fillStyle = night ? '#6B5A6E' : '#8C7A72'; g.fillRect(cx - w * .045, cy, w * .09, rh * .7);
    g.fillStyle = night ? '#E9E2F4' : '#FFFFFF'; g.fillRect(cx - w * .055, cy - w * .02, w * .11, w * .035);
    g.fillStyle = night ? '#E9E2F4' : '#FFFFFF';
    g.beginPath(); g.moveTo(x - ew, y - h + w * .02); g.lineTo(x - w * .16, y - h - rh); g.lineTo(x + w * .16, y - h - rh); g.lineTo(x + ew, y - h + w * .02); g.closePath(); g.fill();
    g.fillStyle = night ? '#C7BCDD' : '#D5E1F3';
    g.beginPath(); g.moveTo(x + w * .16, y - h - rh); g.lineTo(x + ew, y - h + w * .02); g.lineTo(x + w * .14, y - h + w * .02); g.closePath(); g.fill();
    g.fillStyle = night ? '#4A2A3E' : '#6E3530'; g.fillRect(x - w / 2, y - h + w * .02, w, w * .025);
    return { x: cx, y: cy - w * .02 };
  }
  K.hc = { C: HC, pine: hcPine, stag: hcStag, hunter: hcHunter, target: hcTarget, cabin: hcCabin };

  // The toy: the hands follow you on springs, a little late and a little past, and drift on their own.
  // Hold to steady them (for about three seconds, then your heart takes over). Let go to fire: the pan
  // flashes, the shot follows 120 ms later from wherever the barrel points by then, and the smoke hides
  // the paper. Load again before the next one. The secret: three in the black on one paper.
  function halfcocked(host, opts) {
    return runner(host, function (S) {
      var o = S.opts, W = 0, H = 0, horizon = 0, small = 1;
      var tgt = { x: 0, y: 0, r: 0 }, base = { x: 0, y: 0 }, want = null, drag = null;
      var hand = { x: 0, y: 0, vx: 0, vy: 0 }, held = false, heldT = 0, breath = 1, saidBreathe = false;
      var state = 'ready', stT = 0, flinch = null, flashT = 0, kick = 0, cap = '', capT = 0;
      var holes = [], blackN = 0, smoke = [], puffs = [], shots = 0, verdict = null, verdictT = 0;
      var stag = { on: false, x: 0, t: 0 };
      var ph = [rnd(0, TAU), rnd(0, TAU), rnd(0, TAU), rnd(0, TAU)];
      var flakes = []; for (var i = 0; i < 46; i++) flakes.push({ x: Math.random(), y: Math.random(), r: rnd(.7, 2), v: rnd(.025, .07), w: rnd(0, TAU) });
      var far = []; for (var j = 0; j < 26; j++) far.push({ x: Math.random(), h: rnd(.6, 1.15) });
      far.sort(function (a, b) { return a.x - b.x; });
      S.cv.style.touchAction = 'none'; S.cv.style.cursor = 'none';
      function dims() {
        W = S.W; H = S.H; horizon = H * .5; small = Math.min(W, H);
        tgt.r = clamp(small * .1, 17, 44); tgt.x = W * .42; tgt.y = horizon + (H - horizon) * .08;
        base.x = W * .9; base.y = H * 1.08;
        if (!want) { hand.x = tgt.x + tgt.r * 2.6; hand.y = tgt.y - tgt.r * 1.6; }
      }
      dims();
      function say(t, d) { cap = t; capT = d || 2.8; }
      function sway(t) {
        var A = clamp(small * .03, 5, 13) * breath;
        return { x: A * (Math.sin(t * .9 + ph[0]) * .62 + Math.sin(t * 1.83 + ph[1]) * .28 + Math.sin(t * 3.7 + ph[2]) * .1),
                 y: A * (Math.sin(t * .71 + ph[3]) * .58 + Math.sin(t * 1.47 + ph[0]) * .3 + Math.sin(t * 3.1 + ph[1]) * .12) };
      }
      function aim() { var sw = sway(S.t); return { x: hand.x + sw.x, y: hand.y + sw.y }; }
      function barrel() { // the line from the stock at the bottom right to where the hands point
        var m = aim(), dx = m.x - base.x, dy = m.y - base.y, L = Math.sqrt(dx * dx + dy * dy) || 1, len = L * (1 - kick * .1);
        return { x: base.x + dx / L * len, y: base.y + dy / L * len, ux: dx / L, uy: dy / L, len: len };
      }
      function press(x, y) {
        if (x != null) want = { x: x, y: y };
        if (state === 'ready') { held = true; heldT = 0; saidBreathe = false; }
        else held = 'dry'; // still loading, or the smoke hasn't cleared
      }
      function release() {
        if (held === 'dry') { held = false; K.sfx('click'); say('Click. Half-cocked. You were still loading.'); return; }
        if (!held) return;
        held = false;
        if (state !== 'ready') return;
        var snatch = clamp((.16 - heldT) / .16, 0, 1); // a snatched pull jerks the muzzle low and left
        flinch = snatch > 0 ? { x: -snatch * tgt.r * .8, y: snatch * tgt.r * 1.1, k: snatch } : null;
        state = 'flash'; stT = 0; flashT = .16; K.sfx('flint');
      }
      function discharge() {
        var m = aim(), mz = barrel(), line;
        if (flinch) { m.x += flinch.x; m.y += flinch.y; }
        shots++; kick = 1; hand.vy -= small * 3.4; hand.vx += small * .9; K.sfx('bang');
        for (var i = 0; i < 14; i++) { // a cloud of smoke at the muzzle that hides the paper for a moment
          var back = rnd(0, .35);
          smoke.push({ x: mz.x - mz.ux * mz.len * back + rnd(-10, 10), y: mz.y - mz.uy * mz.len * back + rnd(-8, 8), r: small * rnd(.06, .1), vx: rnd(-22, 22), vy: -rnd(6, 22), life: 1, a: rnd(.6, .85) });
        }
        var dx = (m.x - tgt.x) / tgt.r, dy = (m.y - tgt.y) / tgt.r, d = Math.sqrt(dx * dx + dy * dy);
        if (Math.max(Math.abs(dx), Math.abs(dy)) <= 1.06) {
          var inBlack = d <= BLACK;
          holes.push({ x: dx, y: dy, inBlack: inBlack });
          if (inBlack) { blackN++; line = blackN === 1 ? 'In the black.' : blackN === 2 ? 'In the black again. Show-off.' : 'Three in the black.'; }
          else if (d <= .55) line = 'Close. The paper felt that one.';
          else if (d <= 1) line = 'You winged the paper.';
          else line = 'On the paper. Just about.';
        } else if (m.y > horizon) { puffs.push({ x: m.x, y: m.y, t: 0 }); line = 'The snow takes another one.'; }
        else line = 'Over the top. The trees thank you.';
        if (flinch && flinch.k > .3) line = 'You flinched at the flash. ' + line;
        verdict = line; verdictT = .8; // said once the smoke thins
        flinch = null; state = 'smoke'; stT = 0;
      }
      return {
        resize: function () { dims(); },
        step: function (dt) {
          var tx = want ? want.x : tgt.x + tgt.r * 2.6, ty = want ? want.y : tgt.y - tgt.r * 1.6;
          var k = 150, c = 2 * .62 * Math.sqrt(k);
          hand.vx += (k * (tx - hand.x) - c * hand.vx) * dt; hand.vy += (k * (ty - hand.y) - c * hand.vy) * dt;
          hand.x += hand.vx * dt; hand.y += hand.vy * dt;
          if (held === true) {
            heldT += dt;
            var calm = heldT < 3 ? .28 : Math.min(1.7, .28 + (heldT - 3) * .36);
            breath += (calm - breath) * Math.min(1, dt * 6);
            if (heldT > 3.7 && !saidBreathe) { saidBreathe = true; say('Breathe. Your heart has opinions.'); }
          } else breath += (1 - breath) * Math.min(1, dt * 1.4);
          if (state === 'flash') { stT += dt; if (stT >= .12) discharge(); }
          else if (state === 'smoke') { stT += dt; if (stT >= .85) { state = 'loading'; stT = 0; K.sfx('rod'); } }
          else if (state === 'loading') {
            stT += dt;
            if (stT >= 1.35) {
              state = 'ready'; stT = 0; K.sfx('click');
              if (holes.length >= 9) { holes = []; blackN = 0; say('A fresh target.'); }
            }
          }
          flashT = Math.max(0, flashT - dt); kick = Math.max(0, kick - dt * 2.4); capT = Math.max(0, capT - dt);
          if (verdict) {
            verdictT -= dt;
            if (verdictT <= 0) {
              say(verdict); verdict = null;
              if (blackN >= 3 && !stag.on) {
                stag.on = true; stag.t = 0; stag.x = W + small * .3;
                secretCard(S, 'halfcocked', 'Three in the black. The white stag came out to see.');
              }
            }
          }
          for (var i = smoke.length - 1; i >= 0; i--) { var p = smoke[i]; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= Math.pow(.25, dt); p.vy = p.vy * Math.pow(.3, dt) - 6 * dt; p.r += small * .07 * dt; p.life -= dt * .62; if (p.life <= 0) smoke.splice(i, 1); }
          for (var q = puffs.length - 1; q >= 0; q--) { puffs[q].t += dt; if (puffs[q].t > 1.2) puffs.splice(q, 1); }
          flakes.forEach(function (f) { f.y += f.v * dt; f.x += Math.sin(S.t * .8 + f.w) * .004 * dt; if (f.y > 1.02) { f.y = -.02; f.x = Math.random(); } });
          if (stag.on) { stag.t += dt; var goal = W * .76; stag.x += (goal - stag.x) * Math.min(1, dt * .9); }
        },
        // With a mouse the hands go where the pointer is. On a phone a finger would hide the paper,
        // so a drag moves the hands from wherever they are, the way the mouse does in the game.
        move: function (x, y) {
          if (!K.touch) want = { x: x, y: y };
          else if (S.down && drag) want = { x: clamp(drag.wx + x - drag.x, 0, W), y: clamp(drag.wy + y - drag.y, 0, H) };
        },
        tap: function (x, y) {
          if (K.touch) { var w = want || { x: hand.x, y: hand.y }; drag = { x: x, y: y, wx: w.x, wy: w.y }; press(); }
          else press(x, y);
          return true;
        },
        up: function () { drag = null; release(); },
        key: function (e, down) {
          var key = e.key, onPage = e.target === document.body || e.target === S.cv || S.host.contains(e.target);
          if ((key === ' ' || key === 'Enter') && onPage) { if (down && !e.repeat) press(); else if (!down) release(); return true; }
          var st = small * .05, cur = want || { x: hand.x, y: hand.y };
          if (!down) return /^Arrow/.test(key);
          if (key === 'ArrowLeft') want = { x: cur.x - st, y: cur.y }; else if (key === 'ArrowRight') want = { x: cur.x + st, y: cur.y };
          else if (key === 'ArrowUp') want = { x: cur.x, y: cur.y - st }; else if (key === 'ArrowDown') want = { x: cur.x, y: cur.y + st };
          else return false;
          want.x = clamp(want.x, 0, W); want.y = clamp(want.y, 0, H);
          return true;
        },
        draw: function (g) {
          var night = K.night, sk = night ? HC.dusk : HC.day;
          if (o.bg !== false) {
            var gr = g.createLinearGradient(0, 0, 0, horizon);
            gr.addColorStop(0, sk[0]); gr.addColorStop(.62, sk[1]); gr.addColorStop(1, sk[2]);
            g.fillStyle = gr; g.fillRect(0, 0, W, horizon + 1);
            if (night) { g.fillStyle = CREAM; for (var s = 0; s < 34; s++) { var sx = (s * 97 % 101) / 101 * W, sy = (s * 53 % 89) / 89 * horizon * .8; g.globalAlpha = .35 + .35 * Math.sin(S.t * 1.3 + s); g.beginPath(); g.arc(sx, sy, s % 3 ? .9 : 1.4, 0, TAU); g.fill(); } g.globalAlpha = 1; }
            else { var sun = g.createRadialGradient(W * .16, horizon * .3, 0, W * .16, horizon * .3, small * .2); sun.addColorStop(0, 'rgba(255,248,214,.95)'); sun.addColorStop(.25, 'rgba(255,248,214,.7)'); sun.addColorStop(1, 'rgba(255,248,214,0)'); g.fillStyle = sun; g.fillRect(0, 0, W, horizon); }
            g.fillStyle = night ? '#9E93C4' : '#C9DAF2';
            g.beginPath(); g.moveTo(0, horizon); g.lineTo(0, horizon - small * .1); g.lineTo(W * .22, horizon - small * .17); g.lineTo(W * .46, horizon - small * .08); g.lineTo(W * .7, horizon - small * .2); g.lineTo(W, horizon - small * .09); g.lineTo(W, horizon); g.closePath(); g.fill();
            far.forEach(function (f) { hcPine(g, f.x * W, horizon + 2, small * .085 * f.h, night); });
            var sg = g.createLinearGradient(0, horizon, 0, H);
            sg.addColorStop(0, night ? '#CDBFE0' : '#E4ECF9'); sg.addColorStop(1, night ? '#E7DDF1' : '#FBFCFF');
            g.fillStyle = sg; g.fillRect(0, horizon, W, H - horizon);
            g.fillStyle = night ? 'rgba(90,70,150,.16)' : 'rgba(120,150,210,.16)';
            g.beginPath(); g.ellipse(tgt.x + tgt.r * 1.6, tgt.y + tgt.r * 3.4, tgt.r * 3.2, tgt.r * .3, -.08, 0, TAU); g.fill();
            hcPine(g, W * .07, horizon + small * .3, small * .62, night);
            hcPine(g, W * .2, horizon + small * .12, small * .42, night);
            hcPine(g, W * .97, horizon + small * .2, small * .5, night);
          }
          if (stag.on) hcStag(g, stag.x, horizon + small * .06, small * .19, { night: night, head: .5 + .5 * Math.sin(stag.t * .7), step: stag.x - W * .76 > 2 ? stag.t * 9 : 0, ear: Math.max(0, Math.sin(stag.t * 2.3)), glow: night ? 1 : .5 });
          hcTarget(g, tgt.x, tgt.y, tgt.r, holes, night);
          puffs.forEach(function (p) { var a = 1 - p.t / 1.2; g.fillStyle = 'rgba(255,255,255,' + (.85 * a) + ')'; g.beginPath(); g.arc(p.x, p.y - p.t * 10, 3 + p.t * 14, 0, TAU); g.arc(p.x + 6 + p.t * 8, p.y - 2, 2 + p.t * 9, 0, TAU); g.fill(); });
          g.fillStyle = '#fff';
          flakes.forEach(function (f) { g.globalAlpha = .75; g.beginPath(); g.arc(f.x * W, f.y * H, f.r, 0, TAU); g.fill(); });
          g.globalAlpha = 1;
          // the flintlock: a walnut stock from the bottom right, the iron barrel, and the lock
          var b = barrel(), nx = -b.uy, ny = b.ux, kx = kick * small * .05, ky = kick * small * .04;
          var bx = base.x + kx, by = base.y + ky, tx = b.x + kx, ty = b.y + ky, w0 = small * .085, w1 = small * .022;
          var mx = bx + (tx - bx) * .38, my = by + (ty - by) * .38;
          g.fillStyle = '#6B4029';
          g.beginPath(); g.moveTo(bx + nx * w0, by + ny * w0); g.lineTo(mx + nx * w0 * .55, my + ny * w0 * .55); g.lineTo(mx - nx * w0 * .55, my - ny * w0 * .55); g.lineTo(bx - nx * w0, by - ny * w0); g.closePath(); g.fill();
          g.fillStyle = '#8A5636'; g.beginPath(); g.moveTo(bx + nx * w0 * .55, by + ny * w0 * .55); g.lineTo(mx + nx * w0 * .3, my + ny * w0 * .3); g.lineTo(mx, my); g.lineTo(bx, by); g.closePath(); g.fill();
          g.fillStyle = '#41454E';
          g.beginPath(); g.moveTo(mx + nx * w1 * 1.3, my + ny * w1 * 1.3); g.lineTo(tx + nx * w1 * .7, ty + ny * w1 * .7); g.lineTo(tx - nx * w1 * .7, ty - ny * w1 * .7); g.lineTo(mx - nx * w1 * 1.3, my - ny * w1 * 1.3); g.closePath(); g.fill();
          g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = Math.max(1, w1 * .4);
          g.beginPath(); g.moveTo(mx + nx * w1 * .6, my + ny * w1 * .6); g.lineTo(tx + nx * w1 * .35, ty + ny * w1 * .35); g.stroke();
          g.fillStyle = '#D9B36A'; g.beginPath(); g.arc(tx + nx * w1 * .9, ty + ny * w1 * .9, Math.max(1.4, w1 * .45), 0, TAU); g.fill(); // the front bead
          if (state === 'loading') { // the ramrod, down the barrel and out again
            var rp = Math.abs(Math.sin(stT / 1.35 * Math.PI * 2)), out = small * (.04 + .16 * rp);
            g.strokeStyle = '#C9A26B'; g.lineWidth = Math.max(1.4, w1 * .5); g.lineCap = 'round';
            g.beginPath(); g.moveTo(tx - b.ux * small * .02, ty - b.uy * small * .02); g.lineTo(tx + b.ux * out, ty + b.uy * out); g.stroke(); g.lineCap = 'butt';
          }
          var lx = bx + (tx - bx) * .3 + nx * w0 * .55, ly = by + (ty - by) * .3 + ny * w0 * .55; // the lock, and its hammer
          g.fillStyle = '#8C8F99'; g.beginPath(); g.arc(lx, ly, small * .022, 0, TAU); g.fill();
          var cocked = state === 'ready' ? 1 : state === 'loading' ? .5 : 0, ha = Math.atan2(b.uy, b.ux) + Math.PI * (.62 + .28 * cocked);
          g.strokeStyle = '#5E616B'; g.lineWidth = Math.max(2, small * .012); g.lineCap = 'round';
          g.beginPath(); g.moveTo(lx, ly); g.lineTo(lx + Math.cos(ha) * small * .045, ly + Math.sin(ha) * small * .045); g.stroke(); g.lineCap = 'butt';
          if (flashT > 0) { // the pan's flash: the one red in the game
            var fa = flashT / .16, fl = g.createRadialGradient(lx, ly, 0, lx, ly, small * .16);
            fl.addColorStop(0, 'rgba(255,236,170,' + fa + ')'); fl.addColorStop(.35, 'rgba(255,120,60,' + (.8 * fa) + ')'); fl.addColorStop(1, 'rgba(220,40,40,0)');
            g.fillStyle = fl; g.beginPath(); g.arc(lx, ly, small * .16, 0, TAU); g.fill();
            var eg = g.createRadialGradient(W / 2, H / 2, small * .35, W / 2, H / 2, Math.max(W, H) * .75);
            eg.addColorStop(0, 'rgba(220,40,40,0)'); eg.addColorStop(1, 'rgba(220,40,40,' + (.38 * fa) + ')');
            g.fillStyle = eg; g.fillRect(0, 0, W, H);
          }
          smoke.forEach(function (p) {
            var sm = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
            sm.addColorStop(0, 'rgba(246,244,250,' + (p.a * p.life) + ')'); sm.addColorStop(1, 'rgba(236,234,244,0)');
            g.fillStyle = sm; g.beginPath(); g.arc(p.x, p.y, p.r, 0, TAU); g.fill();
          });
          if (capT > 0 && cap) {
            var fs = clamp(W / 32, 12, 17), a = Math.min(1, capT * 2);
            g.font = '600 ' + fs + 'px Fredoka, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
            g.globalAlpha = a; g.strokeStyle = PLUM; g.lineWidth = Math.max(3, fs * .28); g.strokeText(cap, W / 2, H - fs * 1.1);
            g.fillStyle = CREAM; g.fillText(cap, W / 2, H - fs * 1.1); g.globalAlpha = 1;
          }
        },
        peek: function () { return { state: state, holes: holes.length, black: blackN, breath: breath, aim: aim(), stag: stag.on, shots: shots, tgt: tgt, say: capT > 0 ? cap : '' }; }
      };
    }, opts);
  }

  K.toys = { squish: squish, ember: ember, rattlecup: rattlecup, rollaway: rollaway, halfcocked: halfcocked };
})();
