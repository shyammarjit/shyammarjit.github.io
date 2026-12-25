#!/usr/bin/env python3
"""Generate index.html and cv.html from tools/content.py.

Usage (from the repository root):  python3 tools/build.py
"""
import html
import json
import os
import re
import sys
from datetime import date

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
import content as C  # noqa: E402

with open(os.path.join(HERE, "abstracts.json"), encoding="utf-8") as f:
    ABSTRACTS = json.load(f)

UPDATED = date.today().strftime("%b %Y")


def asset_v(rel):
    """Short content hash so browsers fetch the new file after every change."""
    import hashlib
    with open(os.path.join(ROOT, rel), "rb") as fh:
        return hashlib.sha1(fh.read()).hexdigest()[:8]

# ---------------------------------------------------------------- helpers
ICON = {
    "chev": '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    "search": '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M13 13l4 4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
    "sun": '<svg class="sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M12 2.5v2.2M12 19.3v2.2M4.6 4.6l1.6 1.6M17.8 17.8l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.6 19.4l1.6-1.6M17.8 6.2l1.6-1.6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
    "moon": '<svg class="moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>',
    "print": '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 9V3h10v6M7 17H4v-6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v6h-3M7 14h10v7H7z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>',
    "arrow": '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
}


def strip_tags(s):
    return html.unescape(re.sub(r"<[^>]+>", "", s))


def esc(s):
    return html.escape(s, quote=True)


def author_html(p, link_me=True):
    eq = set(p.get("eq", []))
    out = []
    for a in p["authors"]:
        name = esc(a) + ("*" if a in eq else "")
        out.append(f'<span class="me">{name}</span>' if a == C.ME else name)
    return ", ".join(out)


def bib_name(a):
    parts = a.split(" ")
    return f"{parts[-1]}, {' '.join(parts[:-1])}" if len(parts) > 1 else a


def bibtex(p):
    b = p["bib"]
    fields = [("title", "{" + strip_tags(p["title"]) + "}"),
              ("author", " and ".join(bib_name(a) for a in p["authors"]))]
    for k in ("booktitle", "journal", "volume", "number", "pages"):
        if k in b:
            fields.append((k, b[k]))
    fields.append(("year", str(p["year"])))
    if "doi" in b:
        fields.append(("doi", b["doi"]))
    body = ",\n".join(f"  {k:<9} = {{{v}}}" for k, v in fields)
    return f"@{b['type']}{{{b['key']},\n{body}\n}}"


def first_link(p):
    for label, url in p["links"]:
        if label == "webpage":
            return url
    return p["links"][0][1]


# ---------------------------------------------------------------- shared chrome
def head(title, desc, page_class):
    bb = ""
    if page_class == "page-home":
        # Big Bang intro: hide the page until cosmos.js plays it (once per session); safety timeout.
        bb = ('\n  <script>try{if(!(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches)'
              '&&!sessionStorage.getItem("bb")){var d=document.documentElement;d.classList.add("bb-pending");'
              'setTimeout(function(){d.classList.remove("bb-pending")},6000)}}catch(e){}</script>')
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{title}</title>
  <meta name="description" content="{esc(desc)}">
  <meta name="author" content="Shyam Marjit">
  <meta property="og:title" content="{title}">
  <meta property="og:description" content="{esc(desc)}">
  <meta property="og:type" content="website">
  <meta property="og:url" content="https://shyammarjit.github.io/">
  <meta name="theme-color" content="#f9f7f2" media="(prefers-color-scheme: light)">
  <meta name="theme-color" content="#10100e" media="(prefers-color-scheme: dark)">
  <link rel="icon" href="assets/img/favicon.svg" type="image/svg+xml">
  <link rel="preload" href="assets/fonts/newsreader-latin-standard-normal.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="assets/fonts/inter-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="assets/css/style.css?v={asset_v("assets/css/style.css")}">
  <script>try{{var t=localStorage.getItem("theme");if(t)document.documentElement.setAttribute("data-theme",t)}}catch(e){{}}</script>{bb}
  <script src="assets/js/cosmos.js?v={asset_v("assets/js/cosmos.js")}" defer></script>
  <script data-goatcounter="https://shyammarjit.goatcounter.com/count" async src="https://gc.zgo.at/count.js"></script>
</head>
<body class="{page_class}">
"""


def topbar(nav, brand_href):
    links = "\n".join(
        f'        <a href="{href}"{" class=" + chr(34) + cls + chr(34) if cls else ""}>{label}</a>'
        for label, href, cls in nav)
    return f"""  <a class="skip-link" href="#main">Skip to content</a>
  <header class="topbar">
    <div class="wrap topbar-inner">
      <a class="brand" href="{brand_href}">Shyam Marjit</a>
      <nav class="topbar-nav" aria-label="Sections">
{links}
        <button class="theme-toggle" type="button" aria-label="Switch color theme">{ICON['sun']}{ICON['moon']}</button>
      </nav>
    </div>
  </header>
"""


def footer():
    return f"""  <footer class="wrap">
    <div class="site-footer">
    <span>&copy; <span data-year>{date.today().year}</span> Shyam Marjit &middot; Last updated {UPDATED} &middot; <a href="https://shyammarjit.goatcounter.com/">Visitors</a></span>
    <span>Design inspired by <a href="https://deepakpathak.com/">Deepak Pathak&rsquo;s site</a> &middot; <a href="#top">Back to top</a></span>
    </div>
  </footer>
  <script src="assets/js/site.js?v={asset_v("assets/js/site.js")}" defer></script>
</body>
</html>
"""


# ---------------------------------------------------------------- index sections
def hero():
    P = C.PROFILE
    roles = "\n".join(f"        <span>{r}</span>" for r in P["roles"])
    bio = "\n".join(f"        <p>{b}</p>" for b in P["bio"])
    pills = "\n".join(f'        <li><a class="pill" href="{u}">{l}</a></li>' for l, u in P["links"])
    return f"""    <section class="hero" id="about">
      <div class="hero-text">
        <h1>{P['name']}</h1>
        <p class="hero-roles">
{roles}
        </p>
        <div class="hero-bio">
{bio}
        </div>
        <ul class="pills" aria-label="Profiles">
{pills}
        </ul>
        <p class="email-row" data-email="{P['email_user']}|{P['email_domain']}">
          <span class="label">Email</span>
          <code>{P['email_user']} [at] {P['email_domain'].replace('.', ' [dot] ')}</code>
          <button type="button" class="linklike">copy</button>
        </p>
      </div>
      <div class="hero-photo-wrap">
        <img class="hero-photo" src="{P['photo']}" alt="Portrait of Shyam Marjit" width="300" height="300">
      </div>
    </section>
"""


def interests():
    cards = "\n".join(f"""          <div class="interest reveal">
            <div class="num">{i:02d}</div>
            <h3>{t}</h3>
            <p>{d}</p>
          </div>""" for i, (t, d) in enumerate(C.INTERESTS, 1))
    return f"""    <section class="section" id="research">
      <div class="section-label"><h2>Research</h2></div>
      <div class="section-body">
        <p class="contact-lead reveal">My research sits where vision meets language. These are the questions I keep coming back to:</p>
        <div class="interests">
{cards}
        </div>
      </div>
    </section>
"""


def news():
    def li(d, t):
        return f'            <li><span class="news-date">{d}</span><span>{t}</span></li>'
    vis = "\n".join(li(d, t) for d, t in C.NEWS[:C.NEWS_VISIBLE])
    more = "\n".join(li(d, t) for d, t in C.NEWS[C.NEWS_VISIBLE:])
    more_block = ""
    if more:
        more_block = f"""
        <div class="collapsible" id="news-more" data-open="false">
          <div class="collapsible-inner">
            <ul class="news-list">
{more}
            </ul>
          </div>
        </div>
        <button type="button" class="more-btn" aria-expanded="false" aria-controls="news-more"><span>Show more</span>{ICON['chev']}</button>"""
    return f"""    <section class="section" id="news">
      <div class="section-label"><h2>News</h2></div>
      <div class="section-body">
        <ul class="news-list">
{vis}
        </ul>{more_block}
      </div>
    </section>
"""


def pub_article(p):
    aid = p["id"]
    search = " ".join([strip_tags(p["title"]), " ".join(p["authors"]), strip_tags(p["venue"]), str(p["year"])]).lower()
    sel = " data-selected" if p.get("selected") else ""
    href = first_link(p)
    if p.get("img"):
        media = (f'<a class="pub-media" href="{href}" tabindex="-1" aria-hidden="true">'
                 f'<img src="assets/img/pubs/{p["img"]}" alt="" loading="lazy" width="800" height="500"></a>')
    else:
        media = f'<a class="pub-media placeholder" href="{href}" tabindex="-1" aria-hidden="true"><span>{esc(p["short"])}</span></a>'
    tags = "".join(f'<span class="tag">{t}</span>' for t in p.get("tags", []))
    links = "\n".join(f'          <a href="{u}">{l}</a>' for l, u in p["links"])
    abstract = ABSTRACTS.get(p.get("arxiv", ""), "")
    abs_btn = abs_panel = ""
    if abstract:
        abs_btn = f'\n          <button type="button" class="pub-toggle" data-panel="abstract" aria-expanded="false">Abstract{ICON["chev"]}</button>'
        abs_panel = f'\n        <div class="pub-panel" data-panel="abstract" hidden><p>{esc(abstract)}</p></div>'
    bib = esc(bibtex(p))
    return f"""      <article class="pub reveal" id="{aid}"{sel} data-search="{esc(search)}">
        {media}
        <div class="pub-body">
          <h3 class="pub-title"><a href="{href}">{p['title']}</a></h3>
          <p class="pub-authors">{author_html(p)}</p>
          <p class="pub-venue"><span>{p['venue']}</span>{tags}</p>
          <div class="pub-links">
{links}{abs_btn}
          <button type="button" class="pub-toggle" data-panel="bibtex" aria-expanded="false">BibTeX{ICON["chev"]}</button>
          </div>{abs_panel}
          <div class="pub-panel bibtex" data-panel="bibtex" hidden><button type="button" class="copy-btn">Copy</button><pre>{bib}</pre></div>
        </div>
      </article>"""


def publications():
    n_sel = sum(1 for p in C.PUBS if p.get("selected"))
    n_all = len(C.PUBS)
    arts = "\n\n".join(pub_article(p) for p in C.PUBS)
    return f"""    <section class="section" id="papers" data-mode="selected">
      <div class="section-label">
        <h2>Publications</h2>
        <p class="section-meta">* equal contribution</p>
      </div>
      <div class="section-body">
        <div class="pub-toolbar">
          <div class="seg" role="group" aria-label="Which publications to show">
            <span class="seg-thumb" aria-hidden="true"></span>
            <button type="button" data-mode="selected" aria-pressed="true">Selected <span class="count">{n_sel}</span></button>
            <button type="button" data-mode="all" aria-pressed="false">All <span class="count">{n_all}</span></button>
          </div>
          <label class="search">
            {ICON['search']}
            <input type="search" id="pub-search" placeholder="Search papers" aria-label="Search publications by title, author or venue" autocomplete="off">
          </label>
        </div>
        <p class="pub-hint">Representative papers are shown under <em>Selected</em>; switch to <em>All</em> for the full list.</p>
        <div class="pub-list">
{arts}
        </div>
        <p class="pub-empty" hidden>No papers match that search.</p>
        <p class="pub-foot">Full list and citations on <a href="https://scholar.google.com/citations?user=tg4LJ94AAAAJ&amp;hl=en">Google Scholar</a>.</p>
      </div>
    </section>
"""


def journey(show_extra=False):
    items = []
    for j in C.JOURNEY:
        pts = "".join(f"<li>{x}</li>" for x in j["points"])
        ul = f"<ul>{pts}</ul>" if pts else ""
        extra = f" &middot; {j['cv_extra']}" if show_extra and j.get("cv_extra") else ""
        items.append(f"""          <li class="reveal">
            <div class="tl-when">{j['when']}</div>
            <div class="tl-what">
              <h3>{j['where']}</h3>
              <p class="tl-role">{j['role']}{extra}</p>
              {ul}
            </div>
          </li>""")
    return "\n".join(items)


def honors_service():
    hon = "\n".join(f'            <li>{t}<span class="sub">{s}</span></li>' for t, s in C.HONORS)
    srv = "\n".join(f'            <li>{t}<span class="sub">{s}</span></li>' for t, s in C.SERVICE)
    return f"""    <section class="section" id="more">
      <div class="section-label"><h2>Honors &amp; Service</h2></div>
      <div class="section-body two-col">
        <div class="reveal">
          <p class="eyebrow">Honors</p>
          <ul class="plain-list">
{hon}
          </ul>
        </div>
        <div class="reveal">
          <p class="eyebrow">Service &amp; teaching</p>
          <ul class="plain-list">
{srv}
          </ul>
        </div>
      </div>
    </section>
"""


def contact():
    P = C.PROFILE
    return f"""    <section class="section" id="contact">
      <div class="section-label"><h2>Contact</h2></div>
      <div class="section-body">
        <p class="contact-lead reveal">I am always happy to talk about vision&ndash;language models, generative models and their evaluation, or a collaboration. The best way to reach me is email.</p>
        <p class="email-row reveal" data-email="{P['email_user']}|{P['email_domain']}">
          <span class="label">Email</span>
          <code>{P['email_user']} [at] {P['email_domain'].replace('.', ' [dot] ')}</code>
          <button type="button" class="linklike">copy</button>
        </p>
      </div>
    </section>
"""


def build_index():
    nav = [("News", "#news", "opt"), ("Publications", "#papers", ""), ("Research", "research/", ""), ("Journey", "#journey", "opt"), ("CV", "cv.html", "")]
    desc = ("Shyam Marjit is an M.Tech (Research) student at IISc Bangalore working on computer vision and "
            "vision-language models.")
    out = [head("Shyam Marjit", desc, "page-home"), topbar(nav, "#top"),
           '  <main id="main" class="wrap">\n  <span id="top"></span>\n',
           hero(), interests(), news(), publications(),
           f"""    <section class="section" id="journey">
      <div class="section-label"><h2>Journey</h2></div>
      <div class="section-body">
        <ul class="timeline">
{journey()}
        </ul>
      </div>
    </section>
""",
           honors_service(), contact(), "  </main>\n", footer()]
    return "".join(out)


# ---------------------------------------------------------------- CV page
def cv_pubs():
    rows = []
    for p in C.PUBS:
        venue_link = f'<a href="{first_link(p)}">{p["venue"]}</a>'
        rows.append(f"""          <li><span class="t">{p['title']}</span>
            <span class="a">{author_html(p)}</span>
            <span class="v">{venue_link}</span></li>""")
    return "\n".join(rows)


def build_cv():
    P = C.PROFILE
    nav = [("Home", "index.html", ""), ("Publications", "index.html#papers", "opt"), ("Research", "research/", "opt")]
    desc = "Curriculum vitae of Shyam Marjit, M.Tech (Research) student at IISc Bangalore."
    links = " &middot; ".join(f'<a href="{u}">{l}</a>' for l, u in P["links"] if l != "CV")
    skills = "\n".join(f"          <dt>{k}</dt><dd>{v}</dd>" for k, v in C.SKILLS)
    courses = "\n".join(f"          <dt>{k}</dt><dd>{v}</dd>" for k, v in C.COURSES)
    hon = "\n".join(f'            <li>{t}<span class="sub">{s}</span></li>' for t, s in C.HONORS)
    srv = "\n".join(f'            <li>{t}<span class="sub">{s}</span></li>' for t, s in C.SERVICE)
    body = f"""  <main id="main" class="wrap">
    <span id="top"></span>
    <header class="cv-head">
      <div>
        <h1>Curriculum Vitae</h1>
        <p class="cv-sub">Shyam Marjit &middot; M.Tech (Research), Indian Institute of Science</p>
        <p class="cv-contact" data-email="{P['email_user']}|{P['email_domain']}"><code>{P['email_user']} [at] {P['email_domain'].replace('.', ' [dot] ')}</code> &middot; {links}</p>
      </div>
      <div class="cv-actions">
        <a class="btn" href="index.html">{ICON['arrow']}Home</a>
        <button type="button" class="btn primary" data-print>{ICON['print']}Save as PDF</button>
      </div>
    </header>

    <section class="section">
      <div class="section-label"><h2>Interests</h2></div>
      <div class="section-body">
        <p>Vision and language: (i) foundational vision tasks such as multimodal segmentation, object detection and localization;
        (ii) generative AI for image and video editing; (iii) explanations, biases and fairness in multimodal generation and large
        language models; and (iv) adapting VLMs to downstream tasks while keeping their pre-trained generalization.</p>
      </div>
    </section>

    <section class="section">
      <div class="section-label"><h2>Education &amp; Research</h2></div>
      <div class="section-body">
        <ul class="timeline">
{journey(show_extra=True)}
        </ul>
      </div>
    </section>

    <section class="section">
      <div class="section-label"><h2>Publications</h2><p class="section-meta">* equal contribution</p></div>
      <div class="section-body">
        <ol class="cv-pubs" reversed>
{cv_pubs()}
        </ol>
      </div>
    </section>

    <section class="section">
      <div class="section-label"><h2>Honors</h2></div>
      <div class="section-body">
        <ul class="plain-list">
{hon}
        </ul>
      </div>
    </section>

    <section class="section">
      <div class="section-label"><h2>Service &amp; Teaching</h2></div>
      <div class="section-body">
        <ul class="plain-list">
{srv}
        </ul>
      </div>
    </section>

    <section class="section">
      <div class="section-label"><h2>Skills</h2></div>
      <div class="section-body">
        <dl class="kv">
{skills}
        </dl>
      </div>
    </section>

    <section class="section">
      <div class="section-label"><h2>Coursework</h2></div>
      <div class="section-body">
        <dl class="kv">
{courses}
        </dl>
      </div>
    </section>
  </main>
"""
    return head("CV &middot; Shyam Marjit", desc, "page-cv") + topbar(nav, "index.html") + body + footer()


if __name__ == "__main__":
    with open(os.path.join(ROOT, "index.html"), "w", encoding="utf-8") as f:
        f.write(build_index())
    with open(os.path.join(ROOT, "cv.html"), "w", encoding="utf-8") as f:
        f.write(build_cv())
    print("Wrote index.html and cv.html")
