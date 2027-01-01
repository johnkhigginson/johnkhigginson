---
title: Analytics platform for financial advisors
summary: A web platform where financial and insurance advisors build client plans, turn carrier documents into usable data, and export reports.
role: Engineer
year: "2026"
order: 4
diagram: advisor
---

## What it does

Advisors use it to build a financial plan with a client. It covers retirement, life insurance needs, debt payoff, and cost comparisons. Clients can fill in their own details from a link, and the finished plan exports as a PDF.

## Reading carrier documents

Insurance carriers send illustrations as PDFs, and the layouts differ. I built an import that turns them into structured data.

- **It identifies the document.** The import works out the carrier from what the document says, not only from the file name.
- **Code goes first.** When it knows the layout, it reads the values directly, with no AI cost.
- **AI is the fallback.** For other layouts, it can send a model only the pages that matter.
- **The values are checked.** If the numbers from a direct read don't look right, the import doesn't use them.

## Accounts, billing, and security

I worked across the product, from the interface to the database, accounts, and subscription billing. A security pass came before launch. It covered rate limits, account lockout, password resets, and bot protection.
