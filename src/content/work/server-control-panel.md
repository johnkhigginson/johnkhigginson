---
title: Open source server control panel
summary: An open source contribution. I redesigned the interface of a self-hosted server control panel and added a live dashboard.
role: Open source contributor
year: "2026"
order: 5
diagram: panel
---

## The project

This is an open source panel for managing websites and the server they run on. Its maintainer started it in 2023, and I contributed a redesign and new features in 2026.

## The redesign

The old navigation was one long list, page titles didn't match, and there was no dark mode. I planned the work as a visual change and moved one group of pages at a time.

- **A new shell.** Grouped navigation, a top bar, and light and dark themes.
- **Shared parts.** One set of page headers, cards, status badges, and empty and loading states.
- **Every section.** The site, system, admin, and account pages all moved to the new design.

## New features

- **Live dashboard.** Charts for CPU, memory, and network refresh every 2 seconds, next to counts of running and stopped sites.
- **Management pages.** People can add, remove, and inspect the app processes behind their sites.

All of it is merged upstream.
