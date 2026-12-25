"""Build the static portfolio website from data/portfolio.json.

Usage: python scripts/build_site.py
Writes site/index.html and copies resume/resume.pdf and resume/cv.pdf into site/.
"""
import html
import json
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


def media(p):
    if p.get("image"):
        return f'<img src="{e(p["image"])}" alt="{e(p.get("imageAlt", p["title"]))}" loading="lazy">'
    return f'<div class="placeholder" aria-hidden="true"><span>{e(p.get("mark") or initials(p["title"]))}</span></div>'


def wall_item(i, p):
    return f"""
      <button class="wall-item" type="button" data-index="{i}" aria-label="Open details for {e(p["title"])}">
        {media(p)}
        <span class="wall-cap">{e(p["title"])}</span>
      </button>"""


def project_row(i, p, categories):
    return f"""
      <li class="work" data-category="{e(p["category"])}">
        <button type="button" data-index="{i}">
          <span class="work-title">{e(p["title"])}</span>
          <span class="work-sub">{e(p["subtitle"])}</span>
          <span class="work-cat">{e(categories[p["category"]])}</span>
          <span class="work-year">{e(p["year"])}</span>
        </button>
      </li>"""


def big_name(text):
    """The display name, one span per word so it can stack on phones."""
    return " ".join(f"<span>{e(w)}</span>" for w in text.split())


def build():
    d = json.loads((ROOT / "data" / "portfolio.json").read_text(encoding="utf-8"))
    cats = d["categories"]
    linkedin, github = d["links"]["linkedin"], d["links"]["github"]

    stats = "".join(
        f'<div class="stat"><dd data-count="{e(x["value"])}">{e(x["value"])}</dd><dt>{e(x["label"])}</dt></div>' for x in d["stats"]
    )
    journey = [(x["period"], x["role"], x["company"], x["points"]) for x in d["experience"]]
    journey += [(x["period"], x["school"], x["degree"], []) for x in d["education"]]
    timeline = "".join(
        f"""
      <li class="row">
        <p class="row-period">{e(period)}</p>
        <div class="row-main"><h3>{e(title)}</h3><p>{e(org)}</p></div>
        {"<ul class='row-points'>" + "".join(f"<li>{e(pt)}</li>" for pt in points) + "</ul>" if points else ""}
      </li>"""
        for period, title, org, points in journey
    )
    used = list(dict.fromkeys(p["category"] for p in d["projects"]))
    filters = f'<button class="chip active" type="button" aria-pressed="true" data-filter="all">All <sup>{len(d["projects"])}</sup></button>' + "".join(
        f'<button class="chip" type="button" aria-pressed="false" data-filter="{e(c)}">{e(cats[c])} <sup>{sum(p["category"] == c for p in d["projects"])}</sup></button>'
        for c in used
    )
    wall = "".join([wall_item(i, p) for i, p in enumerate(d["projects"]) if p.get("image")][:4])
    works = "".join(project_row(i, p, cats) for i, p in enumerate(d["projects"]))
    skills = "".join(
        f'<div class="skill"><dt>{e(g["name"])}</dt><dd>{"".join(f"<span>{e(x)}</span>" for x in g["items"])}</dd></div>' for g in d["skills"]
    )
    certs = "".join(
        f'<li><span class="cert-name">{(f'<a href="{e(c["url"])}" target="_blank" rel="noopener">{e(c["name"])} {icon("external")}</a>') if c.get("url") else e(c["name"])}</span><span>{e(c["issuer"])}</span><span class="cert-year">{e(c.get("year", ""))}</span></li>'
        for c in d["certifications"]
    )
    words = " ".join(f"<span>{e(w)}</span>" for w in d["summary"].split())
    name = big_name(d["displayName"])
    feature_i, feature = next((i, p) for i, p in enumerate(d["projects"]) if p.get("image"))
    data_js = json.dumps({"projects": d["projects"], "categories": cats}, ensure_ascii=False).replace("</", "<\\/")

    page = f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(d["displayName"])} | Portfolio &amp; Resume</title>
<meta name="description" content="{e(d["name"])}, {e(d["role"])}. Portfolio, projects, resume and CV.">
<meta property="og:title" content="{e(d["displayName"])} | Portfolio &amp; Resume">
<meta property="og:description" content="{e(d["role"])}. Projects in AI, data and full-stack web development.">
<meta name="theme-color" content="#a3a3a2">
<link rel="preload" href="fonts/inter-tight-700.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="images/kzz-wide.webp" as="image" media="(min-width: 761px)">
<link rel="preload" href="images/kzz-tall.webp" as="image" media="(max-width: 760px)">
<link rel="stylesheet" href="style.css">
<script>document.documentElement.dataset.theme=localStorage.getItem('theme')==='light'?'light':'dark';if(!matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.classList.add('motion');</script>
</head>
<body>
<a class="skip" href="#about">Skip to content</a>
<header class="nav">
  <nav aria-label="Sections">
    <a href="#about">About</a><a href="#projects">Projects</a><a href="#journey">Journey</a><a href="#skills">Skills</a><a href="#contact">Contact</a>
  </nav>
  <div class="nav-actions">
    <button class="icon-btn" id="theme" type="button" aria-label="Switch between dark and light">{icon("moon", "ic moon")}{icon("sun", "ic sun")}</button>
    <a class="nav-cv" href="resume.pdf" download>Resume</a>
  </div>
</header>

<main id="top">
  <section class="hero" aria-label="Introduction">
    <h1 class="name name-back" aria-label="{e(d["displayName"])}">{name}</h1>
    <div class="object" aria-hidden="true"></div>
    <div class="name-mask" aria-hidden="true"><p class="name name-front">{name}</p></div>
    <div class="hero-foot">
      <div class="hero-intro">
        <p>{e(d["role"])}<br>Based in {e(d["location"])}, open to opportunities</p>
        <div class="cta">
          <a class="btn" href="#projects">View projects</a>
          <a class="text-link" href="cv.pdf" download>Download CV</a>
        </div>
      </div>
      <button class="hero-feature" type="button" data-index="{feature_i}" aria-label="Open details for {e(feature["title"])}">
        <span>Featured<br>{e(feature["title"])}</span>
        <img src="{e(feature["image"])}" alt="" width="1060" height="596">
      </button>
    </div>
  </section>

  <section id="about" class="section about">
    <h2 class="statement">I build software, then test it until it holds.</h2>
    <p class="summary">{words}</p>
    <dl class="stats">{stats}</dl>
  </section>

  <section id="projects" class="section projects">
    <div class="wall">{wall}
    </div>
    <div class="head"><h2>Projects</h2><div class="filters" role="group" aria-label="Filter projects">{filters}</div></div>
    <ul class="works">{works}
    </ul>
  </section>

  <section id="journey" class="section">
    <div class="head"><h2>Journey</h2></div>
    <ol class="rows">{timeline}
    </ol>
  </section>

  <section id="skills" class="section">
    <div class="head"><h2>Skills</h2></div>
    <dl class="skills">{skills}</dl>
    <h3 class="sub">Certifications</h3>
    <ul class="certs">{certs}</ul>
  </section>

  <section id="contact" class="contact">
    <h2>Let’s build something reliable together.</h2>
    <div class="contact-foot">
      <p>I am open to internships, full-time roles and collaborations in software engineering, QA and data.</p>
      <div class="cta">
        <button class="btn" id="copy-email" type="button" data-email="{e(d["email"])}">{icon("copy")} <span>{e(d["email"])}</span></button>
        <a class="text-link" href="{e(linkedin)}" target="_blank" rel="noopener">LinkedIn</a>
        <a class="text-link" href="{e(github)}" target="_blank" rel="noopener">GitHub</a>
        <a class="text-link" href="resume.pdf" download>Resume</a>
      </div>
    </div>
  </section>
</main>

<footer class="footer"><p>&copy; 2026 {e(d["displayName"])}</p><a href="#top">Back to top</a></footer>
<div class="toast" id="toast" role="status" aria-live="polite"></div>

<dialog id="modal" aria-labelledby="m-title">
  <button class="icon-btn m-close" id="m-close" aria-label="Close">{icon("close")}</button>
  <div class="m-media" id="m-media"></div>
  <div class="m-body">
    <p class="m-cat" id="m-cat"></p>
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
