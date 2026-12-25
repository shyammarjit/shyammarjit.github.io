/* Cosmos: a Big Bang intro (home page, once per browser session) and an interactive
   dark-matter background (dark theme only). Purely decorative; content is untouched. */
(function () {
  "use strict";
  var doc = document.documentElement;
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var darkMQ = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
  function isDark() {
    var t = doc.getAttribute("data-theme");
    if (t) return t === "dark";
    return !!(darkMQ && darkMQ.matches);
  }
  var rand = Math.random;
  // palette: black and white only (bright matter, grey dust, void)
  var EM = "255,255,255", EM_DEEP = "110,110,110", STEEL = "170,170,170";

  /* =============================================================== background */
  var cv = document.createElement("canvas");
  cv.className = "cosmos";
  cv.setAttribute("aria-hidden", "true");
  // inline so the canvas always sits behind the page, even if an old stylesheet is cached
  cv.style.cssText = "position:fixed;top:0;left:0;z-index:-1;pointer-events:none;";
  document.body.insertBefore(cv, document.body.firstChild);
  var ctx = cv.getContext("2d");
  var bg = document.createElement("canvas"), bctx = bg.getContext("2d");
  var W = 0, H = 0, DPR = 1, parts = [], waves = [];
  var mouse = { x: -9999, y: -9999, tx: -9999, ty: -9999, on: false };
  var inflate = false;

  function paintBackdrop() {
    bg.width = W * DPR; bg.height = H * DPR;
    bctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    bctx.clearRect(0, 0, W, H);
    // faint nebulae (dark-matter halos)
    var halos = [[0.18, 0.22, 0.55, EM_DEEP, 0.10], [0.85, 0.7, 0.6, EM_DEEP, 0.08], [0.6, 0.15, 0.35, "80,80,80", 0.07]];
    halos.forEach(function (h) {
      var g = bctx.createRadialGradient(h[0] * W, h[1] * H, 0, h[0] * W, h[1] * H, h[2] * Math.max(W, H));
      g.addColorStop(0, "rgba(" + h[3] + "," + h[4] + ")");
      g.addColorStop(1, "rgba(" + h[3] + ",0)");
      bctx.fillStyle = g; bctx.fillRect(0, 0, W, H);
    });
    // distant stars
    var n = Math.round(W * H / 2600);
    for (var i = 0; i < n; i++) {
      var a = rand() * 0.45 + 0.05;
      bctx.fillStyle = "rgba(" + (rand() < 0.15 ? EM : STEEL) + "," + a + ")";
      var s = rand() < 0.08 ? 1.3 : 0.7;
      bctx.fillRect(rand() * W, rand() * H, s, s);
    }
  }

  function seed(fromCenter) {
    var n = Math.round(Math.min(230, Math.max(70, W * H / 6200)));
    parts = [];
    for (var i = 0; i < n; i++) {
      var tx = rand() * W, ty = rand() * H;
      var p = {
        x: tx, y: ty, vx: 0, vy: 0,
        bx: (rand() - 0.5) * 0.12, by: (rand() - 0.5) * 0.12,
        r: rand() * 1.4 + 0.4, em: rand() < 0.3, tw: rand() * 6.283
      };
      if (fromCenter) {           // inflation: fly out from the singularity and settle
        p.x = W / 2 + (rand() - 0.5) * 6; p.y = H / 2 + (rand() - 0.5) * 6;
        p.vx = (tx - p.x) * 0.02; p.vy = (ty - p.y) * 0.02;
      }
      parts.push(p);
    }
  }

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 1.5);
    W = window.innerWidth; H = window.innerHeight;
    cv.width = W * DPR; cv.height = H * DPR;
    cv.style.width = W + "px"; cv.style.height = H + "px";
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    paintBackdrop();
    seed(inflate);
    inflate = false;
    if (reduce) draw(0);
  }

  function step() {
    mouse.x += (mouse.tx - mouse.x) * 0.18;
    mouse.y += (mouse.ty - mouse.y) * 0.18;
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      if (mouse.on) {                       // cursor = gravity well
        var dx = mouse.x - p.x, dy = mouse.y - p.y, d = Math.sqrt(dx * dx + dy * dy) + 0.01;
        if (d < 240) {
          var f = 0.045 * (1 - d / 240);
          p.vx += dx / d * f + (-dy / d) * f * 0.55;   // pull + swirl
          p.vy += dy / d * f + (dx / d) * f * 0.55;
        }
      }
      for (var k = 0; k < waves.length; k++) {   // click shockwaves
        var w = waves[k], ex = p.x - w.x, ey = p.y - w.y, ed = Math.sqrt(ex * ex + ey * ey) + 0.01;
        if (Math.abs(ed - w.r) < 26) { var push = 1.6 * (1 - w.r / w.max); p.vx += ex / ed * push; p.vy += ey / ed * push; }
      }
      p.vx *= 0.975; p.vy *= 0.975;
      p.x += p.vx + p.bx; p.y += p.vy + p.by;
      if (p.x < -20) p.x = W + 20; else if (p.x > W + 20) p.x = -20;
      if (p.y < -20) p.y = H + 20; else if (p.y > H + 20) p.y = -20;
      p.tw += 0.03;
    }
    for (var j = waves.length - 1; j >= 0; j--) { waves[j].r += 7; if (waves[j].r > waves[j].max) waves.splice(j, 1); }
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    var ox = mouse.on ? (mouse.x - W / 2) * -0.012 : 0, oy = mouse.on ? (mouse.y - H / 2) * -0.012 : 0;
    ctx.drawImage(bg, ox, oy, W, H);
    // cosmic web filaments
    var L = 118, L2 = L * L;
    ctx.lineWidth = 0.6;
    for (var i = 0; i < parts.length; i++) {
      var a = parts[i];
      for (var j = i + 1; j < parts.length; j++) {
        var b = parts[j], dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy;
        if (d2 < L2) {
          ctx.strokeStyle = "rgba(" + EM + "," + (0.10 * (1 - d2 / L2)).toFixed(3) + ")";
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
      }
      if (mouse.on) {
        var mx = a.x - mouse.x, my = a.y - mouse.y, m2 = mx * mx + my * my;
        if (m2 < 170 * 170) {
          ctx.strokeStyle = "rgba(" + EM + "," + (0.22 * (1 - m2 / 28900)).toFixed(3) + ")";
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke();
        }
      }
    }
    // matter
    for (var k = 0; k < parts.length; k++) {
      var p = parts[k], al = 0.55 + 0.35 * Math.sin(p.tw);
      if (p.em) {
        ctx.fillStyle = "rgba(" + EM + "," + (al * 0.12).toFixed(3) + ")";
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 3.2, 0, 6.283); ctx.fill();
      }
      ctx.fillStyle = "rgba(" + (p.em ? EM : STEEL) + "," + al.toFixed(3) + ")";
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
    }
    // the well itself: a faint event-horizon glow under the cursor
    if (mouse.on) {
      var g = ctx.createRadialGradient(mouse.x, mouse.y, 0, mouse.x, mouse.y, 140);
      g.addColorStop(0, "rgba(" + EM + ",0.07)"); g.addColorStop(1, "rgba(" + EM + ",0)");
      ctx.fillStyle = g; ctx.fillRect(mouse.x - 140, mouse.y - 140, 280, 280);
    }
    for (var q = 0; q < waves.length; q++) {
      var w = waves[q];
      ctx.strokeStyle = "rgba(" + EM + "," + (0.35 * (1 - w.r / w.max)).toFixed(3) + ")";
      ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(w.x, w.y, w.r, 0, 6.283); ctx.stroke();
    }
  }

  var running = false, shownDark = null;
  function syncTheme() {
    var d = isDark();
    if (d !== shownDark) { doc.classList.toggle("cosmos-on", d); shownDark = d; if (d && reduce) draw(); }
    return d;
  }
  function loop() {
    if (!document.hidden && syncTheme()) { step(); draw(); }
    requestAnimationFrame(loop);
  }

  window.addEventListener("pointermove", function (e) { mouse.tx = e.clientX; mouse.ty = e.clientY; if (!mouse.on) { mouse.x = mouse.tx; mouse.y = mouse.ty; } mouse.on = true; }, { passive: true });
  document.addEventListener("pointerleave", function () { mouse.on = false; });
  window.addEventListener("blur", function () { mouse.on = false; });
  window.addEventListener("pointerdown", function (e) {
    if (!reduce) waves.push({ x: e.clientX, y: e.clientY, r: 0, max: Math.max(W, H) * 0.45 });
  }, { passive: true });
  var rt; window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(resize, 150); });

  function startBackground(fromCenter) {
    if (running) return; running = true;
    inflate = !!fromCenter && !reduce;
    resize();
    syncTheme();
    if (reduce) {
      var obs = new MutationObserver(syncTheme);
      obs.observe(doc, { attributes: true, attributeFilter: ["data-theme"] });
      if (darkMQ && darkMQ.addEventListener) darkMQ.addEventListener("change", syncTheme);
    } else {
      requestAnimationFrame(loop);
    }
  }

  /* =============================================================== Big Bang intro */
  function bigBang() {
    var o = document.createElement("div");
    o.className = "bigbang"; o.setAttribute("aria-hidden", "true");
    o.style.cssText = "position:fixed;top:0;left:0;right:0;bottom:0;z-index:1000;background:#000;";
    var c = document.createElement("canvas"); o.appendChild(c);
    document.body.insertBefore(o, document.body.firstChild);
    var x = c.getContext("2d"), dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    var w = window.innerWidth, h = window.innerHeight, cx = w / 2, cy = h / 2;
    c.width = w * dpr; c.height = h * dpr; c.style.width = w + "px"; c.style.height = h + "px";
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    var R = Math.sqrt(w * w + h * h) / 2;
    var sparks = [];
    for (var i = 0; i < 900; i++) {
      var ang = rand() * 6.283, sp = Math.pow(rand(), 0.6) * R * 1.15;
      sparks.push({ c: Math.cos(ang), s: Math.sin(ang), d: sp, r: rand() * 1.8 + 0.4, em: rand() < 0.45, hot: rand() < 0.25 });
    }
    var t0 = performance.now(), done = false, revealed = false;
    var BANG = 750, FADE = 1900, END = 2800;

    function reveal() {
      if (revealed) return; revealed = true;
      try { sessionStorage.setItem("bb", "1"); } catch (e) { /* ignore */ }
      doc.classList.remove("bb-pending");
      doc.classList.add("bb-reveal");
      o.classList.add("out");
      startBackground(true);
      setTimeout(function () { doc.classList.remove("bb-reveal"); }, 1400);
    }
    function finish() {
      if (done) return; done = true; reveal();
      setTimeout(function () { if (o.parentNode) o.parentNode.removeChild(o); }, 950);
      ["pointerdown", "keydown", "wheel", "touchstart"].forEach(function (ev) { window.removeEventListener(ev, skip); });
    }
    function skip() { finish(); }
    ["pointerdown", "keydown", "wheel", "touchstart"].forEach(function (ev) { window.addEventListener(ev, skip, { passive: true }); });

    function frame(now) {
      if (done) return;
      var t = now - t0;
      if (t < BANG) {
        // the singularity: a point of infinite density, trembling
        x.fillStyle = "#000"; x.fillRect(0, 0, w, h);
        var k = t / BANG, jit = (rand() - 0.5) * 1.5 * k;
        var gr = x.createRadialGradient(cx + jit, cy - jit, 0, cx, cy, 10 + 70 * k * k);
        gr.addColorStop(0, "rgba(255,255,255,1)");
        gr.addColorStop(0.25, "rgba(" + EM + "," + (0.55 * k) + ")");
        gr.addColorStop(1, "rgba(" + EM + ",0)");
        x.fillStyle = gr; x.beginPath(); x.arc(cx, cy, 10 + 70 * k * k, 0, 6.283); x.fill();
        x.fillStyle = "#fff"; x.beginPath(); x.arc(cx + jit, cy - jit, 1.2 + 2.4 * k, 0, 6.283); x.fill();
      } else {
        var e = (t - BANG) / 1000;                      // seconds since the bang
        x.fillStyle = "rgba(0,0,0," + (e < 0.15 ? 0.6 : 0.22) + ")";  // trails
        x.fillRect(0, 0, w, h);
        var prog = 1 - Math.exp(-e * 2.6);
        // shock front
        x.lineWidth = 2;
        x.strokeStyle = "rgba(" + EM + "," + Math.max(0, 0.7 - e * 0.55).toFixed(3) + ")";
        x.beginPath(); x.arc(cx, cy, prog * R * 1.2, 0, 6.283); x.stroke();
        // expanding matter
        var fade = Math.max(0, 1 - e / 1.9);
        for (var i = 0; i < sparks.length; i++) {
          var p = sparks[i], dd = p.d * prog;
          var col = e < 0.25 || p.hot ? "255,255,255" : (p.em ? EM : STEEL);
          x.fillStyle = "rgba(" + col + "," + fade.toFixed(3) + ")";
          x.beginPath(); x.arc(cx + p.c * dd, cy + p.s * dd, p.r * (1 + (1 - prog) * 1.5), 0, 6.283); x.fill();
        }
        // the flash
        if (e < 0.45) {
          var fl = 1 - e / 0.45;
          var fg = x.createRadialGradient(cx, cy, 0, cx, cy, R * (0.2 + e * 2.5));
          fg.addColorStop(0, "rgba(255,255,255," + fl + ")");
          fg.addColorStop(0.35, "rgba(" + EM + "," + (fl * 0.6) + ")");
          fg.addColorStop(1, "rgba(" + EM + ",0)");
          x.fillStyle = fg; x.fillRect(0, 0, w, h);
        }
      }
      if (t > FADE) reveal();
      if (t > END) { finish(); return; }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  if (doc.classList.contains("bb-pending") && document.body.classList.contains("page-home") && !reduce) {
    bigBang();
  } else {
    doc.classList.remove("bb-pending");
    startBackground(false);
  }
})();
