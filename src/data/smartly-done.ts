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
    { name: "Forms", text: "One form service for our clients' websites.", href: "https://forms.smartlydone.com" },
    { name: "Shop", text: "Self-serve online stores, with many stores on one shared system.", href: "https://shop.smartlydone.com" },
    { name: "Sites", text: "An AI-native site builder. A person reviews AI edits before they publish.", href: "https://sites.smartlydone.com" },
    { name: "Widgets", text: "Website widgets for businesses, including Google and Facebook reviews and social feeds.", href: "https://widgets.smartlydone.com" },
    { name: "Consent", text: "A cookie consent banner for any website, added with one small snippet.", href: "https://consent.smartlydone.com" },
    { name: "Social", text: "Plan, schedule, and publish social posts for your brands.", href: "https://social.smartlydone.com" },
    { name: "Uptime", text: "Website, server, SSL, and domain monitoring, with alerts by email and Google Chat.", href: "https://uptime.smartlydone.com" },
    { name: "Growth", text: "Local search ranking maps and Google AI Overview checks.", href: "https://growth.smartlydone.com" },
    { name: "Domains", text: "Manage your domains and view, change, and check their DNS records.", href: "https://domains.smartlydone.com" },
    { name: "Tasks", text: "Our task tracker, with a documented API so other tools can work with it." },
    { name: "Account", text: "One sign-in for the whole suite, with organizations, members, and invites.", href: "https://account.smartlydone.com" },
  ],
};
