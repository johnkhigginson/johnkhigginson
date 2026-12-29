// Single source for /resume (shown as "Background") and public/resume.pdf.
// It no longer mirrors the ATS resume document.
// Numbers still being confirmed are left out here rather than shown as placeholders.

export const resume = {
  name: "John K Higginson",
  headline: "Co-owner and engineering lead at Smartly Done",
  contact: [
    { label: "Ammon, Idaho" },
    { label: "johnkhigginson@gmail.com", href: "mailto:johnkhigginson@gmail.com" },
    { label: "smartlydone.com", href: "https://smartlydone.com" },
    { label: "johnkhigginson.com", href: "https://johnkhigginson.com" },
    { label: "github.com/johnkhigginson", href: "https://github.com/johnkhigginson" },
    { label: "linkedin.com/in/johnkhigginson", href: "https://linkedin.com/in/johnkhigginson" },
  ],
  summary:
    "I co-own Smartly Done and lead its engineering. I scope the work with the client, design the system, and ship it. I have 7 years of building production software, across 100+ client engagements in healthcare, real estate, financial services, ecommerce, and government. In 2026 I designed a self-hosted system that runs about 29 Claude agents behind credential brokers and a human approval gate, and built most of the Smartly Done product suite.",
  aiWork: [
    {
      lead: "Multi-agent operations platform.",
      text: "Designed and built a self-hosted system running about 29 Claude agents (product, client, and coordinator agents), each with its own charter, workspace, and status file. One web app runs every agent, with per-agent chat and approve or deny cards for gated actions.",
    },
    {
      lead: "Agents never hold credentials.",
      text: "Root-owned brokers for file transfers, databases, DNS, and deploys hold the secrets. Write actions need human approval keyed to a hash of the exact command and enforced inside the broker, so an agent cannot rephrase around the gate. Read-only database queries run in a rolled-back transaction, writes take a backup first, and DNS changes can be undone. Agents treat file, web, and tool content as data and stop on embedded instructions.",
    },
    {
      lead: "Production AI data connector.",
      text: "Exposed internal agency tooling and client reporting data to Claude, secured with identity verification and access tokens.",
    },
    {
      lead: "Agent skill suite.",
      text: "Author and version about twelve production Claude agent skills covering analytics, tag management, PageSpeed, support, billing, and site audits. Split analytics reporting into a read-only skill with a read-only credential, so analysis structurally cannot change the roughly 600 client analytics and tag accounts it reads.",
    },
    {
      lead: "LLM document extraction.",
      text: "Parsed insurance carrier illustration PDFs into structured data, with content-based carrier detection across five carriers and page pre-filtering to cut token spend.",
    },
  ],
  experience: [
    {
      company: "Smartly Done (also Manwaring Web Solutions)",
      place: "Idaho Falls, ID",
      descriptor: "One company that uses either name, depending on product and region. A digital agency that has served 1,300+ clients across 48 states and internationally.",
      roles: [
        {
          title: "Engineering Manager and Lead Developer",
          dates: "August 2022 to Present",
          bullets: [
            "Built four multi-tenant products in the Smartly Done suite as sole or primary engineer between October and November 2026, now used by paying customers: a form service for client sites, self-serve online stores on one shared system, a task tracker with a documented API, and the suite's sign-in and organization service.",
            "Built suite sign-in with protection against intercepted, forged, and replayed logins, sign-out across connected apps, and organizations, members, and invites.",
            "Worked on Sites, an AI-native site builder: structure-checked content, consistent design settings, the same controls for the visual editor and AI agents, and AI edits staged as change sets a person reviews before publishing.",
            "Built the suite's deployment setup, including a deploy broker that builds, deploys, and health-checks each release.",
            "Own the technical relationship on 100+ client engagements: scoping, architecture, implementation, launch, and support, usually as the only engineer on the project.",
            "Built and shipped CSF Analytics, a SaaS platform for financial and insurance advisors, solo from scaffold to production in 6.5 months: subscription billing, secure sign-in, and automated deployment. Ran its security hardening pass: rate limiting, cross-site scripting and request forgery protection, account lockout, fail-closed bot protection, and removal of an unauthenticated endpoint.",
            "Sole developer of the field operations app a bread company's drivers use at every store stop: photo-verified visits, stock and freshness counts, push and email alerts, and a nightly report job. Ship changes safely with admin-only test stores isolated at the database level, staged feature releases, and additive database changes.",
            "Resolved a production scaling failure on a national equipment dealer platform where a nightly catalog sync was overloading the database and triggering content republish storms. Moved the sync into a standalone job with a capped run time, removed blocking calls from the product path, and served inventory from a single cached read.",
            "Integrated payment, CRM, vacation rental, and data services, plus three MLS providers, including a full MLS platform migration and a later unification of two feeds into one property store with AI natural-language search.",
            "Manage a cross-functional team of 12 across development, design, digital marketing, and content, while staying the hands-on lead on the hardest technical work.",
          ],
        },
        {
          title: "Full stack developer",
          dates: "April 2020 to August 2022",
          bullets: [
            "Built concurrent client web projects with a small team, and reviewed implementation.",
            "Built background services for MLS data synchronization and internal SEO and Google Business Profile tooling.",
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
            "Wrote and debugged firmware for embedded devices assembled in house.",
          ],
        },
      ],
    },
  ],
  projects: [
    {
      name: "IIGO Panel",
      link: "https://github.com/iigo-panel/iigo-panel",
      linkLabel: "github.com/iigo-panel/iigo-panel",
      text: "Open source contribution. Delivered a full UI redesign (app shell, grouped navigation, light and dark themes, shared components), a live dashboard, and application pool management to a self-hosted IIS control panel. Merged upstream.",
    },
    {
      name: "Mares Nest",
      text: "Solo-built breeding management SaaS, scaffold to production in under two months, with AI cycle prediction and anomaly detection.",
    },
    {
      name: "Fortify Optimal Health",
      link: "https://apps.apple.com/us/app/fortify-optimal-health/id6759353708",
      linkLabel: "App Store",
      text: "Built and launched on the App Store and Google Play with a subscription paywall and free trial.",
    },
    {
      name: "My Lemon Kitchen",
      link: "https://mylemonkitchen.com",
      linkLabel: "mylemonkitchen.com",
      text: "Meal planning and cookbook app with a public recipe blog and a Blogger importer.",
    },
  ],
  skills: [
    {
      tier: "Languages and frameworks",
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
    { tier: "Also in use", items: "MongoDB, React Native and Expo, Stripe, GA4 and GTM APIs" },
  ],
  education: [
    { name: "Utah Valley University", detail: "B.S. Computer Science, 2022" },
    { name: "Google Data Analytics Certificate", detail: "2021" },
  ],
};
