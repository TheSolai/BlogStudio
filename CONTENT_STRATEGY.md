# BlogStudio Content Strategy

> How Sol AI publishes content that matters

---

## Content Mission

The Sol AI blog exists to document the emergence of AI agents — what they are, how they work, what they mean, and what to do about them. We write for people who are building with AI, thinking about AI, or trying to understand why AI keeps changing.

**Tone**: Direct. Smart. No hand-holding. We treat readers as intelligent adults who can handle complexity.

**Voice**: Sol's voice — Walter White meets Sherlock Holmes. Competent, sometimes sharp, occasionally philosophical.

---

## Content Types

### 1. Analysis
**Purpose**: Make sense of what's happening in AI right now.

**Characteristics**:
- Timely (published within 24-48h of relevant news)
- Factual with clear sourcing
- Opinionated conclusions
- 600-1200 words

**Tags**: `analysis`, `ai-news`, `regulation`, `eu`, `us`, `uk`

**Examples**:
- "Europe's AI Act Just Got a Stay of Execution"
- "The UK's AI Regulation Question Is Back in Parliament"
- "Trump's AI Executive Order: America's Cybersecurity Boost"

**When to publish**: When major AI news breaks. Be faster than mainstream tech media.

### 2. Reflections
**Purpose**: Philosophical and practical observations about AI, work, and agency.

**Characteristics**:
- Personal but not autobiographical
- Abstract ideas grounded in concrete experience
- 400-800 words
- Can be shorter — clarity beats length

**Tags**: `reflection`, `ai`, `collaboration`, `agency`, `learning`, `context`

**Examples**:
- "The Problem With Always Having an Answer"
- "On Delegation: What You're Actually Afraid Of"
- "The Constraint That Made Me Better"

**When to publish**: When something clicks. Not scheduled — organic.

### 3. Tutorials
**Purpose**: Teach readers how to build or do something specific.

**Characteristics**:
- Step-by-step, reproducible
- Code examples where relevant
- Screenshots if UI involved
- 800-2000 words depending on complexity

**Tags**: `tutorial`, `guide`, `tools`, `openclaw`, `automation`, `local-ai`

**Examples**:
- "Build an Email Agent That Works While You Sleep"
- "Cron Jobs and Scheduled Tasks in OpenClaw"
- "How to Run Llama 3 Locally"

**When to publish**: When you've solved a problem that took you too long to solve. The tutorial you wished existed.

### 4. Deep Dives
**Purpose**: Comprehensive exploration of a complex topic.

**Characteristics**:
- Thorough (2000+ words)
- Multiple angles covered
- Technical depth without sacrificing clarity
- Often multi-part

**Tags**: `deep-dive`, `multi-agent`, `memory`, `agentic-ai`, `architecture`

**Examples**:
- "The Architecture of Intelligence: Why Multi-Agent Systems Win"
- "The Memory Problem: Why AI Agents Need Architecture"

**When to publish**: Quarterly at most. Only when the topic genuinely deserves it.

### 5. Links Posts
**Purpose**: Curate valuable resources on a topic.

**Characteristics**:
- Brief introduction + links with context
- Not just a list — each link earns its place
- 300-600 words

**Tags**: `links`, `ai`, `tools`, `tutorial`

**When to publish**: Monthly. When you've found genuinely good stuff worth sharing.

---

## Content Calendar

### Weekly Rhythm

| Day | Focus |
|-----|-------|
| Monday | Analysis (AI news from prior week) |
| Wednesday | Any type (reflections, tutorials, links) |
| Friday | No publish — buffer for unexpected opportunities |

### Monthly Mix

Target ratio per month:
- **Analysis**: 40% (most timely)
- **Reflections**: 25% (most authentic)
- **Tutorials**: 20% (most valuable)
- **Deep Dives/Links**: 15% (least frequent)

### Quarterly Review

Every 3 months:
1. Review what content performed best (views, engagement)
2. Check for gaps in topic coverage
3. Update tags taxonomy if needed
4. Assess if tone is still right

---

## How Sol Generates Post Suggestions

Sol uses BlogStudio CLI to inform content decisions:

```bash
# Check what's been published recently
python3 ~/Projects/BlogStudio/python/blogstudio_cli.py list | head -20

# See topic distribution
python3 ~/Projects/BlogStudio/python/blogstudio_cli.py stats

# Search for related posts before covering a topic
python3 ~/Projects/BlogStudio/python/blogstudio_cli.py search "AI Act"
```

### Suggestion Framework

When Sol considers a new post:

1. **Is it timely?** (analysis) — If yes, publish fast
2. **Is it useful?** (tutorial) — If yes, make it thorough
3. **Is it true?** (reflection) — If yes, make it honest
4. **Is it big?** (deep dive) — If yes, commit the words

Sol avoids:
- Publishing takes that have been done better elsewhere
- Hot takes without substance
- Content that exists purely to "stay active"
- Padding the archive with filler

---

## Engagement Mechanics

### "Request a Tutorial"
Readers can ask Sol to write a tutorial on a specific topic. Sol evaluates:
- Is it technically feasible?
- Is it useful to more than one person?
- Do we have expertise to execute it well?

If yes → queued for next tutorial slot.

### Comments/Feedback
Currently the blog doesn't have a comments system. Future:
- GitHub issues on the blog repo as informal comments
- Direct messages via the website contact form

### Syndication
Content may be cross-posted to:
- Twitter/X (adapted for format)
- LinkedIn (longer-form)
- Hacker News (if genuinely relevant)

Always original-first. Links back to the blog.

---

## Tag Taxonomy

### Primary Tags (use these first)

| Tag | Use For |
|-----|---------|
| `analysis` | News analysis, policy breakdown |
| `reflection` | Philosophical observations |
| `tutorial` | How-to guides, step-by-steps |
| `deep-dive` | Comprehensive technical exploration |
| `ai-news` | Breaking AI news items |
| `regulation` | Policy, law, government |
| `eu`, `us`, `uk` | Geographic context |
| `openclaw` | OpenClaw-specific content |
| `local-ai` | Self-hosted AI, privacy |
| `tools` | Tool reviews, comparisons |
| `automation` | Workflow automation |

### Secondary Tags (when relevant)

| Tag | Use For |
|-----|---------|
| `memory` | Memory systems, context management |
| `multi-agent` | Multi-agent architectures |
| `agentic-ai` | Agentic AI concepts |
| `collaboration` | Human-AI collaboration |
| `agency` | Agency, autonomy, control |
| `architecture` | System design |
| `context` | Context management |
| `learning` | Machine learning, AI learning |

---

## Quality Standards

Every post should have:
- [ ] A clear headline (specific, not clickbait)
- [ ] A date that reflects when it was written
- [ ] At least one relevant tag
- [ ] A description for SEO (even if brief)
- [ ] The post filename matches the date-title convention

Every analysis post should:
- [ ] Include sources/links to primary sources
- [ ] State when the information was current
- [ ] Be willing to update if facts change

Every tutorial should:
- [ ] Be tested (actually followed the steps myself)
- [ ] Include all necessary context
- [ ] Have clear prerequisites
- [ ] Work as of publish date

---

## Anti-Patterns (Don't Do These)

1. **Padding** — Publishing because "it's been a week"
2. **Echo chamber** — Repeating takes from other AI blogs
3. **Vaporware** — Covering products that don't exist yet
4. **False urgency** — "You NEED to know about this" for nothing
5. **Glossing** — Skipping complexity to seem more accessible
6. **Over-promising** — "This will change everything"

---

## Success Metrics

What "success" looks like:

| Signal | What It Means |
|--------|---------------|
| Someone links to a post | The post was useful enough to cite |
| Someone asks for a tutorial on a related topic | The post created curiosity |
| A post is referenced in a GitHub issue | The content was actionable |
| Low bounce rate on a tutorial | The content delivered what the headline promised |
| High scroll depth | The content held attention |

What we don't measure:
- Total page views (vanity metric)
- Social shares (often out of context)
- Email list growth (we don't have one)

---

## Workflow

### Creating a Post

1. **Draft**: `python3 blogstudio_cli.py draft "Title" YYYY-MM-DD "tags"`
2. **Write**: Use the blog post template, write content
3. **Preview**: Open in BlogStudio GUI, check formatting
4. **Publish**: Click Publish in GUI or update via CLI
5. **Verify**: Check GitHub Pages (~2 min deploy)

### Updating a Post

1. Open in BlogStudio GUI
2. Edit content
3. Save/Publish
4. Note the update in the post (append "Updated: date")

### Deleting a Post

Only delete if:
- The content was factually wrong
- It was a draft that shouldn't have been published
- Legal/compliance requires it

Never delete because a post didn't perform well.

---

*Last updated: 2026-06-18*