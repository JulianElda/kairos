# kairos development tasks.
#
# This file names commands; docs/ARCHITECTURE.md describes the setup.

set shell := ["bash", "-euo", "pipefail", "-c"]

# List the recipes.
default:
    @just --list

# oxfmt, whole repo.
format:
    bun run format

# oxfmt without writing -- what CI runs.
format-check:
    bun run format -- --check

# oxlint, then eslint.
lint:
    bun run lint

# svelte-check.
check:
    bun run check

# vite build, with the Vercel adapter.
build:
    bun run build

# vitest. `run` is baked in: bare vitest watches on a TTY.
test *ARGS:
    bun run test -- run {{ARGS}}

# Everything CI runs, in CI's order.
ci: format-check lint check build test

# vite dev server.
dev:
    bun run dev

# Serve the production build.
preview:
    bun run preview

# Draw the weather icons, for the web app and the Plasma widget.
icons:
    bun icons/icon.build.ts

# Put the Plasma widget and its icons together in plasma/build.
plasma-build:
    rm -rf plasma/build
    cp -r plasma/package plasma/build
    cp -r icons-svg plasma/build/contents/icons

# --upgrade fails when the widget is not installed yet, and --install when it is.
#
# Install the Plasma widget for this user. It replaces the one from Nix.
plasma-install: plasma-build
    kpackagetool6 --type Plasma/Applet --upgrade plasma/build || kpackagetool6 --type Plasma/Applet --install plasma/build

# Remove what plasma-install installed.
plasma-uninstall:
    kpackagetool6 --type Plasma/Applet --remove io.julianelda.kairos

# Open the Plasma widget in a window, without installing it.
plasma-view *ARGS: plasma-build
    plasmoidviewer --applet plasma/build {{ARGS}}
