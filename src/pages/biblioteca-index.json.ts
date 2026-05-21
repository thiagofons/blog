import type { APIContext } from "astro";
import { getCollection } from "astro:content";

const VALID_LIBRARY_TYPES = new Set(["link", "artigo", "album", "filme", "podcast", "livro", "outro"]);

export async function GET(_context: APIContext) {
  const library = (await getCollection("library"))
    .filter((entry) => !entry.data.draft)
    .sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());

  const index = library.map((entry) => {
    const folderType = entry.id.split("/")[0]?.toLowerCase();
    const inferredType = folderType && VALID_LIBRARY_TYPES.has(folderType) ? folderType : "link";

    return {
      slug: entry.id,
      title: entry.data.title,
      description: entry.data.description,
      type: entry.data.type ?? inferredType,
    url: entry.data.url,
    coverImage: entry.data.coverImage,
    creator: entry.data.creator,
    status: entry.data.status,
    rating: entry.data.rating,
    date: entry.data.date.toISOString(),
    tags: entry.data.tags ?? [],
    body: (entry.body ?? "")
      .replace(/^---[\s\S]*?\n---\n?/, "")
      .replace(/[#*`\[\]()>_~|\\]/g, "")
      .replace(/\n+/g, " ")
      .replace(/\s+/g, " ")
      .trim(),
    };
  });

  return new Response(JSON.stringify(index), {
    headers: { "Content-Type": "application/json" },
  });
}
