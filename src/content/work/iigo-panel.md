---
title: IIGO Panel redesign
summary: An open source contribution. I redesigned the whole interface of a self-hosted IIS control panel and added a live dashboard and app pool management.
role: Open source contributor
stack: [C#, Blazor, CSS]
year: "2026"
order: 5
group: independent
link: https://github.com/iigo-panel/iigo-panel
linkLabel: github.com/iigo-panel/iigo-panel
---

## The project

IIGO Panel is an open source control panel for managing IIS on Windows Server, built with ASP.NET and Blazor.

## What I contributed

- **A full redesign.** A new app shell with grouped sidebar navigation, a top bar, and light and dark themes. I built a shared set of page headers, cards, status badges, and empty and loading states, then moved every IIS, system, admin, and account page onto them.
- **A live dashboard** with charts and IIS status counts.
- **Application pool management.** Adding and deleting pools, an expanded details page with a reload button, and a view of the applications running in each pool.

All of it is merged upstream.
