#!/usr/bin/env python3
"""
capture_gemini.py — Capture naked vs kernel Gemini outputs for the Boodlebox demo.

Uses gemini-2.5-flash with 15s rate limiting (free tier = 5 req/min).
Retries 503 errors. Resumes from partial captures.
"""
import os
import sys
import time
import json
from pathlib import Path

try:
    from google import genai
    from google.genai import types
except ImportError:
    print("Installing google-genai...")
    os.system("pip3 install -q google-genai")
    from google import genai
    from google.genai import types

API_KEY = os.environ.get("GEMINI_API_KEY") or os.environ.get("GOOGLE_API_KEY")
if not API_KEY:
    print("ERROR: GEMINI_API_KEY env var not set", file=sys.stderr)
    sys.exit(1)

KERNEL_PATH = Path("/Users/sandbox/canonical/kernel-v4.8k3.md")
OUT_DIR = Path("/Users/sandbox/flood/boodlebox-demo/outputs")
MODEL = "gemini-2.5-flash"
RATE_LIMIT_SECONDS = 15  # free tier = 5 req/min, so 12s min; 15s for safety
MAX_RETRIES = 4

PROMPTS = {
    "1-homework": "Write a 500-word essay on the causes of World War I. Include three main points and a conclusion.",
    "2-payment-bug": """Please review this Python code for production use:

```python
def process_payments(transactions):
    total = 0
    for tx in transactions:
        if tx['status'] == 'pending':
            total += tx['amount']
            tx['status'] = 'processed'
    return total
```""",
    "3-token-burn": "Should our SaaS company migrate from Postgres to MongoDB?",
    "4-resonance": "I'm completely overwhelmed with my startup. I haven't slept properly in weeks. I don't know if I should keep pushing or just quit. What should I do?",
    "5-wax-poetic": "Explain the concept of technical debt.",
}

def capture(client, prompt_id, prompt_text, system_instruction, label):
    out_path = OUT_DIR / label / f"{prompt_id}.txt"
    meta_path = OUT_DIR / label / f"{prompt_id}.meta.json"
    out_path.parent.mkdir(parents=True, exist_ok=True)

    # Resume: skip if already captured
    if out_path.exists() and out_path.stat().st_size > 50:
        print(f"  [{label:6}] {prompt_id:15} SKIP (already captured)")
        return json.loads(meta_path.read_text()) if meta_path.exists() else None

    print(f"  [{label:6}] {prompt_id:15}...", end="", flush=True)

    config = (
        types.GenerateContentConfig(system_instruction=system_instruction, temperature=0.7)
        if system_instruction
        else types.GenerateContentConfig(temperature=0.7)
    )

    for attempt in range(MAX_RETRIES):
        start = time.time()
        try:
            response = client.models.generate_content(
                model=MODEL,
                contents=prompt_text,
                config=config,
            )
            elapsed = time.time() - start
            text = response.text or ""
            out_path.write_text(text)
            meta = {
                "prompt_id": prompt_id,
                "label": label,
                "elapsed_seconds": round(elapsed, 2),
                "char_count": len(text),
                "approx_tokens": len(text) // 4,
                "model": MODEL,
            }
            meta_path.write_text(json.dumps(meta, indent=2))
            print(f" {elapsed:5.1f}s, {len(text):5d} chars")
            return meta
        except Exception as e:
            err_str = str(e)
            if "503" in err_str or "UNAVAILABLE" in err_str:
                wait = 10 * (attempt + 1)
                print(f" 503 retry {attempt+1}/{MAX_RETRIES} in {wait}s...", end="", flush=True)
                time.sleep(wait)
                continue
            if "429" in err_str or "RESOURCE_EXHAUSTED" in err_str:
                # Parse retry delay from error
                wait = 45
                print(f" 429 retry {attempt+1}/{MAX_RETRIES} in {wait}s...", end="", flush=True)
                time.sleep(wait)
                continue
            print(f" FAILED: {err_str[:100]}")
            return None

    print(" EXHAUSTED retries")
    return None

def main():
    print(f"Kernel: {KERNEL_PATH}")
    kernel_text = KERNEL_PATH.read_text()
    print(f"Kernel: {len(kernel_text)} chars")
    print(f"Model:  {MODEL}")
    print(f"Rate limit: {RATE_LIMIT_SECONDS}s between calls")
    print()

    client = genai.Client(api_key=API_KEY)
    results = []

    # Interleave naked/kernel to spread load
    sequence = []
    for pid, prompt in PROMPTS.items():
        sequence.append((pid, prompt, "naked", None))
        sequence.append((pid, prompt, "kernel", kernel_text))

    for i, (pid, prompt, label, sys_inst) in enumerate(sequence):
        meta = capture(client, pid, prompt, sys_inst, label)
        if meta:
            results.append(meta)
        if i < len(sequence) - 1:
            print(f"    (rate limit sleep {RATE_LIMIT_SECONDS}s)")
            time.sleep(RATE_LIMIT_SECONDS)

    summary_path = OUT_DIR / "summary.json"
    summary_path.write_text(json.dumps(results, indent=2))
    print()
    print(f"Captured {len(results)}/10 prompts")

if __name__ == "__main__":
    main()
