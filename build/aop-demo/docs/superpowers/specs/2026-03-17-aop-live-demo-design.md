# AOP Live Demo — Design Spec

## Purpose

A public page on sidelinelabs.org that lets anyone see the difference between standard AI output and AOP-enhanced output. Side-by-side, same prompt, real-time generation. Target audience: non-technical people — soccer moms, corrections officers, students, small business owners.

## Architecture

```
Visitor Browser (HTML/CSS/JS)
    |
    POST /api/aop-demo { id: "p01", mode: "dry"|"aop" }
    |
Netlify Serverless Function
    |
    Gemini API (key in env var GEMINI_API_KEY)
```

Single HTML page + one Netlify function. No framework, no build step.

## Page Layout

### Header
- SideLineLabs logo/wordmark
- Headline: "See the difference adaptive intelligence makes"
- One-line subtext explaining what's about to happen

### Prompt Selector
- Dropdown grouped by category (10 categories, 2 prompts each = 20 total)
- Categories displayed as optgroup labels
- On selection, prompt text previews below the dropdown
- Client sends only prompt ID (p01–p20), never the text

### Generation Area
- "Generate" button (disabled until prompt selected)
- Desktop (768px+): two columns, equal width side-by-side
  - Left: "Standard AI" — muted styling, gray header
  - Right: "With AOP" — branded styling, orange header (#f97316)
- Mobile (<768px): tab toggle — "Standard" / "With AOP" buttons switch a single output panel
- Both outputs show a loading spinner, then render the response
- Markdown rendered via marked.js (CDN, single script tag)

### Footer
- "What is AOP?" — 2-3 sentence explainer (no trade secrets)
- CTA link to sidelinelabs.org/developer
- "Powered by SideLineLabs" badge

## Curated Prompts (20)

| ID | Category | Prompt |
|----|----------|--------|
| p01 | Parenting | My kid won't eat vegetables. Give me a plan. |
| p02 | Parenting | Write a bedtime story about a brave soccer goalie. |
| p03 | Soccer Mom | Draft a text to the other parents about carpool changes. |
| p04 | Soccer Mom | Plan snacks for 15 kids with nut allergies at a tournament. |
| p05 | Corrections | Write a training outline for new correctional officers. |
| p06 | Corrections | How do you de-escalate an inmate confrontation? |
| p07 | Blue Collar | Explain how to troubleshoot a furnace that won't ignite. |
| p08 | Blue Collar | Write a safety briefing for a concrete pour in winter. |
| p09 | Small Business | Write a tagline for a mobile dog grooming business. |
| p10 | Small Business | How do I price my services as a freelance photographer? |
| p11 | Student | Explain the water cycle to a 5th grader. |
| p12 | Student | Help me outline a persuasive essay on school uniforms. |
| p13 | Code | Write a Python function to find duplicates in a list. |
| p14 | Code | Design a REST API for a task management app. |
| p15 | Health | Create a beginner workout plan for someone with bad knees. |
| p16 | Health | What should I ask my doctor about a new medication? |
| p17 | Finance | Explain a 401k to someone who's never invested. |
| p18 | Finance | Help me make a budget for a family of four on $55k. |
| p19 | Creative | Write a best man speech for my brother who loves fishing. |
| p20 | Creative | Design a scavenger hunt for a 7-year-old birthday party. |

## Netlify Function: `netlify/functions/aop-demo.js`

### Input
```json
POST { "id": "p01", "mode": "dry" | "aop" }
```

### Behavior
- Looks up prompt text from server-side map using ID (p01–p20)
- Rejects unknown IDs with 400
- Mode "dry": sends prompt to Gemini with no system instruction
- Mode "aop": sends prompt to Gemini with AOP system prompt (stored in function, not exposed to client)
- Returns JSON `{ "text": "..." }`
- Rate limit: Netlify Blobs with IP+minute-bucket key, 10 requests/IP/minute, 500 pairs/day global cap
- Daily cap exceeded: returns `{ "error": "Demo is resting — check back tomorrow." }`

### Environment Variables
- `GEMINI_API_KEY` — set in Netlify dashboard, never in code

## AOP System Prompt (for "aop" mode)

The function includes a condensed AOP system prompt that triggers mode classification and structured output. This is the trade-secret payload — it lives only in the serverless function, never sent to the client. Extracted from aop-spec-v3.3.md, condensed to essential protocol block + core modes only (EXPLORE, BUILD, HARDEN, CHAOS).

Version tracking comment at top of function:
```
// AOP_PROMPT_VERSION: v3.3 — last synced 2026-03-17
```

## Frontend Details

### Tech
- Vanilla HTML/CSS/JS — no framework, no build step
- marked.js from CDN for markdown rendering (single script tag)
- CSS: dark theme matching SideLineLabs brand (#0f1117 bg, #f97316 accent, #e2e8f0 text)
- Responsive: tab toggle on mobile, side-by-side on tablet+

### UX Flow
1. Page loads with dropdown showing "Choose a prompt..."
2. User selects a prompt — preview text appears below dropdown
3. User clicks "Generate" — button shows spinner, both outputs show loading state
4. Two fetch calls fire in parallel (one dry, one aop) using prompt ID
5. As each response arrives, it renders with marked.js
6. Desktop: both columns scrollable independently
7. Mobile: tab toggle switches between Standard and AOP views
8. User can pick another prompt and generate again (clears previous output)

### Visual Hierarchy
- AOP column/tab slightly elevated (subtle box-shadow) to draw the eye
- Dry column/tab slightly desaturated
- After both load, a subtle "notice the difference?" prompt appears

## Security
- API key only in Netlify env vars
- Prompt validation: server-side ID lookup, only curated prompts accepted
- Rate limiting via Netlify Blobs (per-IP + global daily cap)
- No user input reaches Gemini directly — only pre-approved prompts by ID
- AOP system prompt never exposed to client

## Files

```
/Users/sandbox/build/aop-demo/
├── index.html              # Single-page demo
├── netlify.toml             # Netlify config (functions dir, redirects)
└── netlify/
    └── functions/
        └── aop-demo.js      # Serverless proxy
```

## Out of Scope
- Streaming (v1 returns complete response, streaming is v2)
- User auth
- Analytics (can add Netlify Analytics later)
- Custom prompt input (curated only for v1)
