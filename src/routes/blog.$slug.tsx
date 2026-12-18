import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ChevronRight, Clock } from "lucide-react";
import { BlogCard } from "@/components/blog-card";
import { BlogMarkdown } from "@/components/blog-markdown";
import { Button } from "@/components/ui/button";
import { allPosts } from "@/lib/blog-content";
import { articleJsonLd, findPost, formatPostDate, parseMarkdown, relatedPosts } from "@/lib/blog";
import { absoluteSiteUrl, SITE_URL } from "@/lib/site-url";

export const Route = createFileRoute("/blog/$slug")({
  loader: ({ params }) => {
    const post = findPost(allPosts, params.slug);
    if (!post) throw notFound();
    return { post, related: relatedPosts(allPosts, post) };
  },
  head: ({ loaderData }) => {
    const post = loaderData?.post;
    if (!post) return {};
    const url = absoluteSiteUrl(`/blog/${post.slug}`);
    return {
      meta: [
        { title: `${post.title} — Mercado Geotécnico` },
        { name: "description", content: post.description },
        { property: "og:type", content: "article" },
        { property: "og:title", content: post.title },
        { property: "og:description", content: post.description },
        { property: "og:url", content: url },
        { property: "article:published_time", content: post.date },
        { property: "article:section", content: post.category },
        { name: "twitter:title", content: post.title },
        { name: "twitter:description", content: post.description },
      ],
      links: [{ rel: "canonical", href: url }],
      scripts: [
        {
          type: "application/ld+json",
          children: JSON.stringify(
            articleJsonLd(post, {
              page: url,
              site: SITE_URL,
              logo: absoluteSiteUrl("/brand/mercado-geotecnico-social.png"),
            }),
          ),
        },
      ],
    };
  },
  notFoundComponent: () => (
    <div className="container-page py-20 text-center">
      <h1 className="text-2xl font-bold">Artigo não encontrado</h1>
      <Button asChild className="mt-6">
        <Link to="/blog">Ver todos os artigos</Link>
      </Button>
    </div>
  ),
  component: BlogPostPage,
});

function BlogPostPage() {
  const { post, related } = Route.useLoaderData();
  return (
    <div className="container-page py-10">
      <nav
        aria-label="Breadcrumb"
        className="mb-6 flex items-center gap-1 text-sm text-muted-foreground"
      >
        <Link to="/blog" className="hover:text-foreground">
          Blog
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span>{post.category}</span>
      </nav>
      <article className="mx-auto max-w-3xl">
        <header>
          <h1 className="text-3xl font-bold leading-tight md:text-4xl">{post.title}</h1>
          <p className="mt-3 text-lg text-muted-foreground">{post.description}</p>
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
            <span>Por {post.author}</span>
            <time dateTime={post.date}>{formatPostDate(post.date)}</time>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              {post.readingTime} de leitura
            </span>
          </div>
        </header>

        <div className="mt-8">
          <BlogMarkdown blocks={parseMarkdown(post.body)} />
        </div>

        {post.sources.length > 0 && (
          <section aria-labelledby="fontes" className="mt-10 border-t border-border pt-6">
            <h2 id="fontes" className="text-lg font-semibold">
              Fontes
            </h2>
            <ul className="mt-3 list-disc space-y-1.5 pl-6 text-sm text-muted-foreground">
              {post.sources.map((s) => (
                <li key={s}>
                  {/^https?:\/\//.test(s) ? (
                    <a
                      href={s}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="break-words text-primary hover:underline"
                    >
                      {s}
                    </a>
                  ) : (
                    s
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}

        <aside className="mt-10 rounded-xl border border-primary/30 bg-primary/5 p-6">
          <h2 className="text-xl font-semibold">
            Tem uma peça parada no estoque? Ou precisa de uma?
          </h2>
          <p className="mt-2 text-muted-foreground">
            Anuncie em minutos ou busque de graça entre empresas de geotecnia.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Button asChild>
              <Link to="/publicar">Anunciar uma peça</Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/pecas">Buscar peças</Link>
            </Button>
          </div>
        </aside>
      </article>

      {related.length > 0 && (
        <section className="mx-auto mt-14 max-w-5xl">
          <h2 className="text-xl font-semibold">Leia também</h2>
          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((p) => (
              <BlogCard key={p.slug} post={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
