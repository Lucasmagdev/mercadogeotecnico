import { Link } from "@tanstack/react-router";
import type { Block, Inline } from "@/lib/blog";

function Inlines({ nodes }: { nodes: Inline[] }) {
  return (
    <>
      {nodes.map((n, i) => {
        switch (n.t) {
          case "text":
            return n.v;
          case "strong":
            return (
              <strong key={i}>
                <Inlines nodes={n.v} />
              </strong>
            );
          case "em":
            return (
              <em key={i}>
                <Inlines nodes={n.v} />
              </em>
            );
          case "code":
            return (
              <code key={i} className="rounded bg-muted px-1.5 py-0.5 text-[0.9em]">
                {n.v}
              </code>
            );
          case "link":
            return n.href.startsWith("/") ? (
              <Link key={i} to={n.href} className="font-medium text-primary hover:underline">
                <Inlines nodes={n.v} />
              </Link>
            ) : (
              <a
                key={i}
                href={n.href}
                className="font-medium text-primary hover:underline"
                {...(n.href.startsWith("http")
                  ? { target: "_blank", rel: "noopener noreferrer" }
                  : {})}
              >
                <Inlines nodes={n.v} />
              </a>
            );
        }
      })}
    </>
  );
}

export function BlogMarkdown({ blocks }: { blocks: Block[] }) {
  return (
    <div className="space-y-5 text-[1.05rem] leading-relaxed text-foreground/90">
      {blocks.map((b, i) => {
        switch (b.t) {
          case "h": {
            const Tag = `h${b.level}` as "h2" | "h3" | "h4";
            return (
              <Tag
                key={i}
                id={b.id}
                className={
                  b.level === 2
                    ? "scroll-mt-24 pt-4 text-2xl font-bold text-foreground"
                    : "scroll-mt-24 pt-2 text-xl font-semibold text-foreground"
                }
              >
                <Inlines nodes={b.v} />
              </Tag>
            );
          }
          case "p":
            return (
              <p key={i}>
                <Inlines nodes={b.v} />
              </p>
            );
          case "ul":
            return (
              <ul key={i} className="list-disc space-y-2 pl-6">
                {b.items.map((it, j) => (
                  <li key={j}>
                    <Inlines nodes={it} />
                  </li>
                ))}
              </ul>
            );
          case "ol":
            return (
              <ol key={i} className="list-decimal space-y-2 pl-6">
                {b.items.map((it, j) => (
                  <li key={j}>
                    <Inlines nodes={it} />
                  </li>
                ))}
              </ol>
            );
          case "quote":
            return (
              <blockquote
                key={i}
                className="border-l-4 border-primary/40 bg-muted/40 py-2 pl-4 italic text-muted-foreground"
              >
                <Inlines nodes={b.v} />
              </blockquote>
            );
          case "hr":
            return <hr key={i} className="border-border" />;
          case "table":
            return (
              <div key={i} className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr>
                      {b.head.map((c, j) => (
                        <th key={j} className="border-b border-border px-3 py-2 font-semibold">
                          <Inlines nodes={c} />
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {b.rows.map((r, j) => (
                      <tr key={j}>
                        {r.map((c, k) => (
                          <td key={k} className="border-b border-border px-3 py-2">
                            <Inlines nodes={c} />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
        }
      })}
    </div>
  );
}
