---
title: The field app behind a bread company's daily store routes
summary: Harper's Homemade drivers and merchandisers use it at every store stop to clock in with a photo, count what's on the shelf, flag problems, and send the day's report to their supervisors.
role: Sole developer
stack: [C#, ASP.NET Core, EF Core, SQL Server, Web Push, Postmark]
year: "2023 to 2026"
order: 3
group: smartly-done
flow:
  - title: Clock in
    text: The driver opens the stop and takes a photo. The visit is logged against their route.
  - title: Count the shelf
    text: Stock for each bread, freshness tags by bake day, and anything pulled off the shelf.
  - title: Flag problems
    text: Notes and out-of-stock alerts go straight to the route's supervisors by push or email.
  - title: Clock out
    text: A second photo closes the visit and saves the counts with it.
  - title: Send the report
    text: The day's stops roll into one report. If nobody sends it, the app does at 9 PM.
---

## The problem

Harper's Homemade sells bread through grocery stores, and its drivers and merchandisers visit those stores every day to restock shelves and pull old loaves. The office needed to know who visited which store, what was on the shelf, and what needed attention, without chasing people by phone at the end of the day.

## What I built

- **Photo-verified visits.** Clock in and clock out each take a photo from the phone's camera. Photos are shrunk on the device before upload and served only to people allowed to see that store.
- **Routes and assignments.** Stores belong to routes, and a store can sit on more than one. Drivers are assigned by route, and each route has supervisors who get its alerts.
- **Freshness tracking.** Each bake day has a tag color, and bread comes off the shelf a week after delivery. The app stores bake dates and works out colors and pull dates in code, which is covered by unit tests.
- **Field data.** Every visit records stock counts, tag counts, pulls, and stockouts. Admins export it as a CSV that feeds a forecasting pipeline.
- **The nightly report.** A background job sends any unsent report at 9 PM. If the server was down at 9, it catches up as soon as it starts.
- **Notifications.** In-app, email, and web push, with each person choosing how they want to hear about things.

## Changing it safely while people depend on it

Drivers use this app every working day, so changes can't break their routes. Most of my recent work has been about making change safe:

- **Test stores.** Admins can mark a store as a test store and work it like a driver would. Database-level filters hide test stores and everything recorded at them from reports, summaries, and the nightly job, so test data never reaches a real supervisor. If a page forgets to opt in, test data stays hidden, which is the safe way to fail.
- **Staged features.** New features ship turned off for everyone but admins, then get switched on from an admin page once they've been tried in the field.
- **Careful data changes.** Database migrations only add things and go out before the code that uses them. Deleting a store or route archives it, so history and exports stay intact.
- **A security and data-integrity pass** across the app, plus an upgrade to .NET 10, before the latest release.
