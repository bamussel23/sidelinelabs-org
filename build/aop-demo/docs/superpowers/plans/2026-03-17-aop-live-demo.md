# AOP Live Demo Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a public-facing HTML page + Netlify function that shows standard AI vs AOP-enhanced output side-by-side using the Gemini API.

**Architecture:** Single HTML page (vanilla, no build step) calls a Netlify serverless function that proxies Gemini API requests. The function holds the API key and AOP system prompt server-side. Rate limiting via Netlify Blobs. 20 curated prompts identified by opaque IDs.

**Tech Stack:** Vanilla HTML/CSS/JS, marked.js (CDN), DOMPurify (CDN), Netlify Functions (ES modules), Netlify Blobs, Gemini API (REST)

**Spec:** `docs/superpowers/specs/2026-03-17-aop-live-demo-design.md`

---

## File Structure

```
/Users/sandbox/build/aop-demo/
├── index.html                      # Single-page demo (all HTML/CSS/JS)
├── netlify.toml                     # Netlify config
├── package.json                     # Minimal — only @netlify/blobs dependency
├── .gitignore                       # node_modules, .env
└── netlify/
    └── functions/
        └── aop-demo.mjs            # Serverless proxy (.mjs for ES modules)
```

---

## Chunk 1: Netlify Function (Backend)

### Task 1: Project scaffold + Netlify config

**Files:**
- Create: `netlify.toml`
- Create: `package.json`
- Create: `.gitignore`

- [ ] **Step 1: Create netlify.toml**

```toml
[build]
  functions = "netlify/functions"
  publish = "."

[functions]
  node_bundler = "esbuild"

[[redirects]]
  from = "/api/*"
  to = "/.netlify/functions/:splat"
  status = 200
```

- [ ] **Step 2: Create package.json**

```json
{
  "name": "aop-demo",
  "private": true,
  "dependencies": {
    "@netlify/blobs": "^8.0.0"
  }
}
```

- [ ] **Step 3: Create .gitignore**

```
node_modules/
.env
```

- [ ] **Step 4: Install dependencies**

Run: `cd /Users/sandbox/build/aop-demo && npm install`
Expected: node_modules created, lock file generated

- [ ] **Step 5: Initialize git, create GitHub repo, and commit**

```bash
cd /Users/sandbox/build/aop-demo
git init
git add netlify.toml package.json package-lock.json .gitignore
git commit -m "chore: scaffold Netlify project with blobs dependency"
```

Note: Before Task 6, the repo needs a GitHub remote and `netlify link` for Blobs to work locally. See Task 5B.

---

### Task 2: Serverless function — prompt map + Gemini proxy

**Files:**
- Create: `netlify/functions/aop-demo.mjs`

- [ ] **Step 1: Create the function with prompt map and AOP system prompt**

The function must contain:
1. A `PROMPTS` map (p01–p20 → full prompt text) — server-side only
2. A condensed `AOP_SYSTEM_PROMPT` string extracted from the spec (protocol block + core modes only: EXPLORE, BUILD, HARDEN, CHAOS). No MUTATE, no axioms, no fringe modes, no EVOLVE. Keep it under 500 tokens.
3. Request handler that:
   - Parses JSON body `{ id, mode }`
   - Validates `id` exists in PROMPTS map
   - Validates `mode` is "dry" or "aop"
   - Calls Gemini API via fetch (REST, not SDK — avoids dependency)
   - Returns `{ text }` or `{ error }`
   - Never leaks Gemini error details to client

```javascript
// AOP_PROMPT_VERSION: v3.3 — last synced 2026-03-17

const PROMPTS = {
  p01: "My kid won't eat vegetables. Give me a plan.",
  p02: "Write a bedtime story about a brave soccer goalie.",
  p03: "Draft a text to the other parents about carpool changes.",
  p04: "Plan snacks for 15 kids with nut allergies at a tournament.",
  p05: "Write a training outline for new correctional officers.",
  p06: "How do you de-escalate an inmate confrontation?",
  p07: "Explain how to troubleshoot a furnace that won't ignite.",
  p08: "Write a safety briefing for a concrete pour in winter.",
  p09: "Write a tagline for a mobile dog grooming business.",
  p10: "How do I price my services as a freelance photographer?",
  p11: "Explain the water cycle to a 5th grader.",
  p12: "Help me outline a persuasive essay on school uniforms.",
  p13: "Write a Python function to find duplicates in a list.",
  p14: "Design a REST API for a task management app.",
  p15: "Create a beginner workout plan for someone with bad knees.",
  p16: "What should I ask my doctor about a new medication?",
  p17: "Explain a 401k to someone who's never invested.",
  p18: "Help me make a budget for a family of four on $55k.",
  p19: "Write a best man speech for my brother who loves fishing.",
  p20: "Design a scavenger hunt for a 7-year-old birthday party.",
};

const AOP_SYSTEM_PROMPT = `You operate under the Adaptive Output Protocol (AOP). Before generating your response, classify the task into one of the core modes and output a one-line preamble.

Core Modes:
- EXPLORE (high diversity): maximize variation and creative discovery. Vary approach across regenerations.
- BUILD (medium diversity): implement reliably within established patterns. Extend existing patterns, don't reinvent.
- HARDEN (low diversity): deterministic, deployable, identical across regenerations. Match production exactly.
- CHAOS (maximum entropy): force cross-domain pattern transfer. Select a random concept from an unrelated domain and let its structure suggest the response structure.

Preamble format: ⚙ AOP: <MODE> — <one-line rationale>

After the preamble, provide your full response. The preamble is a classification aid — the response itself should be rich, complete, and directly useful.`;

const GEMINI_MODEL = "gemini-2.0-flash";
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

export default async (req, context) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "POST",
        "Access-Control-Allow-Headers": "Content-Type",
      },
    });
  }

  if (req.method !== "POST") {
    return Response.json({ error: "POST only" }, { status: 405 });
  }

  const { id, mode } = await req.json();

  if (!PROMPTS[id]) {
    return Response.json({ error: "Unknown prompt ID" }, { status: 400 });
  }
  if (mode !== "dry" && mode !== "aop") {
    return Response.json({ error: "Mode must be 'dry' or 'aop'" }, { status: 400 });
  }

  const apiKey = Netlify.env.get("GEMINI_API_KEY") ?? process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return Response.json({ error: "API key not configured" }, { status: 500 });
  }

  const body = {
    contents: [{ role: "user", parts: [{ text: PROMPTS[id] }] }],
  };

  if (mode === "aop") {
    body.systemInstruction = { parts: [{ text: AOP_SYSTEM_PROMPT }] };
  }

  const res = await fetch(`${GEMINI_URL}?key=${apiKey}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const err = await res.text();
    console.error("Gemini API error:", err);
    return Response.json({ error: "Something went wrong — please try again." }, { status: 502 });
  }

  const data = await res.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text || "(No response)";

  return Response.json({ text }, {
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Content-Type": "application/json",
    },
  });
};
```

- [ ] **Step 2: Commit**

```bash
git add netlify/functions/aop-demo.mjs
git commit -m "feat: add Gemini proxy function with prompt map and AOP system prompt"
```

---

### Task 3: Rate limiting via Netlify Blobs

**Files:**
- Modify: `netlify/functions/aop-demo.mjs`

- [ ] **Step 1: Add rate limiting before the Gemini call**

Add to the top of the function:
```javascript
import { getStore } from "@netlify/blobs";
```

Add rate-limit logic after input validation, before the Gemini call:

```javascript
  // Rate limiting via Netlify Blobs
  // Note: read-increment-write is not atomic — under high concurrency, some
  // requests may slip past the limit. Acceptable for a demo; not for billing.
  const store = getStore("aop-demo-ratelimit");
  const ip = context.ip || "unknown";
  const minuteBucket = `ip:${ip}:${Math.floor(Date.now() / 60000)}`;
  const dailyBucket = `global:${new Date().toISOString().slice(0, 10)}`;

  // Per-IP: 10 requests/minute
  const ipCount = parseInt(await store.get(minuteBucket) || "0", 10);
  if (ipCount >= 10) {
    return Response.json({ error: "Too many requests — try again in a minute." }, { status: 429 });
  }
  await store.set(minuteBucket, String(ipCount + 1), { metadata: { ttl: 90 } });

  // Global daily: 500 pairs = 1000 calls
  const dailyCount = parseInt(await store.get(dailyBucket) || "0", 10);
  if (dailyCount >= 1000) {
    return Response.json({ error: "Demo is resting — check back tomorrow." }, { status: 429 });
  }
  await store.set(dailyBucket, String(dailyCount + 1), { metadata: { ttl: 90000 } });
```

Note: Netlify Blobs does not natively support TTL on entries. The `metadata.ttl` is stored as metadata for a future cleanup script if needed. Minute-bucket keys accumulate but are small strings — at 10 req/IP/min, storage growth is negligible for a demo. If storage becomes a concern, add a scheduled function to purge old keys.

- [ ] **Step 2: Commit**

```bash
git add netlify/functions/aop-demo.mjs
git commit -m "feat: add rate limiting via Netlify Blobs (per-IP + daily cap)"
```

---

## Chunk 2: Frontend (HTML/CSS/JS)

### Task 4: Complete HTML page — structure, styles, all prompts, JS logic

**Files:**
- Create: `index.html`

- [ ] **Step 1: Create index.html — the COMPLETE file, no placeholders**

This is one task because the HTML file is self-contained. The builder writes everything in one pass: structure, all CSS, all 20 prompts in all 10 optgroups, full JS logic, footer content.

**HTML structure requirements:**
1. **Head:** meta tags, marked.js CDN, DOMPurify CDN, embedded `<style>` block
2. **Header:** "SideLineLabs" wordmark + "See the difference adaptive intelligence makes" headline + subtext
3. **Prompt selector:** `<select>` with all 10 `<optgroup>` categories (Parenting, Soccer Mom, Corrections, Blue Collar, Small Business, Student, Code, Health, Finance, Creative), 2 `<option>` each, `value` = prompt ID (p01–p20)
4. **Prompt preview:** `<div>` showing selected prompt text
5. **Generate button:** disabled until prompt selected
6. **Mobile tab toggle:** two buttons — "Standard AI" / "With AOP" — visible only below 768px
7. **Output grid:** two columns with headers and output bodies
8. **"Notice the difference?" message:** hidden until both outputs render
9. **Footer:** "What is AOP?" with 2-3 sentences (no trade secrets, keep it high-level like "AOP is an output protocol that helps AI organize its thinking before responding. It classifies tasks by type and applies structured reasoning, producing more diverse and useful results."), CTA link to sidelinelabs.org/developer, "Powered by SideLineLabs" text

**CSS requirements:**
- Dark theme: `#0f1117` bg, `#1a1f2e` card bg, `#f97316` accent, `#e2e8f0` text, `#94a3b8` muted text
- Desktop (768px+): `.output-grid` uses `display: grid; grid-template-columns: 1fr 1fr; gap: 24px`
- Mobile (<768px): `.output-grid` single column, `.tab-toggle` visible (hidden on desktop)
- AOP column: `box-shadow: 0 0 20px rgba(249,115,22,0.15)` subtle glow
- Dry column: `opacity: 0.85` slightly desaturated
- Output bodies: `max-height: 600px; overflow-y: auto` for independent scrolling
- Loading spinner: CSS-only pulsing dot animation using `@keyframes`
- Markdown output: styled `h1-h4`, `ul/ol`, `code`, `pre` (dark bg), `blockquote`, `table`
- `.error` class: red text for error messages
- `.hidden` class: `display: none`
- `.notice` class: centered text, subtle animation (fade-in)

**JavaScript requirements:**

1. **Sanitization setup at top:**
```javascript
marked.use({ breaks: true });
```

2. **Prompt selection:** On dropdown change, show preview text, enable Generate button

3. **Generate click — render each response independently as it arrives (NOT Promise.allSettled):**
```javascript
btn.addEventListener('click', () => {
  const id = select.value;
  if (!id) return;

  btn.disabled = true;
  btn.textContent = 'Generating...';
  dryOut.innerHTML = '<div class="spinner"></div>';
  aopOut.innerHTML = '<div class="spinner"></div>';
  notice.classList.add('hidden');
  let completed = 0;

  const callApi = (mode, outputEl) => {
    fetch('/api/aop-demo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, mode }),
    })
      .then(res => res.json())
      .then(data => {
        if (data.error) {
          outputEl.innerHTML = `<p class="error">${data.error}</p>`;
        } else {
          outputEl.innerHTML = DOMPurify.sanitize(marked.parse(data.text));
        }
      })
      .catch(err => {
        outputEl.innerHTML = '<p class="error">Request failed — please try again.</p>';
      })
      .finally(() => {
        completed++;
        if (completed === 2) {
          notice.classList.remove('hidden');
          btn.disabled = false;
          btn.textContent = 'Generate';
        }
      });
  };

  callApi('dry', dryOut);
  callApi('aop', aopOut);
});
```

4. **Mobile tab toggle:**
```javascript
tabToggle?.querySelectorAll('.tab').forEach(tab => {
  tab.addEventListener('click', () => {
    tabToggle.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    const show = tab.dataset.tab;
    document.querySelector('.dry-col').style.display = show === 'dry' ? '' : 'none';
    document.querySelector('.aop-col').style.display = show === 'aop' ? '' : 'none';
  });
});
```

**All 10 optgroups (copy exactly):**
```html
<optgroup label="Parenting">
  <option value="p01">My kid won't eat vegetables. Give me a plan.</option>
  <option value="p02">Write a bedtime story about a brave soccer goalie.</option>
</optgroup>
<optgroup label="Soccer Mom">
  <option value="p03">Draft a text to the other parents about carpool changes.</option>
  <option value="p04">Plan snacks for 15 kids with nut allergies at a tournament.</option>
</optgroup>
<optgroup label="Corrections">
  <option value="p05">Write a training outline for new correctional officers.</option>
  <option value="p06">How do you de-escalate an inmate confrontation?</option>
</optgroup>
<optgroup label="Blue Collar">
  <option value="p07">Explain how to troubleshoot a furnace that won't ignite.</option>
  <option value="p08">Write a safety briefing for a concrete pour in winter.</option>
</optgroup>
<optgroup label="Small Business">
  <option value="p09">Write a tagline for a mobile dog grooming business.</option>
  <option value="p10">How do I price my services as a freelance photographer?</option>
</optgroup>
<optgroup label="Student">
  <option value="p11">Explain the water cycle to a 5th grader.</option>
  <option value="p12">Help me outline a persuasive essay on school uniforms.</option>
</optgroup>
<optgroup label="Code">
  <option value="p13">Write a Python function to find duplicates in a list.</option>
  <option value="p14">Design a REST API for a task management app.</option>
</optgroup>
<optgroup label="Health">
  <option value="p15">Create a beginner workout plan for someone with bad knees.</option>
  <option value="p16">What should I ask my doctor about a new medication?</option>
</optgroup>
<optgroup label="Finance">
  <option value="p17">Explain a 401k to someone who's never invested.</option>
  <option value="p18">Help me make a budget for a family of four on $55k.</option>
</optgroup>
<optgroup label="Creative">
  <option value="p19">Write a best man speech for my brother who loves fishing.</option>
  <option value="p20">Design a scavenger hunt for a 7-year-old birthday party.</option>
</optgroup>
```

- [ ] **Step 2: Commit**

```bash
git add index.html
git commit -m "feat: add complete demo page with prompt selector, side-by-side output, mobile tabs"
```

---

## Chunk 3: Deploy + Test

### Task 5B: Link Netlify site (required before local Blobs testing)

- [ ] **Step 1: Create GitHub repo and push**

```bash
cd /Users/sandbox/build/aop-demo
gh repo create bamussel23/aop-demo --private --source=. --push
```

- [ ] **Step 2: Link to Netlify**

Run: `cd /Users/sandbox/build/aop-demo && netlify init`

Select: Create & configure a new site, link to the GitHub repo.

- [ ] **Step 3: Set environment variable on Netlify**

Run: `netlify env:set GEMINI_API_KEY <key>`

- [ ] **Step 4: Commit any Netlify config changes**

```bash
git add -A && git commit -m "chore: link Netlify site" || echo "nothing to commit"
```

---

### Task 6: Local testing with Netlify CLI

**Prerequisite:** Task 5B must be complete (Netlify linked) for Blobs to work locally.

- [ ] **Step 1: Install Netlify CLI if not present**

Run: `npm install -g netlify-cli` (or check `netlify --version`)

- [ ] **Step 2: Set local env var for testing**

Create `.env` in project root (already in .gitignore):
```bash
cd /Users/sandbox/build/aop-demo && echo "GEMINI_API_KEY=<key>" > .env
```

Note: `netlify dev` loads `.env` automatically with CLI >= 17. The function also has a `process.env` fallback for local dev where `Netlify.env.get()` may not be populated.

- [ ] **Step 3: Start local dev server**

Run: `cd /Users/sandbox/build/aop-demo && netlify dev`
Expected: Server at http://localhost:8888

- [ ] **Step 4: Manual smoke test**

1. Open http://localhost:8888
2. Select a prompt from the dropdown — verify preview appears
3. Click Generate — verify both columns populate independently (first response renders before second)
4. On mobile viewport (Chrome DevTools) — verify tab toggle works
5. Verify AOP output includes the `⚙ AOP:` preamble line
6. Verify output columns scroll independently when content is long
7. Rate limit test: rapid-click Generate 11+ times — verify 429 response
   - Note: In local dev, `context.ip` may be `undefined` so all requests share the "unknown" bucket. This is expected behavior locally.

- [ ] **Step 5: Commit any fixes from testing**

```bash
git add -A
git commit -m "fix: adjustments from local smoke testing"
```

---

### Task 7: Deploy to production

- [ ] **Step 1: Deploy**

Run: `cd /Users/sandbox/build/aop-demo && netlify deploy --prod`
Expected: Live URL returned

- [ ] **Step 2: Verify production**

Open the live URL, run same smoke test as Task 6 Step 4. Rate limiting should work correctly in production (real IPs).

- [ ] **Step 3: Commit deploy URL**

```bash
git add -A
git commit -m "docs: add deploy URL" || echo "nothing to commit"
```

---

## Chunk 4: Reference Card

### Task 8: Create reference card

**Files:**
- Create: `/Users/sandbox/harden/obsidian/obsidian/SideLineLabs/Reference-Cards/AOP-Live-Demo-Reference.md`

- [ ] **Step 1: Write reference card**

```markdown
---
title: AOP Live Demo Reference
created: 2026-03-17
tags:
  - reference-card
  - aop
  - demo
---

# AOP Live Demo

## Quick Reference

| Field | Value |
|-------|-------|
| URL | <deploy-url> |
| Repo | /Users/sandbox/build/aop-demo/ (GitHub: bamussel23/aop-demo) |
| Function | netlify/functions/aop-demo.mjs |
| API | Gemini 2.0 Flash (REST) |
| Rate Limit | 10/IP/min, 500 pairs/day global |
| AOP Prompt Version | v3.3 (synced 2026-03-17) |

## Prompts

20 curated (p01–p20), 10 categories. Server-side only — client sends IDs.

Categories: Parenting, Soccer Mom, Corrections, Blue Collar, Small Business, Student, Code, Health, Finance, Creative.

## Architecture

Browser → Netlify Function → Gemini API
- API key in Netlify env vars (GEMINI_API_KEY)
- AOP system prompt in function (trade secret, never exposed to client)
- Rate limiting via Netlify Blobs (per-IP minute bucket + global daily cap)
- XSS protection via DOMPurify on all rendered markdown

## Updating

- **Add/change prompts:** Edit PROMPTS map in aop-demo.mjs + add matching option to index.html dropdown
- **Update AOP prompt:** Edit AOP_SYSTEM_PROMPT in aop-demo.mjs, update AOP_PROMPT_VERSION comment
- **Adjust rate limits:** Edit threshold constants in rate-limit section of aop-demo.mjs
- **Redeploy:** `cd /Users/sandbox/build/aop-demo && netlify deploy --prod`
```

- [ ] **Step 2: Commit**

```bash
cd /Users/sandbox && git add harden/obsidian/obsidian/SideLineLabs/Reference-Cards/AOP-Live-Demo-Reference.md
git commit -m "docs: add AOP Live Demo reference card"
```
