import { OGImageRoute } from "astro-og-canvas";
import { getCollection } from "astro:content";
import { mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import sharp from "sharp";

const ogAssetDirectory = resolve(".astro/og-assets");
await mkdir(ogAssetDirectory, { recursive: true });

const siteMark = Buffer.from(`
  <svg width="650" height="160" xmlns="http://www.w3.org/2000/svg">
    <rect width="160" height="160" fill="#f8f7f3" />
    <text
      x="80"
      y="84"
      fill="#1f1f1a"
      font-family="Lexend, Arial, sans-serif"
      font-size="108"
      font-weight="500"
      text-anchor="middle"
      dominant-baseline="middle"
    >T</text>
    <text
      x="196"
      y="84"
      fill="#ffffff"
      font-family="Lexend, Arial, sans-serif"
      font-size="54"
      font-weight="500"
      dominant-baseline="middle"
    >thiagofons.com</text>
  </svg>
`);
const siteMarkImage = await sharp(siteMark)
  .resize(325, 80)
  .png()
  .toBuffer();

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
        input: {
          create: {
            width: 1200,
            height: 630,
            channels: 4,
            background: { r: 0, g: 0, b: 0, alpha: 0.75 },
          },
        },
        blend: "over",
      },
      {
        input: siteMarkImage,
        left: 72,
        top: 72,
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
    ...(page.coverImage && {
      bgImage: {
        path: page.coverImage,
        fit: "fill" as const,
        position: "center" as const,
      },
      logo: {
        path: layoutSpacerPath,
        size: [1, 100] as [number, number],
      },
    }),
    bgGradient: [
      [248, 247, 243],
      [225, 218, 198],
    ],
    border: { color: [186, 176, 154], width: 2, side: "block-end" },
    padding: 72,
    font: {
      title: {
        color: page.coverImage ? [255, 255, 255] : [31, 31, 26],
        size: 70,
        lineHeight: 1.2,
        families: ["Lexend"],
      },
      description: {
        color: page.coverImage ? [240, 240, 240] : [86, 86, 79],
        size: 34,
        lineHeight: 1.45,
        families: ["Source Serif 4"],
      },
    },
    fonts: [
      "./node_modules/@fontsource/lexend/files/lexend-latin-500-normal.woff",
      "./node_modules/@fontsource/source-serif-4/files/source-serif-4-latin-500-normal.woff",
    ],
  }),
});
