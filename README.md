# Canvas — Design Studio

A focused, browser-based design environment for creating posters and visual compositions. Built with React + Vite.

**Stage 03 of the Poster Design Suite** — featuring shapes, text, layers, and a Photoshop-style artboard.

---

## Quick start (run locally)

You'll need [Node.js](https://nodejs.org/) installed first (download the LTS version — it'll work for years).

Open a terminal in this folder and run:

```bash
npm install
npm run dev
```

Then open the URL it prints (usually `http://localhost:5173`). That's your app running locally.

---

## Deploying to Vercel (the easy way)

### Option A — Drag & drop (no GitHub needed)

1. Run `npm install` and then `npm run build` in this folder
2. A new `dist` folder will appear — that's your built site
3. Go to [vercel.com/new](https://vercel.com/new) and sign up (free)
4. Drag the entire **project folder** (not just `dist`) onto the page
5. Click **Deploy**
6. You'll get a live URL like `canvas-design-app.vercel.app` in about 30 seconds

### Option B — Through GitHub (recommended for ongoing updates)

1. Create a free [GitHub](https://github.com) account if you don't have one
2. Create a new repository, upload these files
3. Go to [vercel.com/new](https://vercel.com/new) and sign up
4. Click **Import** next to your repo
5. Vercel auto-detects everything — just click **Deploy**

The GitHub route means future updates auto-deploy when you push changes. Worth the extra 5 minutes of setup.

---

## Custom domain (optional)

Once deployed:

1. Buy a domain (~$15–30 NZD/year) from [Porkbun](https://porkbun.com), [Namecheap](https://namecheap.com), or any registrar
2. In Vercel, go to your project → **Settings** → **Domains**
3. Add your domain — Vercel walks you through the DNS records you need to add at your registrar
4. SSL/HTTPS is automatic and free

---

## What's in the box

- **Artboard** — 800×1000 fixed-size canvas
- **Shape tools** — rectangle, ellipse, line
- **Text tool** — full typography controls with 29 Google Fonts loaded
- **Properties panel** — fill, stroke, opacity, position, size for every object
- **Layers panel** — visibility, reorder, duplicate, delete
- **Keyboard shortcuts** — V, R, O, L, T for tools; Cmd/Ctrl+D to duplicate; Delete to remove

## What's coming next

These are intentional v1 omissions to ship fast:

- Undo/redo (essential — top of the list)
- Export to PNG/SVG
- Image insertion
- Rotation
- Multiple artboards
- Save/load projects
- Color & typography presets carrying over from Pigment & Setter

---

## File structure

```
canvas-app/
├── public/
│   └── favicon.svg
├── src/
│   ├── CanvasApp.jsx    ← The whole app lives here
│   └── main.jsx          ← React entry point
├── index.html
├── package.json
├── vite.config.js
└── README.md             ← You are here
```

The entire app is one file (`CanvasApp.jsx`) by design — easy to read, easy to evolve, no over-architecture before we know what we need.

---

Built iteratively, one stage at a time.
