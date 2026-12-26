#!/usr/bin/env python3
"""Build the password-protected Research section (research/), organised by project.

Two layers of passwords:
  * the master password opens research/ itself: the list of all projects;
  * every project has its own password, which opens that project's page and its notes.
A project password never reveals the list or any other project, and project pages live at
opaque addresses (research/p-xxxxxxxx/) so folder names in the public repo give nothing away.

Everything is encrypted in the browser's own format (AES-256-GCM, key from PBKDF2-SHA256,
600,000 iterations), so the public repository only ever holds ciphertext. Keep the plain
sources OUTSIDE this repository.

Source folder layout (default: ../research-private, next to this repo):
    projects.json   {"projects": [{"id": "p-1a2b3c4d", "title", "org", "summary",
                                   "password_env": "RESEARCH_PW_...",
                                   "notes": [{"slug", "title", "summary", "updated", "src"}]}]}
    <src>.html      one full HTML page per note (its back link should point to ../<project id>/)

Usage (from the repository root):
    pip install cryptography
    python3 tools/build_research.py [--src ../research-private]
The master password is read from $RESEARCH_PASSWORD and each project password from the
variable named by its "password_env"; any that is missing is asked for.
Changing a password: rebuild with the new one.
"""
import argparse
import base64
import getpass
import html
import json
import os
import secrets
import shutil
import sys

from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.hashes import SHA256
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
import build as B  # noqa: E402  (shared head/topbar pieces)

ITER = 600_000
OUT = os.path.join(ROOT, "research")


def b64(b):
    return base64.b64encode(b).decode()


def encrypt(key, text):
    iv = secrets.token_bytes(12)
    return {"iv": b64(iv), "ct": b64(AESGCM(key).encrypt(iv, text.encode("utf-8"), None))}


# ---------------------------------------------------------------- client side
JS = r"""
(function(){
  var P = JSON.parse(document.getElementById("payload").textContent);
  var KEY = "research-key-" + P.salt.slice(0, 12), BEAT = KEY + "-alive";
  // "Remember this device": one entry per page group (the list, or one project with its notes).
  // It records which salt it was made for, so a password change makes it stale and it is deleted.
  var REM = "research-remember-" + (P.scope || "default");
  // The unlocked key lives only for this browsing session. A heartbeat proves the session is
  // still open; if the browser was closed (or the tab gone) for longer than GAP, lock again.
  var GAP = 15000;
  function u8(s){ return Uint8Array.from(atob(s), function(c){ return c.charCodeAt(0); }); }
  async function derive(pw){
    var base = await crypto.subtle.importKey("raw", new TextEncoder().encode(pw), "PBKDF2", false, ["deriveKey"]);
    return crypto.subtle.deriveKey({name:"PBKDF2", salt:u8(P.salt), iterations:P.iter, hash:"SHA-256"},
      base, {name:"AES-GCM", length:256}, true, ["decrypt"]);
  }
  async function open(key){
    var pt = await crypto.subtle.decrypt({name:"AES-GCM", iv:u8(P.iv)}, key, u8(P.ct));
    return new TextDecoder().decode(pt);
  }
  // Runs inside the unlocked page: keeps the session alive and locks on disconnect.
  function guard(KEY, BEAT){
    function beat(){ try { sessionStorage.setItem(BEAT, String(Date.now())); } catch(e) {} }
    function wipe(){ try { sessionStorage.removeItem(KEY); sessionStorage.removeItem(BEAT); } catch(e) {} }
    beat(); setInterval(beat, 5000);
    document.addEventListener("visibilitychange", beat);
    window.addEventListener("pagehide", beat);
    window.addEventListener("pageshow", function(e){ if (e.persisted) location.reload(); });
    window.addEventListener("offline", function(){
      wipe();
      document.documentElement.innerHTML = '<head><meta name="viewport" content="width=device-width,initial-scale=1">' +
        '<title>Locked</title></head><body style="margin:0;min-height:100vh;display:grid;place-content:center;' +
        'background:#10100e;color:#ccc7bb;font:16px/1.6 system-ui,sans-serif;text-align:center">' +
        '<p>Connection lost, so this page has been locked.<br>Reconnect to sign in again.</p></body>';
      window.addEventListener("online", function(){ location.reload(); });
    });
  }
  function show(text, remembered){
    if (P.kind === "page") {
      // swap in the note only once this page has finished loading, so nothing of it is left behind
      var swap = function(){
        var g = "<script>(" + guard.toString() + ")(" + JSON.stringify(KEY) + "," + JSON.stringify(BEAT) + ");<\/script>";
        var cs = document.querySelector('script[src*="cosmos.js"]');
        if (cs) g += '<script src="' + cs.src + '" data-mode="plain"><\/script>';
        if (window.__cosmosStop) window.__cosmosStop();
        text = /<\/body>/i.test(text) ? text.replace(/<\/body>/i, g + "</body>") : text + g;
        document.open(); document.write(text); document.close();
      };
      if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", swap); else swap();
    } else {
      var box = document.getElementById("secret"); box.innerHTML = text; box.hidden = false;
      document.getElementById("lock").hidden = true; guard(KEY, BEAT);
      if (remembered) {
        var f = document.createElement("p"); f.className = "forget";
        f.innerHTML = 'This device is remembered. <button type="button">Forget this device</button>';
        f.querySelector("button").addEventListener("click", function(){ forget(); location.reload(); });
        box.appendChild(f);
      }
    }
  }
  function forget(){
    try { localStorage.removeItem(REM); sessionStorage.removeItem(KEY); sessionStorage.removeItem(BEAT); } catch(e) {}
  }
  async function tryRemembered(){
    var rec = null;
    try { rec = JSON.parse(localStorage.getItem(REM) || "null"); } catch(e) {}
    if (!rec || !rec.k) return false;
    if (rec.salt !== P.salt) { forget(); return false; }       // the password was changed: forget this device
    try {
      var key = await crypto.subtle.importKey("raw", u8(rec.k), "AES-GCM", false, ["decrypt"]);
      var text = await open(key);
      try { sessionStorage.setItem(KEY, rec.k); sessionStorage.setItem(BEAT, String(Date.now())); } catch(e) {}
      show(text, true); return true;
    } catch(e) { forget(); return false; }
  }
  async function tryStored(){
    if (await tryRemembered()) return true;
    var raw = null, last = 0;
    try { raw = sessionStorage.getItem(KEY); last = +sessionStorage.getItem(BEAT) || 0; } catch(e) {}
    if (!raw) return false;
    if (!navigator.onLine || Date.now() - last > GAP) {      // browser was closed, or we are offline
      try { sessionStorage.removeItem(KEY); sessionStorage.removeItem(BEAT); } catch(e) {}
      return false;
    }
    try {
      var key = await crypto.subtle.importKey("raw", u8(raw), "AES-GCM", false, ["decrypt"]);
      show(await open(key)); return true;
    } catch(e) { try { sessionStorage.removeItem(KEY); } catch(_) {} return false; }
  }
  var form = document.getElementById("lock-form"), msg = document.getElementById("lock-msg");
  form.addEventListener("submit", async function(ev){
    ev.preventDefault();
    var btn = form.querySelector("button"); btn.disabled = true; msg.textContent = "Checking\u2026";
    try {
      var key = await derive(document.getElementById("pw").value);
      var text = await open(key);
      var raw = btoa(String.fromCharCode.apply(null, new Uint8Array(await crypto.subtle.exportKey("raw", key))));
      var keep = !!(document.getElementById("remember") || {}).checked;
      try {
        sessionStorage.setItem(KEY, raw);
        sessionStorage.setItem(BEAT, String(Date.now()));
        if (keep) localStorage.setItem(REM, JSON.stringify({ salt: P.salt, k: raw }));
      } catch(e) {}
      show(text, keep);
    } catch(e) { msg.textContent = "Wrong password."; btn.disabled = false; }
  });
  tryStored().then(function(ok){ if (!ok) document.getElementById("lock").hidden = false; });
})();
"""

CSS = """
  <style>
    .lock{max-width:420px}
    .lock form{display:flex;gap:10px;margin-top:18px}
    .lock input[type=password]{flex:1;font:inherit;padding:10px 12px;border:1px solid var(--rule);border-radius:var(--radius);background:var(--surface);color:var(--ink)}
    .lock button{font:inherit;padding:10px 16px;border:1px solid var(--ink);border-radius:var(--radius);background:var(--ink);color:var(--bg);cursor:pointer}
    .lock button:disabled{opacity:.6;cursor:default}
    #lock-msg{min-height:1.4em;color:var(--muted);font-size:14px;margin-top:10px}
    .remember{display:inline-flex;align-items:center;gap:10px;margin-top:14px;font-size:14px;line-height:1;color:var(--muted);cursor:pointer;user-select:none;transition:color .2s}
    .remember:hover{color:var(--ink)}
    .remember input{appearance:none;-webkit-appearance:none;flex:none;width:16px;height:16px;margin:0;border:1px solid var(--faint);border-radius:4px;background:transparent center/12px 12px no-repeat;cursor:pointer;transition:background-color .2s,border-color .2s}
    .remember:hover input{border-color:var(--ink-2)}
    .remember input:checked{background-color:#fff;border-color:#fff;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 12'%3E%3Cpath d='M2.5 6.2l2.3 2.3 4.7-5' fill='none' stroke='%23000' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E")}
    .remember input:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
    .forget{margin-top:22px;font-size:13px;color:var(--faint)}
    .forget button{font:inherit;color:var(--muted);background:none;border:0;padding:0;text-decoration:underline;text-underline-offset:3px}
    .topics{list-style:none;padding:0;margin:0;display:grid;gap:16px}
    .topic a{display:block;padding:20px 22px;border:1px solid var(--rule);border-radius:var(--radius);background:var(--surface);text-decoration:none;color:inherit;transition:border-color .2s,transform .2s}
    .topic a:hover{border-color:var(--faint);transform:translateY(-1px)}
    .topic h3{font-family:var(--serif);font-size:22px;margin:0 0 6px}
    .topic p{margin:0;color:var(--ink-2)}
    .topic .meta{font-size:13px;color:var(--faint);margin-top:10px}
    .topic .org{display:inline-block;font-size:12px;font-weight:500;letter-spacing:.02em;color:var(--accent);background:var(--accent-soft);padding:2px 9px;border-radius:999px;margin-bottom:10px}
    .project-head{margin-bottom:22px}
    .project-head h3{font-family:var(--serif);font-size:30px;line-height:1.15;margin:6px 0 10px;color:var(--ink)}
    .project-head p{margin:0;color:var(--ink-2)}
    .empty-note{padding:20px 22px;border:1px dashed var(--rule);border-radius:var(--radius);color:var(--muted)}
  </style>
"""


def lock_html(note, label=""):
    return f"""        <div class="lock" id="lock" hidden>{label}
          <p class="contact-lead">{note}</p>
          <form id="lock-form" autocomplete="off">
            <input id="pw" type="password" placeholder="Password" aria-label="Password" required autofocus>
            <button type="submit">Unlock</button>
          </form>
          <label class="remember"><input type="checkbox" id="remember"> Remember this device</label>
          <p id="lock-msg" role="status"></p>
        </div>
        <noscript><p>This page needs JavaScript to unlock.</p></noscript>"""


def shell(title, body, payload, prefix, plain=False):
    head = B.head(html.escape(title), "Private research notes.", "page-research" + (" cosmos-plain" if plain else ""))
    head = head.replace('href="assets/', f'href="{prefix}assets/').replace('src="assets/', f'src="{prefix}assets/').replace(
        '<meta name="author"', '<meta name="robots" content="noindex,nofollow">\n  <meta name="author"')
    head = head.replace("</head>", CSS + "</head>")
    if plain:
        head = head.replace("</head>", '  <script>document.documentElement.setAttribute("data-theme","dark");'
                                        'document.documentElement.classList.add("cosmos-plain")</script>\n</head>')
    nav = [("Home", f"{prefix}index.html", ""), ("Publications", f"{prefix}index.html#papers", "opt"),
           ("Research", f"{prefix}research/", ""), ("CV", f"{prefix}cv.html", "")]
    foot = B.footer().replace('src="assets/', f'src="{prefix}assets/')
    return (head + B.topbar(nav, f"{prefix}index.html") + body
            + f'  <script type="application/json" id="payload">{json.dumps(payload)}</script>\n'
            + f"  <script>{JS}</script>\n" + foot)


NOTE_DARK = """<style id="note-dark">
:root{--ink:#e8e6e0;--mut:#9b978d;--acc:#a9c1ff;--line:#262624;--bg:#000;--tag:#161b26;color-scheme:dark}
.tw{background:#0a0a0a}
th{background:#141414}
.venue{color:#f0b27a}
.astar{color:#000;background:#f0b27a}
</style>
"""


def project_label(p):
    """Project name and tag shown on its password screen, so the right password is easy to recall."""
    return (f'\n          <div class="project-head"><span class="topic"><span class="org">{esc(p["org"])}</span></span>'
            f'<h3>{esc(p["title"])}</h3></div>')


def page_body(note, label=""):
    return f"""  <main id="main" class="wrap">
    <section class="section">
      <div class="section-label"><h2>Research</h2></div>
      <div class="section-body">
{lock_html(note, label)}
        <div id="secret" hidden></div>
      </div>
    </section>
  </main>
"""


def ask(env, label):
    pw = os.environ.get(env) if env else None
    pw = pw or getpass.getpass(f"{label}: ")
    if len(pw) < 12:
        sys.exit(f"{label}: use a password of at least 12 characters.")
    return pw


def new_key(pw):
    salt = secrets.token_bytes(16)
    key = PBKDF2HMAC(algorithm=SHA256(), length=32, salt=salt, iterations=ITER).derive(pw.encode("utf-8"))
    return key, {"salt": b64(salt), "iter": ITER}


def esc(s):
    return html.escape(s, quote=True)


def note_cards(notes):
    if not notes:
        return '        <p class="empty-note">No notes in this project yet.</p>'
    items = "\n".join(
        f'          <li class="topic"><a href="../{n["slug"]}/"><h3>{esc(n["title"])}</h3>'
        f'<p>{esc(n["summary"])}</p><p class="meta">Updated {esc(n["updated"])}</p></a></li>' for n in notes)
    return f'        <ul class="topics">\n{items}\n        </ul>'


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--src", default=os.path.join(os.path.dirname(ROOT), "research-private"))
    a = ap.parse_args()
    projects = json.load(open(os.path.join(a.src, "projects.json"), encoding="utf-8"))["projects"]
    slugs = [n["slug"] for p in projects for n in p["notes"]] + [p["id"] for p in projects]
    if len(slugs) != len(set(slugs)):
        sys.exit("Project ids and note slugs must all be different.")

    master = ask("RESEARCH_PASSWORD", "Master research password")
    pws = {p["id"]: ask(p.get("password_env"), f'Password for "{p["title"]}"') for p in projects}

    if os.path.isdir(OUT):
        shutil.rmtree(OUT)
    os.makedirs(OUT)

    # research/: the list of projects, master password only
    mkey, mcommon = new_key(master)
    mcommon["scope"] = "list"
    cards = "\n".join(
        f'          <li class="topic"><a href="{p["id"]}/"><span class="org">{esc(p["org"])}</span>'
        f'<h3>{esc(p["title"])}</h3>' + (f'<p>{esc(p["summary"])}</p>' if p.get("summary") else "") +
        f'<p class="meta">{len(p["notes"])} note{"s" if len(p["notes"]) != 1 else ""}</p></a></li>'
        if p["notes"] else
        f'          <li class="topic"><a href="{p["id"]}/"><span class="org">{esc(p["org"])}</span>'
        f'<h3>{esc(p["title"])}</h3>' + (f'<p>{esc(p["summary"])}</p>' if p.get("summary") else "") +
        '<p class="meta">No notes yet</p></a></li>'
        for p in projects)
    listing = f'        <ul class="topics">\n{cards}\n        </ul>'
    with open(os.path.join(OUT, "index.html"), "w", encoding="utf-8") as f:
        f.write(shell("Research &middot; Shyam Marjit",
                      page_body("These projects are private. Enter the password to see them."),
                      dict(mcommon, kind="list", **encrypt(mkey, listing)), "../"))

    # research/<project id>/ and research/<note slug>/: one password per project
    for p in projects:
        key, common = new_key(pws[p["id"]])
        common["scope"] = p["id"]
        head = (f'        <div class="project-head"><span class="topic"><span class="org">{esc(p["org"])}</span></span>'
                f'<h3>{esc(p["title"])}</h3>' + (f'<p>{esc(p["summary"])}</p>' if p.get("summary") else "") + "</div>")
        d = os.path.join(OUT, p["id"]); os.makedirs(d)
        with open(os.path.join(d, "index.html"), "w", encoding="utf-8") as f:
            f.write(shell("Research &middot; Shyam Marjit",
                          page_body("This project is private. Enter its password to see the notes.", project_label(p)),
                          dict(common, kind="list", **encrypt(key, head + "\n" + note_cards(p["notes"]))), "../../", plain=True))
        for n in p["notes"]:
            page = open(os.path.join(a.src, n["src"]), encoding="utf-8").read()
            page = page.replace("</head>", NOTE_DARK + "</head>", 1) if "</head>" in page else NOTE_DARK + page
            d = os.path.join(OUT, n["slug"]); os.makedirs(d)
            with open(os.path.join(d, "index.html"), "w", encoding="utf-8") as f:
                f.write(shell("Research &middot; Shyam Marjit",
                              page_body("This research note is private. Enter the project password to read it.", project_label(p)),
                              dict(common, kind="page", **encrypt(key, page)), "../../", plain=True))
    n_notes = sum(len(p["notes"]) for p in projects)
    print(f"Wrote research/index.html, {len(projects)} project page(s) and {n_notes} note page(s).")


if __name__ == "__main__":
    main()
