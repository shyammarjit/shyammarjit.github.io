/* Shyam Marjit — small progressive enhancements. The page works without JS. */
(function () {
  "use strict";
  var doc = document.documentElement;
  doc.classList.add("js");

  /* ---------- Theme toggle (remembers the choice when storage is available) ---------- */
  var toggle = document.querySelector(".theme-toggle");
  function systemDark() { return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches; }
  function currentTheme() { return doc.getAttribute("data-theme") || (systemDark() ? "dark" : "light"); }
  if (toggle) {
    toggle.addEventListener("click", function () {
      var next = currentTheme() === "dark" ? "light" : "dark";
      doc.setAttribute("data-theme", next);
      try { localStorage.setItem("theme", next); } catch (e) { /* storage unavailable */ }
      toggle.setAttribute("aria-label", next === "dark" ? "Switch to light theme" : "Switch to dark theme");
    });
  }

  /* ---------- Top bar border + brand after the hero ---------- */
  var topbar = document.querySelector(".topbar");
  function onScroll() { if (topbar) topbar.classList.toggle("scrolled", window.scrollY > 120); }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- Scroll-spy for nav ---------- */
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.topbar-nav a[href^="#"]'));
  if ("IntersectionObserver" in window && navLinks.length) {
    var byId = {};
    navLinks.forEach(function (a) { byId[a.getAttribute("href").slice(1)] = a; });
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting && byId[en.target.id]) {
          navLinks.forEach(function (a) { a.classList.remove("active"); });
          byId[en.target.id].classList.add("active");
        }
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    Object.keys(byId).forEach(function (id) { var el = document.getElementById(id); if (el) spy.observe(el); });
  }

  /* ---------- Reveal on scroll ---------- */
  var reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    var ro = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("in"); ro.unobserve(en.target); } });
    }, { rootMargin: "0px 0px -8% 0px" });
    reveals.forEach(function (el) { ro.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("in"); });
  }

  /* ---------- Email (assembled at runtime to deter scrapers) ---------- */
  document.querySelectorAll("[data-email]").forEach(function (el) {
    var parts = el.getAttribute("data-email").split("|");   // user|domain
    var addr = parts[0] + "@" + parts[1];
    var code = el.querySelector("code");
    var btn = el.querySelector(".linklike");
    if (code) code.textContent = addr;
    if (btn) {
      btn.textContent = "copy";
      btn.addEventListener("click", function () {
        copyText(addr, function () { btn.textContent = "copied"; setTimeout(function () { btn.textContent = "copy"; }, 1600); });
      });
    }
    el.querySelectorAll("a[data-mailto]").forEach(function (a) { a.href = "mailto:" + addr; });
  });

  function copyText(text, done) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text); done(); });
    } else { fallbackCopy(text); done(); }
  }
  function fallbackCopy(text) {
    var ta = document.createElement("textarea");
    ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "absolute"; ta.style.left = "-9999px";
    document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); } catch (e) { /* ignore */ }
    document.body.removeChild(ta);
  }

  /* ---------- "Show more" collapsibles ---------- */
  document.querySelectorAll(".more-btn[aria-controls]").forEach(function (btn) {
    var target = document.getElementById(btn.getAttribute("aria-controls"));
    var label = btn.querySelector("span");
    btn.addEventListener("click", function () {
      var open = target.getAttribute("data-open") !== "true";
      target.setAttribute("data-open", open ? "true" : "false");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      if (label) label.textContent = open ? "Show less" : "Show more";
    });
  });

  /* ---------- Publications: Selected / All, search, abstract & BibTeX ---------- */
  var papers = document.getElementById("papers");
  if (papers) {
    var seg = papers.querySelector(".seg");
    var thumb = papers.querySelector(".seg-thumb");
    var segBtns = Array.prototype.slice.call(papers.querySelectorAll(".seg button"));
    var hint = papers.querySelector(".pub-hint");
    var search = document.getElementById("pub-search");
    var pubs = Array.prototype.slice.call(papers.querySelectorAll(".pub"));
    var empty = papers.querySelector(".pub-empty");

    function placeThumb() {
      var on = seg.querySelector('[aria-pressed="true"]');
      if (!on || !thumb) return;
      thumb.style.width = on.offsetWidth + "px";
      thumb.style.transform = "translateX(" + (on.offsetLeft - 3) + "px)";
    }
    function setMode(mode) {
      papers.setAttribute("data-mode", mode);
      segBtns.forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-mode") === mode ? "true" : "false"); });
      placeThumb();
      filter();
    }
    function filter() {
      var q = (search && search.value || "").trim().toLowerCase();
      var mode = papers.getAttribute("data-mode");
      if (q && mode === "selected") { setMode("all"); return; }
      var shown = 0;
      pubs.forEach(function (p) {
        var hit = !q || p.getAttribute("data-search").indexOf(q) !== -1;
        p.hidden = !hit;
        if (hit && (mode === "all" || p.hasAttribute("data-selected"))) shown++;
        if (hit) p.classList.add("in");
      });
      if (empty) empty.hidden = shown !== 0;
      if (hint) hint.hidden = mode !== "selected";
    }
    segBtns.forEach(function (b) { b.addEventListener("click", function () { setMode(b.getAttribute("data-mode")); }); });
    if (search) search.addEventListener("input", filter);
    window.addEventListener("resize", placeThumb);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(placeThumb);
    placeThumb();

    papers.querySelectorAll(".pub-toggle").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var pub = btn.closest(".pub");
        var name = btn.getAttribute("data-panel");
        var open = btn.getAttribute("aria-expanded") !== "true";
        pub.querySelectorAll(".pub-toggle").forEach(function (b) { b.setAttribute("aria-expanded", "false"); });
        pub.querySelectorAll(".pub-panel").forEach(function (p) { p.hidden = true; });
        if (open) {
          btn.setAttribute("aria-expanded", "true");
          pub.querySelector('.pub-panel[data-panel="' + name + '"]').hidden = false;
        }
      });
    });
    papers.querySelectorAll(".copy-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var pre = btn.parentNode.querySelector("pre");
        copyText(pre.textContent, function () { btn.textContent = "Copied"; setTimeout(function () { btn.textContent = "Copy"; }, 1600); });
      });
    });
  }

  /* ---------- Print button (CV page) ---------- */
  document.querySelectorAll("[data-print]").forEach(function (b) { b.addEventListener("click", function () { window.print(); }); });

  /* ---------- Year in footer ---------- */
  document.querySelectorAll("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });
})();
