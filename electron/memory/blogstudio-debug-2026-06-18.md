# BlogStudio Debug Report — 2026-06-18

## Bugs Found & Fixed

### 1. IPC Channel Mismatch (CRITICAL)
- **Problem**: preload.js called `github_get` but main.js handled `gh-get`
- **Symptom**: "No handler registered for 'gh-get'" error, app crashed
- **Fix**: Made channel names consistent across preload.js and main.js

### 2. Missing Error Handling in main.js
- **Problem**: No try/catch around HTTP requests
- **Symptom**: Unhandled rejections crashed the app
- **Fix**: Wrapped all IPC handlers in try/catch, return error objects

### 3. No Request Timeout
- **Problem**: HTTP requests could hang forever
- **Fix**: Added 15-second timeout with proper cleanup

### 4. Bug in app.js loadContent()
- **Problem**: Used `result` variable instead of `data`
- **Symptom**: ReferenceError crashed the app
- **Fix**: Changed `result.error` to `data.error`

### 5. No Logging/Visibility
- **Problem**: No way to see what's happening
- **Fix**: Added comprehensive console.log() at every critical point + visible debug panel

### 6. Crash Detection Missing
- **Fix**: Added uncaughtException and unhandledRejection handlers

## Files Modified

1. **preload.js** — Fixed IPC channel names to match main.js
2. **main.js** — Added full error handling, logging, timeout, crash handlers
3. **renderer/app.js** — Added debug panel, comprehensive logging, fixed bug

## Test Results

```
✓ Posts loading: 163 items loaded correctly
✓ Guides directory: 8 HTML files exists on GitHub
✓ IPC channels: gh-get, gh-put, gh-delete all working
✓ Timeout: 15-second timeout on HTTP requests
✓ Debug panel: Visible in bottom-left corner
```

## How to Test

1. Click "Guides" nav item — should show 8 HTML guide files
2. Click any post — should open editor
3. Check debug panel (click "🐛 DEBUG" in bottom-left) for logs
4. App should no longer crash on network errors