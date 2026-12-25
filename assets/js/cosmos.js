/* Cosmos: one continuous scene drawn behind the page.
   Home page, once per browser session: a singularity swells and bangs; its matter
   decelerates into the background field while the page fades in. Then the universe
   forms: stars ignite (white and red) and black holes are born, with gas spiralling
   into an accretion disk around a growing event horizon and nearby matter swallowed.
   Afterwards the field is interactive: the cursor is a gravity well, a click sends a
   shockwave. Decorative only; shown in the dark theme (the intro always plays on black). */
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
  var WHITE = "255,255,255", GREY = "175,175,175", DIM = "110,110,110", RED = "255,74,60";

  // easing
  function clamp01(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function smooth(a, b, x) { var t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); }
  function outQuart(k) { k = clamp01(k); return 1 - Math.pow(1 - k, 4); }
  function outCubic(k) { k = clamp01(k); return 1 - Math.pow(1 - k, 3); }
  function outExpo(k) { k = clamp01(k); return k === 1 ? 1 : 1 - Math.pow(2, -10 * k); }
  function inCubic(k) { k = clamp01(k); return k * k * k; }
  function gauss() { return (rand() + rand() + rand() - 1.5) / 1.5; }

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
  var parts = [], sparks = [], stars = [], holes = [], waves = [];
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

  function makeHole(x, y, rh, born, nDots) {
    var bh = { x: x, y: y, rh: rh, born: born, tilt: 0.24 + rand() * 0.08, ori: (rand() - 0.5) * 0.5,
               dir: rand() < 0.5 ? -1 : 1, dots: [] };
    for (var i = 0; i < nDots; i++) {
      var rr = rh * (1.55 + Math.pow(rand(), 1.7) * 4.6);
      bh.dots.push({ rr: rr, a: rand() * PI2, s: rand() * 1.0 + 0.35, red: rand() < 0.08,
                     al: rand() * 0.45 + 0.3, w: 0.0016 * Math.pow(rh * 1.55 / rr, 1.5),
                     arm: (i % 2) * Math.PI + gauss() * 0.4 });
    }
    return bh;
  }

  function buildUniverse() {
    var m = Math.min(W, H);
    // black holes: born a few seconds after the bang, out of collapsing spirals of gas
    holes = [makeHole(W * 0.8, H * 0.83, m * 0.045, SETTLED + 700, 420)];
    if (W > 700) holes.push(makeHole(W * 0.055, H * 0.3, m * 0.026, SETTLED + 3200, 240));
    // stars: ignite one by one; some cluster around the black holes, the rest spread out
    stars = [];
    var ns = Math.round(Math.min(520, Math.max(160, W * H / 2300)));
    for (var s = 0; s < ns; s++) {
      var x, y, near = rand() < 0.3 ? holes[(rand() * holes.length) | 0] : null;
      if (near) { x = near.x + gauss() * near.rh * 14; y = near.y + gauss() * near.rh * 9; }
      else { x = rand() * W; y = rand() * H; }
      stars.push({ x: x, y: y, r: rand() < 0.1 ? 1.5 : 0.6 + rand() * 0.6, red: rand() < 0.24,
                   born: SETTLED + 300 + Math.pow(rand(), 1.25) * 9500, tw: rand() * PI2,
                   tws: 0.0015 + rand() * 0.002, peak: 0.45 + rand() * 0.55 });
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
  function respawn(p) {
    var e = (rand() * 4) | 0;                                   // matter falls in from the edges
    p.x = e === 0 ? -10 : e === 1 ? W + 10 : rand() * W;
    p.y = e === 2 ? -10 : e === 3 ? H + 10 : rand() * H;
    if (e < 2) p.y = rand() * H;
    p.vx = p.vy = 0; p.spawn = T;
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
      if (mouse.on) {                                           // cursor = gravity well
        var dx = mouse.x - p.x, dy = mouse.y - p.y, d = Math.sqrt(dx * dx + dy * dy) + 0.01;
        if (d < 240) {
          var g = 0.045 * (1 - d / 240) * f;
          p.vx += dx / d * g + (-dy / d) * g * 0.55;
          p.vy += dy / d * g + (dx / d) * g * 0.55;
        }
      }
      for (var h = 0; h < holes.length; h++) {                  // black holes pull and swallow
        var B = holes[h], grow = smooth(B.born + 1200, B.born + 4500, T);
        if (grow <= 0) continue;
        var hx = B.x - p.x, hy = B.y - p.y, hd = Math.sqrt(hx * hx + hy * hy) + 0.01, reach = B.rh * 12;
        if (hd < B.rh * 1.05 * grow) { respawn(p); break; }
        if (hd < reach) {
          var hg = 0.03 * grow * Math.pow(1 - hd / reach, 2) * f;
          p.vx += hx / hd * hg - B.dir * (hy / hd) * hg * 0.9;
          p.vy += hy / hd * hg + B.dir * (hx / hd) * hg * 0.9;
        }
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

  // one black hole: glow, far half of the disk, lensed halo, horizon, photon ring, near half
  function drawHole(B) {
    var form = smooth(B.born, B.born + 5200, T);
    if (form <= 0) return;
    var grow = outCubic(smooth(B.born + 1200, B.born + 4500, T));
    var ring = smooth(B.born + 2600, B.born + 5400, T);
    var rh = B.rh * grow, RH = B.rh;
    var spread = 1 + 2.4 * (1 - form), twist = (1 - form) * 3.2;

    var glow = ctx.createRadialGradient(B.x, B.y, 0, B.x, B.y, RH * 8);
    glow.addColorStop(0, "rgba(" + WHITE + "," + (0.12 * form).toFixed(3) + ")");
    glow.addColorStop(1, "rgba(" + WHITE + ",0)");
    ctx.fillStyle = glow; ctx.fillRect(B.x - RH * 8, B.y - RH * 8, RH * 16, RH * 16);

    // the disk as a glowing band; the approaching side (Doppler) is brighter
    ctx.save(); ctx.translate(B.x, B.y); ctx.rotate(B.ori);
    var lg = ctx.createLinearGradient(-RH * 5, 0, RH * 5, 0);
    var hi = "rgba(" + WHITE + ",1)", lo = "rgba(" + WHITE + ",0.32)";
    lg.addColorStop(0, B.dir > 0 ? hi : lo); lg.addColorStop(0.5, "rgba(" + WHITE + ",0.7)"); lg.addColorStop(1, B.dir > 0 ? lo : hi);
    ctx.strokeStyle = lg;
    ctx.lineCap = "butt";
    function band(a0, a1, k) {
      for (var i = 0; i < 22; i++) {
        var r = RH * (1.6 + i * 0.145) * spread;
        ctx.globalAlpha = k * 0.34 * form * Math.pow(1.6 * RH / (r / spread), 1.3);
        ctx.lineWidth = RH * 0.2;
        ctx.beginPath(); ctx.ellipse(0, 0, r, r * B.tilt, 0, a0, a1); ctx.stroke();
      }
    }
    band(Math.PI, PI2, 0.8);                              // far half, behind the horizon
    if (rh > 0.5) {
      // far side of the disk bent up and over the horizon by gravity (lensed halo)
      for (var j = 0; j < 6; j++) {
        var lr = rh * (1.32 + j * 0.13);
        ctx.globalAlpha = 0.5 * ring * (1 - j / 6);
        ctx.lineWidth = RH * 0.16;
        ctx.beginPath(); ctx.ellipse(0, 0, lr, lr * 0.92, 0, Math.PI * 1.02, Math.PI * 1.98); ctx.stroke();
        ctx.globalAlpha = 0.18 * ring * (1 - j / 6);
        ctx.beginPath(); ctx.ellipse(0, 0, lr * 0.9, lr * 0.7, 0, 0.06 * Math.PI, 0.94 * Math.PI); ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    function particles(front) {
      var co = Math.cos(B.ori), so = Math.sin(B.ori);
      for (var i = 0; i < B.dots.length; i++) {
        var d = B.dots[i];
        var ang = d.a + B.dir * d.w * T + d.arm * (1 - form) + twist * (d.rr / RH) * 0.25;
        var sn = Math.sin(ang);
        if ((sn > 0) !== front) continue;
        var r = d.rr * spread, lx = Math.cos(ang) * r, ly = sn * r * B.tilt;
        var x = B.x + lx * co - ly * so, y = B.y + lx * so + ly * co;
        var inner = Math.pow(RH * 1.55 / d.rr, 0.8);
        var a = d.al * (0.4 + 0.6 * form) * (0.35 + 0.65 * inner) * (1 + 0.55 * Math.cos(ang) * B.dir);
        if (a < 0.01) continue;
        ctx.fillStyle = "rgba(" + (d.red ? RED : WHITE) + "," + Math.min(1, a).toFixed(3) + ")";
        ctx.fillRect(x, y, d.s, d.s);
      }
    }
    particles(false);
    if (rh > 0.5) {
      ctx.fillStyle = "#000";                              // event horizon
      ctx.beginPath(); ctx.arc(B.x, B.y, rh, 0, PI2); ctx.fill();
      var pg = ctx.createRadialGradient(B.x, B.y, rh * 0.96, B.x, B.y, rh * 1.5);
      pg.addColorStop(0, "rgba(" + WHITE + "," + (0.6 * ring).toFixed(3) + ")");
      pg.addColorStop(0.3, "rgba(" + WHITE + "," + (0.16 * ring).toFixed(3) + ")");
      pg.addColorStop(1, "rgba(" + WHITE + ",0)");
      ctx.fillStyle = pg;
      ctx.beginPath(); ctx.arc(B.x, B.y, rh * 1.5, 0, PI2); ctx.arc(B.x, B.y, rh, 0, PI2, true); ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = "rgba(" + WHITE + "," + (0.85 * ring).toFixed(3) + ")";
      ctx.beginPath(); ctx.arc(B.x, B.y, rh * 1.03, 0, PI2); ctx.stroke();
    }
    // near half of the disk crosses in front of the horizon
    ctx.save(); ctx.translate(B.x, B.y); ctx.rotate(B.ori); ctx.strokeStyle = lg;
    band(0, Math.PI, 1);
    ctx.globalAlpha = 1; ctx.restore();
    particles(true);
  }

  function drawStars() {
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i], age = T - s.born;
      if (age <= 0) continue;
      var on = smooth(0, 700, age), tw = 0.75 + 0.25 * Math.sin(s.tw + T * s.tws);
      var col = s.red ? RED : WHITE;
      if (age < 1400) {                                         // ignition flare
        var fk = age / 1400, fa = 0.45 * Math.sin(Math.PI * clamp01(fk * 1.6)) * (1 - fk);
        if (fa > 0.01) {
          var fr = s.r * (4 + 10 * fk);
          var g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, fr);
          g.addColorStop(0, "rgba(" + col + "," + fa.toFixed(3) + ")");
          g.addColorStop(1, "rgba(" + col + ",0)");
          ctx.fillStyle = g; ctx.fillRect(s.x - fr, s.y - fr, fr * 2, fr * 2);
        }
      }
      if (s.red || s.r > 1.2) dot(s.x, s.y, s.r * 2.6, col, 0.12 * on * tw);
      dot(s.x, s.y, s.r, col, s.peak * on * tw);
    }
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    var free = mouse.on && T > SETTLED;
    var ox = free ? (mouse.x - CX) * -0.012 : 0, oy = free ? (mouse.y - CY) * -0.012 : 0;
    ctx.globalAlpha = smooth(BANG + 500, BANG + 3000, T);
    if (ctx.globalAlpha > 0) ctx.drawImage(halo, ox, oy, W, H);
    ctx.globalAlpha = 1;
    drawStars();

    // cosmic web filaments: appear as the matter settles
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
            var la = 0.10 * web * (1 - d2 / L2) * Math.min(fa, smooth(b.spawn, b.spawn + 1500, T));
            if (la < 0.004) continue;
            ctx.strokeStyle = "rgba(" + WHITE + "," + la.toFixed(3) + ")";
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          }
        }
        if (free && a.free) {
          var mx = a.x - mouse.x, my = a.y - mouse.y, m2 = mx * mx + my * my;
          if (m2 < 28900) {
            ctx.strokeStyle = "rgba(" + WHITE + "," + (0.22 * fa * (1 - m2 / 28900)).toFixed(3) + ")";
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke();
          }
        }
      }
    }
    if (pa > 0) {
      for (var k = 0; k < parts.length; k++) {
        var p = parts[k], al = (0.55 + 0.35 * Math.sin(p.tw)) * pa * smooth(p.spawn, p.spawn + 1500, T);
        if (p.em) dot(p.x, p.y, p.r * 3.2, WHITE, al * 0.12);
        dot(p.x, p.y, p.r, p.em ? WHITE : GREY, al);
      }
    }
    for (var h = 0; h < holes.length; h++) drawHole(holes[h]);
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
    if (d !== shownDark || force) { doc.classList.toggle("cosmos-on", d); shownDark = d; }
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

  window.addEventListener("pointermove", function (e) {
    mouse.tx = e.clientX; mouse.ty = e.clientY;
    if (!mouse.on) { mouse.x = mouse.tx; mouse.y = mouse.ty; }
    mouse.on = true;
  }, { passive: true });
  document.addEventListener("pointerleave", function () { mouse.on = false; });
  window.addEventListener("blur", function () { mouse.on = false; });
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
