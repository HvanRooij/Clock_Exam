# Exam Clock — Responsive, Minimal, and Exam-Proof

A distraction-free clock for projecting during exams.  
It scales to any screen, shows a clear green time-span highlight (e.g., 09:00–14:20), lets you **drag** the bullet-point block to any position, and includes a **settings panel** so you can change the title, bullets, times, and colors without touching the code. Settings persist locally (no server needed).

![screenshot placeholder](docs/screenshot.png)

## ✨ Features
- **Responsive & Hi-DPI**: crisp on any projector or screen size.
- **Clear time-span highlight**: annular ring with start/end markers.
- **Editable on the page**: change title, bullet points, highlight times, thickness & opacity.
- **Color controls**: background, clock face, accent, ring, ticks, numerals, hands, and text.
- **Draggable notes**: move the bullet-point block anywhere; position is saved.
- **Calm motion**: smooth hour/minute hands, no distracting blinking.
- **Privacy-friendly**: uses only localStorage (no network calls).

## 🏁 Quick Start
1. Clone or download the repo.
2. Open `index.html` in your browser (double-click is fine).
3. Press **S** to open the settings panel and adjust as needed.
4. Drag the bullet-point block to position it.

**Shortcuts**
- **S** — open/close settings (disabled while typing in inputs)
- **H** — hide/show cursor (presentation mode)
- **Esc** — close settings panel

## ⚙️ Settings Overview
- **Title & Bullets**: edit directly in the settings panel (one bullet per line).
- **Highlight Window**: set start/end (accepts `09:00`, `9u00`, `0900`, `9.00`, etc.).
- **Highlight Style**: adjust ring thickness and opacity.
- **Colors**: background, face, accent, ring, ticks, numerals, hands, text.
- **Notes Position**: click/tap the bullet block and drag; saved automatically.

All settings are stored in **localStorage** on the current device/browser.

## 🌐 Publish on GitHub Pages
1. Commit `index.html`, `styles.css`, and `clock_analog.js` to the repo’s **main** branch.
2. Go to **Settings → Pages**.
3. **Source**: select `Deploy from a branch` → `main` → `/ (root)`. Save.
4. Your site will deploy at `https://<user>.github.io/<repo>/`.

## 📦 Project Structure
