---
title: My Lemon Kitchen
summary: A meal planning and cookbook app that I built, with a public recipe blog and a Blogger importer.
role: Sole engineer
year: "2026"
order: 8
link: https://mylemonkitchen.com
linkLabel: mylemonkitchen.com
draft: false
---

## What it does

My Lemon Kitchen keeps a household's recipes, tracks what is in the pantry, plans the week, and builds a grocery list from the gap between the two. A cookbook can also be published as a public recipe blog that needs no login.

## What I built

I started it on March 29, 2026, and the first working version had sign-in, recipes, pantry, meal plans, and automated deployment.

- Recipes with ingredient lists, units, tags, photos, servings scaling, and a print view. Import from a URL, a photo, or a document.
- A pantry per household, and receipt scanning to add items in bulk.
- Meal plans, and grocery lists that subtract what the pantry already covers.
- A "What can I make" view that ranks recipes against the pantry.
- Households as the sharing boundary, with email invites. Cookbooks can add collaborators from other households.
- A public blog with per-recipe pages, RSS, comments, and follower email notifications.
- An importer that moves an existing Blogger blog over, from the live feed or an offline export.
- An admin area with user management, support impersonation, and audit logs.
- AI photo recipe parsing, receipt scanning, and ingredient extraction, with per-user rate limits and a per-user toggle.
- Bot protection on signup and sign-in, an app you can install on your phone, and Google and Apple sign-in.

## Deployment

Releases deploy automatically. Each one builds beside the live site and swaps over only if the build succeeds. A failed build leaves the live site untouched.
