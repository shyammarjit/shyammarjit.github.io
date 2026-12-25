/* Cosmos: one continuous scene drawn behind the page.
   Home page, once per browser session: a singularity swells and bangs; its matter
   decelerates into the background field while the page fades in. Then the universe
   forms: stars ignite one by one.
   Afterwards the field is interactive: the pointer is a glowing white arrow trailed by a
   soft ring of light, a click sends a shockwave, and a few roaming points link up nearby matter. Decorative only; shown in the dark theme (the intro always plays on black). */
(function () {
  "use strict";
  var doc = document.documentElement, body = document.body;
  var reduce = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  var darkMQ = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
  function isDark() {
    var t = doc.getAttribute("data-theme");
    if (t) return t === "dark";
    return !!(darkMQ && darkMQ.matches);
  }
  var rand = Math.random, PI2 = Math.PI * 2;
  var WHITE = "255,255,255", GREY = "175,175,175", DIM = "110,110,110";

  // easing
  function clamp01(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function smooth(a, b, x) { var t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); }
  function outQuart(k) { k = clamp01(k); return 1 - Math.pow(1 - k, 4); }
  function outCubic(k) { k = clamp01(k); return 1 - Math.pow(1 - k, 3); }
  function outExpo(k) { k = clamp01(k); return k === 1 ? 1 : 1 - Math.pow(2, -10 * k); }
  function inCubic(k) { k = clamp01(k); return k * k * k; }

  // timeline of the universe clock (ms)
  var BANG = 1100, EXPAND = 2300, REVEAL = 1750, SETTLED = BANG + EXPAND, FORMED = 22000;

  /* ------------------------------------------------------------ canvas */
  var cv = document.createElement("canvas");
  cv.className = "cosmos";
  cv.setAttribute("aria-hidden", "true");
  cv.style.cssText = "position:fixed;top:0;left:0;z-index:-1;pointer-events:none;";
  body.insertBefore(cv, body.firstChild);
  var ctx = cv.getContext("2d");
  var halo = document.createElement("canvas"), hctx = halo.getContext("2d");

  var W = 0, H = 0, CX = 0, CY = 0, R = 1, DPR = 1;
  var parts = [], sparks = [], stars = [], waves = [], nodes = [];
  var mouse = { x: 0, y: 0, tx: 0, ty: 0, on: false };
  var T = FORMED, speed = 1, intro = false, revealed = true;

  function paintHalos() {
    halo.width = W * DPR; halo.height = H * DPR;
    hctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    hctx.clearRect(0, 0, W, H);
    [[0.18, 0.22, 0.55, 0.09], [0.85, 0.72, 0.6, 0.07], [0.6, 0.12, 0.35, 0.05]].forEach(function (h) {
      var g = hctx.createRadialGradient(h[0] * W, h[1] * H, 0, h[0] * W, h[1] * H, h[2] * Math.max(W, H));
      g.addColorStop(0, "rgba(" + DIM + "," + h[3] + ")");
      g.addColorStop(1, "rgba(" + DIM + ",0)");
      hctx.fillStyle = g; hctx.fillRect(0, 0, W, H);
    });
  }

  function buildUniverse() {
    // stars: ignite one by one across the sky
    stars = [];
    var ns = Math.round(Math.min(520, Math.max(160, W * H / 2300)));
    for (var s = 0; s < ns; s++) {
      stars.push({ x: rand() * W, y: rand() * H, r: rand() < 0.1 ? 1.5 : 0.6 + rand() * 0.6,
                   born: SETTLED + 300 + Math.pow(rand(), 1.25) * 9500, tw: rand() * PI2,
                   tws: 0.0015 + rand() * 0.002, peak: 0.22 + rand() * 0.3 });
    }
    // dark matter: flies out of the singularity and settles where it lives
    parts = [];
    var np = Math.round(Math.min(230, Math.max(70, W * H / 6200)));
    for (var p = 0; p < np; p++) {
      var tx = rand() * W, ty = rand() * H;
      parts.push({ tx: tx, ty: ty, x: tx, y: ty, vx: 0, vy: 0,
                   bx: (rand() - 0.5) * 0.12, by: (rand() - 0.5) * 0.12,
                   r: rand() * 1.4 + 0.4, em: rand() < 0.3, tw: rand() * PI2,
                   free: T >= SETTLED, delay: rand() * 0.12, spawn: -1e9 });
    }
    // roaming points that link up nearby matter, like an invisible cursor
    nodes = [];
    var nn = W > 900 ? 4 : 2;
    for (var n = 0; n < nn; n++) {
      var nd = {};
      spawnNode(nd, T >= SETTLED ? T - rand() * 5000 : SETTLED + n * 1700);
      nodes.push(nd);
    }
    // short-lived sparks of the bang itself
    sparks = [];
    if (intro) {
      for (var k = 0; k < 650; k++) {
        var ang = rand() * PI2;
        sparks.push({ c: Math.cos(ang), s: Math.sin(ang), d: (0.25 + Math.pow(rand(), 0.55) * 1.05) * R * 1.25,
                      life: 1500 + rand() * 1300, r: rand() * 1.5 + 0.4, grey: rand() < 0.35 });
      }
    }
  }

  function layout() {
    DPR = Math.min(window.devicePixelRatio || 1, 1.5);
    W = window.innerWidth; H = window.innerHeight; CX = W / 2; CY = H / 2;
    R = Math.sqrt(W * W + H * H) / 2;
    cv.width = W * DPR; cv.height = H * DPR;
    cv.style.width = W + "px"; cv.style.height = H + "px";
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    paintHalos();
    buildUniverse();
  }

  /* ------------------------------------------------------------ physics */
  function spawnNode(nd, t0) {
    var ang = rand() * PI2, sp = 0.18 + rand() * 0.3;
    nd.x = W * (0.05 + rand() * 0.9); nd.y = H * (0.05 + rand() * 0.9);
    nd.vx = Math.cos(ang) * sp; nd.vy = Math.sin(ang) * sp;
    nd.turn = (rand() - 0.5) * 0.004; nd.born = t0; nd.life = 6500 + rand() * 6500;
  }
  function nodeAlpha(nd) {
    return smooth(nd.born, nd.born + 1600, T) * (1 - smooth(nd.born + nd.life - 1800, nd.born + nd.life, T)) *
           smooth(SETTLED, SETTLED + 1500, T);
  }

  function step(dt) {
    var f = dt / 16.67;
    mouse.x += (mouse.tx - mouse.x) * Math.min(1, 0.18 * f);
    mouse.y += (mouse.ty - mouse.y) * Math.min(1, 0.18 * f);
    var expK = (T - BANG) / EXPAND;
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      if (!p.free) {
        if (expK >= 1) { p.free = true; p.x = p.tx; p.y = p.ty; continue; }
        var e = outQuart((expK - p.delay) / (1 - p.delay));
        p.x = CX + (p.tx - CX) * e; p.y = CY + (p.ty - CY) * e;
        continue;
      }
      for (var k = 0; k < waves.length; k++) {                  // click shockwaves
        var w = waves[k], ex = p.x - w.x, ey = p.y - w.y, ed = Math.sqrt(ex * ex + ey * ey) + 0.01;
        if (Math.abs(ed - w.r) < 26) { var push = 1.6 * (1 - w.r / w.max); p.vx += ex / ed * push; p.vy += ey / ed * push; }
      }
      var damp = Math.pow(0.975, f);
      p.vx *= damp; p.vy *= damp;
      p.x += (p.vx + p.bx) * f; p.y += (p.vy + p.by) * f;
      if (p.x < -20) p.x = W + 20; else if (p.x > W + 20) p.x = -20;
      if (p.y < -20) p.y = H + 20; else if (p.y > H + 20) p.y = -20;
      p.tw += 0.03 * f;
    }
    for (var j = waves.length - 1; j >= 0; j--) { waves[j].r += 7 * f; if (waves[j].r > waves[j].max) waves.splice(j, 1); }
    for (var n = 0; n < nodes.length; n++) {
      var nd = nodes[n], c = Math.cos(nd.turn * f), sn = Math.sin(nd.turn * f);
      var vx = nd.vx * c - nd.vy * sn; nd.vy = nd.vx * sn + nd.vy * c; nd.vx = vx;   // gentle curving drift
      nd.x += nd.vx * f; nd.y += nd.vy * f;
      if (T > nd.born + nd.life) spawnNode(nd, T);
    }
  }

  /* ------------------------------------------------------------ drawing */
  function dot(x, y, r, col, a) {
    if (a <= 0.003) return;
    ctx.fillStyle = "rgba(" + col + "," + a.toFixed(3) + ")";
    ctx.beginPath(); ctx.arc(x, y, r, 0, PI2); ctx.fill();
  }

  function drawIntro() {
    // the singularity: swells, trembles, then dissolves into the bloom
    if (T < BANG + 450) {
      var k = inCubic(T / BANG), out = 1 - smooth(BANG, BANG + 450, T);
      var jx = (rand() - 0.5) * 1.6 * k, jy = (rand() - 0.5) * 1.6 * k;
      var hr = 6 + 70 * k;
      var g = ctx.createRadialGradient(CX, CY, 0, CX, CY, hr);
      g.addColorStop(0, "rgba(" + WHITE + "," + (0.55 * smooth(0, 300, T) * out) + ")");
      g.addColorStop(1, "rgba(" + WHITE + ",0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(CX, CY, hr, 0, PI2); ctx.fill();
      dot(CX + jx, CY + jy, 1 + 2.6 * k, WHITE, smooth(0, 250, T) * out);
    }
    if (T < BANG - 120) return;
    var t = T - BANG;
    // bloom: rises fast, decays softly (no hard white screen)
    var ba = 0.85 * smooth(-120, 90, t) * Math.exp(-Math.max(0, t) / 520);
    if (ba > 0.004) {
      var br = R * (0.06 + 0.95 * outExpo(t / 1600));
      var bg = ctx.createRadialGradient(CX, CY, 0, CX, CY, br);
      bg.addColorStop(0, "rgba(" + WHITE + "," + ba.toFixed(3) + ")");
      bg.addColorStop(0.3, "rgba(" + GREY + "," + (ba * 0.35).toFixed(3) + ")");
      bg.addColorStop(1, "rgba(" + GREY + ",0)");
      ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    }
    // shock front
    var sk = t / 2000;
    if (sk > 0 && sk < 1) {
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = "rgba(" + WHITE + "," + (0.45 * Math.pow(1 - sk, 2)).toFixed(3) + ")";
      ctx.beginPath(); ctx.arc(CX, CY, R * 1.3 * outCubic(sk), 0, PI2); ctx.stroke();
    }
    // sparks drawn as short streaks: motion without trail artefacts
    if (t > 0) {
      ctx.lineCap = "round";
      for (var i = 0; i < sparks.length; i++) {
        var s = sparks[i], q = t / s.life;
        if (q >= 1) continue;
        var e1 = outCubic(q), e0 = outCubic(Math.max(0, q - 0.035));
        var a = Math.pow(1 - q, 1.6) * smooth(0, 0.04, q);
        if (a < 0.01) continue;
        ctx.strokeStyle = "rgba(" + (s.grey ? GREY : WHITE) + "," + a.toFixed(3) + ")";
        ctx.lineWidth = s.r * (1.4 - q);
        ctx.beginPath();
        ctx.moveTo(CX + s.c * s.d * e0, CY + s.s * s.d * e0);
        ctx.lineTo(CX + s.c * s.d * e1, CY + s.s * s.d * e1);
        ctx.stroke();
      }
    }
  }

  function drawStars(k) {
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i], age = T - s.born;
      if (age <= 0) continue;
      var on = smooth(0, 700, age), tw = 0.75 + 0.25 * Math.sin(s.tw + T * s.tws);
      var col = WHITE;
      if (age < 1400) {                                         // ignition flare
        var fk = age / 1400, fa = 0.2 * k * Math.sin(Math.PI * clamp01(fk * 1.6)) * (1 - fk);
        if (fa > 0.01) {
          var fr = s.r * (4 + 10 * fk);
          var g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, fr);
          g.addColorStop(0, "rgba(" + col + "," + fa.toFixed(3) + ")");
          g.addColorStop(1, "rgba(" + col + ",0)");
          ctx.fillStyle = g; ctx.fillRect(s.x - fr, s.y - fr, fr * 2, fr * 2);
        }
      }
      if (s.r > 1.2) dot(s.x, s.y, s.r * 2.6, col, 0.06 * k * on * tw);
      dot(s.x, s.y, s.r, col, s.peak * k * on * tw);
    }
  }

  var LANDED_DIM = 0.4;                                         // background brightness behind the page
  function draw() {
    ctx.clearRect(0, 0, W, H);
    var bgK = 1 - (1 - LANDED_DIM) * smooth(REVEAL, SETTLED + 800, T);
    var free = mouse.on && T > SETTLED;
    var ox = free ? (mouse.x - CX) * -0.012 : 0, oy = free ? (mouse.y - CY) * -0.012 : 0;
    ctx.globalAlpha = smooth(BANG + 500, BANG + 3000, T) * bgK;
    if (ctx.globalAlpha > 0) ctx.drawImage(halo, ox, oy, W, H);
    ctx.globalAlpha = 1;
    drawStars(bgK);

    // cosmic web filaments: appear as the matter settles
    for (var nn = 0; nn < nodes.length; nn++) nodes[nn].a = nodeAlpha(nodes[nn]);
    var web = smooth(BANG + 900, SETTLED + 600, T);
    var pa = smooth(BANG + 60, BANG + 700, T);
    if (web > 0) {
      var L = 118, L2 = L * L;
      ctx.lineWidth = 0.6;
      for (var i = 0; i < parts.length; i++) {
        var a = parts[i], fa = smooth(a.spawn, a.spawn + 1500, T);
        for (var j = i + 1; j < parts.length; j++) {
          var b = parts[j], dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy;
          if (d2 < L2) {
            var la = 0.10 * bgK * web * (1 - d2 / L2) * Math.min(fa, smooth(b.spawn, b.spawn + 1500, T));
            if (la < 0.004) continue;
            ctx.strokeStyle = "rgba(" + WHITE + "," + la.toFixed(3) + ")";
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          }
        }
        if (a.free) {                                         // roaming points link nearby matter
          for (var n = 0; n < nodes.length; n++) {
            var nd = nodes[n], na = nd.a;
            if (na <= 0) continue;
            var mx = a.x - nd.x, my = a.y - nd.y, m2 = mx * mx + my * my;
            if (m2 < 28900) {
              ctx.strokeStyle = "rgba(" + WHITE + "," + (0.22 * Math.max(bgK, 0.6) * na * fa * (1 - m2 / 28900)).toFixed(3) + ")";
              ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(nd.x, nd.y); ctx.stroke();
            }
          }
        }
      }
    }
    if (pa > 0) {
      for (var k = 0; k < parts.length; k++) {
        var p = parts[k], al = (0.55 + 0.35 * Math.sin(p.tw)) * pa * bgK * smooth(p.spawn, p.spawn + 1500, T);
        if (p.em) dot(p.x, p.y, p.r * 3.2, WHITE, al * 0.12);
        dot(p.x, p.y, p.r, p.em ? WHITE : GREY, al);
      }
    }
    for (var g = 0; g < nodes.length; g++) {
      var N = nodes[g];
      if (N.a <= 0.01) continue;
      var ng = ctx.createRadialGradient(N.x, N.y, 0, N.x, N.y, 90);
      ng.addColorStop(0, "rgba(" + WHITE + "," + (0.035 * N.a).toFixed(3) + ")"); ng.addColorStop(1, "rgba(" + WHITE + ",0)");
      ctx.fillStyle = ng; ctx.fillRect(N.x - 90, N.y - 90, 180, 180);
    }
    if (free) {
      var gw = ctx.createRadialGradient(mouse.x, mouse.y, 0, mouse.x, mouse.y, 140);
      gw.addColorStop(0, "rgba(" + WHITE + ",0.07)"); gw.addColorStop(1, "rgba(" + WHITE + ",0)");
      ctx.fillStyle = gw; ctx.fillRect(mouse.x - 140, mouse.y - 140, 280, 280);
    }
    for (var q = 0; q < waves.length; q++) {
      var w = waves[q];
      ctx.strokeStyle = "rgba(" + WHITE + "," + (0.35 * (1 - w.r / w.max)).toFixed(3) + ")";
      ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(w.x, w.y, w.r, 0, PI2); ctx.stroke();
    }
    if (intro && T < BANG + 3200) drawIntro();
  }

  /* ------------------------------------------------------------ page reveal */
  var shownDark = null;
  function syncTheme(force) {
    var d = isDark();
    if (d !== shownDark || force) {
      doc.classList.toggle("cosmos-on", d);
      doc.classList.toggle("glow-cursor", d && finePointer);
      shownDark = d;
    }
    return d || doc.classList.contains("bb-intro");
  }

  function reveal() {
    if (revealed) return; revealed = true;
    try { sessionStorage.setItem("bb", "1"); } catch (e) { /* ignore */ }
    doc.classList.add("bb-run");
    // next frame: drop the hidden state so the staggered transitions run
    requestAnimationFrame(function () {
      doc.classList.remove("bb-pending");
      doc.classList.remove("bb-intro");
      syncTheme(true);
      setTimeout(function () { doc.classList.remove("bb-run"); }, 3200);
    });
  }

  /* ------------------------------------------------------------ loop & input */
  var last = 0;
  function loop(now) {
    var dt = last ? Math.min(50, now - last) : 16.67; last = now;
    if (!document.hidden) {
      T += dt * speed;
      if (speed > 1 && T > SETTLED + 400) speed = 1;
      if (intro && !revealed && T >= REVEAL) reveal();
      if (syncTheme(false)) { step(dt); draw(); }
    }
    requestAnimationFrame(loop);
  }

  /* ------------------------------------------------------------ pointer */
  // A crisp arrow that tracks the mouse exactly, plus a soft ring of light that glides after it.
  var finePointer = !!(window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches);
  var FIX = "position:fixed;top:0;left:0;pointer-events:none;";
  var dotEl = document.createElement("div");
  dotEl.className = "cursor-glow";
  dotEl.setAttribute("aria-hidden", "true");
  dotEl.style.cssText = FIX + "z-index:2001;";
  dotEl.innerHTML =
    '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><defs>' +
    '<linearGradient id="cg-fill" x1="0" y1="0" x2="0.9" y2="1"><stop offset="0" stop-color="#ffffff"/>' +
    '<stop offset="0.65" stop-color="#f1f1f1"/><stop offset="1" stop-color="#c9c9c9"/></linearGradient></defs>' +
    '<path class="cg-arrow" d="M3 2.4 C3 1.9 3.5 1.7 3.9 2 L19.6 13.4 C20 13.7 19.8 14.3 19.3 14.3 L12.1 14.6 ' +
    'L8.1 21.1 C7.8 21.6 7.2 21.5 7.1 20.9 Z"/>' +
    '<path class="cg-shine" d="M5 5.2 L5 15.6"/></svg>';
  var haloEl = document.createElement("div");
  haloEl.className = "cursor-halo";
  haloEl.setAttribute("aria-hidden", "true");
  haloEl.style.cssText = FIX + "z-index:2000;";
  var rippleEl = document.createElement("div");
  rippleEl.className = "cursor-ripple";
  rippleEl.setAttribute("aria-hidden", "true");
  rippleEl.style.cssText = FIX + "z-index:1999;";
  body.appendChild(rippleEl); body.appendChild(haloEl); body.appendChild(dotEl);

  var ptr = { x: -100, y: -100, hx: -100, hy: -100, seen: false };
  function setCls(c, on) { dotEl.classList.toggle(c, on); haloEl.classList.toggle(c, on); }
  var INTERACTIVE = "a, button, input, select, textarea, label, summary, [role=button], [tabindex]:not([tabindex='-1'])";
  document.addEventListener("pointerover", function (e) {
    setCls("link", !!(e.target.closest && e.target.closest(INTERACTIVE)));
  }, { passive: true });
  document.addEventListener("pointerdown", function (e) {
    setCls("down", true);
    if (e.pointerType === "mouse" || e.pointerType === "pen") {
      rippleEl.style.transform = "translate(" + e.clientX + "px," + e.clientY + "px)";
      rippleEl.classList.remove("go"); void rippleEl.offsetWidth; rippleEl.classList.add("go");
    }
  }, { passive: true });
  document.addEventListener("pointerup", function () { setCls("down", false); }, { passive: true });

  function hidePointer() { setCls("on", false); }
  function pointerFrame() {                                  // the ring eases after the arrow
    if (ptr.seen) {
      ptr.hx += (ptr.x - ptr.hx) * 0.2; ptr.hy += (ptr.y - ptr.hy) * 0.2;
      haloEl.style.transform = "translate(" + ptr.hx.toFixed(1) + "px," + ptr.hy.toFixed(1) + "px)";
    }
    requestAnimationFrame(pointerFrame);
  }
  if (finePointer && !reduce) requestAnimationFrame(pointerFrame);

  window.addEventListener("pointermove", function (e) {
    if (e.pointerType === "mouse" || e.pointerType === "pen") {
      ptr.x = e.clientX; ptr.y = e.clientY;
      if (!ptr.seen || reduce) { ptr.hx = ptr.x; ptr.hy = ptr.y; ptr.seen = true; }
      if (reduce) haloEl.style.transform = "translate(" + ptr.x + "px," + ptr.y + "px)";
      dotEl.style.transform = "translate(" + e.clientX + "px," + e.clientY + "px)";
      setCls("on", true);
    }
    mouse.tx = e.clientX; mouse.ty = e.clientY;
    if (!mouse.on) { mouse.x = mouse.tx; mouse.y = mouse.ty; }
    mouse.on = true;
  }, { passive: true });
  document.addEventListener("pointerleave", function () { mouse.on = false; hidePointer(); });
  document.documentElement.addEventListener("mouseleave", hidePointer);
  window.addEventListener("blur", function () { mouse.on = false; hidePointer(); });
  window.addEventListener("pointerdown", function (e) {
    if (!reduce && T > SETTLED) waves.push({ x: e.clientX, y: e.clientY, r: 0, max: Math.max(W, H) * 0.45 });
  }, { passive: true });
  var rt;
  window.addEventListener("resize", function () {
    clearTimeout(rt);
    rt = setTimeout(function () { layout(); if (reduce) draw(); }, 150);
  });

  // impatient visitors: fast-forward smoothly instead of cutting
  function skip() {
    if (!intro || T > SETTLED) return;
    speed = 5; if (T < BANG - 120) T = BANG - 120;
    if (!revealed) reveal();
  }

  /* ------------------------------------------------------------ start */
  var playIntro = doc.classList.contains("bb-pending") && body.classList.contains("page-home") && !reduce;
  if (playIntro) {
    intro = true; revealed = false; T = 0;
    doc.classList.add("bb-intro");
    ["pointerdown", "keydown", "wheel", "touchstart"].forEach(function (ev) {
      window.addEventListener(ev, skip, { passive: true });
    });
  } else {
    doc.classList.remove("bb-pending");
  }
  layout();
  syncTheme(true);
  if (reduce) {
    draw();
    new MutationObserver(function () { if (syncTheme(false)) draw(); })
      .observe(doc, { attributes: true, attributeFilter: ["data-theme"] });
    if (darkMQ && darkMQ.addEventListener) darkMQ.addEventListener("change", function () { if (syncTheme(false)) draw(); });
  } else {
    requestAnimationFrame(loop);
  }
})();
