# Installs for the current user; override EXTDIR to install elsewhere
UUID   := $(shell sed -n 's/.*"uuid": *"\([^"]*\)".*/\1/p' metadata.json)
EXTDIR ?= $(HOME)/.local/share/gnome-shell/extensions
DEST    = $(EXTDIR)/$(UUID)
FILES   = extension.js metadata.json stylesheet.css

.PHONY: help install uninstall test

help:
	@echo "make install    install or update the extension"
	@echo "make uninstall  turn it off and remove it"
	@echo "make test       run the tests in a separate, invisible GNOME session"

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
