#!/usr/bin/env python3
"""
capture_ollama.py — Capture naked gemma4 vs AOP-trained sll-e4b outputs for the Boodlebox demo.

Uses local ollama API directly (http://localhost:11434). No external dependencies.
Saves outputs with per-call timing metadata to enable realistic asciinema playback.
"""
import json
import time
import urllib.request
import urllib.error
from pathlib import Path

OUT_DIR = Path("/Users/sandbox/flood/boodlebox-demo/outputs-ollama")
OLLAMA_URL = "http://localhost:11434/api/generate"

MODELS = {
    "naked": "gemma4:e4b",        # Google's open-source Gemma — the naked baseline
    "kernel": "sll-e4b:latest",    # Same base + AOP trained into weights
}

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

def call_ollama(model, prompt, timeout=300):
    """Call ollama generate API and return (text, elapsed_seconds)."""
    payload = json.dumps({
        "model": model,
        "prompt": prompt,
        "stream": False,
    }).encode("utf-8")

    req = urllib.request.Request(
        OLLAMA_URL,
        data=payload,
        headers={"Content-Type": "application/json"},
    )

    start = time.time()
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        elapsed = time.time() - start
        return data.get("response", ""), elapsed
    except urllib.error.HTTPError as e:
        elapsed = time.time() - start
        return f"ERROR: HTTP {e.code}: {e.read().decode('utf-8', errors='replace')}", elapsed
    except Exception as e:
        elapsed = time.time() - start
        return f"ERROR: {e}", elapsed

def capture(prompt_id, prompt_text, label, model):
    out_path = OUT_DIR / label / f"{prompt_id}.txt"
    meta_path = OUT_DIR / label / f"{prompt_id}.meta.json"
    out_path.parent.mkdir(parents=True, exist_ok=True)

    print(f"  [{label:6}] {prompt_id:15} ({model})...", end="", flush=True)
    text, elapsed = call_ollama(model, prompt_text)

    if text.startswith("ERROR:"):
        print(f" FAILED: {text[:120]}")
        return None

    out_path.write_text(text)
    meta = {
        "prompt_id": prompt_id,
        "label": label,
        "model": model,
        "elapsed_seconds": round(elapsed, 2),
        "char_count": len(text),
        "approx_tokens": len(text) // 4,
        "chars_per_sec": round(len(text) / elapsed, 1) if elapsed > 0 else 0,
    }
    meta_path.write_text(json.dumps(meta, indent=2))
    print(f" {elapsed:5.1f}s, {len(text):5d} chars (~{len(text)//4} tok)")
    return meta

def main():
    print(f"Models: naked={MODELS['naked']}  kernel={MODELS['kernel']}")
    print(f"Prompts: {len(PROMPTS)}")
    print(f"Output:  {OUT_DIR}/")
    print()

    results = []

    print("=== NAKED (gemma4:e4b) ===")
    for pid, prompt in PROMPTS.items():
        meta = capture(pid, prompt, "naked", MODELS["naked"])
        if meta:
            results.append(meta)

    print()
    print("=== KERNEL (sll-e4b — AOP trained) ===")
    for pid, prompt in PROMPTS.items():
        meta = capture(pid, prompt, "kernel", MODELS["kernel"])
        if meta:
            results.append(meta)

    summary_path = OUT_DIR / "summary.json"
    summary_path.write_text(json.dumps(results, indent=2))
    print()
    print(f"Summary written to {summary_path}")
    print(f"Captured {len(results)}/{len(PROMPTS)*2} prompts successfully")

    # Print comparison table
    if len(results) > 0:
        print()
        print(f"{'Prompt':<18} {'Naked chars':>12} {'Kernel chars':>14} {'Ratio':>8}")
        print("-" * 60)
        by_prompt = {}
        for r in results:
            by_prompt.setdefault(r["prompt_id"], {})[r["label"]] = r
        for pid in PROMPTS.keys():
            n = by_prompt.get(pid, {}).get("naked", {})
            k = by_prompt.get(pid, {}).get("kernel", {})
            n_chars = n.get("char_count", 0)
            k_chars = k.get("char_count", 0)
            ratio = f"{n_chars/k_chars:.1f}x" if k_chars > 0 else "-"
            print(f"{pid:<18} {n_chars:>12} {k_chars:>14} {ratio:>8}")

if __name__ == "__main__":
    main()
