---
title: CSF Analytics
summary: A SaaS platform for financial and insurance advisors that I built alone, from an empty project to production in six and a half months.
role: Sole engineer
year: "2026"
order: 4
link: https://mycsfanalytics.com
linkLabel: mycsfanalytics.com
---

## What it does

CSF Analytics is a financial planning platform for financial and insurance advisors.

## What I built

- The full application, from the user interface to the database.
- Subscription billing, user accounts, and secure sign-in.
- A pipeline that reads insurance carrier illustration PDFs and turns them into structured data. It detects which of five carriers produced a document from its content, and it filters out pages before they reach the model so long documents cost less to process.
- Automated build and deployment, including a move to new hosting partway through the project.

## Hardening

Before launch I ran a dedicated security pass: rate limits on endpoints, protection against cross-site scripting and request forgery, cryptographically secure reset codes, account lockout, bot protection that fails closed if the provider is down, and removal of an endpoint that had been accepting unauthenticated submissions.
