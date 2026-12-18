// Blog em Markdown: lido em build (sem banco). Funções puras, testáveis sem Vite.

export interface BlogPost {
  title: string;
  slug: string;
  description: string;
  category: string;
  tags: string[];
  author: string;
  /** AAAA-MM-DD. Posts com data futura ficam ocultos até o dia. */
  date: string;
  readingTime: string;
  sources: string[];
  body: string;
}

export const POSTS_PER_PAGE = 9;
const REQUIRED = ["title", "slug", "description", "category", "author", "date"] as const;
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function unquote(v: string) {
  const t = v.trim();
  return (t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'"))
    ? t.slice(1, -1)
    : t;
}

/** Frontmatter simples: `chave: valor`, listas `[a, b]` ou itens `- x` nas linhas seguintes. */
export function parseFrontmatter(raw: string): {
  data: Record<string, string | string[]>;
  body: string;
} {
  const text = raw.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
  const m = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/.exec(text);
  if (!m) throw new Error("Post sem frontmatter (--- … ---).");
  const data: Record<string, string | string[]> = {};
  let listKey: string | null = null;
  for (const line of m[1].split("\n")) {
    if (!line.trim() || line.trim().startsWith("#")) continue;
    const item = /^\s*-\s+(.*)$/.exec(line);
    if (item && listKey) {
      (data[listKey] as string[]).push(unquote(item[1]));
      continue;
    }
    const kv = /^([A-Za-z][\w-]*):\s*(.*)$/.exec(line);
    if (!kv) throw new Error(`Linha de frontmatter inválida: ${line}`);
    const [, key, value] = kv;
    if (value === "") {
      data[key] = [];
      listKey = key;
    } else if (value.startsWith("[") && value.endsWith("]")) {
      data[key] = value.slice(1, -1).split(",").map(unquote).filter(Boolean);
      listKey = null;
    } else {
      data[key] = unquote(value);
      listKey = null;
    }
  }
  return { data, body: m[2].trim() };
}

export function estimateReadingTime(body: string) {
  const words = body.split(/\s+/).filter(Boolean).length;
  return `${Math.max(1, Math.round(words / 200))} min`;
}

export function parsePost(raw: string, file = "post"): BlogPost {
  const { data, body } = parseFrontmatter(raw);
  for (const k of REQUIRED) {
    if (typeof data[k] !== "string" || !data[k]) throw new Error(`${file}: campo "${k}" ausente.`);
  }
  const slug = data.slug as string;
  const date = data.date as string;
  if (!SLUG_RE.test(slug)) throw new Error(`${file}: slug inválido "${slug}".`);
  if (!DATE_RE.test(date) || Number.isNaN(Date.parse(date))) {
    throw new Error(`${file}: data inválida "${date}" (use AAAA-MM-DD).`);
  }
  const list = (v: string | string[] | undefined) =>
    Array.isArray(v) ? v : typeof v === "string" && v ? [v] : [];
  return {
    title: data.title as string,
    slug,
    description: data.description as string,
    category: data.category as string,
    tags: list(data.tags),
    author: data.author as string,
    date,
    readingTime:
      typeof data.readingTime === "string" && data.readingTime
        ? data.readingTime
        : estimateReadingTime(body),
    sources: list(data.sources),
    body,
  };
}

export function parsePosts(files: Record<string, string>): BlogPost[] {
  const posts = Object.entries(files).map(([file, raw]) => parsePost(raw, file));
  const seen = new Set<string>();
  for (const p of posts) {
    if (seen.has(p.slug)) throw new Error(`Slug duplicado: ${p.slug}`);
    seen.add(p.slug);
  }
  return posts.sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));
}

/** Data de hoje (AAAA-MM-DD) no fuso de São Paulo. */
export function todaySP(now: Date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function publishedPosts(posts: BlogPost[], now: Date = new Date()) {
  const today = todaySP(now);
  return posts.filter((p) => p.date <= today);
}

export function findPost(posts: BlogPost[], slug: string, now: Date = new Date()) {
  return publishedPosts(posts, now).find((p) => p.slug === slug);
}

export function categoriesOf(posts: BlogPost[]) {
  const counts = new Map<string, number>();
  for (const p of posts) counts.set(p.category, (counts.get(p.category) ?? 0) + 1);
  return [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
}

export function paginate<T>(items: T[], page: number, perPage = POSTS_PER_PAGE) {
  const totalPages = Math.max(1, Math.ceil(items.length / perPage));
  const current = Number.isInteger(page) && page >= 1 ? Math.min(page, totalPages) : 1;
  return {
    items: items.slice((current - 1) * perPage, current * perPage),
    page: current,
    totalPages,
  };
}

export function relatedPosts(posts: BlogPost[], post: BlogPost, limit = 3, now: Date = new Date()) {
  const score = (p: BlogPost) =>
    (p.category === post.category ? 2 : 0) + p.tags.filter((t) => post.tags.includes(t)).length;
  return publishedPosts(posts, now)
    .filter((p) => p.slug !== post.slug)
    .map((p) => ({ p, s: score(p) }))
    .sort((a, b) => b.s - a.s || b.p.date.localeCompare(a.p.date))
    .slice(0, limit)
    .map((x) => x.p);
}

export function blogSitemapEntries(posts: BlogPost[], now: Date = new Date()) {
  return [
    { path: "/blog", changefreq: "weekly" as const, priority: "0.6" },
    ...publishedPosts(posts, now).map((p) => ({
      path: `/blog/${p.slug}`,
      lastmod: p.date,
      changefreq: "monthly" as const,
      priority: "0.6",
    })),
  ];
}

export function articleJsonLd(post: BlogPost, urls: { page: string; site: string; logo: string }) {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: post.description,
    datePublished: post.date,
    dateModified: post.date,
    inLanguage: "pt-BR",
    articleSection: post.category,
    keywords: post.tags.join(", "),
    author: { "@type": "Person", name: post.author },
    publisher: {
      "@type": "Organization",
      name: "Mercado Geotécnico",
      url: urls.site,
      logo: { "@type": "ImageObject", url: urls.logo },
    },
    mainEntityOfPage: { "@type": "WebPage", "@id": urls.page },
    citation: post.sources,
  };
}

export function formatPostDate(date: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));
}

// ---------- Markdown → blocos (sem HTML cru: tudo vira texto escapado pelo React) ----------

export type Inline =
  | { t: "text"; v: string }
  | { t: "strong"; v: Inline[] }
  | { t: "em"; v: Inline[] }
  | { t: "code"; v: string }
  | { t: "link"; href: string; v: Inline[] };
export type Block =
  | { t: "h"; level: 2 | 3 | 4; id: string; v: Inline[] }
  | { t: "p"; v: Inline[] }
  | { t: "ul"; items: Inline[][] }
  | { t: "ol"; items: Inline[][] }
  | { t: "quote"; v: Inline[] }
  | { t: "hr" }
  | { t: "table"; head: Inline[][]; rows: Inline[][][] };

export function slugifyHeading(s: string) {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function safeHref(href: string) {
  return /^(https?:\/\/|\/(?!\/)|#|mailto:)/i.test(href.trim()) ? href.trim() : "#";
}

export function parseInline(src: string): Inline[] {
  const out: Inline[] = [];
  const re = /(\*\*([^*]+)\*\*|\*([^*]+)\*|`([^`]+)`|\[([^\]]+)\]\(([^)\s]+)\))/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(src))) {
    if (m.index > last) out.push({ t: "text", v: src.slice(last, m.index) });
    if (m[2] !== undefined) out.push({ t: "strong", v: parseInline(m[2]) });
    else if (m[3] !== undefined) out.push({ t: "em", v: parseInline(m[3]) });
    else if (m[4] !== undefined) out.push({ t: "code", v: m[4] });
    else out.push({ t: "link", href: safeHref(m[6]), v: parseInline(m[5]) });
    last = re.lastIndex;
  }
  if (last < src.length) out.push({ t: "text", v: src.slice(last) });
  return out;
}

const splitRow = (l: string) =>
  l
    .trim()
    .replace(/^\||\|$/g, "")
    .split("|")
    .map((c) => c.trim());

export function parseMarkdown(md: string): Block[] {
  const lines = md.replace(/\r\n/g, "\n").split("\n");
  const blocks: Block[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      i++;
      continue;
    }
    const h = /^(#{1,4})\s+(.*)$/.exec(line);
    if (h) {
      // h1 do corpo vira h2: a página já tem um h1 (título do post).
      const level = Math.max(2, h[1].length) as 2 | 3 | 4;
      blocks.push({ t: "h", level, id: slugifyHeading(h[2]), v: parseInline(h[2]) });
      i++;
      continue;
    }
    if (/^(-{3,}|\*{3,})$/.test(line.trim())) {
      blocks.push({ t: "hr" });
      i++;
      continue;
    }
    if (line.startsWith(">")) {
      const buf: string[] = [];
      while (i < lines.length && lines[i].startsWith(">"))
        buf.push(lines[i++].replace(/^>\s?/, ""));
      blocks.push({ t: "quote", v: parseInline(buf.join(" ")) });
      continue;
    }
    if (/^\s*[-*]\s+/.test(line) || /^\s*\d+[.)]\s+/.test(line)) {
      const ordered = /^\s*\d+[.)]\s+/.test(line);
      const re = ordered ? /^\s*\d+[.)]\s+(.*)$/ : /^\s*[-*]\s+(.*)$/;
      const items: Inline[][] = [];
      while (i < lines.length && re.test(lines[i]))
        items.push(parseInline(re.exec(lines[i++])![1]));
      blocks.push(ordered ? { t: "ol", items } : { t: "ul", items });
      continue;
    }
    if (line.includes("|") && /^\s*\|?\s*:?-{2,}/.test(lines[i + 1] ?? "")) {
      const head = splitRow(line).map(parseInline);
      i += 2;
      const rows: Inline[][][] = [];
      while (i < lines.length && lines[i].includes("|"))
        rows.push(splitRow(lines[i++]).map(parseInline));
      blocks.push({ t: "table", head, rows });
      continue;
    }
    const buf: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(#{1,4}\s|>|\s*[-*]\s|\s*\d+[.)]\s)/.test(lines[i])
    )
      buf.push(lines[i++].trim());
    if (!buf.length) buf.push(lines[i++].trim());
    blocks.push({ t: "p", v: parseInline(buf.join(" ")) });
  }
  return blocks;
}
