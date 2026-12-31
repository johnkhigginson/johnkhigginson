---
title: The Smartly Done product suite
summary: "The products my company builds and runs: Forms, Shop, Sites, Widgets, Consent, Social, Uptime, Growth, Domains, Tasks, and Account."
role: Engineer on the suite, contributor on Sites
year: "2026"
order: 1
logo: smartlydone-blue
link: https://shop.smartlydone.com
linkLabel: shop.smartlydone.com
---

## What it is

Smartly Done is the company I co-own, and I lead its engineering. Besides the agency work, we build products our clients use directly. We've been building out this suite, and paying customers use products in it.

## What I built

I built these four:

- **[Forms](https://forms.smartlydone.com).** A multi-tenant form service for our clients' websites.
- **[Shop](https://shop.smartlydone.com).** Self-serve online stores. Many stores run on one shared system.
- **Tasks.** Our task tracker, rebuilt, with a documented API so other tools can work with it.
- **[Account](https://account.smartlydone.com).** The sign-in and organization service the whole suite depends on. It guards against intercepted, forged, and replayed logins, and signing out reaches every connected app. It also handles organizations, members, and invites.

I also worked on **[Sites](https://sites.smartlydone.com)**, our AI-native site builder. It checks content against a defined structure and keeps design consistent through shared style settings. People using the visual editor and AI agents make changes through the same controls. When AI makes an edit, the edit lands in a change set that a person reviews before it's published.

## The rest of the suite

- **[Widgets](https://widgets.smartlydone.com).** Website widgets for businesses, including Google and Facebook reviews and social feeds.
- **[Consent](https://consent.smartlydone.com).** A cookie consent banner for any website, added with one small snippet.
- **[Social](https://social.smartlydone.com).** Plan, schedule, and publish social posts for your brands.
- **[Uptime](https://uptime.smartlydone.com).** Website, server, SSL, and domain monitoring, with alerts by email and Google Chat.
- **[Growth](https://growth.smartlydone.com).** Local search ranking maps and Google AI Overview checks.
- **[Domains](https://domains.smartlydone.com).** Manage your domains and view, change, and check their DNS records.

## Shipping it

We use a shared release process. I built the deployment setup and a deploy broker that builds a release, deploys it, and health-checks it.

## Why we build our own

We run these products ourselves, so we live with every decision in them.
