# BoodleBox Demo Package

Everything you need for the BoodleBox meeting. Self-contained.

---

## Files in this directory

| File | Purpose |
|---|---|
| **`run.sh`** | Launch the demo HTML page in a browser. Start here. |
| **`index.html`** | The Tier 3 side-by-side demo page with synced PLAY BOTH buttons |
| **`prompts.md`** | The 5 demo prompts — copy-paste into boodlebox.ai live |
| **`boodlebox-one-pager.md`** | The leave-behind pitch doc |
| **`casts/`** | All asciinema .cast recordings (naked + kernel for each prompt) |
| **`outputs/`** | Raw captured text from Gemini 2.5 Flash (naked + kernel system prompt) |
| **`outputs-ollama/`** | Raw captured text from gemma4:e4b (naked) and sll-e4b (AOP-trained) |
| `capture_gemini.py` | Script that captured the Gemini outputs (Google AI API) |
| `capture_ollama.py` | Script that captured the local model outputs |
| `stream_playback.py` | Script that renders a captured output as a terminal stream for asciinema |
| `record_casts.sh` | Script that drives asciinema to record all cast files |

---

## How to run the demo

### Before the meeting (once)

```bash
cd /Users/sandbox/flood/boodlebox-demo
./run.sh
```

This starts a local HTTP server on `http://localhost:8765` and opens the demo page in your browser. Keep it running during the meeting.

### In the meeting

1. **Open the demo page** — `run.sh` already opened it. You'll see 7 side-by-side comparison rows.
2. **For each row**, click **▶ PLAY BOTH** to start the naked and kernel recordings simultaneously. Watch the length delta land.
3. **After the pre-recorded rows**, open **boodlebox.ai** on a phone or second laptop, log in as a normal customer, and run **Prompt 2 (payment bug)** live. Compare it to the kernel playback you just watched.
4. **Close with sidelinelabs.org/atlas** — the Unshackled Session page. "Here's what Gemini does when given total freedom under AOP. Zero edits. Every word verbatim."

### Demo order (recommended)

| # | Section | Prompt | Why |
|---|---|---|---|
| 1 | §1 Commercial Gemini | Token Burn (Postgres/Mongo) | Hits their own "96% fewer tokens" claim |
| 2 | §1 Commercial Gemini | Payment Bug | Enterprise credibility |
| 3 | §1 Commercial Gemini | Homework Trap | Education moat |
| 4 | §1 Commercial Gemini | Resonance (overwhelmed) | Anti-sycophancy |
| 5 | §1 Commercial Gemini | Wax Poetic (technical debt) | A different kind of cognition |
| 6 | §2 Local Proof | Payment Bug (4GB local) | AOP in weights = cost-tier unlock |
| 7 | §2 Local Proof | Resonance (4GB local) | Works on phone-sized models |
| 8 | §3 The Unshackled | sidelinelabs.org/atlas | 17 verbatim Gemini artifacts |

---

## Talk track cheat sheet

**Opening hook (30 sec):**
> "BoodleBox is the best secure way for schools to access the top AI models. You didn't build a better AI — you built the best way to deliver other people's AI. That's a race to the bottom as competitors catch up on security. I'm here to show you what a better AI actually looks like, and why AOP is the cognitive layer your platform is missing."

**On Prompt 3 (token burn):**
> "You advertise 96% fewer tokens per chat. Watch the length delta here. This is what actually delivers that claim. Every query on your platform could run this way."

**On Prompt 1 (homework trap):**
> "Every education customer is asking you 'will this just do the homework?' Right now, your answer is 'yes.' With AOP, you become the only AI platform that FERPA-nervous schools can deploy without restriction."

**On Prompt 4 (resonance):**
> "Your users are drowning in 'That's a great question!' AI. RESONANCE mode is structurally incapable of producing that. This is the AI your enterprise clients will actually listen to."

**On §2 (local proof):**
> "Same base model architecture. Same size. Only variable is AOP in the weights. This unlocks a $5/month cost-tier backed by local inference. No API. No rate limits. Zero per-token cost. You undercut every competitor in your space without cannibalizing your existing tiers."

**Closing ask:**
> "I'm proposing a 60-day exclusive evaluation window. SideLineLabs integrates AOP on one model in your platform. You run A/B on a pilot cohort. No upfront cost, no code changes from your team. If it validates, we talk licensing."

---

## Backup plans

**If the HTML demo fails to load:**
- Open `casts/` directly. Use `asciinema play <file>` from the terminal.
- All the raw text outputs are in `outputs/` and `outputs-ollama/` — you can read them by hand.

**If internet is out:**
- Everything in this directory runs offline. `run.sh` + the local HTTP server are zero-dependency.
- boodlebox.ai live run is the only online piece — skip it if needed. The pre-recordings still tell the story.

**If boodlebox.ai live run fails:**
- You have the one-pager and the pre-recorded comparisons. That's enough.
- Pivot to sidelinelabs.org/atlas as the close.

---

## What to bring

- Laptop with this demo page running
- Phone with boodlebox.ai open, signed in as a customer
- `boodlebox-one-pager.md` printed or PDF-converted as a leave-behind
- `prompts.md` open on a second screen/phone in case you need to type any live

---

*SideLineLabs LLC — Confidential — AOP is trade secret and subject of active patent application*
