#!/bin/bash
# record_casts.sh — Drive asciinema to record all demo casts.

set -e

DEMO_DIR="/Users/sandbox/flood/boodlebox-demo"
CAST_DIR="$DEMO_DIR/casts"
OUT_DIR="$DEMO_DIR/outputs"
OUT_OLLAMA="$DEMO_DIR/outputs-ollama"
PLAYBACK="python3 $DEMO_DIR/stream_playback.py"

mkdir -p "$CAST_DIR"

record_pair() {
    local prompt_id="$1"
    local tag="$2"
    local source_file="$3"
    local out_cast="$4"
    local model="$5"
    local cps="$6"

    if [ ! -f "$source_file" ] || [ ! -s "$source_file" ]; then
        echo "SKIP $(basename $out_cast) (source missing or empty)"
        return
    fi

    echo "REC  $(basename $out_cast)"
    asciinema rec -q --overwrite \
        -c "$PLAYBACK $prompt_id $source_file --model $model --tag $tag --cps $cps" \
        "$out_cast" 2>&1 | tail -2
}

echo "=== Recording Gemini casts ==="
for prompt in 1-homework 2-payment-bug 3-token-burn 4-resonance 5-wax-poetic; do
    record_pair "$prompt" "NAKED"  "$OUT_DIR/naked/$prompt.txt"  "$CAST_DIR/gemini-naked-$prompt.cast"  "gemini-2.5-flash" 65
    record_pair "$prompt" "KERNEL" "$OUT_DIR/kernel/$prompt.txt" "$CAST_DIR/gemini-kernel-$prompt.cast" "gemini-2.5-flash" 65
done

echo
echo "=== Recording Ollama (gemma4 vs sll-e4b) casts ==="
for prompt in 1-homework 2-payment-bug 3-token-burn 4-resonance 5-wax-poetic; do
    record_pair "$prompt" "NAKED_LOCAL"  "$OUT_OLLAMA/naked/$prompt.txt"  "$CAST_DIR/ollama-gemma4-$prompt.cast"   "gemma4:e4b"     45
    record_pair "$prompt" "AOP_TRAINED"  "$OUT_OLLAMA/kernel/$prompt.txt" "$CAST_DIR/ollama-sll-e4b-$prompt.cast"  "sll-e4b:latest" 45
done

echo
echo "=== Cast files ==="
ls -lh "$CAST_DIR"/*.cast 2>/dev/null || echo "(no casts yet)"
