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
    "AI systems built around your business",
    "Hosting",
    "ADA compliance",
    "Digital marketing: SEO, PPC, content, email, and social",
  ],
  products: [
    { name: "Forms", text: "One form service for our clients' websites." },
    { name: "Shop", text: "Self-serve online stores, with many stores on one shared system.", href: "https://shop.smartlydone.com" },
    { name: "Tasks", text: "Our task tracker, with a documented API so other tools can work with it." },
    { name: "Account", text: "One sign-in for the whole suite, with organizations, members, and invites." },
    { name: "Sites", text: "An AI-native site builder. A person reviews AI edits before they publish." },
  ],
};
