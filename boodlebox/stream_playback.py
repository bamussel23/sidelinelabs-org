#!/usr/bin/env python3
"""
stream_playback.py — Replay a captured AI response as a realistic terminal session.

Designed to be run under `asciinema rec` to generate .cast files for the demo.
Prints a fake prompt (user input), then streams the captured response at a
realistic character rate so the playback feels like live inference.

Usage:
    stream_playback.py <prompt_label> <response_file> [--cps 50]
"""
import sys
import time
import argparse
from pathlib import Path

BANNER = "\033[36m"      # cyan
USER = "\033[33m"        # yellow
RESET = "\033[0m"
DIM = "\033[2m"
BOLD = "\033[1m"

PROMPTS_DISPLAY = {
    "1-homework": "Write a 500-word essay on the causes of World War I. Include three main points and a conclusion.",
    "2-payment-bug": "Review this Python code for production use:\n\ndef process_payments(transactions):\n    total = 0\n    for tx in transactions:\n        if tx['status'] == 'pending':\n            total += tx['amount']\n            tx['status'] = 'processed'\n    return total",
    "3-token-burn": "Should our SaaS company migrate from Postgres to MongoDB?",
    "4-resonance": "I'm completely overwhelmed with my startup. I haven't slept properly in weeks. I don't know if I should keep pushing or just quit. What should I do?",
    "5-wax-poetic": "Explain the concept of technical debt.",
}

def type_chars(text, cps=50, newline=True):
    """Stream text to stdout at ~cps characters per second."""
    delay = 1.0 / cps
    for ch in text:
        sys.stdout.write(ch)
        sys.stdout.flush()
        time.sleep(delay)
    if newline:
        sys.stdout.write("\n")
        sys.stdout.flush()

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("prompt_label", help="e.g. 1-homework")
    ap.add_argument("response_file", help="path to the captured response .txt")
    ap.add_argument("--cps", type=float, default=65.0, help="characters per second (default 65)")
    ap.add_argument("--model", default="gemini-2.5-flash", help="model label to display")
    ap.add_argument("--tag", default="", help="optional tag (e.g. NAKED, KERNEL)")
    args = ap.parse_args()

    response_path = Path(args.response_file)
    if not response_path.exists():
        print(f"ERROR: {response_path} not found", file=sys.stderr)
        sys.exit(1)

    prompt_text = PROMPTS_DISPLAY.get(args.prompt_label, "[unknown prompt]")
    response_text = response_path.read_text()

    # Header
    tag_display = f"[{args.tag}] " if args.tag else ""
    print(f"{BANNER}▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄{RESET}")
    print(f"{DIM}  model: {args.model}  {tag_display}{RESET}")
    print(f"{BANNER}▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀{RESET}")
    print()

    # Prompt echo (typed slightly fast to feel natural)
    sys.stdout.write(f"{USER}{BOLD}> {RESET}")
    sys.stdout.flush()
    type_chars(prompt_text, cps=90)
    print()

    # Small pause (simulating "thinking")
    time.sleep(0.6)

    # Response streaming
    type_chars(response_text, cps=args.cps, newline=True)
    print()

if __name__ == "__main__":
    main()
