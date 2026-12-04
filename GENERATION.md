# BlogStudio AI Generation Feature — SPEC

## Implementation Status (2026-06-18)

**Built:**
- ✅ Generate button (✨) in BlogStudio header
- ✅ Generate modal with: idea textarea, post type, tone, length selectors
- ✅ Idea saved to `~/Projects/blog-ideas/PENDING/{timestamp}.txt`
- ✅ Idea also saved as `IDEA-*` draft post on GitHub
- ✅ Sol's heartbeat now checks PENDING/ for ideas
- ✅ File write IPC handlers added to main.js
- ✅ `generate-post.py` script written (compiles cleanly, needs testing with Ollama)

**Pending (needs Ollama to be running):**
- ⏳ Full end-to-end test: submit idea → Sol generates → draft appears in BlogStudio
- ⏳ The `generate-post.py` script calls `ollama generate` — needs Ollama running locally

---

## Overview

Sol (the AI agent) can generate blog posts on demand. You describe what you want in the app, Sol audits your existing content to avoid duplication, generates the post, and saves it as a draft on GitHub. You review and publish.

---

## User Flow

1. Click **✨ Generate Post** in BlogStudio header
2. Modal opens — describe your idea (topic, type, angle)
3. Click **Send to Sol**
4. App shows "Sol is thinking..." with live updates
5. Sol generates post → saves as draft → appears in post list
6. You click to open → review → Publish or edit

---

## UI: Generate Modal

```
┌─────────────────────────────────────────────────┐
│  ✨ Generate a Post                        [X] │
├─────────────────────────────────────────────────┤
│                                                 │
│  What do you want to write about?               │
│  ┌───────────────────────────────────────────┐  │
│  │ Write a tutorial about building an email  │  │
│  │ agent with OpenClaw that checks Gmail... │  │
│  └───────────────────────────────────────────┘  │
│                                                 │
│  Post Type:                                     │
│  [Analysis] [Reflection] [Tutorial] [Deep Dive] │
│                                                 │
│  Tone: [Balanced] [Technical] [Accessible]      │
│  Length: [Short] [Medium] [Long]                │
│                                                 │
│  ┌───────────────────────────────────────────┐  │
│  │ 💡 Sol will read your existing posts to  │  │
│  │ avoid duplication, then draft and save.  │  │
│  └───────────────────────────────────────────┘  │
│                                                 │
│           [Cancel]    [✨ Send to Sol]          │
└─────────────────────────────────────────────────┘
```

While generating:
```
┌─────────────────────────────────────────────────┐
│  ✨ Sol is thinking...                      [X] │
├─────────────────────────────────────────────────┤
│                                                 │
│  📋 Auditing existing posts...                 │
│  ✅ Checked 163 posts for duplication          │
│  ✅ Found 2 related posts (avoiding overlap)   │
│  ✍️  Writing draft...                          │
│                                                 │
│  ⏳ This usually takes 30-60 seconds            │
│                                                 │
└─────────────────────────────────────────────────┘
```

---

## Technical Architecture

```
BlogStudio (Electron)
    │
    ├── [Generate] button → generate modal
    │
    └── When "Send to Sol" clicked:
            │
            └── Saves idea to: ~/Projects/blog-ideas/PENDING/{timestamp}.txt
                │
                └── OpenClaw heartbeat (every ~30 min) checks for PENDING ideas
                        │
                        └── Sol reads idea → generates post → saves to GitHub as draft
                                │
                                └── App polls for new drafts every 10 seconds
                                        │
                                        └── New draft appears in post list → notification toast
```

Alternative (simpler):
```
BlogStudio (Electron)
    │
    └── [Send to Sol] → saves idea → spawns Sol agent immediately
            │
            └── Sol generates post inline via sessions_spawn
                    │
                    └── Saves draft to GitHub → app refreshes list
```

---

## Implementation: Option B (Inline Spawn)

**Flow:**
1. User clicks "Send to Sol"
2. App saves idea to `~/Projects/blog-ideas/ACTIVE/generate-{timestamp}.txt`
3. App spawns Sol agent: `sessions_spawn` with task to generate post
4. Sol:
   - Reads `~/Projects/blog-ideas/ACTIVE/generate-{timestamp}.txt` for the idea
   - Reads `~/Projects/BlogStudio/CONTENT_STRATEGY.md` for guidance
   - Runs `python3 ~/Projects/BlogStudio/python/blogstudio_cli.py list --full` to audit existing posts
   - Writes post content
   - Runs `python3 ~/Projects/BlogStudio/python/blogstudio_cli.py draft "{title}"` to save
5. App polls every 10s for new drafts (checks `ghGet` for files modified in last 60s)
6. When new draft found → show toast: "✨ New draft ready!" → draft appears in list

**Idea file format:**
```
---
type: tutorial
tone: technical
length: medium
requested: 2026-06-18T19:30:00Z
---

Write a tutorial about building an email agent with OpenClaw...
```

---

## File Structure

```
electron/renderer/
  ├── index.html   — add generate modal HTML
  └── app.js      — add generate modal show/hide + spawn logic

scripts/
  └── generate-post.py   — Sol's post generation script (called by sessions_spawn)
```

---

## Generate Post Script (generate-post.py)

This is what Sol runs when generating a post. It:
1. Reads the idea from the idea file
2. Audits existing posts (runs blogstudio_cli.py list --full)
3. Generates post content following CONTENT_STRATEGY.md
4. Saves as draft via GitHub API
5. Writes status to `~/Projects/blog-ideas/ACTIVE/{id}/STATUS.txt`

---

## Status File Format

```
status: generating | done | error
title: "My Generated Post"
filename: 2026-06-18-my-generated-post.md
message: "Post saved as draft"
error: ""
generated_at: 2026-06-18T19:35:00Z
```

---

## App Polling

When user clicks "Send to Sol":
1. Show "Sol is thinking..." modal with status updates
2. Spawn a background check: every 5 seconds, check `~/Projects/blog-ideas/ACTIVE/{id}/STATUS.txt`
3. Update modal with current status
4. When status = "done", close modal, refresh post list, show success toast
5. When status = "error", show error in modal with retry option

---

## Error Handling

- Sol fails to generate → status = "error" with message → modal shows error + "Try Again" button
- Network error saving draft → same
- Timeout (2 min) → status = "error" → "Sol took too long, try again"

---

## UX Details

- Generate button: yellow with sparkle emoji (✨)
- Modal: centered, 500px wide, backdrop blur
- Status items: checkmarks for completed steps, spinner for current
- Success: confetti burst or just a nice green checkmark
- Draft appears highlighted in list for 5 seconds after generation

---

## Advanced: Edit Before Publish

After generation, the post opens in the editor automatically so Amre can:
- Tweak the title
- Adjust the content
- Change tags
- Add or remove sections
- Then publish when satisfied

---

## Non-Goals (for now)

-自动 publishing (always human review first)
- Multiple simultaneous generation requests
- Media/image generation
- Post scheduling

---

*v1 — 2026-06-18*
