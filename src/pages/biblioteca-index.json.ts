import type { APIContext } from "astro";
import { getCollection } from "astro:content";

const VALID_LIBRARY_TYPES = new Set(["link", "artigo", "album", "filme", "podcast", "livro", "video", "wiki", "outro"]);

function extractYouTubeId(rawUrl: string): string | undefined {
  try {
    const url = new URL(rawUrl);
    const host = url.hostname.replace(/^www\./, "").toLowerCase();

    if (host === "youtu.be") {
      const id = url.pathname.split("/").filter(Boolean)[0];
      return id || undefined;
    }

    if (host === "youtube.com" || host.endsWith(".youtube.com")) {
      if (url.pathname === "/watch") return url.searchParams.get("v") ?? undefined;

      const pathParts = url.pathname.split("/").filter(Boolean);
      if (pathParts[0] === "shorts" || pathParts[0] === "embed") return pathParts[1] || undefined;
    }
  } catch {
    return undefined;
  }

  return undefined;
}

async function resolveVimeoThumbnail(rawUrl: string): Promise<string | undefined> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);

  try {
    const endpoint = `https://vimeo.com/api/oembed.json?url=${encodeURIComponent(rawUrl)}`;
    const response = await fetch(endpoint, {
      signal: controller.signal,
      headers: {
        accept: "application/json",
      },
    });

    if (!response.ok) return undefined;
    const json = (await response.json()) as { thumbnail_url?: string };
    return json.thumbnail_url;
  } catch {
    return undefined;
  } finally {
    clearTimeout(timeout);
  }
}

async function resolveVideoCoverFromUrl(url: string): Promise<string | undefined> {
  const ytId = extractYouTubeId(url);
  if (ytId) return `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`;

  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, "").toLowerCase();
    if (host === "vimeo.com" || host.endsWith(".vimeo.com")) {
      return await resolveVimeoThumbnail(url);
    }
  } catch {
    return undefined;
  }

  return undefined;
}

function extractOgImage(html: string): string | undefined {
  const ogImageMatch = html.match(/<meta[^>]+property=["']og:image["'][^>]*content=["']([^"']+)["'][^>]*>/i);
  if (ogImageMatch?.[1]) return ogImageMatch[1];

  const twitterImageMatch = html.match(/<meta[^>]+name=["']twitter:image(?::src)?["'][^>]*content=["']([^"']+)["'][^>]*>/i);
  return twitterImageMatch?.[1];
}

async function resolveVideoCoverFromOg(url: string): Promise<string | undefined> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);

  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        "user-agent": "Mozilla/5.0 (compatible; ThiagoBlogBot/1.0)",
        accept: "text/html,application/xhtml+xml",
      },
    });

    if (!response.ok) return undefined;

    const html = await response.text();
    const image = extractOgImage(html);
    if (!image) return undefined;

    return new URL(image, url).toString();
  } catch {
    return undefined;
  } finally {
    clearTimeout(timeout);
  }
}

export async function GET(_context: APIContext) {
  const library = (await getCollection("library"))
    .filter((entry) => !entry.data.draft)
    .sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());

  const index = await Promise.all(
    library.map(async (entry) => {
      const folderType = entry.id.split("/")[0]?.toLowerCase();
      const inferredType = folderType && VALID_LIBRARY_TYPES.has(folderType) ? folderType : "link";
      const type = entry.data.type ?? inferredType;

      let coverImage = entry.data.coverUrl ?? entry.data.coverImage;
      if (!coverImage && type === "video" && entry.data.url) {
        coverImage = await resolveVideoCoverFromUrl(entry.data.url);
      }

      if (!coverImage && type === "video" && entry.data.url) {
        coverImage = await resolveVideoCoverFromOg(entry.data.url);
      }

      return {
        slug: entry.id,
        title: entry.data.title,
        description: entry.data.description,
        type,
        url: entry.data.url,
        coverImage,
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
    })
  );

  return new Response(JSON.stringify(index), {
    headers: { "Content-Type": "application/json" },
  });
}
