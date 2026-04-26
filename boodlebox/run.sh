#!/bin/bash
# run.sh — Start the Boodlebox demo page in a local browser.
# Browsers block file:// from loading .cast files cross-directory,
# so we serve via Python's built-in HTTP server.

cd "$(dirname "$0")"

PORT=8765
URL="http://localhost:$PORT/index.html"

# Kill any stale server already holding the port
EXISTING=$(lsof -ti:$PORT 2>/dev/null)
if [ -n "$EXISTING" ]; then
    echo "Killing stale server on port $PORT (PID $EXISTING)..."
    echo "$EXISTING" | xargs kill -9 2>/dev/null
    sleep 1
fi

echo "═══════════════════════════════════════════════════════"
echo "  BoodleBox × SideLineLabs — Demo Server"
echo "═══════════════════════════════════════════════════════"
echo "  URL:   $URL"
echo "  Dir:   $(pwd)"
echo "  Stop:  Ctrl+C"
echo "═══════════════════════════════════════════════════════"
echo ""

# Open the browser after a short delay
(sleep 1 && open "$URL") &

# Serve the current directory
python3 -m http.server "$PORT"
