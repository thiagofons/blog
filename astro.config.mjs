import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";

export default defineConfig({
  site: "https://thiagofons.com",
  integrations: [mdx(), sitemap()],
  markdown: {
    remarkRehype: {
      footnoteLabel: "Referências",
      footnoteBackLabel: "Voltar ao conteúdo",
    },
    shikiConfig: {
      theme: "github-light",
    },
  },
});
