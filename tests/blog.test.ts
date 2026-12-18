import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  articleJsonLd,
  blogSitemapEntries,
  categoriesOf,
  findPost,
  paginate,
  parseMarkdown,
  parsePost,
  parsePosts,
  publishedPosts,
  relatedPosts,
  todaySP,
} from "../src/lib/blog";

const mk = (slug: string, date: string, extra = "") =>
  `---\ntitle: Post ${slug}\nslug: ${slug}\ndescription: Descrição ${slug}\ncategory: Guias\ntags: [a, b]\nauthor: Equipe\ndate: ${date}\nreadingTime: 2 min\nsources:\n  - https://exemplo.com/${slug}\n${extra}---\nCorpo **${slug}**.\n`;

const posts = parsePosts({
  "a.md": mk("antigo", "2026-01-10"),
  "b.md": mk("recente", "2026-06-01"),
  "c.md": mk("futuro", "2026-12-25"),
});
const NOW = new Date("2026-12-18T15:00:00Z");

describe("frontmatter", () => {
  test("lê campos, listas e corpo", () => {
    const p = parsePost(mk("x", "2026-01-01"));
    expect(p.tags).toEqual(["a", "b"]);
    expect(p.sources).toEqual(["https://exemplo.com/x"]);
    expect(p.body).toBe("Corpo **x**.");
  });
  test("rejeita campo ausente, slug e data inválidos", () => {
    expect(() => parsePost("---\ntitle: x\n---\ncorpo")).toThrow(/slug/);
    expect(() => parsePost(mk("Slug Ruim", "2026-01-01"))).toThrow(/slug inválido/);
    expect(() => parsePost(mk("ok", "10/01/2026"))).toThrow(/data inválida/);
  });
  test("slug duplicado falha", () => {
    expect(() =>
      parsePosts({ "a.md": mk("x", "2026-01-01"), "b.md": mk("x", "2026-01-02") }),
    ).toThrow(/duplicado/);
  });
});

describe("listagem e slug", () => {
  test("ordena do mais novo ao mais antigo e oculta data futura", () => {
    expect(publishedPosts(posts, NOW).map((p) => p.slug)).toEqual(["recente", "antigo"]);
  });
  test("slug existente é achado; futuro e inexistente não", () => {
    expect(findPost(posts, "recente", NOW)?.title).toBe("Post recente");
    expect(findPost(posts, "futuro", NOW)).toBeUndefined();
    expect(findPost(posts, "nada", NOW)).toBeUndefined();
  });
  test("post aparece no dia agendado (fuso de São Paulo)", () => {
    expect(findPost(posts, "futuro", new Date("2026-12-25T02:59:00Z"))).toBeUndefined(); // ainda 24/12 em SP
    expect(findPost(posts, "futuro", new Date("2026-12-25T03:00:00Z"))).toBeDefined();
    expect(todaySP(new Date("2026-12-25T03:00:00Z"))).toBe("2026-12-25");
  });
  test("categorias, paginação e relacionados", () => {
    expect(categoriesOf(publishedPosts(posts, NOW))).toEqual([{ name: "Guias", count: 2 }]);
    const many = Array.from({ length: 20 }, (_, i) => i);
    expect(paginate(many, 2, 9)).toMatchObject({
      page: 2,
      totalPages: 3,
      items: [9, 10, 11, 12, 13, 14, 15, 16, 17],
    });
    expect(paginate(many, 99, 9).page).toBe(3);
    expect(paginate(many, -1, 9).page).toBe(1);
    expect(
      relatedPosts(posts, posts.find((p) => p.slug === "recente")!, 3, NOW).map((p) => p.slug),
    ).toEqual(["antigo"]);
  });
});

describe("sitemap e SEO", () => {
  test("inclui /blog e só posts publicados", () => {
    const paths = blogSitemapEntries(posts, NOW).map((e) => e.path);
    expect(paths).toEqual(["/blog", "/blog/recente", "/blog/antigo"]);
    expect(paths).not.toContain("/blog/futuro");
    expect(
      blogSitemapEntries(posts, new Date("2026-12-26T12:00:00Z")).map((e) => e.path),
    ).toContain("/blog/futuro");
  });
  test("JSON-LD Article", () => {
    const ld = articleJsonLd(posts[0], {
      page: "https://x/blog/y",
      site: "https://x",
      logo: "https://x/l.png",
    });
    expect(ld["@type"]).toBe("Article");
    expect(ld.headline).toBe(posts[0].title);
    expect(ld.mainEntityOfPage["@id"]).toBe("https://x/blog/y");
  });
});

describe("markdown", () => {
  test("não deixa passar HTML nem links perigosos", () => {
    const b = parseMarkdown("# T\n\n<script>x</script> [a](javascript:alert(1)) [ok](/pecas)");
    expect(b[0]).toMatchObject({ t: "h", level: 2 });
    const p = b[1] as { t: "p"; v: { t: string; href?: string; v?: string }[] };
    expect(p.v.find((n) => n.t === "text")?.v).toContain("<script>"); // texto puro, escapado pelo React
    expect(p.v.filter((n) => n.t === "link").map((n) => n.href)).toEqual(["#", "/pecas"]);
  });
  test("listas, citação e tabela", () => {
    const b = parseMarkdown("- a\n- b\n\n1. x\n\n> q\n\n| h | i |\n|---|---|\n| 1 | 2 |");
    expect(b.map((x) => x.t)).toEqual(["ul", "ol", "quote", "table"]);
  });
});

describe("conteúdo real de content/blog", () => {
  const dir = join(import.meta.dir, "..", "content", "blog");
  const files = Object.fromEntries(
    readdirSync(dir)
      .filter((f) => f.endsWith(".md"))
      .map((f) => [f, readFileSync(join(dir, f), "utf8")]),
  );
  test("todos os posts são válidos e têm slug igual ao nome do arquivo", () => {
    const all = parsePosts(files);
    expect(all.length).toBeGreaterThanOrEqual(2);
    for (const [f, raw] of Object.entries(files)) expect(parsePost(raw, f).slug + ".md").toBe(f);
  });
});
