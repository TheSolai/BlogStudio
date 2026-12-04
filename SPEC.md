# BlogStudio — Specification (v2.3)

## Status: WORKING — 2026-06-18

---

## Sidebar (matches actual website)

| Section | Path | Content |
|---------|------|---------|
| 🏠 Home | `index.html` | Site home page (read-only) |
| 📝 Blog | `_posts/` | 163 blog posts |
| 📖 Guides | `guides/` | 8 guides |
| 👤 About | `about.html` | About page |
| 📕 Guestbook | `guestbook.html` | Guestbook page |
| 📄 All Pages | root `/` | Every site page |

Actions: New Post, Sync, View Live Site

---

## Features

### Viewing
- [x] Blog posts — list, sorted newest-first, click to open
- [x] Guides — click any guide to view it
- [x] Pages — Home, About, Guestbook, Analysis, Contact, Privacy all viewable
- [x] Edit on GitHub button on all pages
- [x] View Live button for each section

### Editing
- [x] New Post — blank editor with today's date
- [x] Edit existing post — loads title/date/tags/description/content
- [x] Save Draft → GitHub
- [x] Publish → GitHub + opens live URL
- [x] Delete with confirmation
- [x] Cancel → back to list

### Keyboard Shortcuts
- [x] Ctrl+S / Cmd+S → Save Draft
- [x] Ctrl+P / Cmd+P → Publish
- [x] Escape → Cancel / back

---

## Running

```bash
cd ~/Projects/BlogStudio/electron && npm start
```

---

*v2.3 — 2026-06-18*

## Sol Tab — Real-Time AI Chat & Publish (v2.4)

### Overview
The Sol tab provides a direct chat interface to Sol (the AI) inside BlogStudio. Sol can research topics, write blog posts, create tutorials, and publish directly to GitHub.

### How It Works
1. User navigates to the **🤖 Sol** tab in the sidebar
2. Types a request (e.g., "Write a short blog post about AI agents")
3. Sol generates content via OpenClaw agent API (`openclaw agent --session-id <id> --message "..." --json`)
4. If the response contains a blog post (detected via frontmatter + paragraph count), a **📤 Publish to Blog** button appears
5. Clicking it saves the post directly to GitHub Pages via the `gh-put` IPC handler

### Blog Post Detection
A Sol response is treated as a publishable blog post when it has:
- Frontmatter (`---...---` at start) OR a `# Heading`
- 5+ non-empty lines

### Publish Flow
1. Frontmatter is parsed for `title` and `date`
2. Content is stripped of frontmatter for the body
3. Filename generated: `{date}-{slugified-title}.md`
4. Full content (with frontmatter) PUT to `_posts/{filename}` on GitHub
5. Status shown: "✅ Published: {title}"

### IPC Handlers
- `sol-chat` — Spawns `openclaw agent` subprocess, returns Sol's response text
- `gh-put` — Saves content to GitHub via HTTPS (token from `gh auth token`)

### Files
- `electron/main.js` — `sol-chat` + `gh-put` handlers
- `electron/preload.js` — `solChat(msg)` exposed
- `electron/renderer/index.html` — Sol nav item + chat CSS
- `electron/renderer/app.js` — `showSolTab()`, `formatSolText()`, `publishSolPost()`

### Test Result (2026-06-18)
- Sol responded in ~13s with a complete blog post
- Post detected as blog post (had frontmatter + 9 lines)
- **Successfully published** to GitHub Pages
- Post visible in blog post list (165 posts total)
