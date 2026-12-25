/* KEERAE: the shared parts of the page.
   Load in <head>, before the body paints: it sets data-mode and data-time on <html>.
   No network, no trackers. Everything it needs sits next to it. */
(function () {
  'use strict';
  var doc = document, root = doc.documentElement;
  var K = window.KIT = {};

  // ------------------------------------------------------------ basics
  K.$ = function (s, el) { return (el || doc).querySelector(s); };
  K.$$ = function (s, el) { return [].slice.call((el || doc).querySelectorAll(s)); };
  K.rnd = function (a, b) { return a + Math.random() * (b - a); };
  K.pick = function (arr) { return arr[Math.floor(Math.random() * arr.length)]; };
  K.clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  K.lerp = function (a, b, t) { return a + (b - a) * t; };
  K.ease = function (t) { return t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; };
  K.on = function (el, type, fn, opt) { el.addEventListener(type, fn, opt); return function () { el.removeEventListener(type, fn, opt); }; };
  K.emit = function (name, detail) { doc.dispatchEvent(new CustomEvent(name, { detail: detail })); };
  K.ready = function (fn) { if (doc.readyState !== 'loading') fn(); else doc.addEventListener('DOMContentLoaded', fn); };
  var mq = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  K.reduce = !!(mq && mq.matches);
  K.touch = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
  K.small = function () { return window.innerWidth < 640; };
  function store(kind, key, val) {
    try { var s = kind === 'local' ? localStorage : sessionStorage; if (val === undefined) return s.getItem(key); if (val === null) s.removeItem(key); else s.setItem(key, val); } catch (e) {}
    return null;
  }

  // ------------------------------------------------------------ content
  K.HEADLINE = 'I make games, or at least I try :D';
  K.EMAIL = 'help@keerae.com';
  K.GAMES = [
    { id: 'squish', name: 'Squish N Pops', kind: 'Bubble-splitting arcade',
      status: '<b>Out now on Steam.</b> Also free on iPhone.', statusText: 'Out now on Steam. Also free on iPhone.',
      short: 'Steam & iPhone', hint: 'Tap a bubble. It splits in two. Pop every last one.', color: '#A6E9C6', deep: '#171A2E',
      links: [['https://apps.apple.com/app/squish-n-pops/id6822392757', 'Get it on the App Store'], ['https://store.steampowered.com/app/5594030/SQUISH_N_POPS/', 'View on Steam'], ['https://misterdinguz.itch.io/squish-n-pops', 'Or play the demo on itch.io']] },
    { id: 'ember', name: 'Into Ember Depths', kind: 'Online bullet-hell action RPG',
      status: '<b>Out now.</b> Free on Steam, or in your browser.', statusText: 'Out now. Free on Steam, or in your browser.',
      short: 'Out now, free', hint: 'The bosses wake up. Click one. Or just don\u2019t get hit.', color: '#FFB37A', deep: '#0A0812',
      links: [['https://store.steampowered.com/app/5613090/Into_Ember_Depths/', 'Play free on Steam'], ['https://emberdepths.keerae.com/', 'Play it in your browser']] },
    { id: 'rattlecup', name: 'Rattlecup', kind: 'Liar’s dice roguelike for phones and Steam',
      status: '<b>On Steam January 5.</b> The demo’s free in your browser.', statusText: 'On Steam January 5. The demo’s free in your browser.',
      short: 'Free demo', hint: 'A candle and five dice. Tap them to throw again. Ones are wild.', color: '#E9C46A', deep: '#062B24',
      links: [['https://store.steampowered.com/app/5764240/Rattlecup/', 'Wishlist it on Steam'], ['https://misterdinguz.itch.io/rattlecup', 'Play the demo on itch.io']] },
    { id: 'rollaway', name: 'Squish on a Roll', kind: '3D tilt platformer for phones', anchor: 'n-squish-on-a-roll',
      status: '<b>Free on iPhone.</b> Coming to Steam in January 2027.', statusText: 'Free on iPhone. Coming to Steam in January 2027.',
      short: 'On iPhone', hint: 'Tilt, or use the arrow keys. Tap Squish to hop. Try not to fall.', color: '#9FD98A', deep: '#7D6BC9',
      links: [['https://apps.apple.com/app/id6830826800', 'Get it on the App Store'], ['https://store.steampowered.com/app/5764250/Squish_on_a_Roll/', 'Wishlist it on Steam'], ['https://misterdinguz.itch.io/squish-on-a-roll', 'Or play the demo on itch.io']] },
    { id: 'halfcocked', name: 'Half-Cocked', kind: 'Co-op flintlock hunting game for Steam', anchor: 'n-half-cocked',
      status: '<b>Steam Early Access, January 7.</b> Hunt with up to three friends.', statusText: 'Steam Early Access, January 7. Hunt with up to three friends.',
      short: 'January 7', hint: 'Hold to steady your hands. Let go to fire. Three in the black.', hintTouch: 'Drag to aim. Hold still to steady your hands, and let go to fire. Three in the black.', color: '#A9D2FF', deep: '#2F4F8F',
      links: [['https://store.steampowered.com/app/5764230/HalfCocked/', 'Wishlist it on Steam']] }
  ];
  K.game = function (id) { for (var i = 0; i < K.GAMES.length; i++) if (K.GAMES[i].id === id) return K.GAMES[i]; return null; };
  K.SEALED = [
    { id: 'u6', name: 'Untitled 6', why: 'Has a playable demo now. Still keeping it to myself.' },
    { id: 'u7', name: 'Untitled 7', why: 'Got a real name since last time. That’s all you get.' }
  ];

  // ------------------------------------------------------- time of day
  // The world follows the visitor's own clock: pastel by day, starry from 7:30 in the evening.
  // ?t=day or ?t=night pins it, which is handy for checking both.
  var pinned = /[?&]t=(day|night)\b/.exec(location.search);
  function clockTime() { var d = new Date(), h = d.getHours() + d.getMinutes() / 60; return (h >= 19.5 || h < 6.5) ? 'night' : 'day'; }
  K.time = pinned ? pinned[1] : clockTime();
  K.night = K.time === 'night';
  root.setAttribute('data-time', K.time);
  K.setTime = function (t) {
    K.time = t; K.night = t === 'night'; root.setAttribute('data-time', t); K.emit('k:time', t);
  };
  // If the page stays open across dusk or dawn, the sky changes with it.
  if (!pinned) setInterval(function () { var t = clockTime(); if (t !== K.time) K.setTime(t); }, 60000);

  // -------------------------------------------------------------- mode
  // "Make it normal" picks the plain page for good (remembered). A game's "More info" only
  // borrows it: the address gets that game's #n-... section, and Back or "Make it weird
  // again" goes back to the dream it came from. A #n-... address opens the plain page there.
  var INFO = /^#n-[\w-]+$/, borrowed = false, cameFrom = null;
  K.mode = store('local', 'keerae-mode') === 'normal' ? 'normal' : 'weird';
  if (K.mode === 'weird' && INFO.test(location.hash)) { K.mode = 'normal'; borrowed = true; }
  root.setAttribute('data-mode', K.mode);
  root.className = root.className.replace(/\bno-js\b/, 'js');
  function focusOn(el) {
    if (!el) return;
    if (el.tabIndex < 0 && !el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
    el.focus({ preventScroll: true });
  }
  function applyMode(m) { K.mode = m; root.setAttribute('data-mode', m); K.stopToy(); K.emit('k:mode', m); }
  function showSection(el) { applyMode('normal'); el.scrollIntoView(); focusOn(K.$('h2', el) || el); }
  function goBack() {
    var c = cameFrom; cameFrom = null; borrowed = false;
    applyMode('weird');
    if (c) { window.scrollTo(0, c.y); focusOn(c.el); }
    else { window.scrollTo(0, 0); focusOn(K.$('.world [data-k-start]') || K.$('.world h1')); }
  }
  K.setMode = function (m) {
    store('local', 'keerae-mode', m === 'normal' ? 'normal' : null);
    if (m === 'weird' && borrowed) {
      // Undo the step "More info" added, so Back doesn't land on the same page twice.
      if (history.state && history.state.kInfo) { history.back(); return; }
      if (INFO.test(location.hash)) history.replaceState(null, '', location.pathname + location.search);
      goBack(); return;
    }
    borrowed = false; cameFrom = null;
    if (INFO.test(location.hash)) history.replaceState(null, '', location.pathname + location.search);
    applyMode(m); window.scrollTo(0, 0);
    focusOn(m === 'normal' ? K.$('#normal h1') : K.$('.world [data-k-start]') || K.$('.world h1'));
  };
  // "More info" on a dream: the plain page, scrolled to that game's section. from is the link pressed.
  K.showInfo = function (sid, from) {
    var el = doc.getElementById(sid); if (!el) return;
    if (K.mode === 'weird') { cameFrom = { y: window.scrollY, el: from || null }; borrowed = true; }
    history.pushState({ kInfo: sid }, '', '#' + sid);
    showSection(el);
  };
  window.addEventListener('popstate', function () {
    var el = INFO.test(location.hash) ? doc.getElementById(location.hash.slice(1)) : null;
    if (el && K.mode === 'weird') { borrowed = true; showSection(el); }
    else if (!el && borrowed) goBack();
  });

  // ------------------------------------------------------------- sound
  // Off until someone switches it on. Tiny synth, no files.
  K.sound = { on: store('session', 'keerae-sound') === 'on' };
  var AC = null, master = null;
  function actx() {
    if (!AC) {
      var C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
      AC = new C(); master = AC.createGain(); master.gain.value = .2; master.connect(AC.destination);
    }
    if (AC.state === 'suspended') AC.resume();
    return AC;
  }
  function tone(type, f0, f1, dur, vol, delay, vib) {
    var c = AC, t = c.currentTime + (delay || 0), o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    if (vib) { var l = c.createOscillator(), lg = c.createGain(); l.frequency.value = vib; lg.gain.value = f0 * .04; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + dur); }
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + .02);
  }
  var noiseBuf = null;
  function noise(dur, vol, f0, f1, q, delay) {
    var c = AC, t = c.currentTime + (delay || 0);
    if (!noiseBuf) { noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate); var d = noiseBuf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    var s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = noiseBuf; f.type = 'bandpass'; f.Q.value = q || 1;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + dur + .02);
  }
  var SFX = {
    pop: function (a) { tone('sine', 760 + a * 420, 160, .13, .55); noise(.05, .22, 3200, 1400, 1.2); },
    boing: function () { tone('sine', 190, 470, .32, .4, 0, 11); },
    clack: function (a) { noise(.045, .45 + a * .2, 2600 + Math.random() * 900, 900, 5); },
    pew: function () { tone('triangle', 980, 240, .14, .16); },
    yawn: function () { tone('sine', 470, 230, 1.05, .22, 0, 6); tone('sine', 700, 340, 1.0, .06, .02, 6); },
    chime: function () { tone('sine', 1318, 1318, .3, .22); tone('sine', 1760, 1760, .36, .18, .09); },
    whoosh: function () { noise(.7, .35, 300, 2600, .7); },
    blip: function () { tone('sine', 620, 760, .07, .22); },
    thud: function (a) { tone('sine', 150 + a * 40, 52, .24, .34 + a * .12); noise(.12, .3, 900, 160, 1.4); },
    sneeze: function () { tone('sine', 300, 620, .45, .18, 0, 4); noise(.38, .7, 3200, 500, .6, .48); tone('sine', 520, 140, .25, .3, .48); },
    hum: function () { tone('sine', 392, 392, .5, .12); tone('sine', 494, 494, .5, .1, .12); },
    click: function () { noise(.03, .5, 4200, 2600, 6); tone('square', 1800, 900, .03, .05); },
    flint: function () { noise(.16, .45, 5200, 1800, .9); },
    bang: function () { tone('sine', 120, 38, .55, .55); noise(.5, .75, 1400, 120, .7); noise(.9, .25, 600, 90, .5, .05); },
    rod: function () { noise(.32, .18, 2400, 3600, 8); noise(.28, .16, 3600, 2200, 8, .36); },
    secret: function () { [1047, 1319, 1568, 2093].forEach(function (f, i) { tone('sine', f, f, .34, .17, i * .08); tone('triangle', f * 2, f * 2, .2, .035, i * .08 + .02); }); }
  };
  K.sfx = function (name, a) {
    if (!K.sound.on || !SFX[name]) return;
    if (!actx()) return;
    try { SFX[name](a || 0); } catch (e) {}
  };

  // -------------------------------------------------------------- tilt
  // iOS only hands over the sensors if asked from inside a real tap.
  K.tilt = { x: 0, y: 0, live: false };
  var tiltBound = false;
  function onOrient(e) {
    if (e.gamma == null) return;
    var ang = (screen.orientation && screen.orientation.angle) || window.orientation || 0;
    var gx = e.gamma, gy = e.beta;
    if (ang === 90) { gx = e.beta; gy = -e.gamma; } else if (ang === -90 || ang === 270) { gx = -e.beta; gy = e.gamma; }
    K.tilt.x = K.clamp(gx / 28, -1, 1); K.tilt.y = K.clamp(gy / 28, -1, 1); K.tilt.live = true;
  }
  K.askTilt = function () {
    if (tiltBound) return;
    var D = window.DeviceOrientationEvent;
    if (!D) return;
    if (typeof D.requestPermission === 'function') {
      try { D.requestPermission().then(function (r) { if (r === 'granted' && !tiltBound) { tiltBound = true; window.addEventListener('deviceorientation', onOrient); } }).catch(function () {}); } catch (e) {}
    } else if (K.touch) { tiltBound = true; window.addEventListener('deviceorientation', onOrient); }
  };

  // ------------------------------------------------------------ images
  var imgs = {};
  K.img = function (name) {
    if (!imgs[name]) { var im = new Image(); im.decoding = 'async'; im.src = (window.KIT_ASSETS && window.KIT_ASSETS[name]) || ((window.KIT_BASE || '') + 'img/' + name); imgs[name] = im; }
    return imgs[name];
  };

  // ---------------------------------------------------------- Squish
  // The marshmallow from Squish N Pops and Squish on a Roll, drawn to match the game's cover: a round
  // bun with a little parted tuft on top, and a big face. viewBox 0 0 128 122, and the body
  // spans x 11..117, y 10..110. Moods: awake, drowsy, asleep, happy, yawn, surprised, dizzy.
  // toys.js draws the same outline and face on canvas from K.SQ.
  var SQ_BODY = 'M70.4 15.7C72.3 13.9 74 10.8 76.8 10.4C78.9 10.1 83.4 13 85.7 13.9C96.7 18.2 104.8 23.6 110.7 34.1C116 43.7 117.1 54.4 117 65.1C116.9 79.3 114.7 93.4 102.2 102.1C91.7 109.4 78.2 110 65.8 110C54.5 110 42.8 110.1 32.2 105.6C15.1 98.3 11.2 83.2 11 66C10.8 49.7 13.1 35.1 25.7 23.5C33.8 16.1 43.5 12.9 54.2 11.4C57.1 11 61.2 9.6 64 10.5C66.7 11.3 68.3 13.8 70.4 15.7Z';
  K.SQ = { body: SQ_BODY, hi: 'M19.7 55.7C21.2 39.8 30.1 26.8 45.5 21.9' };
  var sqN = 0;
  function sqSVG() {
    var id = 'sqc' + (++sqN);
    return '' +
    '<ellipse class="sq-shadow" cx="64" cy="114.5" rx="42" ry="4.5" fill="rgba(51,38,63,.2)"/>' +
    '<g class="sq-body-g">' +
      '<defs><clipPath id="' + id + '"><path d="' + SQ_BODY + '"/></clipPath></defs>' +
      '<path d="' + SQ_BODY + '" fill="#FFF6E5"/>' +
      '<g clip-path="url(#' + id + ')"><ellipse cx="120" cy="64" rx="17" ry="58" fill="#E7DDF4"/><ellipse cx="64" cy="119" rx="64" ry="13" fill="#EFE7F8"/></g>' +
      '<path d="' + K.SQ.hi + '" stroke="#fff" stroke-width="5.5" stroke-linecap="round" fill="none"/>' +
      '<ellipse cx="26.5" cy="73" rx="9.5" ry="5.4" fill="#F6A6BE" opacity=".9"/><ellipse cx="101.5" cy="73" rx="9.5" ry="5.4" fill="#F6A6BE" opacity=".9"/>' +
      '<g class="sq-face" stroke-linecap="round" stroke-linejoin="round">' +
        '<g class="sq-awake"><g class="sq-blink"><g class="sq-pupils">' +
          '<ellipse cx="42" cy="55" rx="8.5" ry="11" fill="#4B3A5A"/><ellipse cx="86" cy="55" rx="8.5" ry="11" fill="#4B3A5A"/>' +
          '<circle cx="38.8" cy="50.4" r="3.5" fill="#fff"/><circle cx="82.8" cy="50.4" r="3.5" fill="#fff"/>' +
          '<circle cx="45" cy="60" r="1.5" fill="#fff"/><circle cx="89" cy="60" r="1.5" fill="#fff"/>' +
        '</g></g><path d="M56.5 73Q64 80.5 71.5 73" stroke="#4B3A5A" stroke-width="3.4" fill="none"/></g>' +
        '<g class="sq-drowsy"><g class="sq-blink">' +
          '<ellipse cx="42" cy="56" rx="8.5" ry="10" fill="#4B3A5A"/><ellipse cx="86" cy="56" rx="8.5" ry="10" fill="#4B3A5A"/>' +
          '<circle cx="39.5" cy="61.2" r="1.9" fill="#fff"/><circle cx="83.5" cy="61.2" r="1.9" fill="#fff"/>' +
          '<path d="M31 44H53V57.5Q42 61 31 57.5Z" fill="#FFF6E5"/><path d="M75 44H97V57.5Q86 61 75 57.5Z" fill="#FFF6E5"/>' +
          '<path d="M32 57.6Q42 61.2 52 57.6M76 57.6Q86 61.2 96 57.6" stroke="#4B3A5A" stroke-width="3.4" fill="none"/>' +
        '</g><ellipse cx="64" cy="75" rx="2.8" ry="3.3" fill="#7A4A5E"/></g>' +
        '<g class="sq-asleep">' +
          '<path d="M32 55Q42 63 52 55M76 55Q86 63 96 55" stroke="#4B3A5A" stroke-width="3.8" fill="none"/>' +
          '<ellipse cx="64" cy="74" rx="2.9" ry="3.4" fill="#7A4A5E"/>' +
          '<g class="sq-nose"><circle cx="77" cy="76" r="9" fill="rgba(206,236,255,.62)" stroke="#4B3A5A" stroke-width="1.7"/><circle cx="74" cy="72.8" r="2" fill="#fff"/></g>' +
        '</g>' +
        '<g class="sq-happy"><path d="M32 58Q42 47 52 58M76 58Q86 47 96 58" stroke="#4B3A5A" stroke-width="3.8" fill="none"/>' +
          '<path d="M53 68Q64 88 75 68Z" fill="#7A4A5E" stroke="#4B3A5A" stroke-width="2.8"/><path d="M58.5 78.5Q64 74.5 69.5 78.5Q64 82.5 58.5 78.5Z" fill="#F6A6BE"/></g>' +
        '<g class="sq-yawn"><path d="M33 48L47 55L33 62M95 48L81 55L95 62" stroke="#4B3A5A" stroke-width="3.6" fill="none"/>' +
          '<ellipse cx="64" cy="78" rx="7.5" ry="9.5" fill="#7A4A5E" stroke="#4B3A5A" stroke-width="2.8"/><ellipse cx="64" cy="83.5" rx="4.4" ry="2.8" fill="#F6A6BE"/></g>' +
        '<g class="sq-surprised"><g class="sq-pupils">' +
          '<ellipse cx="42" cy="54" rx="9.5" ry="12.5" fill="#4B3A5A"/><ellipse cx="86" cy="54" rx="9.5" ry="12.5" fill="#4B3A5A"/>' +
          '<circle cx="38.4" cy="48.6" r="4" fill="#fff"/><circle cx="82.4" cy="48.6" r="4" fill="#fff"/>' +
          '<circle cx="45.6" cy="60.4" r="1.7" fill="#fff"/><circle cx="89.6" cy="60.4" r="1.7" fill="#fff"/>' +
        '</g><ellipse cx="64" cy="77" rx="4.2" ry="5" fill="#7A4A5E" stroke="#4B3A5A" stroke-width="2.4"/></g>' +
        '<g class="sq-dizzy"><path d="M35 48L49 62M49 48L35 62M79 48L93 62M93 48L79 62" stroke="#4B3A5A" stroke-width="3.6" fill="none"/>' +
          '<path d="M53 76Q58.5 70.5 64 76T75 76" stroke="#4B3A5A" stroke-width="3.2" fill="none"/></g>' +
      '</g>' +
      '<path d="' + SQ_BODY + '" fill="none" stroke="#4B3A5A" stroke-width="5" stroke-linejoin="round"/>' +
    '</g>' +
    '<g class="sq-zs" fill="currentColor" font-family="DynaPuff, Fredoka, sans-serif" font-weight="700">' +
      '<text class="sq-z sq-z1" x="106" y="24" font-size="17">z</text><text class="sq-z sq-z2" x="106" y="24" font-size="13">z</text><text class="sq-z sq-z3" x="106" y="24" font-size="10">z</text>' +
    '</g>';
  }
  var POKE_DAY = ['Mm? I was resting my eyes.', 'Oh! Hi. I was totally awake.', 'Five more minutes…', 'I was dreaming about bubbles.', 'Is it lunch? It feels like lunch.', 'Boop. Okay. Back to sleep.'];
  var POKE_NIGHT = ['It’s the middle of the night…', 'Shh. The stars are sleeping too.', 'Zzz… huh? Oh. Hi.', 'Come back in the morning.', 'I was having the nicest dream.'];
  K.squish = function (opts) {
    opts = opts || {};
    var ns = 'http://www.w3.org/2000/svg';
    var svg = doc.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 128 122');
    svg.setAttribute('class', 'k-squish breathe' + (opts.cls ? ' ' + opts.cls : ''));
    svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = sqSVG();
    var cur = '', timers = [], alive = true, busy = false;
    var me = { el: svg };
    function later(fn, ms) { var t = setTimeout(function () { timers.splice(timers.indexOf(t), 1); if (alive) fn(); }, ms); timers.push(t); return t; }
    function clear() { timers.forEach(clearTimeout); timers = []; }
    me.mood = function (m) {
      if (cur) svg.classList.remove('m-' + cur);
      cur = m; svg.classList.add('m-' + m); svg.classList.toggle('asleep', m === 'asleep');
      return me;
    };
    me.base = function () { return opts.base ? opts.base() : (K.night ? 'asleep' : 'drowsy'); };
    // Idle life: by day it dozes off and nods; at night it is properly asleep.
    function idle() {
      if (!alive || busy) return;
      var b = me.base();
      me.mood(b);
      if (b === 'asleep') { later(idle, K.rnd(6000, 9000)); return; }
      var roll = Math.random();
      if (roll < .3) { me.mood('asleep'); later(function () { me.mood('yawn'); later(idle, 1200); }, K.rnd(5000, 9000)); }
      else if (roll < .55) { svg.classList.remove('nod'); void svg.getBBox; svg.classList.add('nod'); later(function () { svg.classList.remove('nod'); idle(); }, 2300); }
      else if (roll < .7) { me.mood('yawn'); K.sfx('yawn'); later(idle, 1300); }
      else later(idle, K.rnd(3000, 6000));
    }
    me.poke = function (sayAt) {
      clear(); busy = true;
      svg.classList.remove('poked'); void svg.getBoundingClientRect(); svg.classList.add('poked');
      me.mood('surprised'); K.sfx('boing');
      var line = opts.lines ? opts.lines() : K.pick(K.night ? POKE_NIGHT : POKE_DAY);
      if (sayAt !== false && line) K.say(sayAt || svg, line);
      later(function () { svg.classList.remove('poked'); me.mood(K.night ? 'drowsy' : 'awake'); }, 700);
      later(function () { me.mood('yawn'); K.sfx('yawn'); }, 2900);
      later(function () { busy = false; idle(); }, 4200);
      if (opts.onPoke) opts.onPoke(line);
      return me;
    };
    me.hold = function (m) { clear(); busy = true; me.mood(m); return me; };
    me.release = function () { busy = false; clear(); idle(); return me; };
    me.look = function (cx, cy) {
      var r = svg.getBoundingClientRect(); if (!r.width) return;
      var dx = K.clamp((cx - (r.left + r.width / 2)) / 260, -1, 1), dy = K.clamp((cy - (r.top + r.height * .5)) / 260, -1, 1);
      K.$$('.sq-pupils', svg).forEach(function (p) { p.setAttribute('transform', 'translate(' + (dx * 2.6).toFixed(2) + ' ' + (dy * 2).toFixed(2) + ')'); });
    };
    me.destroy = function () { alive = false; clear(); };
    if (opts.pokeable) {
      svg.setAttribute('role', 'button'); svg.setAttribute('tabindex', '0'); svg.removeAttribute('aria-hidden');
      svg.setAttribute('aria-label', opts.label || 'Squish the marshmallow. Poke it.');
      svg.style.cursor = 'pointer';
      svg.addEventListener('click', function (e) { e.stopPropagation(); me.poke(); });
      svg.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); me.poke(); } });
    }
    if (opts.follow) doc.addEventListener('pointermove', function (e) { if (cur === 'awake' || cur === 'surprised') me.look(e.clientX, e.clientY); }, { passive: true });
    me.mood(opts.mood || me.base());
    if (opts.idle !== false) later(idle, K.rnd(2500, 5000));
    doc.addEventListener('k:time', function () { if (!busy) { clear(); idle(); } });
    return me;
  };

  // ---------------------------------------------------- speech bubbles
  // K.say(target, text, {small, ms, parent}) floats a bubble above an element.
  K.say = function (target, text, o) {
    o = o || {};
    if (target._kSay) { target._kSay.remove(); clearTimeout(target._kSayT); }
    var b = doc.createElement('div'); b.className = 'k-say'; b.setAttribute('role', 'status');
    b.textContent = text;
    if (o.small) { var s = doc.createElement('small'); s.textContent = o.small; b.appendChild(s); }
    var parent = o.parent || doc.body; parent.appendChild(b);
    var r = target.getBoundingClientRect(), pr = parent === doc.body ? { left: -window.scrollX, top: -window.scrollY } : parent.getBoundingClientRect();
    var w = b.offsetWidth, h = b.offsetHeight;
    var pw = parent === doc.body ? doc.documentElement.clientWidth : parent.clientWidth;
    var x = r.left + r.width / 2 - pr.left - w / 2, y = r.top - pr.top - h - 14 + (o.dy || 0);
    var cx = K.clamp(x, 8, Math.max(8, pw - w - 8));
    b.style.left = cx + 'px'; b.style.top = Math.max(4, y) + 'px';
    b.style.setProperty('--tail', K.clamp(r.left + r.width / 2 - pr.left - cx, 18, w - 18) + 'px');
    target._kSay = b;
    target._kSayT = setTimeout(function () { b.classList.add('k-out'); setTimeout(function () { b.remove(); if (target._kSay === b) target._kSay = null; }, 260); }, o.ms || 2800);
    return b;
  };

  // ------------------------------------------------------ not yet games
  K.notYet = function (el, sealed, o) {
    el.classList.remove('k-wiggle'); void el.offsetWidth; el.classList.add('k-wiggle');
    K.sfx('blip');
    K.say(el, 'Not yet.', Object.assign({ small: sealed.name + '. ' + sealed.why }, o || {}));
  };
  K.bindSealed = function (el, i, o) {
    var s = K.SEALED[i];
    el.classList.add('k-sealed-btn');
    if (!el.getAttribute('aria-label')) el.setAttribute('aria-label', s.name + ', not ready yet');
    el.addEventListener('click', function (e) { e.stopPropagation(); K.notYet(el, s, o); });
  };

  // ------------------------------------------------------- controls
  K.controls = function (o) {
    o = o || {};
    var box = doc.createElement('div'); box.className = 'k-controls';
    box.innerHTML =
      '<button class="k-normal" type="button" data-k-normal><span class="k-track" aria-hidden="true"><span class="k-knob"></span></span>Make it normal</button>' +
      '<button class="k-sound" type="button" aria-pressed="' + K.sound.on + '"><svg viewBox="0 0 34 34" aria-hidden="true">' +
        '<path d="M18.6 7.4C19 7 19.5 6.2 20.1 6.1C20.7 6 21.8 6.7 22.3 7C25 8 27 9.3 28.5 11.9C29.8 14.3 30 16.9 30 19.5C30 23 29.4 26.5 26.4 28.6C23.8 30.4 20.5 30.5 17.4 30.5C14.7 30.5 11.8 30.6 9.2 29.5C5 27.7 4 24 4 19.7C4 15.7 4.5 12.2 7.6 9.3C9.6 7.5 12 6.7 14.6 6.3C15.3 6.2 16.3 5.9 17 6.1C17.7 6.3 18.1 6.9 18.6 7.4Z" fill="#FFF6E5" stroke="#4B3A5A" stroke-width="2.4" stroke-linejoin="round"/>' +
        '<ellipse cx="7.9" cy="21.4" rx="2.5" ry="1.5" fill="#F6A6BE"/><ellipse cx="26.1" cy="21.4" rx="2.5" ry="1.5" fill="#F6A6BE"/>' +
        '<g class="k-s-off" stroke="#4B3A5A" stroke-width="2" stroke-linecap="round" fill="none"><path d="M9.2 17.4Q11.6 19.6 14 17.4M20 17.4Q22.4 19.6 24.8 17.4"/><path d="M15.7 22.8H18.3"/>' +
          '<text class="k-zz" x="26" y="7.5" font-size="9" font-family="DynaPuff, sans-serif" font-weight="700" fill="#4B3A5A" stroke="none">z</text></g>' +
        '<g class="k-s-on"><ellipse cx="11.6" cy="17.2" rx="2.1" ry="2.7" fill="#4B3A5A"/><ellipse cx="22.4" cy="17.2" rx="2.1" ry="2.7" fill="#4B3A5A"/>' +
          '<ellipse cx="17" cy="23" rx="2.2" ry="2.6" fill="#7A4A5E" stroke="#4B3A5A" stroke-width="1.4"/>' +
          '<g class="k-note" fill="#4B3A5A"><circle cx="29" cy="8.5" r="2.2"/><path d="M30.6 8.5V1" stroke="#4B3A5A" stroke-width="1.6"/></g>' +
          '<g class="k-note" fill="#4B3A5A"><circle cx="3.5" cy="11" r="1.8"/><path d="M4.9 11V4.5" stroke="#4B3A5A" stroke-width="1.4"/></g></g>' +
      '</svg><span class="k-label">' + (K.sound.on ? 'Sound on' : 'Sound off') + '</span></button>';
    (o.parent || doc.body).appendChild(box);
    var nb = box.querySelector('.k-normal'), sb = box.querySelector('.k-sound'), lab = sb.querySelector('.k-label');
    sb.setAttribute('aria-label', 'Sound');
    nb.addEventListener('click', function () { K.setMode('normal'); });
    sb.addEventListener('click', function () {
      K.sound.on = !K.sound.on; store('session', 'keerae-sound', K.sound.on ? 'on' : null);
      sb.setAttribute('aria-pressed', String(K.sound.on)); lab.textContent = K.sound.on ? 'Sound on' : 'Sound off';
      if (K.sound.on) { actx(); K.sfx('chime'); }
    });
    return box;
  };

  // ----------------------------------------------- More info buttons
  var INFO_SVG = '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="7.7" fill="none" stroke="currentColor" stroke-width="2.3"/>' +
                 '<circle cx="10" cy="6.3" r="1.5" fill="currentColor"/><path d="M10 9.4V14.1" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg>';
  K.makeMore = function (id) {
    var g = K.game(id), a = doc.createElement('a'), sid = g.anchor || 'n-' + id;
    a.className = 'k-more'; a.href = '#' + sid; a.setAttribute('data-game', id);
    a.style.setProperty('--c', g.color);
    a.setAttribute('aria-label', 'More info about ' + g.name);
    a.innerHTML = INFO_SVG + '<span>More info</span>';
    a.addEventListener('click', function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button > 0) return; // a new tab opens the plain page there
      e.preventDefault(); K.showInfo(sid, a);
    });
    return a;
  };

  // ------------------------------------------------------------ toys
  // The little toys that run inside a popped dream. One at a time.
  var running = null; // { host, toy, id, opts }
  K.stopToy = function () {
    if (!running) return;
    var r = running; running = null;
    try { r.toy.stop(); } catch (e) {}
    r.host.classList.remove('k-toy-on');
    if (r.opts.onStop) r.opts.onStop();
    K.emit('k:toy', { id: r.id, on: false, host: r.host });
  };
  K.startToy = function (id, host, opts) {
    opts = opts || {};
    if (id === 'rollaway') K.askTilt();
    K.stopToy();
    if (!K.toys || !K.toys[id]) return;
    host.classList.add('k-toy', 'k-toy-on');
    if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
    var toy = K.toys[id](host, opts);
    running = { host: host, toy: toy, id: id, opts: opts };
    K.sfx('boing');
    if (opts.onStart) opts.onStart(toy);
    K.emit('k:toy', { id: id, on: true, host: host });
    return toy;
  };
  K.running = function () { return running; };

  // ------------------------------------------------------------ secrets
  // One hidden thing in each toy. Which ones were found stays in this browser only.
  // Finding every one earns Squish a party at the top of the page (keerae-party: due, then done).
  // Half-Cocked's came on 2026-12-06: a visitor who had all four finds the fifth for a second party.
  K.SECRETS = { squish: 'Clean sweep', ember: 'Untouchable', rattlecup: 'Five of a kind', rollaway: 'Ten in a row', halfcocked: 'Steady hands' };
  var SECRET_IDS = ['squish', 'ember', 'rattlecup', 'rollaway', 'halfcocked'];
  K.NUM = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];
  var found = (function () {
    try { var a = JSON.parse(store('local', 'keerae-secrets') || '[]'); return Array.isArray(a) ? a.filter(function (id) { return SECRET_IDS.indexOf(id) > -1; }) : []; }
    catch (e) { return []; }
  })();
  var party = store('local', 'keerae-party') || (found.length === SECRET_IDS.length ? 'due' : '');
  K.found = function (id) { return id ? found.indexOf(id) > -1 : found.slice(); };
  K.party = function (v) { if (v) { party = v; store('local', 'keerae-party', v); } return party; };
  K.findSecret = function (id) {
    var fresh = found.indexOf(id) < 0;
    if (fresh) { found.push(id); store('local', 'keerae-secrets', JSON.stringify(found)); }
    var r = { id: id, fresh: fresh, n: found.length, total: SECRET_IDS.length, all: found.length === SECRET_IDS.length };
    if (fresh && r.all) K.party('due');
    K.sfx('secret');
    K.emit('k:secret', r);
    return r;
  };
  doc.addEventListener('keydown', function (e) { if (e.key === 'Escape' && running) K.stopToy(); });


  // --------------------------------------------------- normal mode
  K.ready(function () {
    var n = K.$('#normal'); if (!n) return;
    var back = K.$('.n-weird', n);
    if (back) back.addEventListener('click', function () { K.setMode('weird'); });
    K.$$('.n-sealed button', n).forEach(function (b, i) { K.bindSealed(b, i); });
    var host = K.$('.n-squish', n);
    if (host) { var s = K.squish({ pokeable: true, follow: true }); host.appendChild(s.el); }
    var y = K.$('#n-year', n); if (y) y.textContent = new Date().getFullYear();
    // One track at a time, and nothing starts on its own.
    var audio = null, cur = null;
    K.$$('.n-track button', n).forEach(function (b) {
      b.addEventListener('click', function () {
        if (cur === b) { audio.pause(); return; }
        if (audio) audio.pause();
        audio = new Audio(b.getAttribute('data-src')); cur = b;
        K.$$('.n-track button', n).forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
        b.setAttribute('aria-pressed', 'true');
        audio.addEventListener('pause', function () { if (cur === b) { b.setAttribute('aria-pressed', 'false'); cur = null; } });
        audio.addEventListener('ended', function () { b.setAttribute('aria-pressed', 'false'); cur = null; });
        audio.play().catch(function () { b.setAttribute('aria-pressed', 'false'); cur = null; });
      });
    });
    doc.addEventListener('k:mode', function (e) { if (e.detail !== 'normal' && audio) audio.pause(); });
  });

  // Pause everything when the tab is hidden.
  doc.addEventListener('visibilitychange', function () { K.hidden = doc.hidden; });
})();
