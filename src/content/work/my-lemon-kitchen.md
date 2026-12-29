---
title: My Lemon Kitchen
summary: A meal planning and cookbook app that I built, with a public recipe blog and a Blogger importer.
role: Sole engineer
stack: [Next.js, React, TypeScript, Prisma, SQL Server, Tailwind CSS, Gemini]
year: "2026"
order: 8
group: independent
link: https://mylemonkitchen.com
linkLabel: mylemonkitchen.com
draft: false
---

## What it does

My Lemon Kitchen keeps a household's recipes, tracks what is in the pantry, plans the week, and builds a grocery list from the gap between the two. A cookbook can also be published as a public recipe blog that needs no login.

## What I built

I started it on March 29, 2026, and the first working version had auth, recipes, pantry, meal plans, and CI/CD.

- Recipes with ingredient lists, units, tags, photos, servings scaling, and a print view. Import from a URL, a photo, or a document.
- A pantry per household, and receipt scanning to add items in bulk.
- Meal plans, and grocery lists that subtract what the pantry already covers.
- A "What can I make" view that ranks recipes against the pantry.
- Households as the sharing boundary, with email invites. Cookbooks can add collaborators from other households.
- A public blog with per-recipe pages, RSS, comments, and follower email notifications.
- An importer that moves an existing Blogger blog over, from the live feed or an offline export.
- An admin area with user management, support impersonation, and audit logs.
- Gemini for photo recipe parsing, receipt scanning, and ingredient extraction, with per-user rate limits and a per-user toggle.
- Cloudflare Turnstile on signup and sign-in, an installable PWA, and Google and Apple sign-in.

## Deployment

A push to `main` runs a GitHub Actions deploy. It builds beside the live site and swaps over only if the build succeeds. A failed build leaves the live site untouched.
