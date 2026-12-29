# DraftPaper — Free ATS Resume Builder

A fast, privacy-first resume builder built with **HTML, CSS, JavaScript, and Vite**. Zero backend required — your resume autosaves privately in your browser.

## Live Hosting (GitHub Pages)
Push to `main` and enable **Settings → Pages → Source: GitHub Actions** on GitHub. The included workflow (`.github/workflows/deploy.yml`) automatically builds and publishes `dist/` to:

`https://pratham0313.github.io/Resume-Builder/`

## Quick Start

```bash
npm install
npm run dev      # Start local dev server
npm run build    # Build static site into dist/
npm run preview  # Preview production build
```

### Optional AI Setup (Local Dev)
Copy `.env.example` to `.env` and add your OpenRouter API key (or paste your key directly inside the **Generate → API Settings** modal in the browser):

```bash
VITE_OPENROUTER_API_KEY=your_openrouter_api_key_here
VITE_OPENROUTER_MODEL=openrouter/free
```

> **Security note:** Never commit `.env`. On public static sites (like GitHub Pages), users should bring their own key in **API Settings** — or route AI calls through a serverless backend.

## Features

- **8-Step Guided Editor:** Personal → Summary → Education → Experience *(optional)* → Projects → Skills → Hobbies → Extras
- **Live Scaled A4 Preview:** Instant redraws as you type, plus Edit/Preview tabs on mobile down to 360px
- **Templates:**
  - **Classic** — Executive serif (`Source Serif 4`), centered double-rule header, italic dates
  - **Fresher** — Bold accent banner, vertical education timeline, 2-column project cards, dual Skills & Hobbies strip
  - **Modern** — *Coming Soon*
- **AI Polish & Auto-Fit (`Generate` button):** Select a target role or paste a job description, then choose **Generate & Fit to Page** or **Generate & Preview** (uses fast OpenRouter free models with streaming progress, `reasoning` disabled for speed, and one-click **Undo AI**)
- **Two-Way A4 Fit Engine:** Automatically raises font/spacing for sparse resumes or tightens density for long resumes so they fit cleanly on 1–2 A4 pages
- **Downloads:** **PDF** (selectable vector text), **JPG** (high-DPI via `html2canvas`), and **Word (`.doc`)**
- **Local Draft Management:** Multiple saved resumes, Undo delete, JSON backup/import (Editor menu & Home), ATS readiness score, and job description keyword matcher

## Privacy

All resume data stays strictly in your browser's `localStorage`. Clearing browser data deletes local drafts, so use **Export backup** on the Home page or Editor menu anytime.
