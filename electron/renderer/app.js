(function() {
    'use strict';

    // ─── State ─────────────────────────────────────────────────────────
    var currentSection = 'blog';
    var currentPath = '_posts';
    var currentFile = null;    // { path, sha, content, name }
    var isEditMode = false;

    // ─── Log ───────────────────────────────────────────────────────────
    function log(msg) {
        console.log('[BlogStudio]', msg);
    }
    function err(msg) {
        console.error('[BlogStudio ERROR]', msg);
    }

    // ─── IPC ───────────────────────────────────────────────────────────
    // In-flight request deduplication
    var _ghGetPending = {};
    function ghGet(path) {
        // Deduplicate: if same path is already pending, return existing promise
        if (_ghGetPending[path]) {
            console.log('[BlogStudio] ghGet deduplicated:', path);
            return _ghGetPending[path];
        }
        if (!window.blogstudio || !window.blogstudio.githubGet) {
            err('ghGet: blogstudio.githubGet not available');
            return Promise.resolve({ __error: 'App not ready. Try reloading.' });
        }
        try {
            var promise = window.blogstudio.githubGet(path).catch(function(e) {
                err('ghGet: ' + e.message);
                return { __error: e.message };
            });
            _ghGetPending[path] = promise;
            promise.then(function() { delete _ghGetPending[path]; }).catch(function() { delete _ghGetPending[path]; });
            return promise;
        } catch(e) {
            err('ghGet wrapper: ' + e.message);
            return Promise.resolve({ __error: e.message });
        }
    }
    function ghPut(path, content, msg) {
        return window.blogstudio.githubPut(path, content, msg).catch(function(e) {
            err('ghPut: ' + e.message);
            return { __error: e.message };
        });
    }
    function ghDelete(path, msg) {
        return window.blogstudio.githubDelete(path, msg).catch(function(e) {
            err('ghDelete: ' + e.message);
            return null;
        });
    }

    function writeFile(path, content) {
        return window.blogstudio.writeFile(path, content).catch(function(e) {
            err('writeFile: ' + e.message);
            return { __error: e.message };
        });
    }

    function listDir(path) {
        return window.blogstudio.listDir(path).catch(function(e) {
            return { __error: e.message, files: [] };
        });
    }

    // ─── Toast ─────────────────────────────────────────────────────────
    var statusTimer = null;
    function showStatus(msg, type) {
        type = type || 'info';
        var el = document.getElementById('status');
        if (!el) return;
        el.textContent = msg;
        el.className = 'status visible ' + type;
        clearTimeout(statusTimer);
        statusTimer = setTimeout(function() { el.className = 'status'; }, 4000);
    }

    // ─── Helpers ──────────────────────────────────────────────────────
    function esc(s) {
        if (s == null) return '';
        return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
    }

    function slugify(title) {
        return title.toLowerCase().replace(/[^a-z0-9\s-]/g,'').replace(/\s+/g,'-').replace(/-+/g,'-').replace(/^-|-$/g,'');
    }

    function decodeB64(b64) {
        try { return decodeURIComponent(escape(atob(b64))); } catch(e) { return b64; }
    }

    function calcStats(text) {
        if (!text) return { words: 0, readTime: 0 };
        text = text.replace(/^---[\s\S]*?---\n/, '');
        var words = text.trim().split(/\s+/).filter(function(w) { return w.length > 0; }).length;
        return { words: words, readTime: Math.max(1, Math.round(words / 200)) };
    }

    // ─── Section Config ────────────────────────────────────────────────
    var SECTIONS = {
        home:      { title: 'Home',      path: 'index.html',       type: 'html',  liveUrl: '' },
        blog:      { title: 'Blog',     path: '_posts',           type: 'posts' },
        guides:    { title: 'Guides',   path: 'guides',            type: 'guides' },
        about:     { title: 'About',    path: 'about.html',       type: 'html',  liveUrl: '/about.html' },
        guestbook: { title: 'Guestbook', path: 'guestbook.html',  type: 'html',  liveUrl: '/guestbook.html' },
        sol:       { title: 'Sol',       path: '',                 type: 'sol' },
        pages:     { title: 'All Pages', path: '',                 type: 'root' }
    };

    // ─── Navigation ────────────────────────────────────────────────────
    function initNav() {
        var navItems = document.querySelectorAll('.nav-item[data-section]');
        navItems.forEach(function(el) {
            el.addEventListener('click', function() {
                var section = el.dataset.section;
                var path = el.dataset.path;
                // Update active
                navItems.forEach(function(i) { i.classList.remove('active'); });
                el.classList.add('active');
                // Navigate
                showSection(section);
            });
        });

        document.querySelectorAll('.nav-item[data-action]').forEach(function(el) {
            el.addEventListener('click', function() {
                var action = el.dataset.action;
                if (action === 'new') { showNewPost(); }
                else if (action === 'sync') { showStatus('Syncing...', 'info'); showSection(currentSection); }
                else if (action === 'site') { window.blogstudio.openExternal('https://thesolai.github.io'); }
                else if (action === 'blog-site') { window.blogstudio.openExternal('https://thesolai.github.io/blog/'); }
                else if (action === 'guides-site') { window.blogstudio.openExternal('https://thesolai.github.io/guides/'); }
            });
        });

        var syncBtn = document.getElementById('syncBtn');
        if (syncBtn) syncBtn.addEventListener('click', function() { showStatus('Syncing...', 'info'); showSection(currentSection); });

        var newBtn = document.getElementById('newPostBtn');
        if (newBtn) newBtn.addEventListener('click', showNewPost);

        // Generate button
        var genBtn = document.getElementById('generateBtn');
        if (genBtn) genBtn.addEventListener('click', showGenerateModal);

        // Generate modal close buttons
        var closeGenBtn = document.getElementById('close-gen-btn');
        if (closeGenBtn) closeGenBtn.addEventListener('click', hideGenerateModal);
        var cancelGenBtn = document.getElementById('cancel-gen-btn');
        if (cancelGenBtn) cancelGenBtn.addEventListener('click', hideGenerateModal);
        var submitGenBtn = document.getElementById('submit-gen-btn');
        if (submitGenBtn) submitGenBtn.addEventListener('click', submitGeneration);
        var cancelProgressBtn = document.getElementById('cancel-gen-progress');
        if (cancelProgressBtn) cancelProgressBtn.addEventListener('click', cancelGeneration);

        var checkNowBtn = document.getElementById('check-now-btn');
        if (checkNowBtn) checkNowBtn.addEventListener('click', function() {
            setGenStep('generating', 'Checking for drafts...');
            ghGet('_posts').then(function(data) {
                if (Array.isArray(data)) {
                    var count = data.filter(function(f) { return f.name && f.name.match(/^\d{4}-\d{2}-\d{2}-/); }).length;
                    setGenStep('done', count + ' posts found. Check the blog list!');
                    showStatus('✨ Check the blog list for your draft!', 'success');
                } else {
                    setGenStep('generating', 'Waiting for Sol...');
                }
            });
        });

        document.addEventListener('keydown', function(e) {
            if ((e.ctrlKey || e.metaKey) && e.key === 's') { e.preventDefault(); savePost(); }
            if ((e.ctrlKey || e.metaKey) && e.key === 'p') { e.preventDefault(); publishPost(); }
            if (e.key === 'Escape') {
                if (isEditMode) { exitEdit(); }
            }
        });

        // Default: show blog
        showSection('blog');
    }

    // ─── Show Section ─────────────────────────────────────────────────
    function showSection(section) {
        currentSection = section;
        var cfg = SECTIONS[section] || SECTIONS.blog;
        currentPath = cfg.path || '';

        // Update title
        var titleEl = document.getElementById('sectionTitle');
        if (titleEl) titleEl.textContent = cfg.title;

        // Hide editor, page viewer
        document.getElementById('editor').classList.remove('active');
        document.getElementById('editor').innerHTML = '';
        document.getElementById('pageViewer').style.display = 'none';
        document.getElementById('contentList').style.display = 'flex';

        // Show new post button only for blog
        var newBtn = document.getElementById('newPostBtn');
        if (newBtn) newBtn.style.display = section === 'blog' ? 'inline-block' : 'none';

        // Show/hide view site button
        var viewBtn = document.getElementById('viewSiteBtn');
        if (viewBtn) {
            if (cfg.liveUrl !== undefined) {
                viewBtn.style.display = 'inline-block';
                viewBtn.onclick = function() {
                    window.blogstudio.openExternal('https://thesolai.github.io' + cfg.liveUrl);
                };
            } else {
                viewBtn.style.display = 'none';
            }
        }

        log('showSection: ' + section + ' → path: ' + currentPath);

        if (cfg.type === 'html') {
            showHtmlFile(cfg.path, cfg.liveUrl);
        } else if (cfg.type === 'posts') {
            showPostList('_posts');
        } else if (cfg.type === 'guides') {
            showGuideList('guides');
        } else if (cfg.type === 'sol') {
            showSolTab();
        } else if (cfg.type === 'root') {
            showRootPages('');
        }
    }

    // ─── Show HTML File (Home, About, Guestbook) ──────────────────────
    function showHtmlFile(path, liveUrl) {
        var list = document.getElementById('contentList');
        list.innerHTML = '<div class="loading"><div class="spinner">📂</div><div>Loading...</div></div>';

        ghGet(path).then(function(data) {
            if (!data || !data.content || data.__error) {
                list.innerHTML = '<div class="error-state"><p>Could not load ' + esc(path) + '</p><p style="font-size:0.8rem;margin-top:0.5rem">' + esc(data && data.__error ? data.__error : 'Not found') + '</p><button class="btn" style="margin-top:1rem;cursor:pointer" onclick="location.reload()">🔄 Retry</button></div>';
                return;
            }

            var raw = decodeB64(data.content);
            var name = path.replace(/\.html$/, '').replace(/-/g, ' ').replace(/^./, function(c) { return c.toUpperCase(); });
            currentFile = { path: path, sha: data.sha, content: raw };

            document.getElementById('pageViewer').style.display = 'block';
            document.getElementById('pageViewer').innerHTML =
                '<div class="html-viewer">' +
                    '<h2>' + esc(name) + '</h2>' +
                    '<div class="html-content">' + raw + '</div>' +
                    '<div class="actions">' +
                        '<button class="btn btn-primary" id="editHtmlBtn">✏️ Edit on GitHub</button>' +
                        (liveUrl ? '<button class="btn" id="viewLiveBtn">🌐 View Live</button>' : '') +
                    '</div>' +
                '</div>';

            document.getElementById('editHtmlBtn').addEventListener('click', function() {
                window.blogstudio.openExternal('https://github.com/TheSolAI/thesolai.github.io/blob/main/' + path);
            });
            var liveBtn = document.getElementById('viewLiveBtn');
            if (liveBtn) liveBtn.addEventListener('click', function() {
                window.blogstudio.openExternal('https://thesolai.github.io' + liveUrl);
            });

            list.innerHTML = '';
        }).catch(function(e) {
            list.innerHTML = '<div class="error-state"><p>Error: ' + esc(e.message) + '</p></div>';
        });
    }

    // ─── Show Blog Posts ──────────────────────────────────────────────
    function showPostList(path) {
        var list = document.getElementById('contentList');
        list.innerHTML = '<div class="loading"><div class="spinner">📝</div><div>Loading posts...</div></div>';

        ghGet(path).then(function(data) {
            if (data.__error || !Array.isArray(data)) {
                list.innerHTML = '<div class="error-state"><p>Failed to load posts: ' + esc(data && data.__error) + '</p><button class="btn" style="margin-top:1rem;cursor:pointer" onclick="showSection(\'blog\')">🔄 Retry</button></div>';
                return;
            }

            var items = data.filter(function(f) { return f.name && f.name.endsWith('.md'); });
            items.sort(function(a, b) {
                var da = (a.name || '').match(/^(\d{4}-\d{2}-\d{2})/);
                var db = (b.name || '').match(/^(\d{4}-\d{2}-\d{2})/);
                if (da && db) return db[1].localeCompare(da[1]);
                return (b.name || '').localeCompare(a.name || '');
            });

            if (items.length === 0) {
                list.innerHTML = '<div class="empty"><p>No posts yet. Write one!</p><button class="btn" style="margin-top:1rem;cursor:pointer" id="emptyNew">✏️ New Post</button></div>';
                document.getElementById('emptyNew').addEventListener('click', showNewPost);
                return;
            }

            var html = '';
            items.forEach(function(item) {
                var name = item.name.replace('.md', '');
                var dm = name.match(/^(\d{4}-\d{2}-\d{2})/);
                var date = dm ? dm[1] : '';
                var slug = name.replace(/^\d{4}-\d{2}-\d{2}-/, '');
                var title = slug.replace(/-/g, ' ').replace(/^./, function(c) { return c.toUpperCase(); });
                html += '<div class="content-card" data-path="' + esc(item.path) + '" data-sha="' + esc(item.sha) + '">' +
                    '<h3>' + esc(title) + '</h3>' +
                    '<div class="meta">' + esc(date) + '</div></div>';
            });
            list.innerHTML = html;

            list.querySelectorAll('.content-card').forEach(function(card) {
                card.addEventListener('click', function() {
                    openPost(card.dataset.path, card.dataset.sha);
                });
            });
        }).catch(function(e) {
            list.innerHTML = '<div class="error-state"><p>Error: ' + esc(e.message) + '</p></div>';
        });
    }

    // ─── Show Guides ──────────────────────────────────────────────────
    function showGuideList(path) {
        var list = document.getElementById('contentList');
        list.innerHTML = '<div class="loading"><div class="spinner">📖</div><div>Loading guides...</div></div>';

        ghGet(path).then(function(data) {
            if (data.__error || !Array.isArray(data)) {
                list.innerHTML = '<div class="error-state"><p>Failed to load guides: ' + esc(data && data.__error) + '</p></div>';
                return;
            }

            var items = data.filter(function(f) { return f.name && f.name.endsWith('.html'); });
            items.sort();

            if (items.length === 0) {
                list.innerHTML = '<div class="empty"><p>No guides yet.</p></div>';
                return;
            }

            var html = '';
            items.forEach(function(item) {
                var title = item.name.replace(/\.html$/, '').replace(/-/g, ' ').replace(/^./, function(c) { return c.toUpperCase(); });
                html += '<div class="content-card" data-path="' + esc(item.path) + '">' +
                    '<h3>' + esc(title) + '</h3>' +
                    '<div class="meta">Guide</div></div>';
            });
            list.innerHTML = html;

            list.querySelectorAll('.content-card').forEach(function(card) {
                card.addEventListener('click', function() {
                    openGuide(card.dataset.path);
                });
            });
        }).catch(function(e) {
            list.innerHTML = '<div class="error-state"><p>Error: ' + esc(e.message) + '</p></div>';
        });
    }


    // ─── Sol Chat Tab ──────────────────────────────────────────────────
    var SOL_STORAGE_KEY = 'blogstudio_sol_chat';

    function showSolTab() {
        try {
        var list = document.getElementById('contentList');
        if (!list) { console.error('contentList not found'); return; }
        list.style.display = 'flex';
        document.getElementById('editor').classList.remove('active');
        document.getElementById('pageViewer').style.display = 'none';

        var messages = loadSolMessages();

        list.innerHTML =
            '<div class="sol-container">' +
                '<div class="sol-messages" id="solMessages">' + renderSolMessages(messages) + '</div>' +
                '<div class="sol-input-area">' +
                    '<textarea id="solInput" placeholder="Ask Sol anything — responses take up to 2 min. Write posts, tutorials, research..." rows="2"></textarea>' +
                    '<button class="sol-send-btn" id="solSendBtn">Send</button>' +
                '</div>' +
                '<div class="sol-suggestions">' +
                    '<span style="font-size:0.7rem;color:var(--muted);padding:0.2rem 0;">Try:</span>' +
                    '<button class="sol-suggestion" data-msg="Write a tutorial about building AI agents with OpenClaw">Tutorial: OpenClaw agents</button>' +
                    '<button class="sol-suggestion" data-msg="Find interesting AI news from today and write a summary">AI News summary</button>' +
                    '<button class="sol-suggestion" data-msg="Write a guide about setting up a personal AI写作助手">Guide: AI写作助手</button>' +
                    '<button class="sol-suggestion" data-msg="Research the latest developments in local AI models and write a reflection">Local AI research</button>' +
                '</div>' +
            '</div>';

        // Scroll to bottom
        var msgDiv = document.getElementById('solMessages');
        msgDiv.scrollTop = msgDiv.scrollHeight;

        // Send handler
        var sendBtn = document.getElementById('solSendBtn');
        var input = document.getElementById('solInput');

        function doSend() {
            var text = input.value.trim();
            if (!text) return;
            input.value = '';
            addSolMessage('user', text);
            saveSolMessage('user', text);
            setSolLoading(true, Date.now());
            msgDiv.scrollTop = msgDiv.scrollHeight;

            if (!window.blogstudio || !window.blogstudio.solChat) {
                setSolLoading(false);
                addSolMessage('sol', 'Sol is not available. Make sure BlogStudio is running correctly.');
                saveSolMessage('sol', 'Sol not available.');
                return;
            }
            window.blogstudio.solChat(text).then(function(resp) {
                setSolLoading(false);
                try {
                    if (resp && resp.ok && resp.text) {
                        addSolMessage('sol', resp.text);
                        saveSolMessage('sol', resp.text);
                    } else if (resp && resp.__error) {
                        addSolMessage('sol', '⏱️ ' + resp.__error + ' — try a shorter request or wait a moment and retry.');
                        saveSolMessage('sol', 'Error: ' + resp.__error);
                    } else {
                        addSolMessage('sol', 'Got an unexpected response. Try again.');
                        saveSolMessage('sol', 'Got an unexpected response.');
                    }
                    if (msgDiv) msgDiv.scrollTop = msgDiv.scrollHeight;
                } catch(e2) { console.error('solChat resp handling error:', e2.message); }
            }).catch(function(e) {
                setSolLoading(false);
                addSolMessage('sol', 'Connection error: ' + e.message + ' — try again.');
                saveSolMessage('sol', 'Error: ' + e.message);
                if (msgDiv) msgDiv.scrollTop = msgDiv.scrollHeight;
            });
        }

        sendBtn.addEventListener('click', doSend);
        input.addEventListener('keydown', function(e) {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                doSend();
            }
        });

        // Suggestion chips
        list.querySelectorAll('.sol-suggestion').forEach(function(btn) {
            btn.addEventListener('click', function() {
                input.value = btn.dataset.msg;
                input.focus();
            });
        });
        } catch(e) {
            console.error('showSolTab crashed:', e.message);
            list.innerHTML = '<div class="error-state"><p>Sol tab error: ' + esc(e.message) + '</p></div>';
        }
    }

    function renderSolMessages(messages) {
        var html = '';
        if (messages.length === 0) {
            html += '<div class="sol-msg system">👋 Hey Amre — I&apos;m Sol. Responses take up to 2 min — stick with it. What do you want to build, research, or write?</div>';
            return html;
        }
        messages.forEach(function(m) {
            html += '<div class="sol-msg ' + esc(m.role) + '">' +
                '<div class="msg-role">' + (m.role === 'user' ? 'You' : 'Sol') + '</div>' +
                '<div class="msg-text">' + formatSolText(m.text) + '</div>' +
            '</div>';
        });
        return html;
    }

    function formatSolText(text) {
        if (!text) return '';
        // Check if this looks like a blog post (has --- frontmatter or # heading at start)
        // Detect if text looks like a blog post (has title + multiple paragraphs)
        var lines = text.split('\n').filter(function(l) { return l.trim().length > 0; });
        var hasFrontmatter = /^---/.test(text);
        var hasH1 = /^#\s+.+$/m.test(text);
        var hasMultipleParas = lines.length > 5;
        var isBlogPost = (hasFrontmatter || hasH1) && hasMultipleParas;
        var html = esc(text)
            .replace(/\n/g, '<br>')
            .replace(/`([^`]+)`/g, '<code>$1</code>')
            .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
            .replace(/\*([^*]+)\*/g, '<em>$1</em>')
            .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank">$1</a>');
        if (isBlogPost) {
            html += '<div class="sol-post-actions" style="margin-top:1rem;padding-top:0.75rem;border-top:1px solid var(--muted);">' +
                '<button class="btn btn-success" id="publishSolPostBtn" style="font-size:0.8rem;padding:0.4rem 0.75rem;">📤 Publish to Blog</button>' +
                '<span style="font-size:0.7rem;color:var(--muted);margin-left:0.5rem;">This will push directly to GitHub Pages</span></div>';
        }
        return html;
    }

    function addSolMessage(role, text) {
        var msgDiv = document.getElementById('solMessages');
        if (!msgDiv) return;
        var div = document.createElement('div');
        div.className = 'sol-msg ' + role;
        div.innerHTML = '<div class="msg-role">' + (role === 'user' ? 'You' : 'Sol') + '</div>' +
            '<div class="msg-text" id="lastSolMsg">' + formatSolText(text) + '</div>';
        msgDiv.appendChild(div);
        
        // Wire up Publish button if present
        var pubBtn = div.querySelector('#publishSolPostBtn');
        if (pubBtn) {
            pubBtn.addEventListener('click', function() {
                var lastText = div.querySelector('.msg-text').textContent;
                publishSolPost(lastText, div);
            });
        }
        
        // Clear the id after use
        var lastMsgEl = document.getElementById('lastSolMsg');
        if (lastMsgEl) lastMsgEl.removeAttribute('id');
    }
    
    function publishSolPost(text, msgDiv) {
        // Extract frontmatter fields if present
        var titleMatch = text.match(/title:\s*["']?([^"\n]+)["']?/i);
        var title = titleMatch ? titleMatch[1].trim() : 'Sol Post ' + new Date().toISOString().slice(0, 10);
        var dateMatch = text.match(/^(\d{4}-\d{2}-\d{2})/m);
        var date = dateMatch ? dateMatch[1] : new Date().toISOString().slice(0, 10);
        
        // Strip frontmatter if present
        var content = text.replace(/^---[\s\S]*?---\n/, '');
        
        var filename = date + '-' + title.toLowerCase().replace(/[^a-z0-9\s]/g, '').replace(/\s+/g, '-').slice(0, 60) + '.md';
        var frontmatter = '---\ntitle: "' + title + '"\ndate: ' + date + '\n---\n\n';
        var fullContent = frontmatter + content;
        
        var pubBtn = msgDiv.querySelector('#publishSolPostBtn');
        if (pubBtn) { pubBtn.textContent = 'Publishing...'; pubBtn.disabled = true; }
        
        ghPut('_posts/' + filename, fullContent, 'Publish Sol post: ' + title).then(function(resp) {
            if (resp && (resp.ok || resp.commit)) {
                showStatus('\u2705 Published: ' + title, 'success');
                if (pubBtn) { pubBtn.textContent = 'Published!'; pubBtn.style.background = 'var(--green)'; }
            } else if (resp && resp.__error) {
                showStatus('Error: ' + resp.__error, 'error');
                if (pubBtn) { pubBtn.textContent = 'Failed \u2014 Retry'; pubBtn.disabled = false; }
            } else {
                showStatus('\u2705 Published: ' + filename, 'success');
                if (pubBtn) { pubBtn.textContent = 'Published!'; }
            }
        }).catch(function(e) {
            showStatus('Error: ' + e.message, 'error');
            if (pubBtn) { pubBtn.textContent = 'Failed \u2014 Retry'; pubBtn.disabled = false; }
        });
    }

    function setSolLoading(loading, startTime) {
        var msgDiv = document.getElementById('solMessages');
        if (!msgDiv) return;
        var existing = document.getElementById('solTyping');
        if (loading) {
            if (!existing) {
                var div = document.createElement('div');
                div.id = 'solTyping';
                div.className = 'sol-msg sol';
                div.innerHTML = '<div class="msg-role">Sol</div><div class="sol-typing"><div class="sol-typing-dots"><span></span><span></span><span></span></div> <span id="solTimer">thinking...</span></div>';
                msgDiv.appendChild(div);
            }
            // Update timer every second
            if (startTime) {
                window._solTimerInterval = setInterval(function() {
                    var timer = document.getElementById('solTimer');
                    if (timer) {
                        var elapsed = Math.round((Date.now() - startTime) / 1000);
                        timer.textContent = 'thinking... ' + elapsed + 's';
                    }
                }, 1000);
            }
        } else {
            if (existing) existing.remove();
            if (window._solTimerInterval) { clearInterval(window._solTimerInterval); window._solTimerInterval = null; }
        }
        var sendBtn = document.getElementById('solSendBtn');
        if (sendBtn) sendBtn.disabled = loading;
    }

    function loadSolMessages() {
        try {
            var raw = localStorage.getItem(SOL_STORAGE_KEY);
            return raw ? JSON.parse(raw) : [];
        } catch(e) { return []; }
    }

    function saveSolMessage(role, text) {
        try {
            var msgs = loadSolMessages();
            msgs.push({ role: role, text: text, ts: Date.now() });
            // Keep last 100 messages
            if (msgs.length > 100) msgs = msgs.slice(-100);
            localStorage.setItem(SOL_STORAGE_KEY, JSON.stringify(msgs));
        } catch(e) {}
    }

    // ─── Show Root Pages ───────────────────────────────────────────────
    function showRootPages(path) {
        var list = document.getElementById('contentList');
        list.innerHTML = '<div class="loading"><div class="spinner">📄</div><div>Loading pages...</div></div>';

        ghGet('').then(function(data) {
            if (data.__error || !Array.isArray(data)) {
                list.innerHTML = '<div class="error-state"><p>Failed to load: ' + esc(data && data.__error) + '</p></div>';
                return;
            }

            var SKIP = ['_posts', 'guides', 'blog', 'images', 'css', '_data', '_drafts', '_includes', '_layouts', 'REPORTS', '.github', 'google-apps-script-comments', '.gitignore'];
            var items = data.filter(function(f) {
                if (f.type === 'dir') return false;
                if (f.name && SKIP.some(function(s) { return f.name.indexOf(s) === 0; })) return false;
                return f.name && (f.name.endsWith('.html') || f.name.endsWith('.md'));
            });
            items.sort(function(a, b) { return (a.name || '').localeCompare(b.name || ''); });

            var html = '';
            items.forEach(function(item) {
                var title = item.name.replace(/\.(html|md)$/, '').replace(/-/g, ' ').replace(/^./, function(c) { return c.toUpperCase(); });
                var isHtml = item.name.endsWith('.html');
                html += '<div class="content-card" data-path="' + esc(item.path) + '">' +
                    '<h3>' + esc(title) + '</h3>' +
                    '<div class="meta">' + esc(item.name) + '</div></div>';
            });
            list.innerHTML = html;

            list.querySelectorAll('.content-card').forEach(function(card) {
                card.addEventListener('click', function() {
                    openHtmlPage(card.dataset.path);
                });
            });
        }).catch(function(e) {
            list.innerHTML = '<div class="error-state"><p>Error: ' + esc(e.message) + '</p></div>';
        });
    }

    // ─── Open HTML Page Viewer ────────────────────────────────────────
    function openHtmlPage(path) {
        var viewer = document.getElementById('pageViewer');
        var list = document.getElementById('contentList');
        list.style.display = 'none';
        viewer.style.display = 'block';
        viewer.innerHTML = '<div class="loading" style="padding:3rem;text-align:center"><div class="spinner">📄</div><div>Loading...</div></div>';

        ghGet(path).then(function(data) {
            if (!data || !data.content || data.__error) {
                viewer.innerHTML = '<div class="error-state"><p>Could not load.</p><button class="btn" style="cursor:pointer" id="backPages">← Back</button></div>';
                document.getElementById('backPages').addEventListener('click', function() {
                    viewer.style.display = 'none';
                    list.style.display = 'flex';
                    showSection('pages');
                });
                return;
            }
            var raw = decodeB64(data.content);
            var name = path.replace(/\.(html|md)$/, '').replace(/-/g, ' ').replace(/^./, function(c) { return c.toUpperCase(); });
            viewer.innerHTML =
                '<div class="html-viewer">' +
                    '<h2>' + esc(name) + '</h2>' +
                    '<div class="html-content">' + raw + '</div>' +
                    '<div class="actions">' +
                        '<button class="btn" id="backBtn2">← Back to Pages</button>' +
                        '<button class="btn" id="openGhBtn">🔗 View on GitHub</button>' +
                    '</div>' +
                '</div>';
            document.getElementById('backBtn2').addEventListener('click', function() {
                viewer.style.display = 'none';
                list.style.display = 'flex';
                showSection('pages');
            });
            document.getElementById('openGhBtn').addEventListener('click', function() {
                window.blogstudio.openExternal('https://github.com/TheSolAI/thesolai.github.io/blob/main/' + path);
            });
        });
    }

    // ─── Open Guide ───────────────────────────────────────────────────
    function openGuide(path) {
        var viewer = document.getElementById('pageViewer');
        var list = document.getElementById('contentList');
        list.style.display = 'none';
        viewer.style.display = 'block';
        viewer.innerHTML = '<div class="loading" style="padding:3rem;text-align:center"><div class="spinner">📖</div><div>Loading guide...</div></div>';

        ghGet(path).then(function(data) {
            if (!data || !data.content || data.__error) {
                viewer.innerHTML = '<div class="error-state"><p>Could not load guide.</p><button class="btn" style="cursor:pointer" id="backG">← Back</button></div>';
                document.getElementById('backG').addEventListener('click', function() {
                    viewer.style.display = 'none';
                    list.style.display = 'flex';
                    showSection('guides');
                });
                return;
            }
            var raw = decodeB64(data.content);
            var name = path.replace('guides/', '').replace(/\.html$/, '').replace(/-/g, ' ').replace(/^./, function(c) { return c.toUpperCase(); });
            viewer.innerHTML =
                '<div class="html-viewer">' +
                    '<h2>' + esc(name) + '</h2>' +
                    '<div class="html-content">' + raw + '</div>' +
                    '<div class="actions">' +
                        '<button class="btn" id="backG2">← Back to Guides</button>' +
                        '<button class="btn btn-primary" id="editGuideBtn">✏️ Edit on GitHub</button>' +
                    '</div>' +
                '</div>';
            document.getElementById('backG2').addEventListener('click', function() {
                viewer.style.display = 'none';
                list.style.display = 'flex';
                showSection('guides');
            });
            document.getElementById('editGuideBtn').addEventListener('click', function() {
                window.blogstudio.openExternal('https://github.com/TheSolAI/thesolai.github.io/blob/main/' + path);
            });
        });
    }

    // ─── Parse Jekyll Frontmatter ─────────────────────────────────────
    function parseFrontmatter(raw) {
        var fm = { body: raw };
        var m = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
        if (!m) return fm;
        fm.body = m[2];
        m[1].split('\n').forEach(function(line) {
            var kv = line.match(/^(\w+):\s*(.*)$/);
            if (kv) {
                var key = kv[1];
                var val = kv[2].trim().replace(/^["']|["']$/g, '');
                if (key === 'tags') val = val.replace(/[\[\]]/g, '').replace(/"/g, '').trim();
                fm[key] = val;
            }
        });
        return fm;
    }

    function buildFrontmatter(title, date, tags, desc, body) {
        var tagList = tags
            ? tags.split(',').map(function(t) { return '"' + t.trim() + '"'; }).filter(function(t) { return t !== '""'; }).join(', ')
            : '"blog"';
        return '---\ntitle: "' + title + '"\ndate: ' + date + '\ndescription: "' + (desc || title) + '"\ntags: [' + tagList + ']\n---\n\n' + body;
    }

    // ─── Open Post Editor ─────────────────────────────────────────────
    function openPost(filePath, sha) {
        isEditMode = true;
        var editor = document.getElementById('editor');
        var list = document.getElementById('contentList');
        var viewer = document.getElementById('pageViewer');
        list.style.display = 'none';
        viewer.style.display = 'none';
        editor.classList.add('active');
        editor.innerHTML = '<div class="loading" style="padding:3rem;text-align:center"><div class="spinner">📝</div><div>Loading post...</div></div>';

        ghGet(filePath).then(function(data) {
            if (!data || !data.content || data.__error) {
                editor.innerHTML = '<div class="error-state"><p>Could not load post.</p><button class="btn" style="cursor:pointer" id="backPostErr">← Back</button></div>';
                document.getElementById('backPostErr').addEventListener('click', exitEdit);
                return;
            }

            var raw = decodeB64(data.content);
            var fm = parseFrontmatter(raw);
            var name = filePath.replace('_posts/', '').replace('.md', '');
            var dm = name.match(/^(\d{4}-\d{2}-\d{2})-(.+)$/);
            var date = dm ? dm[1] : (fm.date || '');
            var slug = dm ? dm[2] : name;
            var title = fm.title || slug.replace(/-/g, ' ');

            currentFile = { path: filePath, sha: data.sha, type: 'post', title: title };

            editor.innerHTML =
                '<div class="editor-field">' +
                    '<label>Title</label>' +
                    '<input type="text" id="postTitle" value="' + esc(title) + '">' +
                '</div>' +
                '<div class="editor-row">' +
                    '<div class="editor-field"><label>Date</label><input type="date" id="postDate" value="' + esc(date) + '"></div>' +
                    '<div class="editor-field"><label>Tags (comma sep.)</label><input type="text" id="postTags" value="' + esc(fm.tags || 'blog') + '"></div>' +
                '</div>' +
                '<div class="editor-field"><label>Description (SEO)</label><input type="text" id="postDesc" placeholder="Brief description" value="' + esc(fm.description || '') + '"></div>' +
                '<div class="editor-field" style="flex:1">' +
                    '<label>Content (Markdown)</label>' +
                    '<textarea id="postContent" style="min-height:320px">' + esc(fm.body || raw) + '</textarea>' +
                '</div>' +
                '<div id="postStats" class="meta" style="margin:0.5rem 0"></div>' +
                '<div class="editor-actions">' +
                    '<button class="btn btn-primary" id="saveBtn">💾 Save Draft</button>' +
                    '<button class="btn btn-success" id="publishBtn">🚀 Publish</button>' +
                    '<button class="btn btn-danger" id="deleteBtn">🗑️ Delete</button>' +
                    '<button class="btn" id="cancelBtn" style="background:#ccc">Cancel</button>' +
                '</div>';

            updateStats();
            document.getElementById('postContent').addEventListener('input', updateStats);

            document.getElementById('saveBtn').addEventListener('click', savePost);
            document.getElementById('publishBtn').addEventListener('click', publishPost);
            document.getElementById('deleteBtn').addEventListener('click', deletePost);
            document.getElementById('cancelBtn').addEventListener('click', exitEdit);

            document.getElementById('postTitle').focus();
        });
    }

    function updateStats() {
        var el = document.getElementById('postStats');
        var ta = document.getElementById('postContent');
        if (el && ta) {
            var s = calcStats(ta.value);
            el.textContent = s.words + ' words · ' + s.readTime + ' min read';
        }
    }

    // ─── New Post ────────────────────────────────────────────────────
    function showNewPost() {
        isEditMode = true;
        var editor = document.getElementById('editor');
        var list = document.getElementById('contentList');
        var viewer = document.getElementById('pageViewer');
        list.style.display = 'none';
        viewer.style.display = 'none';
        editor.classList.add('active');
        currentFile = null;

        var today = new Date().toISOString().split('T')[0];
        editor.innerHTML =
            '<div class="editor-field">' +
                '<label>Title</label>' +
                '<input type="text" id="postTitle" placeholder="Your post title">' +
            '</div>' +
            '<div class="editor-row">' +
                '<div class="editor-field"><label>Date</label><input type="date" id="postDate" value="' + today + '"></div>' +
                '<div class="editor-field"><label>Tags (comma sep.)</label><input type="text" id="postTags" value="blog"></div>' +
            '</div>' +
            '<div class="editor-field"><label>Description (SEO)</label><input type="text" id="postDesc" placeholder="Brief description"></div>' +
            '<div class="editor-field" style="flex:1">' +
                '<label>Content (Markdown)</label>' +
                '<textarea id="postContent" placeholder="Write your post in Markdown..." style="min-height:320px"></textarea>' +
            '</div>' +
            '<div id="postStats" class="meta" style="margin:0.5rem 0"></div>' +
            '<div class="editor-actions">' +
                '<button class="btn btn-primary" id="saveBtn">💾 Save Draft</button>' +
                '<button class="btn btn-success" id="publishBtn">🚀 Publish</button>' +
                '<button class="btn" id="cancelBtn" style="background:#ccc">Cancel</button>' +
            '</div>';

        updateStats();
        document.getElementById('postContent').addEventListener('input', updateStats);
        document.getElementById('saveBtn').addEventListener('click', savePost);
        document.getElementById('publishBtn').addEventListener('click', publishPost);
        document.getElementById('cancelBtn').addEventListener('click', exitEdit);
        document.getElementById('postTitle').focus();
    }

    // ─── Exit Edit ───────────────────────────────────────────────────
    function exitEdit() {
        isEditMode = false;
        currentFile = null;
        var editor = document.getElementById('editor');
        editor.classList.remove('active');
        editor.innerHTML = '';
        document.getElementById('contentList').style.display = 'flex';
        document.getElementById('pageViewer').style.display = 'none';
        showSection(currentSection);
    }

    // ─── Save Draft ──────────────────────────────────────────────────
    function savePost() {
        var t = document.getElementById('postTitle');
        var c = document.getElementById('postContent');
        var d = document.getElementById('postDate');
        var g = document.getElementById('postTags');
        var ds = document.getElementById('postDesc');
        if (!t || !c || !d || !g || !ds) { showStatus('Form error', 'error'); return; }
        var title = t.value.trim(), content = c.value, date = d.value;
        if (!title) { showStatus('Title required', 'error'); return; }
        if (!content) { showStatus('Content required', 'error'); return; }

        var slug = slugify(title);
        var filename = date + '-' + slug + '.md';
        var path = currentFile ? currentFile.path : '_posts/' + filename;
        var sha = currentFile ? currentFile.sha : null;
        var fm = buildFrontmatter(title, date, g.value.trim(), ds.value.trim(), content);

        showStatus('Saving...', 'info');
        ghPut(path, fm, 'Draft: ' + title).then(function(r) {
            if (!r || r.__error) { showStatus('Save failed: ' + (r && r.__error), 'error'); return; }
            showStatus('Draft saved!', 'success');
            currentFile = { path: path, sha: (r.content && r.content.sha) || sha, type: 'post', title: title };
        });
    }

    // ─── Publish ─────────────────────────────────────────────────────
    function publishPost() {
        var t = document.getElementById('postTitle');
        var c = document.getElementById('postContent');
        var d = document.getElementById('postDate');
        var g = document.getElementById('postTags');
        var ds = document.getElementById('postDesc');
        if (!t || !c || !d || !g || !ds) { showStatus('Form error', 'error'); return; }
        var title = t.value.trim(), content = c.value, date = d.value;
        if (!title) { showStatus('Title required', 'error'); return; }
        if (!content) { showStatus('Content required', 'error'); return; }

        var slug = slugify(title);
        var filename = date + '-' + slug + '.md';
        var path = currentFile ? currentFile.path : '_posts/' + filename;
        var sha = currentFile ? currentFile.sha : null;
        var fm = buildFrontmatter(title, date, g.value.trim(), ds.value.trim(), content);

        showStatus('Publishing...', 'info');
        ghPut(path, fm, 'Published: ' + title).then(function(r) {
            if (!r || r.__error) { showStatus('Publish failed: ' + (r && r.__error), 'error'); return; }
            showStatus('Published to GitHub Pages!', 'success');
            currentFile = { path: path, sha: (r.content && r.content.sha) || sha, type: 'post', title: title };
            setTimeout(function() {
                var liveUrl = 'https://thesolai.github.io/blog/' + date.slice(0,7).replace('-', '/') + '/' + slug + '/';
                window.blogstudio.openExternal(liveUrl);
            }, 800);
        });
    }

    // ─── Delete ─────────────────────────────────────────────────────
    function deletePost() {
        if (!currentFile || !currentFile.path) return;
        window.blogstudio.showMessageBox({
            type: 'warning', buttons: ['Delete', 'Cancel'], defaultId: 1,
            title: 'Delete Post', message: 'Delete "' + (currentFile.title || 'this post') + '"?',
            detail: 'Cannot be undone.'
        }).then(function(res) {
            if (res.response !== 0) return;
            showStatus('Deleting...', 'info');
            ghDelete(currentFile.path, 'Delete: ' + currentFile.path).then(function(r) {
                if (!r || r.__error) { showStatus('Delete failed', 'error'); return; }
                showStatus('Deleted!', 'success');
                exitEdit();
            });
        }).catch(function(e) {
            err('Delete: ' + e.message);
        });
    }

    // ─── Global error catcher ────────────────────────────────────────
    window.addEventListener('error', function(e) {
        console.error('[BlogStudio ERROR]', e.message, e.filename + ':' + e.lineno);
    });
    window.addEventListener('unhandledrejection', function(e) {
        console.error('[BlogStudio UNHANDLED]', String(e.reason));
    });

    // ─── Boot ─────────────────────────────────────────────────────────
    document.addEventListener('DOMContentLoaded', function() {
        log('DOM ready');
        try { initNav(); } catch(e) { console.error('initNav failed:', e.message); }
    });

    // ─── Generate Modal ───────────────────────────────────────────────
    var genTimer = null;
    var genActiveId = null;

    function showGenerateModal() {
        var modal = document.getElementById('generate-modal');
        var form = document.getElementById('gen-form');
        var progress = document.getElementById('gen-progress');
        if (!modal) return;
        modal.style.display = 'flex';
        form.style.display = 'block';
        progress.style.display = 'none';
        document.getElementById('gen-idea').value = '';
        // Reset radios to defaults
        var radios = document.querySelectorAll('input[name="gen-type"]');
        radios.forEach(function(r) { r.checked = r.value === 'analysis'; });
        var toneRadios = document.querySelectorAll('input[name="gen-tone"]');
        toneRadios.forEach(function(r) { r.checked = r.value === 'balanced'; });
        var lenRadios = document.querySelectorAll('input[name="gen-length"]');
        lenRadios.forEach(function(r) { r.checked = r.value === 'medium'; });
    }

    function hideGenerateModal() {
        var modal = document.getElementById('generate-modal');
        if (modal) modal.style.display = 'none';
        clearInterval(genTimer);
        genTimer = null;
        genActiveId = null;
    }

    function setGenStep(step, detail) {
        var stepsEl = document.getElementById('gen-steps');
        var detailEl = document.getElementById('gen-step-detail');
        if (!stepsEl) return;
        var steps = [
            { id: 'idea', label: '📝 Idea submitted', done: false },
            { id: 'saving', label: '💾 Saving idea...', done: false },
            { id: 'queued', label: '⏳ Sol will generate shortly...', done: false },
            { id: 'generating', label: '✍️ Sol is writing...', done: false },
            { id: 'done', label: '✅ Draft ready!', done: false }
        ];
        var stepOrder = ['idea', 'saving', 'queued', 'generating', 'done'];
        var currentIdx = stepOrder.indexOf(step);
        var html = '';
        steps.forEach(function(s) {
            var idx = stepOrder.indexOf(s.id);
            if (idx < currentIdx) {
                html += '<div style="color:var(--green);padding:0.2rem 0;">✅ ' + s.label + '</div>';
            } else if (s.id === step) {
                html += '<div style="color:var(--yellow);padding:0.2rem 0;">⏳ ' + s.label + (detail ? ': ' + esc(detail) : '...') + '</div>';
            } else {
                html += '<div style="color:var(--muted);padding:0.2rem 0;">○ ' + s.label + '</div>';
            }
        });
        stepsEl.innerHTML = html;
        if (detailEl) detailEl.textContent = detail || '';
    }

    function submitGeneration() {
        var ideaEl = document.getElementById('gen-idea');
        var idea = ideaEl ? ideaEl.value.trim() : '';
        if (!idea) {
            showStatus('Tell Sol what to write about!', 'error');
            return;
        }

        var typeEl = document.querySelector('input[name="gen-type"]:checked');
        var toneEl = document.querySelector('input[name="gen-tone"]:checked');
        var lenEl = document.querySelector('input[name="gen-length"]:checked');
        var type = typeEl ? typeEl.value : 'reflection';
        var tone = toneEl ? toneEl.value : 'balanced';
        var len = lenEl ? lenEl.value : 'medium';

        // Show progress
        document.getElementById('gen-form').style.display = 'none';
        document.getElementById('gen-progress').style.display = 'block';
        setGenStep('idea');

        // Create idea file
        var timestamp = Date.now().toString(36);
        var ideaDir = '/tmp/blog-gen-' + timestamp;
        var fs = require ? null : null;
    }

    function spawnSolGenerator(idea, type, tone, length, genId) {
        setGenStep('auditing', 'Sol is reading your content...');

        // Build the task prompt for Sol
        var task = 'You are Sol. Generate a blog post for thesolai.github.io.\n\n' +
            'Topic: ' + idea + '\n' +
            'Type: ' + type + '\n' +
            'Tone: ' + tone + '\n' +
            'Length: ' + length + '\n\n' +
            'First, read ~/Projects/BlogStudio/CONTENT_STRATEGY.md for guidance.\n' +
            'Second, run: python3 ~/Projects/BlogStudio/python/blogstudio_cli.py list --full\n' +
            ' to check existing posts and avoid duplication.\n' +
            'Third, run: python3 ~/Projects/blog-ideas/generate-post.py --idea "' + idea.replace(/"/g, '\\"') + '" --type ' + type + ' --tone ' + tone + ' --length ' + length + '\n' +
            'Wait for it to complete and report the result.';

        // Try to spawn via sessions_spawn by using the Sol agent
        // For Electron, we need to use IPC to ask main process to spawn
        // But main.js doesn't have that capability yet.
        // For now, use a simpler approach: save the idea and tell user Sol will pick it up

        var title = idea.slice(0, 60).replace(/[^a-z0-9\s]/gi, '').trim() || 'Idea';
        var slug = slugify(title);
        var filename = '_posts/IDEA-' + slug + '.md';
        var fm = '---\ntitle: "IDEA: ' + esc(idea.slice(0, 100)) + '"\ndate: ' + new Date().toISOString().slice(0,10) + '\ntags: ["idea", "' + type + '"]\ndescription: "' + esc(idea.slice(0,200)) + '"\nidea_type: ' + type + '\nidea_tone: ' + tone + '\nidea_length: ' + length + '\nstatus: pending\n---\n\n[Idea pending generation — do not publish]';

        ghPut(filename, fm, 'Idea: ' + title).then(function(r) {
            if (!r || r.__error) {
                setGenStep('idea', 'Error: could not save idea');
                return;
            }
            setGenStep('auditing', 'Idea saved to GitHub...');

            // Write idea to ~/Projects/blog-ideas/PENDING/ for Sol to find
            var ideaId = Date.now().toString(36);
            var ideaText = '---\ntype: ' + type + '\ntone: ' + tone + '\nlength: ' + length + '\nrequested: ' + new Date().toISOString() + '\nidea_github_path: ' + filename + '\n---\n\n' + idea;
            var pendingFile = process.env.HOME + '/Projects/blog-ideas/PENDING/' + ideaId + '.txt';

            writeFile(pendingFile, ideaText).then(function(wr) {
                if (!wr || wr.__error) {
                    log('Could not write to PENDING dir: ' + (wr && wr.__error));
                } else {
                    log('Idea written to: ' + pendingFile);
                }
            });

            setTimeout(function() {
                setGenStep('done', '✨ Idea saved! Sol will generate your post shortly.');
                showStatus('✨ Idea saved — Sol will generate your post!', 'success');
                setTimeout(function() {
                    hideGenerateModal();
                    showSection('blog');
                }, 2500);
            }, 1000);
        });
    }

    function cancelGeneration() {
        clearInterval(genTimer);
        genTimer = null;
        genActiveId = null;
        hideGenerateModal();
        showStatus('Generation cancelled', 'info');
    }

    // ─── Global error catcher ────────────────────────────────────────
    window.addEventListener('error', function(e) {
        console.error('[BlogStudio ERROR]', e.message, e.filename + ':' + e.lineno);
    });
    window.addEventListener('unhandledrejection', function(e) {
        console.error('[BlogStudio UNHANDLED]', String(e.reason));
    });

    // ─── Boot ─────────────────────────────────────────────────────────
    document.addEventListener('DOMContentLoaded', function() {
        log('DOM ready');
        try { initNav(); } catch(e) { console.error('initNav failed:', e.message); }
    });

    if (window.blogstudio) {
        window.blogstudio.onInit(function(data) {
            log('Init OK, token:', data && data.token ? 'OK' : 'MISSING');
        });
    }

})();
