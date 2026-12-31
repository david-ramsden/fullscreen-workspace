# Fullscreen to New Workspace

A GNOME Shell extension that makes Maximize behave like macOS full screen.

- Maximizing a window, or making it full screen (F11), moves it to a new
  workspace next to the current one and hides the top bar.
- Restoring or closing it takes you back to the workspace it came from.
- A window that is already alone on its workspace stays there; only the top bar
  is hidden.

Tested on GNOME 48. Newer versions are listed in `metadata.json` but untested.

## Install

    dest=~/.local/share/gnome-shell/extensions/fullscreen-workspace@david-ramsden
    mkdir -p "$dest"
    cp extension.js metadata.json stylesheet.css "$dest"

Log out and back in, then:

    gnome-extensions enable fullscreen-workspace@david-ramsden
