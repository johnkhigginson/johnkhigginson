// Content for the case study diagrams. Drawn by src/components/SpotlightFlow.astro.
export type IconName =
  | "camera" | "shelf" | "note" | "data" | "report" | "export" | "chat" | "lock"
  | "phone" | "calendar" | "gauge" | "layout" | "people" | "heart";

export interface DiagramNode { icon: IconName; title: string; text?: string }
export interface Stage { label: string; main?: boolean; nodes: DiagramNode[] }
/** flow: data moves on. sync: both ways. read: look only. */
export interface Link { label: string; kind: "flow" | "sync" | "read" }
export interface Lane { title?: string; stages: Stage[]; links: Link[] }
export interface Diagram { caption: string; lanes: Lane[] }

export const spotlightDiagrams: Record<string, Diagram> = {
  merchandising: {
    caption:
      "Top: a store visit sends photos, counts, and notes into the app, which feeds reports, alerts, and an export for forecasting. Bottom: an admin asks Claude a question, and the read-only connector looks up the answer in the same visit data.",
    lanes: [
      {
        title: "From the store to the office",
        stages: [
          {
            label: "In the store",
            nodes: [
              { icon: "camera", title: "Photos", text: "Taken at the start and end of each visit." },
              { icon: "shelf", title: "Shelf counts", text: "Saved with the visit." },
              { icon: "note", title: "Notes", text: "Anything the office should know." },
            ],
          },
          {
            label: "The app",
            main: true,
            nodes: [{ icon: "data", title: "App and database", text: "Stores, routes, visits, and photos in one place." }],
          },
          {
            label: "At the office",
            nodes: [
              { icon: "report", title: "Daily report", text: "Sent that evening if nobody sends it first." },
              { icon: "people", title: "Alerts", text: "In the app, by email, or by push." },
              { icon: "export", title: "Export", text: "Visit data for forecasting." },
            ],
          },
        ],
        links: [
          { label: "Saves", kind: "flow" },
          { label: "Sends", kind: "flow" },
        ],
      },
      {
        title: "Asking the data a question",
        stages: [
          {
            label: "Admin",
            nodes: [{ icon: "chat", title: "Asks Claude", text: "For example, which shelves looked low this week." }],
          },
          {
            label: "Connector",
            main: true,
            nodes: [{ icon: "lock", title: "Checks, then looks up", text: "Confirms the person is still an admin on every request." }],
          },
          {
            label: "Same app",
            nodes: [{ icon: "data", title: "Visit data and photos", text: "Claude can read them. It can't change them." }],
          },
        ],
        links: [
          { label: "Signs in", kind: "flow" },
          { label: "Read only", kind: "read" },
        ],
      },
    ],
  },

  advisor: {
    caption:
      "A carrier document goes into the import. Code reads the layouts it knows, and an AI model is the fallback for the rest. The values are checked, then used in the client's plan and PDF report.",
    lanes: [
      {
        stages: [
          {
            label: "Document",
            nodes: [{ icon: "note", title: "Carrier PDF", text: "The import works out which carrier it came from." }],
          },
          {
            label: "Import",
            main: true,
            nodes: [
              { icon: "layout", title: "Known layout", text: "Read directly by code." },
              { icon: "chat", title: "New layout", text: "An AI model reads only the pages that matter." },
            ],
          },
          {
            label: "Plan",
            nodes: [
              { icon: "data", title: "Structured values", text: "Year by year, ready to compare." },
              { icon: "report", title: "Client report", text: "Exported as a PDF." },
            ],
          },
        ],
        links: [
          { label: "Upload", kind: "flow" },
          { label: "Checked", kind: "flow" },
        ],
      },
    ],
  },

  breeding: {
    caption:
      "Records save on the phone first and sync both ways with the owner's account when there's a connection. When the owner asks, an AI model reads a mare's history and writes a summary.",
    lanes: [
      {
        stages: [
          {
            label: "On the phone",
            main: true,
            nodes: [
              { icon: "phone", title: "Log it in the barn", text: "Saves with or without a signal." },
              { icon: "calendar", title: "Calendar", text: "Past events and predicted heats." },
            ],
          },
          {
            label: "Online",
            nodes: [{ icon: "data", title: "Owner's account", text: "Mares, cycles, breeding, and pregnancy checks." }],
          },
          {
            label: "On request",
            nodes: [{ icon: "chat", title: "AI summary", text: "Likely next heat, timing, and anything unusual." }],
          },
        ],
        links: [
          { label: "Syncs", kind: "sync" },
          { label: "Read only", kind: "read" },
        ],
      },
    ],
  },

  health: {
    caption:
      "Top: nutrition, exercise, weight, and mindset tracking come together in one app. Bottom: the project went from a collaborator's prototype to the full app, then through review on both app stores.",
    lanes: [
      {
        title: "What goes in",
        stages: [
          {
            label: "Tracked daily",
            nodes: [
              { icon: "shelf", title: "Nutrition" },
              { icon: "gauge", title: "Exercise and weight" },
              { icon: "heart", title: "Mindset reflections" },
            ],
          },
          {
            label: "One app",
            main: true,
            nodes: [{ icon: "phone", title: "Daily health tracking", text: "One place for all of it." }],
          },
        ],
        links: [{ label: "Logs", kind: "flow" }],
      },
      {
        title: "How it got to the stores",
        stages: [
          { label: "Start", nodes: [{ icon: "layout", title: "Prototype", text: "A collaborator's first version and wireframes." }] },
          { label: "Build", main: true, nodes: [{ icon: "phone", title: "Full app", text: "Subscription, free trial, and account deletion." }] },
          { label: "Launch", nodes: [{ icon: "people", title: "Both app stores", text: "Through review and release." }] },
        ],
        links: [
          { label: "Built out", kind: "flow" },
          { label: "Submitted", kind: "flow" },
        ],
      },
    ],
  },

  panel: {
    caption:
      "The panel reads the server's sites, app processes, and system health. One shared set of layout pieces presents them on the live dashboard and the management pages.",
    lanes: [
      {
        stages: [
          {
            label: "The server",
            nodes: [
              { icon: "layout", title: "Sites and apps", text: "What's running and what's stopped." },
              { icon: "gauge", title: "System health", text: "CPU, memory, and network." },
            ],
          },
          {
            label: "Shared design",
            main: true,
            nodes: [{ icon: "layout", title: "One set of parts", text: "Navigation, headers, cards, and status badges, in light and dark." }],
          },
          {
            label: "Screens",
            nodes: [
              { icon: "gauge", title: "Live dashboard", text: "Refreshes every 2 seconds." },
              { icon: "report", title: "Management pages", text: "Add, remove, and inspect." },
            ],
          },
        ],
        links: [
          { label: "Reads", kind: "flow" },
          { label: "Shows", kind: "flow" },
        ],
      },
    ],
  },
};
