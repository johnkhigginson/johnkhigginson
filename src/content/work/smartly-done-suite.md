---
title: The Smartly Done product suite
summary: The products my company builds and runs, shipped as container images. I built Forms, Shop, Tasks, and the suite's sign-in service, and helped build the site builder.
role: Sole engineer on four products, contributor on the site builder
stack: [TypeScript, C#, .NET, Postgres, Keycloak, Docker]
year: "2026"
order: 1
group: smartly-done
logo: smartlydone-blue
link: https://shop.smartlydone.com
linkLabel: shop.smartlydone.com
---

## What it is

Smartly Done is the company I co-own, and I lead its engineering. Alongside the agency work, we build products our clients use directly. We built this suite in the fall of 2026, and it now has paying customers.

## What I built

I was the only engineer on these four:

- **Forms.** A multi-tenant form API that serves our clients' websites.
- **Shop.** Self-serve, multi-store commerce running on one shared Medusa backend.
- **Tasks.** Our task tracker rebuilt in .NET and Razor, with a REST API documented in OpenAPI 3.1.
- **Account.** The sign-in and organization service the whole suite depends on. It uses Keycloak OIDC with PKCE, state and nonce checks, and back-channel logout, plus organizations, members, and invites. TypeScript, Drizzle, and Postgres.

I also worked on **Pandora**, our AI-native site builder, alongside a teammate who wrote most of it. Its content is schema-checked, its design runs on tokens, and the visual editor and an MCP server share one operations API. When AI makes an edit, the edit lands in a change set that a person reviews before it's published.

## Shipping it

Every product ships as a container image. I wrote the Docker and Compose deployments and built a deploy broker that builds each image, pushes it to GitHub Container Registry, deploys it, and health-checks the release.

## Why we build our own

We run these products ourselves, so we live with every decision in them.
