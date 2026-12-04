# BlogStudio Electron — Todo

**Priority 1 — Fix the Crash** ✅ DONE 2026-06-18
- [x] Added `'use strict'` for stricter JS
- [x] All async operations wrapped in try/catch
- [x] All DOM access has null checks
- [x] Console.error on all error paths
- [x] Preview pane via DOM ref not global ID
- [x] editorLoading guard prevents concurrent opens
- [x] Separate showPostEditor() shared between new/existing
- [x] showEditorError() with working back button
- [x] Strict mode syntax validated
- [x] Global window error + unhandled rejection handlers
- [x] `escJs()` for JS-safe textarea content (handles backticks, $)
- [x] Stale load guard: `_activeEditorPath` discards late async results
  (was root crash: click post → cancel → late result updates stale DOM)

**Priority 2 — Category / View Switching** ✅ DONE 2026-06-18
- [x] API confirms: posts=163, guides=8, pages=14, analysis=404
- [x] Filter by extension: .md (posts/analysis), .html (guides), root (pages)
- [x] Nav click → active state updates
- [x] Page title changes on category switch
- [x] Empty state per category type
- [x] Analysis 404 → "No analysis yet" (correct)
- [x] CDP verified: guides=8, pages=14, posts=163 all load correctly

**Priority 3 — Full Flow Test** ✅ ALL PASS 2026-06-18
- [x] Cancel before load: editor properly closed (stale result discarded)
- [x] Rapid open/cancel 3x: no crash, no stale state
- [x] Categories: guides=8, pages=14, posts=163 — all correct
- [x] Preview toggle: works
- [x] Load → Save → Status shows "Draft saved!"
- [x] Load → Cancel → back to list, list still populated
- [ ] Add try/catch around ALL async operations in renderer
- [ ] Add defensive null checks before every DOM access
- [ ] Add console.error for all error paths (so we can see in DevTools)
- [ ] Add try/catch around `innerHTML` assignments
- [ ] Test: open post → cancel → open another → save → cancel → repeat

**Priority 2 — Category / View Switching**
- [ ] Verify nav click → loadContent(guides) → shows 8 guides (not posts)
- [ ] Verify nav click → loadContent(pages) → shows 14 root files
- [ ] Verify nav click → loadContent(analysis) → shows "No analysis found"
- [ ] Category tabs should visually update (active state)
- [ ] Page title should change when switching categories

**Priority 3 — Full Flow Test**
- [ ] List loads on startup (posts, sorted by date desc)
- [ ] Click a post card → editor opens with correct data
- [ ] Edit title/date/tags → Save Draft → success
- [ ] Publish button → saves + opens live URL
- [ ] New Post → blank form → create post
- [ ] Delete post → confirmation → removed from list
- [ ] Cancel → back to list
- [ ] Preview mode → close with Escape / button
- [ ] Sync → reloads current view
- [ ] View on GitHub → opens correct URL

**Priority 4 — Polish**
- [ ] Add description field (meta description for SEO)
- [ ] Word count + reading time display
- [ ] Status toasts on all operations
- [ ] Error states with retry
- [ ] Empty states with "create" action
- [ ] Loading spinner on all async operations
- [ ] Keyboard shortcuts work (Ctrl+S, Ctrl+P, Escape)
- [ ] Preview renders Markdown correctly (h1, h2, h3, bold, italic, code, blockquote, lists)

**Priority 5 — Open in DevTools**
- [ ] Add `--remote-debugging-port=9222` to dev command
- [ ] Document how to open DevTools (Ctrl+Shift+I / Cmd+Option+I)

## Testing Notes
- Test on fresh launch: `cd ~/Projects/BlogStudio/electron && npm start`
- To see JS errors: open DevTools (View → Developer → Developer Tools for Electron, or Ctrl+Shift+I)
- Check Console tab in DevTools for red errors

## Known Issues (before this session)
- Token path wrong → FIXED (uses gh auth token)
- h3 markdown bug → FIXED
- Posts not sorted → FIXED
- Missing description field → PARTIAL (field added but not always saved)
- No word count → FIXED
- No delete confirmation → FIXED
- Loading states → FIXED
- Preview crash → FIXED (resetPreviewState guard)
- Race condition → FIXED (editorLoading flag)

## What's Still Failing (2026-06-18 19:23)
- App crashes after working for a bit — specific trigger unknown
- Category switching might not be working ("all just posts")
