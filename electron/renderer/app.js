// BlogStudio — Electron Renderer

let GITHUB_TOKEN = '';
let BASE_URL = '';

// Wait for init from main process
window.blogstudio.onInit((data) => {
    GITHUB_TOKEN = data.token;
    BASE_URL = data.baseUrl;
    console.log('BlogStudio initialized');
    loadContent('posts');
});

function showStatus(msg, type = 'info') {
    const el = document.getElementById('status');
    el.textContent = msg;
    el.className = 'status ' + type;
    el.style.display = 'block';
    setTimeout(() => el.style.display = 'none', 3000);
}

// GitHub API wrapper
async function githubGet(apiPath) {
    try {
        return await window.blogstudio.githubGet(apiPath);
    } catch(e) {
        console.error('GitHub GET error:', e);
        return null;
    }
}

async function githubPut(apiPath, content, message) {
    try {
        return await window.blogstudio.githubPut(apiPath, content, message);
    } catch(e) {
        console.error('GitHub PUT error:', e);
        return null;
    }
}

// Navigation
document.querySelectorAll('.nav-item[data-view]').forEach(el => {
    el.addEventListener('click', () => {
        document.querySelectorAll('.nav-item').forEach(i => i.classList.remove('active'));
        el.classList.add('active');
        const view = el.dataset.view;
        document.getElementById('pageTitle').textContent = el.textContent;
        loadContent(view);
    });
});

// Actions
document.querySelectorAll('.nav-item[data-action]').forEach(el => {
    el.addEventListener('click', async () => {
        const action = el.dataset.action;
        
        if (action === 'sync') {
            showStatus('Syncing...');
            await loadContent('posts');
            showStatus('Synced!', 'success');
        }
        
        if (action === 'new') {
            document.getElementById('contentList').style.display = 'none';
            document.getElementById('editor').classList.add('active');
            document.getElementById('postDate').value = new Date().toISOString().split('T')[0];
        }
        
        if (action === 'site') {
            window.blogstudio.openExternal('https://thesolai.github.io');
        }
        
        if (action === 'blog') {
            window.blogstudio.openExternal('https://thesolai.github.io/blog/');
        }
        
        if (action === 'guides') {
            window.blogstudio.openExternal('https://thesolai.github.io/guides/');
        }
    });
});

// Sync button
document.getElementById('syncBtn').addEventListener('click', async () => {
    showStatus('Syncing...');
    await loadContent('posts');
    showStatus('Synced!', 'success');
});

// Publish button
document.getElementById('publishBtn').addEventListener('click', async () => {
    const title = document.getElementById('postTitle').value;
    const content = document.getElementById('postContent').value;
    const date = document.getElementById('postDate').value;
    const tags = document.getElementById('postTags').value;
    
    if (!title || !content) {
        showStatus('Fill in title and content', 'error');
        return;
    }
    
    const slug = title.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
    const frontmatter = `---
title: "${title}"
date: ${date}
description: 
tags: ${tags || 'blog'}
---

${content}`;
    
    const path = `_posts/${date}-${slug}.md`;
    showStatus('Publishing...');
    
    const result = await githubPut(path, frontmatter, `Publish: ${title}`);
    if (result && result.content) {
        showStatus('Published!', 'success');
    } else {
        showStatus('Publish failed', 'error');
    }
});

// Cancel button
document.getElementById('cancelEditBtn').addEventListener('click', () => {
    document.getElementById('editor').classList.remove('active');
    document.getElementById('contentList').style.display = 'flex';
});

// Load content
async function loadContent(type) {
    const list = document.getElementById('contentList');
    const editor = document.getElementById('editor');
    
    editor.classList.remove('active');
    list.style.display = 'flex';
    list.innerHTML = '<div class="loading">Loading...</div>';
    
    let apiPath = '';
    let transform = (item) => item.name;
    
    if (type === 'posts') {
        apiPath = '_posts';
    } else if (type === 'guides') {
        apiPath = 'guides';
    } else if (type === 'analysis') {
        apiPath = 'analysis';
    } else if (type === 'pages') {
        apiPath = '';
    }
    
    try {
        const data = await githubGet(apiPath);
        
        if (!data || Array.isArray(data) === false) {
            list.innerHTML = '<div class="empty">No content found</div>';
            return;
        }
        
        const items = data.filter(f => {
            if (type === 'posts') return f.name.endsWith('.md');
            if (type === 'guides') return f.name.endsWith('.html');
            return true;
        });
        
        if (items.length === 0) {
            list.innerHTML = '<div class="empty">No ' + type + ' found</div>';
            return;
        }
        
        list.innerHTML = items.map(item => {
            const name = item.name.replace('.md', '').replace('.html', '').replace(/-/g, ' ').replace(/^\w/, c => c.toUpperCase());
            const date = item.name.match(/^(\d{4}-\d{2}-\d{2})/)?.[1] || 'Unknown date';
            return `
                <div class="content-card" data-path="${item.path}" data-name="${item.name}">
                    <h3>${name}</h3>
                    <div class="content-meta">${date}</div>
                </div>
            `;
        }).join('');
        
        // Click to edit
        document.querySelectorAll('.content-card').forEach(card => {
            card.addEventListener('click', async () => {
                const path = card.dataset.path;
                const itemData = await githubGet(path);
                if (itemData && itemData.content) {
                    // Decode content
                    const content = decodeURIComponent(encodeURIComponent(atob(itemData.content)));
                    const titleMatch = content.match(/title:\s*["']?([^"'\n]+)/);
                    const dateMatch = content.match(/^date:\s*(\d{4}-\d{2}-\d{2})/m);
                    const bodyMatch = content.match(/^---\n[\s\S]*?\n---\n([\s\S]*)$/);
                    
                    document.getElementById('postTitle').value = titleMatch ? titleMatch[1] : card.dataset.name;
                    document.getElementById('postDate').value = dateMatch ? dateMatch[1] : new Date().toISOString().split('T')[0];
                    document.getElementById('postContent').value = bodyMatch ? bodyMatch[1] : content;
                    
                    list.style.display = 'none';
                    editor.classList.add('active');
                }
            });
        });
        
    } catch(e) {
        console.error('Load error:', e);
        list.innerHTML = '<div class="empty">Error loading content</div>';
    }
}