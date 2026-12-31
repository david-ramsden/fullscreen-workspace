#!/bin/bash
# Run the scenarios in a separate, invisible GNOME session with its own
# settings, so the desktop you're using isn't touched. Takes about a minute.
here=$(dirname "$(readlink -f "$0")")
src=${1:-$here/..}
uuid=$(sed -n 's/.*"uuid": *"\([^"]*\)".*/\1/p' "$src/metadata.json")

tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
exts=$tmp/data/gnome-shell/extensions
mkdir -p "$tmp"/{config,cache,state} "$exts/$uuid"; mkdir -m700 "$tmp/run"
cp "$src"/{extension.js,metadata.json,stylesheet.css} "$exts/$uuid/"
cp -r "$here/helper" "$exts/testhelper@local"

export here tmp uuid
env -u DISPLAY -u WAYLAND_DISPLAY -u DBUS_SESSION_BUS_ADDRESS \
    XDG_RUNTIME_DIR="$tmp/run" XDG_CONFIG_HOME="$tmp/config" \
    XDG_DATA_HOME="$tmp/data" XDG_CACHE_HOME="$tmp/cache" \
    XDG_STATE_HOME="$tmp/state" GSETTINGS_BACKEND=keyfile \
    XDG_CURRENT_DESKTOP=GNOME \
    dbus-run-session -- bash -c '
        gsettings set org.gnome.shell enabled-extensions "[\"testhelper@local\", \"$uuid\"]"
        gsettings set org.gnome.mutter dynamic-workspaces true
        gsettings set org.gnome.shell welcome-dialog-last-shown-version 99
        gnome-shell --headless --virtual-monitor 1280x720 --no-x11 \
            --wayland-display wltest >"$tmp/shell.log" 2>&1 &
        shell=$!
        sleep 4
        WAYLAND_DISPLAY=wltest GDK_BACKEND=wayland \
            timeout 240 python3 "$here/scenarios.py" "$uuid"
        status=$?
        kill $shell; wait $shell
        exit $status' 2>"$tmp/session.log"
status=$?

if grep -A5 'JS ERROR' "$tmp/shell.log"; then status=1; fi
if [ $status -ne 0 ]; then
    echo "--- shell log"; tail -n 60 "$tmp/shell.log"
    echo "--- session log"; tail -n 20 "$tmp/session.log"
fi
exit $status
