#!/usr/bin/env python3
"""Build the password-protected Research section (research/).

The topic pages are encrypted in the browser's own format (AES-256-GCM, key from
PBKDF2-SHA256), so the public repository only ever holds ciphertext. Keep the
plain sources OUTSIDE this repository.

Source folder layout (default: ../research-private, next to this repo):
    topics.json            [{"slug", "title", "summary", "updated", "src"}, ...]
    <src>.html             one full HTML page per topic

Usage (from the repository root):
    pip install cryptography
    python3 tools/build_research.py [--src ../research-private]
The password is read from $RESEARCH_PASSWORD, or asked for. Use the same
password on every build, or all pages must be rebuilt together (they are).
Changing the password: just rebuild with the new one.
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
  function show(text){
    if (P.kind === "page") {
      var g = "<script>(" + guard.toString() + ")(" + JSON.stringify(KEY) + "," + JSON.stringify(BEAT) + ");<\/script>";
      text = /<\/body>/i.test(text) ? text.replace(/<\/body>/i, g + "</body>") : text + g;
      document.open(); document.write(text); document.close();
    } else {
      var box = document.getElementById("secret"); box.innerHTML = text; box.hidden = false;
      document.getElementById("lock").hidden = true; guard(KEY, BEAT);
    }
  }
  async function tryStored(){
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
      try {
        sessionStorage.setItem(KEY, btoa(String.fromCharCode.apply(null, new Uint8Array(await crypto.subtle.exportKey("raw", key)))));
        sessionStorage.setItem(BEAT, String(Date.now()));
      } catch(e) {}
      show(text);
    } catch(e) { msg.textContent = "Wrong password."; btn.disabled = false; }
  });
  tryStored().then(function(ok){ if (!ok) document.getElementById("lock").hidden = false; });
})();
"""

CSS = """
  <style>
    .lock{max-width:420px}
    .lock form{display:flex;gap:10px;margin-top:18px}
    .lock input{flex:1;font:inherit;padding:10px 12px;border:1px solid var(--rule);border-radius:var(--radius);background:var(--surface);color:var(--ink)}
    .lock button{font:inherit;padding:10px 16px;border:1px solid var(--ink);border-radius:var(--radius);background:var(--ink);color:var(--bg);cursor:pointer}
    .lock button:disabled{opacity:.6;cursor:default}
    #lock-msg{min-height:1.4em;color:var(--muted);font-size:14px;margin-top:10px}
    .topics{list-style:none;padding:0;margin:0;display:grid;gap:16px}
    .topic a{display:block;padding:20px 22px;border:1px solid var(--rule);border-radius:var(--radius);background:var(--surface);text-decoration:none;color:inherit;transition:border-color .2s,transform .2s}
    .topic a:hover{border-color:var(--faint);transform:translateY(-1px)}
    .topic h3{font-family:var(--serif);font-size:22px;margin:0 0 6px}
    .topic p{margin:0;color:var(--ink-2)}
    .topic .meta{font-size:13px;color:var(--faint);margin-top:10px}
  </style>
"""


def lock_html(note):
    return f"""        <div class="lock" id="lock" hidden>
          <p class="contact-lead">{note}</p>
          <form id="lock-form" autocomplete="off">
            <input id="pw" type="password" placeholder="Password" aria-label="Password" required autofocus>
            <button type="submit">Unlock</button>
          </form>
          <p id="lock-msg" role="status"></p>
        </div>
        <noscript><p>This page needs JavaScript to unlock.</p></noscript>"""


def shell(title, body, payload, prefix):
    head = B.head(html.escape(title), "Private research notes.", "page-research")
    head = head.replace('href="assets/', f'href="{prefix}assets/').replace('src="assets/', f'src="{prefix}assets/').replace(
        '<meta name="author"', '<meta name="robots" content="noindex,nofollow">\n  <meta name="author"')
    head = head.replace("</head>", CSS + "</head>")
    nav = [("Home", f"{prefix}index.html", ""), ("Publications", f"{prefix}index.html#papers", "opt"),
           ("Research", f"{prefix}research/", ""), ("CV", f"{prefix}cv.html", "")]
    foot = B.footer().replace('src="assets/', f'src="{prefix}assets/')
    return (head + B.topbar(nav, f"{prefix}index.html") + body
            + f'  <script type="application/json" id="payload">{json.dumps(payload)}</script>\n'
            + f"  <script>{JS}</script>\n" + foot)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--src", default=os.path.join(os.path.dirname(ROOT), "research-private"))
    a = ap.parse_args()
    topics = json.load(open(os.path.join(a.src, "topics.json"), encoding="utf-8"))
    pw = os.environ.get("RESEARCH_PASSWORD") or getpass.getpass("Research password: ")
    if len(pw) < 12:
        sys.exit("Use a password of at least 12 characters.")
    salt = secrets.token_bytes(16)
    key = PBKDF2HMAC(algorithm=SHA256(), length=32, salt=salt, iterations=ITER).derive(pw.encode("utf-8"))
    common = {"salt": b64(salt), "iter": ITER}

    if os.path.isdir(OUT):
        shutil.rmtree(OUT)
    os.makedirs(OUT)

    items = "\n".join(
        f'          <li class="topic"><a href="{t["slug"]}/"><h3>{html.escape(t["title"])}</h3>'
        f'<p>{html.escape(t["summary"])}</p><p class="meta">Updated {html.escape(t["updated"])}</p></a></li>'
        for t in topics)
    listing = f'        <ul class="topics">\n{items}\n        </ul>'
    body = f"""  <main id="main" class="wrap">
    <section class="section" id="research-topics">
      <div class="section-label"><h2>Research</h2></div>
      <div class="section-body">
{lock_html("These notes on ongoing work are private. Enter the password to see the topics.")}
        <div id="secret" hidden></div>
      </div>
    </section>
  </main>
"""
    with open(os.path.join(OUT, "index.html"), "w", encoding="utf-8") as f:
        f.write(shell("Research &middot; Shyam Marjit", body, dict(common, kind="list", **encrypt(key, listing)), "../"))

    for t in topics:
        page = open(os.path.join(a.src, t["src"]), encoding="utf-8").read()
        d = os.path.join(OUT, t["slug"])
        os.makedirs(d)
        body = f"""  <main id="main" class="wrap">
    <section class="section">
      <div class="section-label"><h2>Research</h2></div>
      <div class="section-body">
{lock_html("This research note is private. Enter the password to read it.")}
      </div>
    </section>
  </main>
"""
        with open(os.path.join(d, "index.html"), "w", encoding="utf-8") as f:
            f.write(shell("Research &middot; Shyam Marjit", body, dict(common, kind="page", **encrypt(key, page)), "../../"))
    print(f"Wrote research/index.html and {len(topics)} encrypted topic page(s).")


if __name__ == "__main__":
    main()
