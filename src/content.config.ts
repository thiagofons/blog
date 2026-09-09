import { glob } from "astro/loaders";
import { defineCollection, z } from "astro:content";

const posts = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/posts" }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.coerce.date(),
    coverImage: z.string().optional(),
    draft: z.boolean().default(false),
    libraryRefs: z.array(z.string()).default([]),
  }),
});

const libraryType = z.enum(["link", "artigo", "album", "filme", "podcast", "livro", "video", "wiki", "outro"]);

const library = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/library" }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    type: libraryType.optional(),
    url: z.string().url().optional(),
    coverUrl: z.string().url().optional(),
    coverImage: z.string().optional(),
    creator: z.string().optional(),
    status: z.enum(["consumindo", "concluido", "revisitar"]).optional(),
    rating: z.number().min(1).max(5).optional(),
    relatedPosts: z.array(z.string()).default([]),
    tags: z.array(z.string()).default([]),
    date: z.coerce.date(),
    draft: z.boolean().default(false),
  }),
});

export const collections = { posts, library };
