#!/bin/bash
# BlogStudio Launcher — ensures clean start
cd "$(dirname "$0")"

# Kill any stale Electron processes first
pkill -9 -f "electron.*BlogStudio" 2>/dev/null
sleep 1

echo "Starting BlogStudio..."
cd electron && npm start
