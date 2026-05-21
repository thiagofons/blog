# Thiago Blog

Blog estático em Astro com dois fluxos de conteúdo:

- `posts`: artigos autorais publicados em `/` e `/artigos/...`
- `library`: biblioteca pessoal com diferentes mídias em `/biblioteca`

## Requisitos

- Node.js 18+
- npm

## Rodando localmente

```bash
npm install
npm run dev
```

Acesse `http://localhost:4321`.

## Build de produção

```bash
npm run build
npm run preview
```

## Estrutura de conteúdo

- `src/content/posts/`: posts principais (um diretório por post)
- `src/content/library/`: biblioteca multimídia (com subpastas por tipo)
- `src/content.config.ts`: schemas das coleções

## Como escrever um post

1. Crie um diretório para o post em `src/content/posts/<slug>/`.
2. Dentro dele, crie `index.mdx`.
3. Use este frontmatter:

```md
---
title: "Título do post"
description: "Resumo curto"
date: 2026-05-10
draft: false
libraryRefs: ["slug-do-item-na-biblioteca"]
---

Conteúdo do post...
```

4. Para rascunho não publicado, use `draft: true`.
5. O post publicado aparece na home, paginação, busca, RSS e página individual em `/artigos/<slug>`.
6. `libraryRefs` é opcional e cria a seção "Na minha biblioteca" no fim do artigo.

### Padrão recomendado por post

```text
src/content/posts/
  meu-primeiro-post/
    index.mdx
    capa.jpg
    grafico.png
```

### Como adicionar imagens no post (local, por pasta)

No `index.mdx`, importe a imagem e use `src`:

```mdx
---
title: "Meu post"
description: "Resumo"
date: 2026-05-10
draft: false
---

import capa from "./capa.jpg";

![Capa do post](capa.src)
```

## Como criar um item na biblioteca

1. Crie um arquivo `.md` ou `.mdx` em `src/content/library/`.
   - Exemplo de organização: `src/content/library/link/`, `src/content/library/filme/`, `src/content/library/livro/`.
2. Use este frontmatter:

```md
---
title: "Título do item"
description: "Por que isso vale a pena"
type: "link" # link | artigo | album | filme | podcast | livro | video | outro
url: "https://exemplo.com" # opcional
coverImage: "/images/minha-capa.jpg" # opcional: asset interno ou URL externa
creator: "Autor/Banda/Diretor" # opcional
status: "concluido" # opcional: consumindo | concluido | revisitar
rating: 4 # opcional (1-5)
tags: ["tema", "formato"]
date: 2026-05-10
draft: false
---

Notas opcionais.
```

3. Para manter privado, use `draft: true`.
4. Os itens publicados aparecem em `/biblioteca` com filtros por tipo e tags.
5. Em itens `video`, se `coverImage` não for informado e houver `url`, o sistema tenta usar `og:image`/`twitter:image` da página como thumbnail.

## Navbar

A navegação principal inclui:

- `Busca` (`/busca`)
- `Biblioteca` (`/biblioteca`)
- `Sobre` (`/sobre`)
- `RSS` (`/rss.xml`)

## Observações

- Use slugs curtos e descritivos para diretórios de posts.
- `date` deve estar em formato `YYYY-MM-DD`.
- Itens com `url` na biblioteca abrem em nova aba.
