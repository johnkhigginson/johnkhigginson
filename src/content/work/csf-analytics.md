---
title: CSF Analytics
summary: A SaaS platform for financial and insurance advisors that I built alone, from an empty project to production in six and a half months.
role: Sole engineer
stack: [C#, Blazor Server, ASP.NET Core, SQL Server, Stripe]
year: "2026"
order: 4
group: smartly-done
link: https://mycsfanalytics.com
linkLabel: mycsfanalytics.com
---

## What it does

CSF Analytics is a financial planning platform for financial and insurance advisors.

## What I built

- Blazor Server on ASP.NET Core, with Entity Framework Core on SQL Server.
- Stripe subscription billing and ASP.NET Core Identity with JWT auth.
- A pipeline that reads insurance carrier illustration PDFs and turns them into structured data. It detects which of five carriers produced a document from its content, and it filters out pages before they reach the model so long documents cost less to process.
- GitHub Actions CI/CD, including a move from Windows IIS hosting to Linux partway through the project.

## Hardening

Before launch I ran a dedicated security pass: endpoint rate limiting, CSRF and XSS sanitization at render time, cryptographically secure reset codes, account lockout, reCAPTCHA that fails closed if the provider is down, and removal of an endpoint that had been accepting unauthenticated submissions.
