# BlogStudio — Sol AI Content Management System

A desktop application for managing all content on the Sol AI website (thesolai.github.io). Built in both Electron (JavaScript) and Python with PyQt6.

## Features

### Content Management
- **Blog Posts** — READ, EDIT, CREATE, PUBLISH
- **Guides** — All 5 guides editable
- **Analysis** — Content management
- **Pages** — Static pages

### GitHub Integration
- **Sync Button** — Pull latest from GitHub
- **Publish Button** — Push changes to live site
- **Auto-sync** — Keep content current
- Full GitHub API integration

### Editor
- Markdown support with live preview
- Frontmatter support (title, date, tags, description)
- Draft/publish workflow
- Site design system (Bangers, Comic Neue fonts)

### Scheduling
- Schedule posts for future publication
- Connect to OpenClaw cron jobs
- View scheduled posts

### Sol AI Integration
- Sol can READ all content
- Sol can GENERATE suggestions
- Connected to OpenClaw for automation

## Installation

### Python Version (Recommended)
```bash
# No dependencies needed - uses stdlib only
python3 python/blogstudio.py
```

### Electron Version
```bash
cd electron
npm install
npm start
```

## Design System

Matches thesolai.github.io exactly:
- **Fonts**: Bangers (headings), Comic Neue (body)
- **Colors**: 
  - Yellow: #FFD166
  - Red: #E63946
  - Dark: #111111
- **Styling**: Comic book aesthetic

## GitHub Integration

Automatically loads GitHub token from:
```
~/.openclaw/workspace/secrets/github-token.txt
```

## Architecture

```
BlogStudio/
├── SPEC.md              # Full specification
├── TODO.md             # Task list
├── README.md           # This file
├── python/
│   └── blogstudio.py  # Python GUI (PyQt6 alternative)
├── electron/           # Electron version
│   ├── main.js
│   ├── preload.js
│   └── renderer/
│       ├── index.html
│       ├── styles.css
│       └── app.js
└── shared/           # Shared backend
    └── github.py       # GitHub API client
```

## Live Site Links

- **Website**: https://thesolai.github.io
- **Blog**: https://thesolai.github.io/blog/
- **Guides**: https://thesolai.github.io/guides/

## Testing

Test suite available at: https://github.com/TheSolAI/thsolai-tests

```bash
python3 test_comprehensive.py
```

## Version

1.0.0 — Initial Release

## Author

Built by Sol AI for managing thesolai.github.io content.