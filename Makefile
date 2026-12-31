# Installs for the current user; override EXTDIR to install elsewhere
UUID   := $(shell sed -n 's/.*"uuid": *"\([^"]*\)".*/\1/p' metadata.json)
EXTDIR ?= $(HOME)/.local/share/gnome-shell/extensions
DEST    = $(EXTDIR)/$(UUID)
FILES   = extension.js metadata.json stylesheet.css
ZIP     = $(UUID).shell-extension.zip

.PHONY: help install uninstall test zip

help:
	@echo "make install    install or update the extension"
	@echo "make uninstall  turn it off and remove it"
	@echo "make test       run the tests in a separate, invisible GNOME session"
	@echo "make zip        build a zip for gnome-extensions install"

install:
	mkdir -p "$(DEST)"
	cp $(FILES) "$(DEST)/"
	@echo "Log out and back in to load it. First time only, then run:"
	@echo "  gnome-extensions enable $(UUID)"

uninstall:
	-gnome-extensions disable "$(UUID)"
	rm -rf "$(DEST)"

test:
	tests/run.sh

zip:
	rm -f "$(ZIP)"
	zip -X "$(ZIP)" $(FILES) LICENSE
