"""Build the static portfolio website from data/portfolio.json.

Usage: python scripts/build_site.py
Writes site/index.html and copies resume/resume.pdf and resume/cv.pdf into site/.
"""
import html
import json
import os
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT / "site"

ICONS = {
    "mail": '<path d="M4 6h16v12H4z"/><path d="m4 7 8 6 8-6"/>',
    "linkedin": '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 10v7M8 7v.01M12 17v-4a2 2 0 0 1 4 0v4M12 10v7"/>',
    "github": '<path d="M9 19c-4 1.4-4-2-6-2.5m12 5v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.3 4.3 0 0 0-.1-3.2s-1-.3-3.4 1.3a11.6 11.6 0 0 0-6 0C6.8 2.4 5.8 2.7 5.8 2.7a4.3 4.3 0 0 0-.1 3.2A4.6 4.6 0 0 0 4.4 9c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2v3.5"/>',
    "download": '<path d="M12 4v11m0 0-4-4m4 4 4-4M5 20h14"/>',
    "arrow": '<path d="M5 12h14m-5-5 5 5-5 5"/>',
    "sun": '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    "moon": '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
    "up": '<path d="m6 15 6-6 6 6"/>',
    "close": '<path d="M6 6l12 12M18 6 6 18"/>',
    "copy": '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>',
    "external": '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
    "lock": '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
}


def icon(name, cls="ic"):
    return (f'<svg class="{cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" '
            f'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{ICONS[name]}</svg>')


def e(text):
    return html.escape(str(text), quote=True)


def initials(title):
    words = [w for w in title.replace("&", "").split() if w[:1].isalpha()]
    return "".join(w[0] for w in words[:2]).upper()


def project_card(i, p, categories):
    if p.get("image"):
        media = f'<img src="{e(p["image"])}" alt="{e(p.get("imageAlt", p["title"]))}" loading="lazy">'
    else:
        media = f'<div class="placeholder" aria-hidden="true"><span>{e(p.get("mark") or initials(p["title"]))}</span></div>'
    tags = "".join(f"<li>{e(t)}</li>" for t in p.get("tech", [])[:4])
    more = len(p.get("tech", [])) - 4
    if more > 0:
        tags += f'<li class="more">+{more}</li>'
    return f"""
        <article class="card reveal" data-category="{e(p["category"])}" data-index="{i}" tabindex="0" role="button" aria-label="Open details for {e(p["title"])}">
          <div class="card-top"><span class="num">{i + 1:02d}</span><span class="badge">{e(categories[p["category"]])}</span><span class="year">{e(p["year"])}</span></div>
          <div class="media">{media}</div>
          <div class="card-body">
            <h3>{e(p["title"])}</h3>
            <p class="subtitle">{e(p["subtitle"])}</p>
            <p class="desc">{e(p["description"])}</p>
            <ul class="tags">{tags}</ul>
            <span class="more-link">View details {icon("arrow")}</span>
          </div>
        </article>"""


def section_head(num, label, title, note=""):
    note_html = f'<p class="sh-note">{note}</p>' if note else ""
    return f"""<div class="sh reveal"><div class="sh-meta"><span class="sh-num">{num}</span><span class="sh-label">{label}</span></div><h2>{title}</h2>{note_html}</div>"""


MARKS = {
    "code": """<svg class="mark" viewBox="0 40 400 360" preserveAspectRatio="xMinYMin slice" aria-hidden="true">
  <polygon points="110,100 160,100 80,220 160,340 110,340 30,220"/>
  <polygon points="235,70 280,70 200,370 155,370"/>
  <polygon points="275,100 325,100 405,220 325,340 275,340 355,220"/>
</svg>""",
    "check": """<svg class="mark" viewBox="0 40 400 360" preserveAspectRatio="xMinYMin slice" aria-hidden="true">
  <polygon points="40,250 110,180 195,265 400,60 400,200 195,405"/>
  <rect x="40" y="60" width="70" height="70"/>
</svg>""",
    "arcs": """<svg class="mark" viewBox="0 40 400 360" preserveAspectRatio="xMinYMin slice" aria-hidden="true">
  <path d="M400 40a360 360 0 0 0 -360 360h80a280 280 0 0 1 280 -280z"/>
  <path d="M400 170a230 230 0 0 0 -230 230h80a150 150 0 0 1 150 -150z"/>
  <rect x="330" y="330" width="70" height="70"/>
</svg>""",
    "bars": """<svg class="mark" viewBox="0 40 400 360" preserveAspectRatio="xMinYMin slice" aria-hidden="true">
  <rect x="40" y="300" width="60" height="100"/>
  <rect x="120" y="230" width="60" height="170"/>
  <rect x="200" y="160" width="60" height="240"/>
  <rect x="280" y="90" width="60" height="310"/>
  <rect x="360" y="40" width="60" height="360"/>
  <circle cx="70" cy="140" r="36"/>
</svg>""",
}
MARK = MARKS[os.environ.get("MARK", "code")]


def build():
    d = json.loads((ROOT / "data" / "portfolio.json").read_text(encoding="utf-8"))
    cats = d["categories"]
    linkedin, github = d["links"]["linkedin"], d["links"]["github"]

    stats = "".join(
        f'<div class="stat reveal"><span class="stat-i">{i + 1:02d}</span><strong data-count="{e(s["value"])}">{e(s["value"])}</strong><span class="stat-l">{e(s["label"])}</span></div>'
        for i, s in enumerate(d["stats"])
    )
    timeline = "".join(
        f"""
        <div class="row reveal">
          <span class="row-period">{e(x["period"])}</span>
          <div class="row-main"><h3>{e(x["role"])}</h3><p class="org">{e(x["company"])}</p></div>
          <ul class="row-points">{"".join(f"<li>{e(pt)}</li>" for pt in x["points"])}</ul>
        </div>"""
        for x in d["experience"]
    )
    for x in d["education"]:
        timeline += f"""
        <div class="row reveal">
          <span class="row-period">{e(x["period"])}</span>
          <div class="row-main"><h3>{e(x["school"])}</h3><p class="org">{e(x["degree"])}</p></div>
          <p class="row-points row-tag">Education</p>
        </div>"""
    used = []
    for p in d["projects"]:
        if p["category"] not in used:
            used.append(p["category"])
    filters = '<button class="chip active" data-filter="all">All <span>' + str(len(d["projects"])) + "</span></button>" + "".join(
        f'<button class="chip" data-filter="{e(c)}">{e(cats[c])} <span>{sum(1 for p in d["projects"] if p["category"] == c)}</span></button>'
        for c in used
    )
    cards = "".join(project_card(i, p, cats) for i, p in enumerate(d["projects"]))
    skills = "".join(
        f'<div class="skill-group reveal"><h3><span>{i + 1:02d}</span>{e(g["name"])}</h3><ul>{"".join(f"<li>{e(s)}</li>" for s in g["items"])}</ul></div>'
        for i, g in enumerate(d["skills"])
    )
    certs = "".join(
        f'<li class="reveal"><span class="cert-i">{i + 1:02d}</span><span class="cert-name">{(f'<a href="{e(c["url"])}" target="_blank" rel="noopener">{e(c["name"])} ↗</a>') if c.get("url") else e(c["name"])}</span><span class="cert-meta">{e(c["issuer"])}</span><span class="cert-year">{e(c.get("year", "—"))}</span></li>'
        for i, c in enumerate(d["certifications"])
    )
    roles = "".join(f"<span>{e(r)}</span>" for r in d["roles"])
    data_js = json.dumps({"projects": d["projects"], "categories": cats, "roles": d["roles"]}, ensure_ascii=False).replace("</", "<\\/")

    page = f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(d["displayName"])} | Portfolio &amp; Resume</title>
<meta name="description" content="{e(d["name"])}, {e(d["role"])}. Portfolio, projects, resume and CV.">
<meta property="og:title" content="{e(d["displayName"])} | Portfolio &amp; Resume">
<meta property="og:description" content="{e(d["role"])}. Projects in AI, data and full-stack web development.">
<meta name="theme-color" content="#ededea">
<link rel="preload" href="fonts/inter-tight-800.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="style.css">
<script>(function(){{var t=localStorage.getItem('theme');if(!t)t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';document.documentElement.dataset.theme=t;}})();</script>
</head>
<body>
<div class="grid-lines" aria-hidden="true"><div class="wrap"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div></div>
<div class="progress" aria-hidden="true"></div>
<header class="nav">
  <div class="wrap nav-inner">
    <nav aria-label="Sections">
      <a href="#about"><span>01</span>About</a><a href="#journey"><span>02</span>Journey</a><a href="#projects"><span>03</span>Projects</a><a href="#skills"><span>04</span>Skills</a><a href="#contact"><span>05</span>Contact</a>
    </nav>
    <div class="nav-actions">
      <button class="icon-btn" id="theme" aria-label="Toggle dark mode">{icon("moon", "ic moon")}{icon("sun", "ic sun")}</button>
      <a class="btn btn-small" href="resume.pdf" download>Resume</a>
    </div>
  </div>
</header>

<main id="top">
  <section class="hero wrap">
    <h1 class="reveal">{e(d["displayName"])}</h1>
    <div class="panel reveal">
      <div class="panel-cols">{roles}</div>
      <div class="panel-main">
        <p class="panel-title" aria-live="polite"><span id="role">{e(d["roles"][0])}</span><span class="caret" aria-hidden="true"></span></p>
        <div class="panel-foot">
          <p class="panel-label"><span class="dot"></span>Open to<br>opportunities</p>
          <p class="lead">{e(d["summary"])}</p>
        </div>
      </div>
      {MARK}
    </div>
    <div class="hero-bottom reveal">
      <div class="cta">
        <a class="btn" href="#projects">View projects {icon("arrow")}</a>
        <a class="btn btn-ghost" href="resume.pdf" download>{icon("download")} Resume</a>
        <a class="btn btn-ghost" href="cv.pdf" download>{icon("download")} CV</a>
      </div>
      <div class="socials">
        <a href="mailto:{e(d["email"])}" aria-label="Email">{icon("mail")}</a>
        <a href="{e(linkedin)}" target="_blank" rel="noopener" aria-label="LinkedIn">{icon("linkedin")}</a>
        <a href="{e(github)}" target="_blank" rel="noopener" aria-label="GitHub">{icon("github")}</a>
      </div>
    </div>
  </section>

  <section id="about" class="wrap section">
    {section_head("01", "About", "In numbers")}
    <div class="stats">{stats}</div>
  </section>

  <section id="journey" class="wrap section">
    {section_head("02", "Experience &amp; Education", "Professional journey")}
    <div class="rows">{timeline}
    </div>
  </section>

  <section id="projects" class="wrap section">
    {section_head("03", "Selected work", "Projects", "Click a card to see the full details, highlights and links.")}
    <div class="filters reveal" role="toolbar" aria-label="Filter projects">{filters}</div>
    <div class="cards">{cards}
    </div>
  </section>

  <section id="skills" class="wrap section">
    {section_head("04", "Toolbox", "Technical skills")}
    <div class="skills">{skills}</div>
    <div class="sub-head reveal"><span class="sh-label">Certifications</span></div>
    <ul class="certs">{certs}</ul>
  </section>

  <section id="contact" class="wrap section">
    <div class="panel contact-card reveal">
      <div class="panel-cols"><span>05</span><span>Get in touch</span><span>{e(d["location"])}</span></div>
      <h2>Let’s build something reliable together.</h2>
      <div class="panel-foot">
        <p class="panel-label">Contact</p>
        <p class="lead">I am open to internships, full-time roles and collaborations in software engineering, QA and data.</p>
      </div>
      <div class="cta">
        <button class="btn btn-accent" id="copy-email" data-email="{e(d["email"])}">{icon("copy")} <span>{e(d["email"])}</span></button>
        <a class="btn btn-ghost" href="{e(linkedin)}" target="_blank" rel="noopener">{icon("linkedin")} LinkedIn</a>
        <a class="btn btn-ghost" href="{e(github)}" target="_blank" rel="noopener">{icon("github")} GitHub</a>
      </div>
      {MARK}
    </div>
  </section>
</main>

<footer class="wrap footer"><p>&copy; 2026 {e(d["displayName"])}</p><p class="footer-mid">{e(d["role"])}</p><a href="#top">Back to top ↑</a></footer>

<button class="to-top icon-btn" id="to-top" aria-label="Back to top">{icon("up")}</button>
<div class="toast" id="toast" role="status" aria-live="polite"></div>

<dialog id="modal" aria-labelledby="m-title">
  <button class="icon-btn m-close" id="m-close" aria-label="Close">{icon("close")}</button>
  <div class="m-media" id="m-media"></div>
  <div class="m-body">
    <p class="kicker" id="m-cat"></p>
    <h3 id="m-title"></h3>
    <p class="subtitle" id="m-sub"></p>
    <p id="m-desc"></p>
    <ul class="m-points" id="m-points"></ul>
    <ul class="tags" id="m-tags"></ul>
    <div class="cta" id="m-links"></div>
  </div>
</dialog>

<script>window.PORTFOLIO = {data_js};</script>
<script>window.ICONS = {json.dumps({k: icon(k) for k in ("external", "github", "lock")})};</script>
<script src="script.js" defer></script>
</body>
</html>
"""
    SITE.mkdir(exist_ok=True)
    for p in d["projects"]:
        if p.get("image") and not (SITE / p["image"]).is_file():
            raise SystemExit(f"Missing image: site/{p['image']}")
    (SITE / "index.html").write_text(page, encoding="utf-8")
    for name in ("resume.pdf", "cv.pdf"):
        shutil.copyfile(ROOT / "resume" / name, SITE / name)
    print("Built site/index.html")


if __name__ == "__main__":
    build()
