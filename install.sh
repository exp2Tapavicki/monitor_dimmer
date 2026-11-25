#!/usr/bin/env bash
# Install (or update) the extension for the current user.
set -euo pipefail
cd "$(dirname "$0")"
UUID=$(sed -nE 's/.*"uuid": *"([^"]+)".*/\1/p' metadata.json)
DEST="$HOME/.local/share/gnome-shell/extensions/$UUID"
mkdir -p "$DEST"
cp metadata.json extension.js "$DEST/"
echo "Installed to $DEST"
echo "Log out and back in so GNOME Shell picks it up, then run:"
echo "  gnome-extensions enable $UUID"
