# BlogStudio — TODO List

## Phase 1: Foundation ✅ COMPLETE

### 1.1 Project Setup
- [x] Create SPEC.md
- [x] Create TODO.md
- [ ] Set up project directory structure
- [ ] Add .gitignore

### 1.2 GitHub Client (Shared Backend)
- [ ] Create shared/github.py
- [ ] Implement authenticate()
- [ ] Implement list_posts()
- [ ] Implement list_guides()
- [ ] Implement get_page()
- [ ] Implement update_content()
- [ ] Implement push_changes()

### 1.3 Templates (Shared)
- [ ] Create blog post template
- [ ] Create page template
- [ ] Create analysis template

## Phase 2: Electron App

### 2.1 Main Process
- [ ] Create main.js
- [ ] Set up preload.js
- [ ] Implement window management

### 2.2 Renderer (UI)
- [ ] Create index.html
- [ ] Create styles.css (match site design)
- [ ] Implement navigation
- [ ] Implement post list view
- [ ] Implement guide list view
- [ ] Implement editor view

### 2.3 Editor Features
- [ ] Markdown editor
- [ ] Live preview
- [ ] Tag selector
- [ ] Featured image picker
- [ ] Draft/publish toggle

### 2.4 GitHub Integration (Frontend)
- [ ] Connect to GitHub API
- [ ] Implement sync button
- [ ] Implement publish button
- [ ] Show sync status

### 2.5 Sol Integration
- [ ] Sol can read all content
- [ ] Sol can generate suggestions
- [ ] Sync with Sol's context

## Phase 3: Python GUI

### 3.1 Main Window
- [ ] Create main.py with PyQt6
- [ ] Navigation sidebar
- [ ] Content area

### 3.2 GitHub Client (Python)
- [ ] Create github_client.py
- [ ] Reuse shared/github.py logic

### 3.3 Editor
- [ ] Create editor.py
- [ ] Markdown support
- [ ] Preview widget

### 3.4 Scheduler
- [ ] Create scheduler.py
- [ ] Date/time picker
- [ ] Cron job creation

## Phase 4: Scheduling System

### 4.1 Cron Integration
- [ ] Read existing cron jobs
- [ ] Create new scheduled job
- [ ] Display scheduled posts

### 4.2 Scheduler UI
- [ ] Schedule post dialog
- [ ] List scheduled posts
- [ ] Cancel scheduled post

## Phase 5: Testing & Polish

### 5.1 Testing
- [ ] Test GitHub authentication
- [ ] Test content listing
- [ ] Test editing
- [ ] Test publishing
- [ ] Test scheduling

### 5.2 Polish
- [ ] Match site design exactly
- [ ] Keyboard shortcuts
- [ ] Keyboard navigation
- [ ] Error handling
- [ ] Loading states

## Phase 6: Documentation & Build

### 6.1 Documentation
- [ ] README.md (Electron)
- [ ] README.md (Python)
- [ ] API documentation in code

### 6.2 Build
- [ ] Build Electron .exe
- [ ] Build Python .exe
- [ ] Test builds work

---

## Priority Order

1. **GitHub Client** — Must work for any frontend
2. **Electron Basic** — List content, show detail
3. **Editor** — Edit and preview
4. **Publish** — Push to GitHub
5. **Sol Connection** — Sol reads content
6. **Schedule** — Cron jobs
7. **Python Clone** — Same features

## Notes

- Share backend between Electron and Python
- Match design system exactly from site
- Sol should have access to read/edit via API
- Scheduled posts create OpenClaw cron jobs
- All credentials from ~/.openclaw/workspace/secrets/