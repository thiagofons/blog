import { OGImageRoute } from "astro-og-canvas";
import { getCollection } from "astro:content";
import { mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import sharp from "sharp";

const ogAssetDirectory = resolve(".astro/og-assets");
await mkdir(ogAssetDirectory, { recursive: true });

// Marca menor e mais proporcional à imagem de referência
const siteMark = Buffer.from(`
  <svg width="560" height="96" xmlns="http://www.w3.org/2000/svg">
    <rect width="96" height="96" fill="#f8f7f3" />
    <text
      x="48"
      y="52"
      fill="#1f1f1a"
      font-family="Lexend, Arial, sans-serif"
      font-size="60"
      font-weight="500"
      text-anchor="middle"
      dominant-baseline="middle"
    >T</text>
    <text
      x="124"
      y="52"
      fill="#ffffff"
      font-family="Lexend, Arial, sans-serif"
      font-size="42"
      font-weight="500"
      dominant-baseline="middle"
    >thiagofons.com</text>
  </svg>
`);

const siteMarkImage = await sharp(siteMark).resize(280, 48).png().toBuffer();

// Gradiente escuro mais forte na base e mais suave no topo
const gradientOverlay = Buffer.from(`
  <svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="og-fade" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#000000" stop-opacity="0.30" />
        <stop offset="45%" stop-color="#000000" stop-opacity="0.60" />
        <stop offset="100%" stop-color="#000000" stop-opacity="0.92" />
      </linearGradient>
    </defs>
    <rect width="1200" height="630" fill="url(#og-fade)" />
  </svg>
`);

const layoutSpacerPath = resolve(ogAssetDirectory, "layout-spacer.png");
await sharp({
  create: {
    width: 1,
    height: 1,
    channels: 4,
    background: { r: 0, g: 0, b: 0, alpha: 0 },
  },
})
  .png()
  .toFile(layoutSpacerPath);

async function applyCoverOverlay(sourcePath: string, postId: string) {
  const outputPath = resolve(
    ogAssetDirectory,
    `${postId.replaceAll("/", "-")}-overlay.png`,
  );

  await sharp(sourcePath)
    .resize(1200, 630, { fit: "cover", position: "centre" })
    .composite([
      {
        input: gradientOverlay,
        blend: "over",
      },
      {
        input: siteMarkImage,
        left: 72,
        top: 64,
        blend: "over",
      },
    ])
    .png()
    .toFile(outputPath);

  return outputPath;
}

const posts = (await getCollection("posts")).filter((post) => !post.data.draft);

const postPages = Object.fromEntries(
  await Promise.all(
    posts.map(async (post) => {
      const coverImage =
        post.data.coverImage && post.filePath
          ? resolve(dirname(post.filePath), post.data.coverImage)
          : undefined;

      const ogCoverImage = coverImage
        ? await applyCoverOverlay(coverImage, post.id)
        : undefined;

      return [
        `artigos/${post.id}`,
        {
          title: post.data.title,
          description: post.data.description,
          coverImage: ogCoverImage,
        },
      ];
    }),
  ),
);

const pages = {
  default: {
    title: "Thiago Fonseca",
    description:
      "Textos sobre sistemas, escrita e construção de produtos digitais.",
    coverImage: undefined,
  },
  ...postPages,
};

export const { getStaticPaths, GET } = await OGImageRoute({
  param: "route",
  pages,
  getImageOptions: (_path, page) => ({
    title: page.title,
    description: page.description,
    ...(page.coverImage
      ? {
          bgImage: {
            path: page.coverImage,
            fit: "fill" as const,
            position: "center" as const,
          },
          // Reduzido de 220 para 120 para evitar o corte da descrição na base
          logo: {
            path: layoutSpacerPath,
            size: [1, 120] as [number, number],
          },
        }
      : {
          border: { color: [186, 176, 154], width: 2, side: "block-end" },
        }),
    bgGradient: [
      [248, 247, 243],
      [225, 218, 198],
    ],
    padding: 72,
    font: {
      title: {
        color: page.coverImage ? [255, 255, 255] : [31, 31, 26],
        size: page.coverImage ? 56 : 70,
        lineHeight: 1.15,
        families: ["Lexend"],
      },
      description: {
        color: page.coverImage ? [215, 215, 215] : [86, 86, 79],
        size: page.coverImage ? 26 : 34,
        lineHeight: 1.35,
        families: ["Source Serif 4"],
      },
    },
    fonts: [
      "./node_modules/@fontsource/lexend/files/lexend-latin-500-normal.woff",
      "./node_modules/@fontsource/source-serif-4/files/source-serif-4-latin-500-normal.woff",
    ],
  }),
});
