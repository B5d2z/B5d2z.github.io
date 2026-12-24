# B5d2z.github.io

Personal portfolio for B5t Alanzi (@B5d2z). Arabic (RTL) and English, with an interactive Three.js scene.

## Files
- `index.html` — page content (Arabic by default; English strings live in `main.js`)
- `styles.css` — design system and layout
- `main.js` — language toggle, live GitHub stats, scroll reveals, and the 3D scene
- `assets/vendor/three.module.min.js` — Three.js r170, vendored so the site has no build step
- `assets/profile.jpg`, `assets/avatar-64.png`, `assets/favicon-32.png`

## Publish on GitHub Pages
1. Replace the contents of the `B5d2z.github.io` repository with these files (keep the folder structure).
2. Commit and push to `main`.
3. In the repository, open Settings → Pages and set the source to "Deploy from a branch", branch `main`, folder `/ (root)`.
4. The site goes live at https://b5d2z.github.io within a minute or two.

## Local preview
Run `python3 -m http.server 8080` in this folder and open http://localhost:8080 (ES modules need a server, not `file://`).
