// Single source for /resume (shown as "Background").
// Numbers still being confirmed are left out here rather than shown as placeholders.

export const resume = {
  name: "John K Higginson",
  headline: "Co-owner and engineering lead at Smartly Done",
  contact: [
    { label: "Ammon, Idaho" },
    { label: "john@smartlydone.com", href: "mailto:john@smartlydone.com" },
    { label: "johnkhigginson@gmail.com", href: "mailto:johnkhigginson@gmail.com" },
    { label: "smartlydone.com", href: "https://smartlydone.com" },
    { label: "johnkhigginson.com", href: "https://johnkhigginson.com" },
    { label: "github.com/johnkhigginson", href: "https://github.com/johnkhigginson" },
    { label: "linkedin.com/in/johnkhigginson", href: "https://linkedin.com/in/johnkhigginson" },
  ],
  summary:
    "I co-own Smartly Done and lead its engineering. I scope the work with the client, design the system, and ship it. I have 7 years of building production software, with client work in healthcare, real estate, financial services, ecommerce, and government. In 2026 I designed a self-hosted system where a team of AI agents works behind credential brokers and a human approval gate, and built most of the Smartly Done product suite.",
  aiWork: [
    {
      lead: "Multi-agent operations platform.",
      text: "I designed and built a self-hosted system that runs a team of AI agents for product, client, and coordination work. Each has its own charter, workspace, and status file. One web app gives me a chat with each agent and a card to approve or deny gated actions.",
    },
    {
      lead: "Agents never hold credentials.",
      text: "Root-owned brokers for file transfers, databases, DNS, and deploys hold the secrets. A write needs human approval of the exact command, checked inside the broker. Database reads are rolled back, writes take a backup first, and DNS changes can be undone. Agents treat files, web pages, and tool output as data and stop on embedded instructions.",
    },
    {
      lead: "Production AI data connector.",
      text: "I connected our internal agency tools and client reporting data to Claude, secured with identity verification and access tokens.",
    },
    {
      lead: "Agent skill suite.",
      text: "I write and version about twelve production Claude agent skills for analytics, tag management, PageSpeed, support, billing, and site audits. The analytics reporting skill is read-only with a read-only credential, so it cannot change the roughly 600 client analytics and tag accounts it reads.",
    },
    {
      lead: "LLM document extraction.",
      text: "I turned insurance carrier illustration PDFs into structured data, detecting which of five carriers produced each one and filtering pages to cut token spend.",
    },
  ],
  experience: [
    {
      company: "Smartly Done (also Manwaring Web Solutions)",
      place: "Idaho Falls, ID",
      descriptor: "One company that uses either name, depending on product and region. A digital agency that has served 1,300+ clients across 48 states and internationally.",
      roles: [
        {
          title: "Co-owner and Engineering Lead",
          dates: "August 2022 to Present",
          bullets: [
            "I built four multi-tenant products in the Smartly Done suite in October and November 2026: forms, online stores, a task tracker, and the sign-in service behind them. Paying customers use them now.",
            "I also worked on Sites, our AI-native site builder, and built the deploy broker that builds, deploys, and health-checks each release.",
            "I own the technical side of client projects, from scoping through launch and support, usually as the only engineer on the project.",
            "I built CSF Analytics, a SaaS platform for financial and insurance advisors, solo from start to launch in 6.5 months.",
            "I'm the sole developer of the field app a bread company's drivers use at every store stop.",
            "I fixed a scaling failure on a national equipment dealer's platform, where a nightly catalog sync was overloading the database.",
            "I manage a cross-functional team of 12 and stay hands-on for the hardest technical work.",
          ],
        },
        {
          title: "Full stack developer",
          dates: "April 2020 to August 2022",
          bullets: [
            "I built client web projects with a small team, plus background services for MLS data and internal SEO tools.",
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
          bullets: ["I wrote and debugged firmware for embedded devices assembled in house."],
        },
      ],
    },
  ],
  projects: [
    {
      name: "IIGO Panel",
      link: "https://github.com/iigo-panel/iigo-panel",
      linkLabel: "github.com/iigo-panel/iigo-panel",
      text: "Open source contribution. I redesigned the interface of a self-hosted IIS control panel and added a live dashboard and application pool management. Merged upstream.",
    },
    {
      name: "Mares Nest",
      text: "A breeding management SaaS I built solo, start to launch in under two months, with AI cycle prediction and anomaly detection.",
    },
    {
      name: "Fortify Optimal Health",
      link: "https://apps.apple.com/us/app/fortify-optimal-health/id6759353708",
      linkLabel: "App Store",
      moreLinks: [{ url: "https://play.google.com/store/apps/details?id=com.fortifyoptimalhealth.app", label: "Google Play" }],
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
