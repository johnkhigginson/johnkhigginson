---
title: The Smartly Done product suite
summary: The products my company builds and runs. I built Forms, Shop, Tasks, and the suite's sign-in service, and worked on Sites, our site builder.
role: Sole engineer on four products, contributor on Sites
year: "2026"
order: 1
logo: smartlydone-blue
link: https://shop.smartlydone.com
linkLabel: shop.smartlydone.com
---

## What it is

Smartly Done is the company I co-own, and I lead its engineering. Besides the agency work, we build products our clients use directly. We built this suite in the fall of 2026, and it now has paying customers.

## What I built

I was the only engineer on these four:

- **Forms.** A multi-tenant form service for our clients' websites.
- **Shop.** Self-serve online stores. Many stores run on one shared system.
- **Tasks.** Our task tracker, rebuilt, with a documented API so other tools can work with it.
- **Account.** The sign-in and organization service the whole suite depends on. It guards against intercepted, forged, and replayed logins, and signing out reaches every connected app. It also handles organizations, members, and invites.

I also worked on **Sites**, our AI-native site builder. It checks content against a defined structure and keeps design consistent through shared style settings. People using the visual editor and AI agents make changes through the same controls. When AI makes an edit, the edit lands in a change set that a person reviews before it's published.

## Shipping it

Every product releases the same way. I built the deployment setup and a deploy broker that builds each release, deploys it, and health-checks it.

## Why we build our own

We run these products ourselves, so we live with every decision in them.
