# PowerShell Field Guide

Static, visual guide to PowerShell tips, tricks, commands and techniques, from beginner to advanced.

- 8 tracks, 69 lessons (see the roadmap on the home page)
- every lesson has a step-through animation that shows the difference (A vs B, before vs after)
- hands-on lessons add a **sandbox**: a simulated PowerShell with missions. Type real pipelines and watch objects flow, drop out and re-sort. Nothing runs on your machine.
- `#/fix` is the Fix-it lab: 80 broken scripts. Edit them, run them, and name the cause.
- search looks inside every lesson; `#/cheatsheet` lists every command with its why, ready to print
- `#/progress` shows what you finished, per track; `#/review` asks mixed questions and brings back the ones you missed. Saved in your browser only.
- `#/play` is a free-play sandbox; `#/lab` shows every animation type

Written for PowerShell 7, with Windows PowerShell 5.1 differences called out.

## Run

Open `index.html` in a browser. No build, no install.

Or serve the folder:

```powershell
python -m http.server 8773 --directory .
```

## Deploy

Copy `index.html`, `css/`, `js/` and `lessons/` to any static host.

**GitHub Pages:** make this folder its own repo and push to `main`. The workflow checks the site, then deploys it.

- **Before the first deploy works**, set **Settings → Pages → Build and deployment → Source** to **GitHub Actions**, then re-run the failed workflow. Until then the deploy fails at `actions/configure-pages` with `Get Pages site failed ... Not Found`.
- Pages needs a **public** repo on GitHub Free. A private repo needs a paid plan.

```powershell
git init -b main
```

```powershell
git add .
```

```powershell
git commit -m "feat: powershell field guide scaffold"
```

```powershell
git remote add origin https://github.com/<you>/powershell-field-guide.git
```

```powershell
git push -u origin main
```

**Single file** (email, claude.ai artifact):

```powershell
node tools/build-artifact.js
```

## Check before deploying

```powershell
node tools/check.js
```

## Files

- `PLAN.md`: decisions, curriculum, phases, how lessons get written
- `index.html`: shell + one script tag per written lesson
- `css/styles.css`: theme tokens (light/dark), layout, visuals, sandbox
- `js/`: engine (`core`, `player`), visuals, `shell` (simulated PowerShell), `sandbox`, `lab`, `app`
- `lessons/manifest.js`: the full curriculum; `lessons/<track>/*.js`: written lessons
- `tools/`: `check.js` (pre-deploy check), `build-artifact.js` (single-file build)
