# Fullscreen to New Workspace

A GNOME Shell extension that makes Maximize behave like macOS full screen.

- Maximizing a window, or making it full screen (F11), moves it to a new
  workspace next to the current one and hides the top bar.
- Restoring or closing it takes you back to the workspace it came from.
- A window that is already alone on its workspace stays there; only the top bar
  is hidden.

Works on GNOME 48 to 51.

## Install

    make install

Log out and back in, then the first time only:

    gnome-extensions enable fullscreen-workspace@david-ramsden

`make uninstall` turns it off and removes it.

## Test

    make test

Opens real windows in a separate, invisible GNOME session with its own settings.
Needs Python 3 with GTK 3 bindings (`python3-gi`, `gir1.2-gtk-3.0`).

GitHub Actions runs the same tests on every supported GNOME version on each push.

## License

Copyright (C) 2026 David Ramsden. Licensed under the GNU General Public License,
version 2 or (at your option) any later version. See `LICENSE`.
