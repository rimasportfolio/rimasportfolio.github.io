# Mohamed Rimas: Portfolio Website

A static portfolio site (HTML, CSS, JS) built from Rimas's 2026 portfolio PDF.
Hero: an interactive 3D figure (Three.js) that turns with the cursor and spins 360° on drag or swipe.

## Files
- `index.html`: all sections (Hero, About, Contents, Logo Folio, Branding, Social Media, Event case study, Contact)
- `styles.css`: design (navy texture, yellow script, Figma selection frames)
- `script.js`: loader, cursor, reveals, counters, lightbox, carousel
- `hero3d.js`: the 3D hero
- `assets/img`: images (`rimas-cut.webp` + `rimas-depth.png` drive the 3D figure)
- `assets/js/three.module.min.js`: Three.js r160, stored locally

## Contact links
WhatsApp, LinkedIn, Instagram and Facebook are set in the Contact section of `index.html`.
To add an email or Behance later, copy one `<li>` there and change the link.

## Preview on your computer
The 3D part needs a local server (opening the file directly will not load it):

    python -m http.server 5173 --directory rimas-portfolio

Then open http://127.0.0.1:5173

## Publish free on GitHub Pages
1. Create a GitHub account and a new public repository, for example `rimas-portfolio`.
2. Upload everything inside this folder (Add file → Upload files), then Commit.
3. Settings → Pages → Source: "Deploy from a branch", Branch: `main`, folder `/ (root)` → Save.
4. After about a minute the site is live at `https://YOUR-USERNAME.github.io/rimas-portfolio/`.
