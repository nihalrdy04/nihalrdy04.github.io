# Nihal Reddy Gaddam — Black Hole Portfolio

A futuristic, black-hole-inspired personal developer portfolio using HTML, CSS and JavaScript. It features the supplied luminous black-hole artwork with animated energy traces, animated starfield, a rotating projected 3D torus neural mesh and floating technology badges, pointer lighting, card tilt, typing animation, expandable timeline, themes and public GitHub statistics.

## Run locally
```bash
python3 -m http.server 8000
```
Open http://localhost:8000. Ctrl+C stops the server.

## Customize
- Edit `profile.js`: skills, actual projects, timeline and links.
- Add your professional photograph as `assets/profile.jpg` and set `photo: "assets/profile.jpg"`.
- Add a public-safe resume PDF as `assets/resume.pdf` and set `resume: "assets/resume.pdf"`.
- Photo and resume are intentionally not shown until actual paths are configured. Remove private contact details, home address and other unnecessary personal data before publishing.
- GitHub statistics use the public API without a token, and may be temporarily unavailable due to network or rate limits.
- Toggle motion in the navigation. The site also honors the system reduced-motion preference.

## Deploy the update
Copy the contents of this package into the existing `nihalrdy04.github.io` repository root, replacing files of the same name. Keep the original .git directory. Run:

```bash
git status
git add index.html style.css script.js profile.js README.md .nojekyll assets
git commit -m "Upgrade portfolio with black-hole-inspired interactive design"
git push origin main
```

GitHub Pages will deploy from main / root. Check Actions or Settings > Pages for deployment status.

The background artwork is the image provided via your shared ChatGPT link, stored locally as assets/blackhole.jpg.

The activity grid uses the public GitHub events API (up to 100 latest events), not GitHub’s complete contribution history. A profile link provides the complete history.
