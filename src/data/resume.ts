// Single source for /resume and public/resume.pdf. Keep in step with the ATS resume doc.
// Numbers still being confirmed are left out here rather than shown as placeholders.

export const resume = {
  name: "John K Higginson",
  headline: "Full-stack engineer building production AI agent systems and multi-tenant SaaS",
  contact: [
    { label: "Ammon, ID (Remote)" },
    { label: "johnkhigginson@gmail.com", href: "mailto:johnkhigginson@gmail.com" },
    { label: "801-856-1567", href: "tel:+18018561567" },
    { label: "johnkhigginson.com", href: "https://johnkhigginson.com" },
    { label: "github.com/johnkhigginson", href: "https://github.com/johnkhigginson" },
    { label: "linkedin.com/in/johnkhigginson", href: "https://linkedin.com/in/johnkhigginson" },
  ],
  summary:
    "Engineer who scopes with the client, designs the system, and ships it. 7 years building production software and 5 years leading teams, across 100+ client engagements in healthcare, real estate, financial services, ecommerce, and government. In 2026, designed a self-hosted multi-agent system that runs about 29 Claude agents behind credential brokers and a human approval gate, and built most of a multi-tenant SaaS suite (forms, commerce, task tracking, sign-in) deployed as container images. Production depth in C# / .NET, TypeScript, Python, SQL Server, and Postgres.",
  aiWork: [
    {
      lead: "Multi-agent operations platform.",
      text: "Designed and built a self-hosted system running about 29 Claude Code agents (product, client, and coordinator agents), each with its own charter, workspace, and status file. A Python web app runs every agent through the Claude Agent SDK, with per-agent chat and approve or deny cards for gated actions.",
    },
    {
      lead: "Agents never hold credentials.",
      text: "Root-owned brokers for SFTP, SQL Server, Cloudflare, and deploys hold the secrets. Write actions need human approval keyed to a hash of the exact command and enforced inside the broker, so an agent cannot rephrase around the gate. Read-only SQL runs in a rolled-back transaction, writes take a backup first, and DNS changes can be undone. Agents treat file, web, and tool content as data and stop on embedded instructions.",
    },
    {
      lead: "Production MCP server.",
      text: "Exposed internal agency tooling and client reporting data to Claude, secured with Cloudflare Access JWT validation and bearer token auth.",
    },
    {
      lead: "Agent skill suite.",
      text: "Author and version about twelve production Claude agent skills covering analytics, tag management, PageSpeed, support, billing, and site audits. Split analytics reporting into a read-only skill with a read-only credential, so analysis structurally cannot change the roughly 600 client GA4 and GTM accounts it reads.",
    },
    {
      lead: "LLM document extraction.",
      text: "Parsed insurance carrier illustration PDFs into structured data, with content-based carrier detection across five carriers and page pre-filtering to cut token spend.",
    },
  ],
  experience: [
    {
      company: "Manwaring Web Solutions (Smartly Done)",
      place: "Idaho Falls, ID",
      descriptor: "A digital agency that has served 1,300+ clients across 48 states and internationally.",
      roles: [
        {
          title: "Engineering Manager and Lead Developer",
          dates: "August 2022 to Present",
          bullets: [
            "Built four multi-tenant products in the Smartly Done suite as sole or primary engineer between October and November 2026, now used by paying customers: a form API serving client sites, self-serve multi-store commerce on a shared Medusa backend, a .NET and Razor task tracker with an OpenAPI 3.1 REST API, and the suite's sign-in and organization service.",
            "Built suite identity on Keycloak OIDC with PKCE, state and nonce checks, back-channel logout, organizations, members, and invites (TypeScript, Drizzle, Postgres).",
            "Co-built Pandora, an AI-native site builder (TypeScript monorepo, Postgres): schema-checked content, design tokens, one operations API shared by the visual editor and an MCP server, and AI edits staged as change sets a person reviews before publishing.",
            "Moved suite deployment to containers: wrote Docker and Compose deployments and built a deploy broker that builds images, pushes them to GitHub Container Registry, deploys, and health-checks each release.",
            "Own the technical relationship on 100+ client engagements: scoping, architecture, implementation, launch, and support, usually as the only engineer on the project.",
            "Built and shipped CSF Analytics, a Blazor Server SaaS for financial and insurance advisors, solo from scaffold to production in 6.5 months: Stripe subscription billing, ASP.NET Core Identity with JWT auth, EF Core on SQL Server, GitHub Actions CI/CD. Ran its security hardening pass: rate limiting, CSRF and XSS sanitization, account lockout, fail-closed reCAPTCHA, and removal of an unauthenticated endpoint.",
            "Sole developer of the field operations app a bread company's drivers use at every store stop: photo-verified visits, stock and freshness counts, push and email alerts, and a nightly report job. Ship changes safely with admin-only test stores isolated by EF Core query filters, staged feature flags, and additive migrations (.NET 10, SQL Server).",
            "Resolved a production scaling failure on a national equipment dealer platform where a nightly catalog sync was stampeding SQL Server and triggering CMS republish storms. Moved the sync into a standalone CLI job with a capped run time, removed sync-over-async from the product path, and served inventory from a single cached read.",
            "Integrated Stripe, Copper CRM, Hostaway, Airtable, and three MLS providers, including a full MLS platform migration and a later unification of two feeds into one property store with Gemini-backed natural-language search.",
            "Manage a cross-functional team of 12 across development, design, digital marketing, and content, while staying the hands-on lead on the hardest technical work.",
          ],
        },
        {
          title: "Lead Developer",
          dates: "April 2020 to August 2022",
          bullets: [
            "Led a team of 3 developers across concurrent client builds on ASP.NET Core, setting technical direction and reviewing implementation.",
            "Built .NET worker services for MLS data synchronization and internal SEO and Google Business Profile tooling.",
          ],
        },
      ],
    },
    {
      company: "Gooch Engineering",
      place: "Orem, UT",
      roles: [
        {
          title: "Production Assistant",
          dates: "2019 to 2020",
          bullets: [
            "Performed data analysis supporting production decisions.",
            "Wrote and debugged C firmware for embedded devices assembled in house.",
          ],
        },
      ],
    },
  ],
  projects: [
    {
      name: "IIGO Panel",
      stack: "open source, C# / Blazor",
      text: "Contributed a full UI redesign (app shell, grouped navigation, light and dark themes, shared components), a live dashboard, and application pool management to a self-hosted IIS control panel. Merged upstream.",
    },
    {
      name: "Mares Nest",
      stack: "Next.js, TypeScript, Prisma, Gemini",
      text: "Solo-built breeding management SaaS, scaffold to production in under two months, with Gemini-backed cycle prediction and anomaly detection.",
    },
    {
      name: "Fortify Optimal Health",
      stack: "React Native, Expo, RevenueCat",
      text: "Built and launched on the App Store and Google Play with a subscription paywall and free trial.",
    },
  ],
  skills: [
    {
      tier: "Production",
      items: "C# / .NET (through .NET 10), ASP.NET Core, Blazor, Razor, TypeScript, Node.js, React, Next.js, Python, SQL Server, PostgreSQL, MySQL, Entity Framework Core, Drizzle, Prisma",
    },
    {
      tier: "AI and agents",
      items: "Claude Agent SDK, Claude Code, Model Context Protocol, Claude, Gemini, and OpenAI APIs, structured-output extraction, prompt-injection containment",
    },
    {
      tier: "Platform",
      items: "Docker and Compose, GitHub Actions, GitHub Container Registry, Linux and Windows IIS hosting, Cloudflare (Access, DNS), AWS (EC2, VPC, Route 53, Lambda, API Gateway, Amplify)",
    },
    {
      tier: "Identity and security",
      items: "Keycloak OIDC, ASP.NET Core Identity, JWT, TOTP two-factor, rate limiting, CSRF and XSS mitigation",
    },
    { tier: "Also production", items: "MongoDB, React Native and Expo, Stripe, GA4 and GTM APIs" },
    { tier: "Additional exposure", items: "GraphQL, Vue, Java, Kotlin" },
  ],
  education: [
    { name: "Utah Valley University", detail: "B.S. Computer Science, 2022" },
    { name: "Google Data Analytics Certificate", detail: "2021" },
  ],
};
