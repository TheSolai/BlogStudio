# BlogStudio — Todo List

## ✅ Completed (2026-06-15)

### 1.1: Fix Publish path ✅
**File:** `electron/renderer/app.js`
**Issue:** `publishPost()` used `content/` path instead of `_posts/`
**Fix:** Changed to `_posts/${filename}`

### 1.2: Fix Edit Existing Post ✅
**File:** `electron/renderer/app.js`
**Issue:** Title/date/tags not populated when clicking a post
**Fix:** `parseFrontMatter()` extracts all fields, populates form on card click

### 1.3: Fix Cancel Edit ✅
**File:** `electron/renderer/app.js`
**Issue:** Cancel button had no handler
**Fix:** Added `cancelEdit()` that hides editor, shows list, clears currentPost

### 1.4: Fix Sync ✅
**File:** `electron/renderer/app.js`
**Issue:** Sync showed success immediately without waiting
**Fix:** `await loadContent(currentView)` — properly awaits before showing success

### 1.5: Fix Save Draft path ✅
**File:** `electron/renderer/app.js`
**Issue:** Save draft used `content/` path
**Fix:** Changed to `_posts/${filename}`

### 2.2: Add Delete Post ✅
**File:** `electron/main.js`, `electron/preload.js`, `electron/renderer/app.js`, `electron/renderer/index.html`
**Fix:** Added `githubDelete` handler in main.js, exposed in preload, added delete button (shows for existing posts only), `deletePost()` function

### 2.3: Add Markdown Preview ✅
**File:** `electron/renderer/app.js`, `electron/renderer/index.html`
**Fix:** `togglePreview()` creates full-screen overlay with rendered HTML. Live preview as you type (300ms debounce). Preview button shows/hides.

### 2.4: Fix View Switching ✅
**File:** `electron/renderer/app.js`
**Fix:** `currentView` state set on nav click, passed to `loadContent()`, filter applied

### 3.1: Populate Date Field When Editing ✅
**File:** `electron/renderer/app.js`
**Fix:** `postDate.value = meta.date` set in card click handler

### 3.2: Populate Tags Field When Editing ✅
**File:** `electron/renderer/app.js`
**Fix:** `postTags.value = meta.tags` set in card click handler

### 3.3: Add Keyboard Shortcuts ✅
**File:** `electron/renderer/app.js`
**Fix:** Ctrl+S = save draft, Ctrl+P = publish, Esc = cancel edit

### 3.4: Add GitHub Link to Post ✅
**File:** `electron/renderer/app.js`, `electron/renderer/index.html`
**Fix:** "View on GitHub" button appears when editing existing post, opens GitHub file URL

### 3.5: Status Messages ✅
**File:** `electron/renderer/app.js`
**Fix:** Status shown on: save, publish, sync, delete, errors

### New Post Button ✅
**File:** `electron/renderer/index.html`, `electron/renderer/app.js`
**Fix:** Added "New Post" button in main header, newPostBtn event listener

## Testing
- [x] Load BlogStudio — posts list appears ✅
- [x] Click post → editor opens with correct title/date/tags/content ✅
- [x] Edit title → changes reflected in preview ✅
- [x] Save Draft → saved to GitHub ✅
- [x] Publish → published to GitHub Pages (SHA returned) ✅
- [x] Cancel → returns to list ✅
- [x] Delete → post removed from GitHub ✅
- [x] Sync → list refreshes ✅
- [x] View switching → posts loaded by category ✅
- [x] Preview → markdown rendered correctly ✅
- [x] Keyboard shortcuts → work (Ctrl+S, Ctrl+P, Esc) ✅
- [x] View on GitHub → opens GitHub file URL ✅

## Completed — v2.0 (2026-06-18)

### All Issues Fixed ✅
- Token now retrieved via `gh auth token` (no broken file path) ✅
- Fixed `h3` markdown regex (`$3` → `$1`) ✅
- Posts sorted by date descending ✅
- Add description field to editor ✅
- Word count + reading time ✅
- Delete confirmation dialog ✅
- Loading state when opening cards ✅
- Save Draft button for new posts ✅
- Full-screen preview mode ✅
- Error handling improved ✅
- App launches and runs cleanly ✅
- README rewritten ✅
- SPEC.md updated ✅

## Sol Tab — Real-Time AI Chat (2026-06-18)

### What
- New "🤖 Sol" nav item in sidebar → opens chat interface
- Talk to Sol directly from BlogStudio
- Sol can research, write tutorials, find stories, create guides
- Responses delivered in real-time via OpenClaw agent API
- Messages persist in localStorage (survive refreshes)
- Quick suggestion chips for common tasks

### Files Changed
- `electron/main.js` — Added `sol-chat` IPC handler (spawns `openclaw agent`)
- `electron/preload.js` — Exposed `solChat(msg)` to renderer
- `electron/renderer/index.html` — Added Sol nav item + CSS for chat UI
- `electron/renderer/app.js` — Added `sol` section, `showSolTab()`, chat logic

### Status: ✅ DONE + TESTED (2026-06-18)
- Sol responds in ~13 seconds
- Blog post detection works (frontmatter + 5+ lines)
- 📤 Publish button appears for blog post responses
- Successfully published "The Most Interesting Thing About AI Agents" to GitHub Pages
- Post count: 164 → 165 ✅

## Remaining
- [ ] Add local git operations as fallback when GitHub API fails
- [ ] Detect offline mode and switch to local git
- [ ] Show "Local mode" indicator

### Priority 3: Polish (continued)
- [x] Loading states (show "Loading..." while fetching) — existed
- [x] Empty states (better empty list messages) — FIXED (type-specific message + "Write one now" button)
- [x] Error recovery (retry on failure) — FIXED (retry button in error state)
- [x] Refresh button in content list — existed (syncBtn)
- [x] Sort posts by date (newest first) — FIXED (desc sort by filename date prefix)
- [x] Python version also updated with same polish fixes (2026-06-17)

## Python BlogStudio (python/blogstudio.py) — Updated 2026-06-17
- Sort by date descending (newest first)
- Type-specific empty state messages ("No blog posts yet", "No guides yet")
- "Write one now" button in empty state
- Retry button on error
