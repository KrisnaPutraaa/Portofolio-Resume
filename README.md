# Putu Satya Krisnaputra: Portfolio & Resume

**Full-Stack Developer & QA Engineer** · Indonesia

🌐 **Website:** https://krisnaputraaa.github.io/Portofolio-Resume/  
📄 **Resume (1 page):** [resume/resume.pdf](resume/resume.pdf)  
📑 **Curriculum Vitae (detailed):** [resume/cv.pdf](resume/cv.pdf)

## Summary

Final-year Informatics student at Telkom University with internship experience in Service Quality Assurance at Telkomsel. Experienced across the software development life cycle: functional and non-functional testing, full-stack development (Next.js, Spring Boot, React, FastAPI), deep learning (TensorFlow/Keras), time-series data analysis, and large-scale data processing with Apache Spark.

## Selected projects

| Project | Year | Stack | Links |
|---|---|---|---|
| **Multimodal Cyberbullying Detection**<br>Final project · text + image deep learning | 2026 | Python, TensorFlow, Keras, GloVe, VGG16, scikit-learn, TensorFlow.js | [Demo](https://huggingface.co/spaces/Krizpakez/deteksi-cyberbullying-multimodal) · [Code](https://github.com/KrisnaPutraaa/deteksi-cyberbullying-multimodal) |
| **SkillQuest**<br>AI role-play practice game · hackathon team project | 2026 | Python, FastAPI, Gemini API, Next.js, TypeScript, Tailwind, pytest | [Code](https://github.com/KrisnaPutraaa/SkillQuest) |
| **Hugging Face AI Model Trends**<br>Time-series analysis & interactive dashboard | 2026 | Python, Pandas, NumPy, Jupyter, Next.js, TypeScript, Recharts | [Code](https://github.com/KrisnaPutraaa/huggingface-ai-model-trends-dashboard) |
| **Clinic Booking & Queue System**<br>Patient queue & clinic booking web app | 2026 | Next.js, React, TypeScript, Tailwind, Supabase, PostgreSQL, Vitest | [Demo](https://antrean-dr-dhena.vercel.app) · [Code](https://github.com/KrisnaPutraaa/Sistem_Booking_PraktikDokter) |
| **Crypto RSI Heatmap**<br>Real-time market analysis platform | 2026 | Python, FastAPI, React, TypeScript, Tailwind, Gemini |  |
| **Cardiovascular Risk Prediction**<br>Big data pipeline | 2026 | PySpark, Spark MLlib, Pandas, Matplotlib | [Code](https://github.com/krizpakez-beep/Tugas-Besar-BigData-Health-Analysis) |
| **Full-Stack Web App**<br>Object-oriented programming project | 2025 | Java, Spring Boot, React, MySQL | Private |
| **Autonomous Monitoring Bot**<br>IoT automation | 2025 | Python, Telegram Bot API, IoT | Private |
| **Hall of Fame Prototype**<br>GitHub workflow simulation | 2025 | HTML, CSS, GitHub Flow |  |

Full details for every project, experience, skills and certifications are on the website.

## Repository structure

```
data/portfolio.json        All website content (single source of truth)
scripts/build_site.py      Generates site/index.html from the data
site/style.css            Swiss-style design (12-column grid, Inter Tight, red accent)
site/fonts/               Inter Tight (SIL OFL)
site/script.js            Interactions (filters, project modal, theme, animations)
site/images/              Project screenshots (set "image" in the data)
resume/resume.html        Resume source (concise, one A4 page)
resume/cv.html            CV source (detailed, two A4 pages)
resume/*.pdf              Rendered PDFs, also served by the website
.github/workflows/        Builds and deploys the website to GitHub Pages
```

## Updating the website

1. Edit `data/portfolio.json` (and `resume/resume.html` / `resume/cv.html` if the documents should change).
2. Push to `main`. GitHub Actions rebuilds the site and deploys it to GitHub Pages automatically.

Preview locally with `python scripts/build_site.py`, then open `site/index.html`.

To regenerate both PDFs: `cd resume && npm install && npm run build`.

## Contact

- Email: krisnaaa.putra2004@gmail.com
- LinkedIn: https://linkedin.com/in/krisnaaaputra
- GitHub: https://github.com/KrisnaPutraaa
