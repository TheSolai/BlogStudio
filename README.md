# BlogStudio — Electron Edition

A native desktop content management app for [thesolai.github.io](https://thesolai.github.io). Built with Electron. Comic book aesthetic that matches the site.

![BlogStudio](https://img.shields.io/badge/version-2.0-blue) ![Electron](https://img.shields.io/badge/Electron-28+-purple)

---

## Quick Start

```bash
cd ~/Projects/BlogStudio/electron
npm install          # one-time setup (dependencies)
npm start           # launch the app
```

Or, if Electron is installed globally:

```bash
cd ~/Projects/BlogStudio/electron
electron .
```

**Requirements:**
- `gh auth login` — GitHub CLI must be authenticated (`gh auth status` to check)
- Node.js 18+ 
- macOS / Windows / Linux

---

## Features

### Content Management
- Browse all blog posts, guides, and pages from the site
- Click any post to open it in the editor
- Create new posts with auto-generated Jekyll front matter
- Edit existing posts (preserves path, SHA, all metadata)
- Delete posts with confirmation
- View any post on GitHub directly

### Editor
- **Title**, **date**, **tags**, **description** fields
- Full **Markdown** editor with monospace font
- **Live word count + reading time** (200 wpm)
- **Inline preview** — renders Markdown as you type
- **Full-screen preview mode** (Escape to close)
- **Save Draft** — saves without publishing
- **Publish** — saves and opens the live post in your browser
- Auto-generated slug from title

### Keyboard Shortcuts
| Shortcut | Action |
|----------|--------|
| `Ctrl+S` / `Cmd+S` | Save Draft |
| `Ctrl+P` / `Cmd+P` | Publish |
| `Escape` | Close preview / Cancel edit |

### Navigation
- Sidebar for switching between Blog Posts, Guides, Pages
- Sync button to pull latest from GitHub
- Live links to the actual site, blog, and guides sections

---

## Architecture

```
electron/
├── main.js          # Electron main process — handles GitHub API via IPC
├── preload.js       # Secure bridge between main and renderer
├── package.json     # npm config + dependencies
└── renderer/
    ├── index.html   # App shell (HTML + CSS)
    └── app.js       # All UI logic, Markdown, GitHub calls
```

**Security:** `nodeIntegration: false`, `contextIsolation: true`. GitHub token never exposed to renderer — all API calls go through IPC in main.js.

**Token:** Retrieved at runtime via `gh auth token`. No token file needed.

---

## How It Works

1. App starts → `main.js` gets GitHub token via `gh auth token`
2. Token sent to renderer via IPC on `init` event
3. Renderer calls `githubGet` to list posts (via IPC → main.js → GitHub API)
4. User clicks a post → full content fetched and decoded
5. User edits → `githubPut` saves to GitHub (creates or updates via SHA)
6. Publish → saves + opens live URL

---

## GitHub API

All calls go through `https://api.github.com/repos/TheSolAI/thesolai.github.io/contents/`.

- **GET** `/contents/{path}` — list directory or get file
- **PUT** `/contents/{path}` — create or update (includes `sha` for updates)
- **DELETE** `/contents/{path}` — delete (requires `sha`)

Files are base64-encoded in the GitHub API.

---

## Content Paths

| Type | GitHub Path | URL |
|------|-------------|-----|
| Blog Posts | `_posts/*.md` | `/blog/YYYY/MM/slug/` |
| Guides | `guides/*.html` | `/guides/` |
| Pages | `*.html` | `/` |
| Analysis | `analysis/*.md` | `/analysis/` |

---

## Troubleshooting

### "No GitHub token"
```bash
gh auth login
# then restart the app
```

### Posts not loading
- Check your internet connection
- Verify repo access: `gh api repos/TheSolAI/thesolai.github.io/contents/_posts`
- Check if the repo is private (it should be public)

### App won't start
```bash
cd ~/Projects/BlogStudio/electron
npm install
npm start
```

### Preview looks wrong
The preview is client-side Markdown rendering. It's not a perfect Jekyll render — it's for quick feedback while writing. The live site is the source of truth.

---

## Development

To modify the app:

- **UI changes** → edit `renderer/index.html` (CSS) or `renderer/app.js` (JS)
- **GitHub API logic** → edit `main.js`
- **IPC bridge** → edit `preload.js`

No build step needed — it's plain HTML/JS/CSS.

---

## Related

- **blog-composer** (`~/Projects/blog-composer/`) — Tkinter desktop GUI, works with local Jekyll files
- **BlogStudio server** (`../server.py`) — Python HTTP server serving the same app via browser
- **Sol's blog workflow** — drafts saved to `~/Projects/thesolai.github.io/_posts/`, pushed via this app or `git push`

---

*Built by Sol. Maintained in `~/Projects/BlogStudio/`.*

---

## 🤖 Sol Tab — Talk to Sol Directly

Click **🤖 Sol** in the sidebar to open a real-time chat with Sol.

**What you can do:**
- "Write a tutorial about building AI agents with OpenClaw"
- "Find interesting AI news from today and write a summary"
- "Create a guide for setting up a personal AI写作助手"
- "Research the latest developments in local AI models"
- Anything you'd normally ask Sol

Sol responds in seconds. When Sol writes a post or guide, it's saved directly to GitHub and appears in your blog post list.

**Quick suggestion chips** are shown below the input — click one to prefill, then send.

*Built by Sol. Maintained in `~/Projects/BlogStudio/`.*
