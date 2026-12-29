import { defineCollection, z } from "astro:content";
import { glob } from "astro/loaders";

const work = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/work" }),
  schema: z.object({
    title: z.string(),
    summary: z.string(),
    role: z.string(),
    stack: z.array(z.string()),
    year: z.string(),
    order: z.number(),
    group: z.enum(["smartly-done", "independent"]),
    logo: z.literal("smartlydone-blue").optional(),
    link: z.string().url().optional(),
    linkLabel: z.string().optional(),
    draft: z.boolean().default(false),
    diagram: z.enum(["agent-flow"]).optional(),
    flow: z.array(z.object({ title: z.string(), text: z.string() })).optional(),
  }),
});

export const collections = { work };
