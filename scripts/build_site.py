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


def e(text):
    return html.escape(str(text), quote=True)


def project_card(p):
    links = []
    if p.get("link"):
        links.append(f'<a href="{e(p["link"])}" target="_blank" rel="noopener">Live demo</a>')
    if p.get("github"):
        links.append(f'<a href="{e(p["github"])}" target="_blank" rel="noopener">Source code</a>')
    if p.get("private"):
        links.append('<span class="muted">Private repository</span>')
    highlights = "".join(f"<li>{e(h)}</li>" for h in p.get("highlights", []))
    tags = "".join(f"<li>{e(t)}</li>" for t in p.get("tech", []))
    image = ""
    if p.get("image"):
        image = f'<img class="shot" src="{e(p["image"])}" alt="{e(p.get("imageAlt", p["title"]))}" loading="lazy">'
    return f"""
      <article class="project{' has-image' if image else ''}">
        {image}
        <header>
          <div>
            <h3>{e(p["title"])}</h3>
            <p class="subtitle">{e(p["subtitle"])}</p>
          </div>
          <span class="year">{e(p["year"])}</span>
        </header>
        <p>{e(p["description"])}</p>
        {f'<ul class="points">{highlights}</ul>' if highlights else ''}
        <ul class="tags" aria-label="Technologies">{tags}</ul>
        {f'<p class="links">{" · ".join(links)}</p>' if links else ''}
      </article>"""


def build():
    d = json.loads((ROOT / "data" / "portfolio.json").read_text(encoding="utf-8"))
    experience = "".join(
        f"""
      <div class="entry">
        <div class="entry-head"><h3>{e(x["role"])}, <span class="org">{e(x["company"])}</span></h3><span class="date">{e(x["period"])}</span></div>
        <ul class="points">{"".join(f"<li>{e(pt)}</li>" for pt in x["points"])}</ul>
      </div>"""
        for x in d["experience"]
    )
    education = "".join(
        f"""
      <div class="entry">
        <div class="entry-head"><h3>{e(x["school"])}</h3><span class="date">{e(x["period"])}</span></div>
        <p>{e(x["degree"])}</p>
      </div>"""
        for x in d["education"]
    )
    projects = "".join(project_card(p) for p in d["projects"])
    skills = "".join(
        f'<div class="skill"><dt>{e(g["name"])}</dt><dd>{e(", ".join(g["items"]))}</dd></div>' for g in d["skills"]
    )
    certs = "".join(
        f'<li><span>{e(c["name"])}</span><span class="muted">{e(c["issuer"])}{", " + e(c["year"]) if c.get("year") else ""}</span></li>'
        for c in d["certifications"]
    )
    linkedin = d["links"]["linkedin"]
    github = d["links"]["github"]
    page = f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(d["name"])} | Portfolio &amp; Resume</title>
<meta name="description" content="{e(d["name"])}, {e(d["role"])}. {e(d["summary"][:150])}">
<link rel="stylesheet" href="style.css">
</head>
<body>
<header class="masthead">
  <div class="wrap">
    <h1>{e(d["name"])}</h1>
    <p class="role">{e(d["role"])}</p>
    <p class="contact">
      <a href="mailto:{e(d["email"])}">{e(d["email"])}</a>
      <span aria-hidden="true">|</span>
      <a href="{e(linkedin)}" target="_blank" rel="noopener">{e(linkedin.split("//")[-1])}</a>
      <span aria-hidden="true">|</span>
      <a href="{e(github)}" target="_blank" rel="noopener">{e(github.split("//")[-1])}</a>
      <span aria-hidden="true">|</span>
      <span>{e(d["location"])}</span>
    </p>
    <p class="actions"><a class="button" href="resume.pdf" download>Download Resume</a> <a class="button secondary" href="cv.pdf" download>Download CV</a></p>
  </div>
  <nav class="wrap" aria-label="Sections">
    <a href="#summary">Summary</a><a href="#experience">Experience</a><a href="#projects">Projects</a><a href="#skills">Skills</a><a href="#education">Education</a><a href="#certifications">Certifications</a>
  </nav>
</header>
<main class="wrap">
  <section id="summary"><h2>Professional Summary</h2><p>{e(d["summary"])}</p></section>
  <section id="experience"><h2>Experience</h2>{experience}</section>
  <section id="projects"><h2>Projects</h2><div class="projects">{projects}
    </div></section>
  <section id="skills"><h2>Technical Skills</h2><dl class="skills">{skills}</dl></section>
  <section id="education"><h2>Education</h2>{education}</section>
  <section id="certifications"><h2>Certifications</h2><ul class="certs">{certs}</ul></section>
</main>
<footer class="wrap"><p>&copy; 2026 {e(d["name"])}</p></footer>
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
