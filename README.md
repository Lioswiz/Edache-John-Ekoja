# Edache John Ekoja — 3D Portfolio

Interactive 3D developer portfolio built on the dark-theme editorial design specification (`Syne`, `DM Sans`, `JetBrains Mono`, Tailwind CSS, and Three.js with an automatic 3D canvas projection fallback).

## Features

- **Ambient 3D WebGL Backdrop** — Full-viewport wireframe icosahedron, orbital ring, and depth particle field reacting to pointer movement and scroll, layered over a CSS 3D perspective floor grid.
- **Interactive 3D Hero Stage** — Pointer-tilted portrait card with `translateZ` floating stack badge.
- **Primary 3D Stack Cards** — Dedicated spatial cards highlighting **Go**, **Python**, **JavaScript**, and **MongoDB**.
- **3D Tilt Project & Engagement Cards** — Perspective tilt (`[data-tilt-3d]`), Z-depth elevation layers, dynamic cursor spotlight, project category filters, expandable architecture notes, and `mailto:` inquiry brief builder.

## Files

- `index.html` — Responsive portfolio markup, Tailwind tokens, and Three.js CDN script
- `styles.css` — 3D perspective stages, pointer spotlight glare, floating depth keyframes, and reduced-motion/touch fallbacks
- `script.js` — Three.js WebGL scenes + software 3D fallback renderer, pointer tilt physics, project filtering, architecture accordions, scope chips, email copy, and mobile navigation
- `README.md` — Project overview and local preview instructions

## Local Preview

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000` in your browser.
