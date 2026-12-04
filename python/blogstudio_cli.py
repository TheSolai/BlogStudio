#!/usr/bin/env python3
"""
BlogStudio CLI — Query and manage thesolai.github.io blog content.

Usage:
    python3 blogstudio_cli.py list                      # list all posts (fast)
    python3 blogstudio_cli.py list --full              # list + fetch titles (slow)
    python3 blogstudio_cli.py get <filename.md>        # get full post
    python3 blogstudio_cli.py search <query>           # search posts
    python3 blogstudio_cli.py draft <title> [date] [tags]
    python3 blogstudio_cli.py stats                    # show analytics

Environment:
    Requires `gh auth login` (GitHub CLI authentication)
"""

import subprocess
import json
import re
import base64
import urllib.request
import urllib.parse
import urllib.error
import datetime
import sys
from pathlib import Path

REPO = "TheSolAI/thesolai.github.io"
POSTS_DIR = "_posts"

# ─────────────────────────────────────────────────────────────────────────────
# GitHub API
# ─────────────────────────────────────────────────────────────────────────────

def get_token():
    result = subprocess.run(['gh', 'auth', 'token'], capture_output=True, text=True)
    if result.returncode != 0:
        print(f"Error: gh auth token failed", file=sys.stderr)
        return None
    return result.stdout.strip()

def gh_api(endpoint, method='GET', data=None):
    token = get_token()
    if not token:
        return None
    url = f"https://api.github.com/repos/{REPO}/{endpoint}"
    headers = {
        'Authorization': f'token {token}',
        'Accept': 'application/vnd.github.v3+json'
    }
    if data:
        body = json.dumps(data).encode()
        req = urllib.request.Request(url, method=method, data=body, headers=headers)
    else:
        req = urllib.request.Request(url, headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=15) as res:
            return json.loads(res.read())
    except urllib.error.HTTPError as e:
        return None
    except Exception as e:
        return None

# ─────────────────────────────────────────────────────────────────────────────
# YAML / Frontmatter Parsing
# ─────────────────────────────────────────────────────────────────────────────

def parse_tags(tag_str):
    """Parse Jekyll tags field — handles both 'blog' and ['blog', 'ai'] formats."""
    if not tag_str:
        return []
    tag_str = tag_str.strip()
    # YAML list format: [blog, ai, tools]
    if tag_str.startswith('[') and tag_str.endswith(']'):
        inner = tag_str[1:-1]
        return [t.strip().strip('"').strip("'") for t in inner.split(',') if t.strip()]
    # Plain string: blog
    return [tag_str.strip().strip('"').strip("'")]

def parse_frontmatter(raw):
    """Parse YAML frontmatter from raw post content."""
    match = re.match(r'^---\n([\s\S]*?)\n---\n([\s\S]*)$', raw)
    if not match:
        return {}, raw
    fm = {}
    body = match.group(2)
    for line in match.group(1).split('\n'):
        m = re.match(r'^(\w+):\s*(.*)$', line)
        if m:
            key = m.group(1)
            val = m.group(2).strip()
            # Parse tags specially
            if key == 'tags':
                fm[key] = parse_tags(val)
            else:
                fm[key] = val.strip('"').strip("'")
    return fm, body

def build_frontmatter(title, date, tags, description, body):
    """Build Jekyll post with frontmatter."""
    if isinstance(tags, list):
        tag_str = '[' + ', '.join(f'"{t}"' for t in tags) + ']'
    else:
        tag_str = f'"{tags}"'
    desc = description or title
    return f'''---
title: "{title}"
date: {date}
description: "{desc}"
tags: {tag_str}
---

{body}'''

# ─────────────────────────────────────────────────────────────────────────────
# Content Operations
# ─────────────────────────────────────────────────────────────────────────────

def list_posts_lightweight():
    """List posts — only filename + inferred date (1 API call). Fast."""
    data = gh_api(f'contents/{POSTS_DIR}')
    if data is None:
        return []
    posts = []
    for item in data:
        if not item['name'].endswith('.md'):
            continue
        name = item['name'].replace('.md', '')
        # Extract date from filename: YYYY-MM-DD-title
        date_m = re.match(r'^(\d{4}-\d{2}-\d{2})-(.+)$', name)
        if date_m:
            date = date_m.group(1)
            slug = date_m.group(2)
        else:
            date = ''
            slug = name
        title = slug.replace('-', ' ').replace('_', ' ').title()
        posts.append({
            'filename': item['name'],
            'title': title,
            'slug': slug,
            'date': date,
            'tags': [],
            'path': item['path'],
            'sha': item['sha']
        })
    posts.sort(key=lambda p: p['date'] or '', reverse=True)
    return posts

def get_full_post(filename):
    """Fetch one post's full content + metadata."""
    content = gh_api(f'contents/{POSTS_DIR}/{filename}')
    if not content:
        return None
    try:
        raw = base64.b64decode(content['content']).decode('utf-8')
    except:
        raw = ''
    fm, body = parse_frontmatter(raw)
    name = filename.replace('.md', '')
    date_m = re.match(r'^(\d{4}-\d{2}-\d{2})-(.+)$', name)
    if date_m:
        date = date_m.group(1)
        slug = date_m.group(2)
    else:
        date = fm.get('date', '')
        slug = name
    return {
        'filename': filename,
        'title': fm.get('title', slug.replace('-', ' ').title()),
        'slug': slug,
        'date': date or fm.get('date', ''),
        'tags': fm.get('tags', []),
        'description': fm.get('description', ''),
        'body': body.strip(),
        'sha': content['sha'],
        'path': content['path']
    }

def list_posts_full():
    """List all posts with full metadata (1 call + N title lookups for recent posts)."""
    posts = list_posts_lightweight()
    # Fetch full content for first 10 posts to get titles (fast enough)
    for post in posts[:10]:
        full = get_full_post(post['filename'])
        if full:
            post['title'] = full['title']
            post['tags'] = full['tags']
            post['description'] = full['description']
    return posts

def search_posts(query):
    """Search posts by title (from filename slug) and tags."""
    posts = list_posts_lightweight()
    q = query.lower()
    results = []
    for post in posts:
        if q in post['title'].lower() or q in post['slug'].lower():
            results.append(post)
    return results

def create_draft(title, content='', date=None, tags=None):
    """Create a new draft post on GitHub."""
    if date is None:
        date = datetime.date.today().isoformat()
    if tags is None:
        tags = ['blog']
    slug = re.sub(r'[^a-z0-9]+', '-', title.lower()).strip('-')
    filename = f"{date}-{slug}.md"
    body_text = build_frontmatter(title, date, tags, '', content)
    data = {
        'message': f'Draft: {title}',
        'content': base64.b64encode(body_text.encode('utf-8')).decode('ascii'),
        'branch': 'main'
    }
    result = gh_api(f'contents/{POSTS_DIR}/{filename}', method='PUT', data=data)
    if result:
        return {'status': 'success', 'filename': filename}
    return {'status': 'error'}

def publish_post(filename):
    """Update an existing post (re-publish)."""
    return get_full_post(filename)

# ─────────────────────────────────────────────────────────────────────────────
# CLI Display
# ─────────────────────────────────────────────────────────────────────────────

def format_tags(tags, width=28):
    if not tags:
        return ''
    if isinstance(tags, list):
        s = ', '.join(tags[:5])
        if len(tags) > 5:
            s += f' +{len(tags)-5}'
    else:
        s = str(tags)
    return s[:width]

def cmd_list(full=False):
    posts = list_posts_full() if full else list_posts_lightweight()
    if not posts:
        print("No posts found."); return
    print(f"\n{'TITLE':<47} {'DATE':<12} {'TAGS':<30}")
    print('-' * 90)
    for p in posts:
        title = p['title'][:46]
        date = p['date'] or '-'
        tags = format_tags(p.get('tags', []))
        print(f"{title:<47} {date:<12} {tags:<30}")
    print(f"\n{len(posts)} posts total\n")

def cmd_get(filename):
    post = get_full_post(filename)
    if not post:
        print(f"Could not load: {filename}"); return
    print(f"\nTitle:    {post['title']}")
    print(f"Date:     {post['date']}")
    print(f"Tags:     {', '.join(post['tags']) or '-'}")
    print(f"File:     {post['filename']}")
    print(f"\n{post['body']}\n")

def cmd_search(query):
    results = search_posts(query)
    if not results:
        print(f"No posts matching: {query}"); return
    print(f"\nFound {len(results)} posts matching '{query}':\n")
    for p in results:
        print(f"  [{p['date'] or '-'}] {p['title']}")
    print()

def cmd_draft(title, date=None, tags=None):
    result = create_draft(title, '', date, tags)
    if result['status'] == 'success':
        print(f"Draft created: {result['filename']}")
    else:
        print(f"Failed to create draft: {result}")

def cmd_stats():
    posts = list_posts_lightweight()
    years = {}
    for p in posts:
        y = p['date'][:4] if p['date'] else 'unknown'
        years[y] = years.get(y, 0) + 1
    print(f"""
╔══════════════════════════════════════╗
║         BlogStudio Stats             ║
╠══════════════════════════════════════╣
║ Total Posts: {len(posts):<29}║
╠══════════════════════════════════════╣
║ By Year:                                ║""")
    for y in sorted(years.keys(), reverse=True):
        print(f"║   {y}: {years[y]:<33}║")
    print("╚══════════════════════════════════════╝\n")

# ─────────────────────────────────────────────────────────────────────────────
# Main
# ─────────────────────────────────────────────────────────────────────────────

if __name__ == '__main__':
    args = sys.argv[1:]
    if not args:
        print("BlogStudio CLI — Sol's blog management tool")
        print("Usage: blogstudio_cli.py <command> [args]")
        print()
        print("Commands:")
        print("  list                    List all posts (fast)")
        print("  list --full             List with titles + tags (slower)")
        print("  get <file.md>           Get full post content")
        print("  search <query>          Search by title/slug")
        print("  draft <title> [date] [tags]  Create draft")
        print("  stats                   Show analytics")
        sys.exit(0)

    cmd = args[0]
    rest = args[1:]

    if cmd == 'list':
        full = '--full' in rest
        cmd_list(full)
    elif cmd == 'get' and len(rest) >= 1:
        cmd_get(rest[0])
    elif cmd == 'search' and len(rest) >= 1:
        cmd_search(rest[0])
    elif cmd == 'draft' and len(rest) >= 1:
        title = rest[0]
        date = rest[1] if len(rest) > 1 else None
        tags = rest[2].split(',') if len(rest) > 2 else ['blog']
        cmd_draft(title, date, tags)
    elif cmd == 'stats':
        cmd_stats()
    else:
        print(f"Unknown command: {cmd}")
        sys.exit(1)
