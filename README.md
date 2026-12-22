# shyammarjit.github.io

Personal academic website of **Shyam Marjit**, live at <https://shyammarjit.github.io>.

A static site with no build step on GitHub's side: plain HTML, one stylesheet and one small script.
The design (dark/light editorial layout, Selected/All publication filter, abstract and BibTeX toggles)
is inspired by [Deepak Pathak's website](https://deepakpathak.com/).

## Layout

```
index.html            home page: about, research, news, publications, journey, honors, contact
cv.html               HTML CV with a "Save as PDF" button (uses the browser's print dialog)
404.html              not-found page
assets/css/style.css  all styles (light + dark themes)
assets/js/site.js     theme toggle, publication filter/search, abstract/BibTeX panels, email copy
assets/img/pubs/      publication thumbnails (800x500 WebP)
assets/fonts/         self-hosted Newsreader and Inter (SIL Open Font License)
tools/content.py      ALL text content: bio, news, publications, journey, honors, service
tools/abstracts.json  paper abstracts, keyed by arXiv id
tools/build.py        regenerates index.html and cv.html from content.py
```

## Updating the site

1. Edit `tools/content.py` (add a news line, a paper, change the bio, ...).
2. Run `python3 tools/build.py` from the repository root (Python 3, no extra packages).
3. Commit and push. GitHub Pages redeploys within a minute or two.

**Adding a paper:** copy one entry in `PUBS`, fill in title, authors, venue, links and BibTeX fields,
set `"selected": True` if it should appear under *Selected*, and drop an 800x500 thumbnail into
`assets/img/pubs/` (set `"img"` to its file name; leave `"img"` out to get a text placeholder).
If the paper is on arXiv, add its abstract to `tools/abstracts.json` under its arXiv id.

**Photo:** the portrait is your GitHub avatar (`PROFILE["photo"]` in `content.py`). To use a
different photo, add it as `assets/img/profile.jpg` and point `PROFILE["photo"]` at that path.

## GitHub Pages settings

Settings -> Pages -> Source: *Deploy from a branch*, Branch: `main`, folder `/ (root)`.
The empty `.nojekyll` file tells GitHub to serve the files as they are.
