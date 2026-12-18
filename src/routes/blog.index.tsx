import { createFileRoute, Link } from "@tanstack/react-router";
import { BlogCard } from "@/components/blog-card";
import { allPosts } from "@/lib/blog-content";
import { categoriesOf, paginate, publishedPosts } from "@/lib/blog";
import { cn } from "@/lib/utils";

interface BlogSearch {
  categoria?: string;
  pagina?: number;
}

export const Route = createFileRoute("/blog/")({
  head: () => ({
    meta: [
      { title: "Blog — Mercado Geotécnico" },
      {
        name: "description",
        content:
          "Guias e boas práticas sobre peças, equipamentos e almoxarifado de geotecnia: como comprar, vender, alugar e negociar com segurança.",
      },
    ],
  }),
  validateSearch: (s: Record<string, unknown>): BlogSearch => {
    const pagina = Number(s.pagina);
    return {
      categoria: typeof s.categoria === "string" && s.categoria ? s.categoria : undefined,
      pagina: Number.isInteger(pagina) && pagina > 1 ? pagina : undefined,
    };
  },
  component: BlogIndex,
});

function BlogIndex() {
  const search = Route.useSearch();
  const posts = publishedPosts(allPosts);
  const categories = categoriesOf(posts);
  const filtered = search.categoria ? posts.filter((p) => p.category === search.categoria) : posts;
  const { items, page, totalPages } = paginate(filtered, search.pagina ?? 1);
  const chip = (active: boolean) =>
    cn(
      "rounded-full border px-3 py-1.5 text-sm transition",
      active
        ? "border-primary bg-primary text-primary-foreground"
        : "border-border bg-card hover:border-primary/50",
    );

  return (
    <div className="container-page py-10">
      <h1 className="text-3xl font-bold">Blog</h1>
      <p className="mt-2 max-w-2xl text-muted-foreground">
        Guias práticos para comprar, vender e alugar peças e equipamentos de geotecnia.
      </p>

      <nav aria-label="Categorias" className="mt-6 flex flex-wrap gap-2">
        <Link to="/blog" className={chip(!search.categoria)}>
          Todos ({posts.length})
        </Link>
        {categories.map((c) => (
          <Link
            key={c.name}
            to="/blog"
            search={{ categoria: c.name }}
            className={chip(search.categoria === c.name)}
          >
            {c.name} ({c.count})
          </Link>
        ))}
      </nav>

      {items.length === 0 ? (
        <p className="mt-10 text-muted-foreground">Nenhum artigo publicado ainda.</p>
      ) : (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((p) => (
            <BlogCard key={p.slug} post={p} />
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <nav
          aria-label="Paginação"
          className="mt-10 flex items-center justify-center gap-4 text-sm"
        >
          {page > 1 ? (
            <Link
              to="/blog"
              search={{ categoria: search.categoria, pagina: page - 1 > 1 ? page - 1 : undefined }}
              className="text-primary hover:underline"
            >
              ← Anterior
            </Link>
          ) : (
            <span className="text-muted-foreground">← Anterior</span>
          )}
          <span>
            Página {page} de {totalPages}
          </span>
          {page < totalPages ? (
            <Link
              to="/blog"
              search={{ categoria: search.categoria, pagina: page + 1 }}
              className="text-primary hover:underline"
            >
              Próxima →
            </Link>
          ) : (
            <span className="text-muted-foreground">Próxima →</span>
          )}
        </nav>
      )}
    </div>
  );
}
