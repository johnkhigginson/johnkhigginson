---
title: Merchandising app for a food manufacturer
summary: Field teams log store visits, photos, and shelf counts on their phones. The office gets daily reports, and admins can ask an AI assistant about the data.
role: Developer
year: "2023 to 2026"
order: 3
diagram: merchandising
---

## The problem

A food manufacturer's field teams visit stores every working day to restock and check the shelves. The office needed to know who visited which store, what was on the shelf, and what needed attention. It needed that without calling people at the end of the day.

## What it does

- **Visits with photos.** Each visit starts and ends with a photo taken in the app.
- **Shelf counts.** Field staff record stock before they leave, and every visit keeps its own count.
- **Routes and supervisors.** Stores belong to routes. Notes from the field reach the right supervisor in the app, by email, or by push.
- **Daily reports.** The day's stops roll into one report. If nobody sends it, the app sends it that evening.
- **Data for forecasting.** Admins can export the visit data for forecasting work.

## Asking the data a question

In December 2026 I built a connector that lets admins ask Claude about the app's data in plain language. An admin can ask which shelves looked low this week, then look at the photos from those visits.

It uses the Model Context Protocol, an open standard for connecting AI assistants to other systems. It has 11 tools, and all of them are read-only. Claude can look up stores, visits, counts, notes, and photos. It can't change any of them.

- **Admins only.** Each admin signs in and approves their own connection.
- **Checked on every request.** When someone is deactivated or loses their admin role, their access ends.
- **Reviewed before release.** The connector went through a security review, and the fixes went in before it shipped. All 187 of the app's automated tests passed.

## Changing it while people depend on it

Field teams use this app on their daily routes, so a bad release would interrupt their work.

- **Test stores.** Admins can practice on a test store. Nothing recorded there reaches reports or alerts.
- **Staged features.** New features start with admins. They open to everyone after they've been tried on real visits.
- **Careful data changes.** Database changes add to what's there, and they go out before the code that needs them.
