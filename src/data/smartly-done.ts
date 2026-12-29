// Facts about the business, in one place. Used by the home page spotlight.
import { site } from "./site";

export const smartlyDone = {
  links: { home: site.smartlyDone, mws: site.mws },
  services: [
    "Web design",
    "Custom web development",
    "Ecommerce",
    "Umbraco CMS",
    "Custom programming",
    "Hosting",
    "ADA compliance",
    "Digital marketing: SEO, PPC, content, email, and social",
  ],
  products: [
    { name: "Forms", text: "One form API that serves our clients' websites." },
    { name: "Shop", text: "Self-serve online stores on a shared Medusa backend.", href: "https://shop.smartlydone.com" },
    { name: "Tasks", text: "Task tracking in .NET and Razor, with an OpenAPI 3.1 REST API." },
    { name: "Account", text: "Sign-in, organizations, members, and invites for the whole suite, on Keycloak." },
    {
      name: "Pandora",
      text: "An AI-native site builder. A person reviews AI edits before they publish.",
      credit: "Built with a teammate, who wrote most of it.",
    },
  ],
};
