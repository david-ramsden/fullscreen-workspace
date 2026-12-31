# Fullscreen to New Workspace

A GNOME Shell extension that makes Maximize behave like macOS full screen.

- Maximizing a window, or making it full screen (F11), moves it to a new
  workspace next to the current one and hides the top bar.
- Restoring or closing it takes you back to the workspace it came from.
- A window that is already alone on its workspace stays there; only the top bar
  is hidden.

Works on GNOME 48 to 51.

## Install

Download the zip from the [latest release][release], then:

    gnome-extensions install --force fullscreen-workspace@david-ramsden.shell-extension.zip

Or, from a copy of this repository:

    make install

Log out and back in, then the first time only:

    gnome-extensions enable fullscreen-workspace@david-ramsden

[release]: https://github.com/david-ramsden/fullscreen-workspace/releases/latest

`make uninstall` turns it off and removes it.

## Test

    make test

Opens real windows in a separate, invisible GNOME session with its own settings.
Needs Python 3 with GTK 3 bindings (`python3-gi`, `gir1.2-gtk-3.0`).

GitHub Actions runs the same tests on every supported GNOME version on each push.

## Release

1. Set `version-name` in `metadata.json`, for example to `1.1`, and commit it.
2. Tag that commit. The tag's message becomes the release notes:

       git tag -a v1.1
       git push origin main v1.1

GitHub Actions checks the version, runs the tests and publishes the release.

## License

Copyright (C) 2026 David Ramsden. Licensed under the GNU General Public License,
version 2 or (at your option) any later version. See `LICENSE`.
