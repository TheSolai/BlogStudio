const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
const path = require('path');
const { execSync } = require('child_process');
const https = require('https');

// ─── Single Instance Lock ───────────────────────────────────────────
const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
    console.log('[main] Another instance is running, quitting');
    app.quit();
}
app.on('second-instance', () => {
    console.log('[main] Second instance detected, focusing existing window');
    if (mainWin) {
        if (mainWin.isMinimized()) mainWin.restore();
        mainWin.focus();
    }
});

// ─── Logging ───────────────────────────────────────────────────────────────
function log(level, ...args) {
    const msg = args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' ');
    const ts = new Date().toISOString().slice(11, 23);
    console.log(`[${ts}][${level}]`, msg);
}

// ─── GitHub Token ─────────────────────────────────────────────────────────
function getGhToken() {
    try {
        // Use full path to gh binary
        const out = execSync('/opt/homebrew/bin/gh auth token', {
            encoding: 'utf8',
            timeout: 10000
        }).trim();
        return out.length > 10 ? out : null;
    } catch (e) {
        log('ERROR', 'Token fetch failed:', e.message);
        return null;
    }
}

// ─── GitHub HTTP helper ───────────────────────────────────────────────────
const REQUEST_TIMEOUT_MS = 15000;

function ghRequest(method, apiPath, body) {
    return new Promise((resolve, reject) => {
        const token = getGhToken();
        if (!token) return reject(new Error('No GitHub token'));

        const baseUrl = 'https://api.github.com/repos/TheSolAI/thesolai.github.io/' + apiPath;
        log('HTTP', '→', method, baseUrl);

        let url;
        try {
            url = new URL(baseUrl);
        } catch (e) {
            return reject(new Error('Invalid URL: ' + baseUrl));
        }

        const bodyStr = body ? JSON.stringify(body) : null;
        const options = {
            hostname: url.hostname,
            path: url.pathname,
            method: method,
            headers: {
                'Authorization': 'token ' + token,
                'Accept': 'application/vnd.github.v3+json',
                'User-Agent': 'BlogStudio/1.0'
            }
        };
        if (bodyStr) {
            options.headers['Content-Type'] = 'application/json';
            options.headers['Content-Length'] = Buffer.byteLength(bodyStr);
        }

        let settled = false;
        let timeoutId;

        function finalize(fn) {
            if (settled) return;
            settled = true;
            clearTimeout(timeoutId);
            fn();
        }

        const req = https.request(options, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                finalize(() => {
                    log('HTTP', '  ←', res.statusCode, apiPath);
                    if (res.statusCode === 404) {
                        resolve(null);
                        return;
                    }
                    if (res.statusCode >= 400) {
                        let errMsg = 'GitHub API ' + res.statusCode;
                        try { errMsg += ': ' + JSON.parse(data).message; } catch {}
                        reject(new Error(errMsg));
                        return;
                    }
                    if (res.statusCode === 204) {
                        resolve({ __success: true });
                        return;
                    }
                    try {
                        resolve(JSON.parse(data));
                    } catch (e) {
                        resolve({ __raw: data });
                    }
                });
            });
        });

        req.on('error', e => { finalize(() => reject(new Error('Network: ' + e.message))); });

        timeoutId = setTimeout(() => {
            finalize(() => { req.destroy(); reject(new Error('Request timed out')); });
        }, REQUEST_TIMEOUT_MS);

        if (bodyStr) req.write(bodyStr);
        req.end();
    });
}

// ─── IPC Handlers (registered at top level — before any window exists) ────

// Console log forwarder
ipcMain.handle('console-log', (event, level, msg) => {
    log('RENDERER', '[' + level + ']', msg);
});

// GitHub GET
ipcMain.handle('gh-get', async (event, apiPath) => {
    try {
        log('IPC', 'gh-get start, path:', apiPath);
        const result = await ghRequest('GET', 'contents/' + apiPath);
        log('IPC', 'gh-get done, result type:', Array.isArray(result) ? 'array('+result.length+')' : typeof result);
        return result;
    } catch (e) {
        log('ERROR', 'gh-get:', e.message);
        return { __error: e.message };
    }
});

// GitHub PUT
ipcMain.handle('gh-put', async (event, apiPath, content, message) => {
    try {
        const body = {
            message,
            content: Buffer.from(content).toString('base64'),
            branch: 'main'
        };
        // Get SHA if file exists
        try {
            const existing = await ghRequest('GET', 'contents/' + apiPath);
            if (existing && existing.sha) body.sha = existing.sha;
        } catch (e) { /* new file */ }
        return await ghRequest('PUT', 'contents/' + apiPath, body);
    } catch (e) {
        log('ERROR', 'gh-put:', e.message);
        return { __error: e.message };
    }
});

// GitHub DELETE
ipcMain.handle('gh-delete', async (event, apiPath, message) => {
    try {
        const existing = await ghRequest('GET', 'contents/' + apiPath);
        if (!existing || !existing.sha) return { __error: 'File not found' };
        return await ghRequest('DELETE', 'contents/' + apiPath, {
            message,
            sha: existing.sha,
            branch: 'main'
        });
    } catch (e) {
        log('ERROR', 'gh-delete:', e.message);
        return { __error: e.message };
    }
});

// Open external URL
ipcMain.handle('open-external', async (event, url) => {
    try {
        await shell.openExternal(url);
        return true;
    } catch (e) {
        log('ERROR', 'open-external:', e.message);
        return false;
    }
});

// Show message box
ipcMain.handle('show-message-box', async (event, opts) => {
    return dialog.showMessageBox(opts);
});

// ─── IPC: sol-chat — send message to Sol via openclaw agent ──────────
ipcMain.handle('sol-chat', async (event, message) => {
    log('IPC', 'sol-chat called, msg length:', message.length);
    const { spawn } = require('child_process');
    const SESSION_ID = 'e29fe48a-5416-4e84-8264-7ccd27898324';
    
    return new Promise((resolve) => {
        const escaped = message.replace(/'/g, "'\\''");
        const args = ['agent', '--session-id', SESSION_ID, '--message', message, '--json'];
        log('IPC', 'Spawning openclaw with args:', args.join(' ').slice(0, 80));
        
        const child = spawn('/opt/homebrew/bin/openclaw', args, {
            env: { ...process.env, PATH: '/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin' }
        });
        
        let stdout = '', stderr = '';
        const timeout = setTimeout(() => { child.kill(); resolve({ __error: 'timeout — Sol took too long. Try a shorter request or wait and retry.' }); }, 120000);
        
        child.stdout.on('data', d => { stdout += d.toString(); });
        child.stderr.on('data', d => { stderr += d.toString(); });
        
        child.on('close', code => {
            clearTimeout(timeout);
            try {
                const data = JSON.parse(stdout);
                const text = data?.result?.payloads?.[0]?.text || '';
                log('IPC', 'sol-chat resolved, text len:', text.length);
                resolve({ ok: true, text, runId: data?.runId });
            } catch(e) {
                log('IPC', 'sol-chat parse error:', e.message, 'stdout:', stdout.slice(0, 100));
                resolve({ __error: stderr.slice(0, 200) || stdout.slice(0, 100) || 'no output' });
            }
        });
        
        child.on('error', e => {
            clearTimeout(timeout);
            log('IPC', 'sol-chat spawn error:', e.message);
            resolve({ __error: e.message });
        });
    });
});


// Write local file
ipcMain.handle('write-file', async (event, filePath, content) => {
    const fs = require('fs');
    try {
        const dir = require('path').dirname(filePath);
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(filePath, content, 'utf8');
        return { ok: true };
    } catch (e) {
        return { __error: e.message };
    }
});

// Read local file
ipcMain.handle('read-file', async (event, filePath) => {
    const fs = require('fs');
    try {
        return { ok: true, content: fs.readFileSync(filePath, 'utf8') };
    } catch (e) {
        return { __error: e.message };
    }
});

// List directory
ipcMain.handle('list-dir', async (event, dirPath) => {
    const fs = require('fs');
    try {
        const files = fs.readdirSync(dirPath).map(f => ({
            name: f,
            isDir: fs.statSync(require('path').join(dirPath, f)).isDirectory()
        }));
        return { ok: true, files };
    } catch (e) {
        return { __error: e.message };
    }
});

// ─── Window ───────────────────────────────────────────────────────────────
let mainWin = null;

function createWindow() {
    log('INFO', 'Creating window');
    mainWin = new BrowserWindow({
        width: 1280, height: 820,
        minWidth: 960, minHeight: 640,
        webPreferences: {
            nodeIntegration: false,
            contextIsolation: true,
            preload: path.join(__dirname, 'preload.js')
        },
        title: 'BlogStudio — Sol AI',
        backgroundColor: '#FDFBF7',
        autoHideMenuBar: true
    });

    mainWin.loadFile(path.join(__dirname, 'renderer', 'index.html'));

    mainWin.webContents.on('did-finish-load', () => {
        const token = getGhToken();
        log('INFO', 'Window ready, token:', token ? 'OK' : 'MISSING');
        if (mainWin && mainWin.webContents) {
            mainWin.webContents.send('init', {
                token: token || '',
                baseUrl: 'https://api.github.com/repos/TheSolAI/thesolai.github.io',
                repoOwner: 'TheSolAI',
                repoName: 'thesolai.github.io'
            });
        }
    });

    mainWin.webContents.on('render-process-gone', (event, details) => {
        log('ERROR', 'Renderer gone:', details.reason);
    });

    mainWin.on('closed', () => { mainWin = null; });
}

// ─── App lifecycle ─────────────────────────────────────────────────────────
app.whenReady().then(() => {
    log('INFO', 'App ready');
    const token = getGhToken();
    if (!token) {
        dialog.showErrorBox('No GitHub Token',
            'Run `gh auth login` in your terminal first.\nRestart BlogStudio after logging in.');
        app.quit();
        return;
    }
    log('INFO', 'Token OK');
    createWindow();
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
});

process.on('uncaughtException', e => { log('CRASH', e.message); });
process.on('unhandledRejection', r => { log('CRASH', String(r)); });
