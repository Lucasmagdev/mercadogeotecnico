import { Link } from "@tanstack/react-router";
import { Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatPostDate, type BlogPost } from "@/lib/blog";

export function BlogCard({ post }: { post: BlogPost }) {
  return (
    <Link
      to="/blog/$slug"
      params={{ slug: post.slug }}
      className="group flex h-full flex-col rounded-xl border border-border bg-card p-5 transition hover:border-primary/50 hover:shadow-md"
    >
      <Badge variant="secondary" className="w-fit">
        {post.category}
      </Badge>
      <h2 className="mt-3 text-lg font-semibold leading-snug group-hover:text-primary">
        {post.title}
      </h2>
      <p className="mt-2 line-clamp-3 flex-1 text-sm text-muted-foreground">{post.description}</p>
      <div className="mt-4 flex items-center gap-3 text-xs text-muted-foreground">
        <time dateTime={post.date}>{formatPostDate(post.date)}</time>
        <span className="inline-flex items-center gap-1">
          <Clock className="h-3 w-3" />
          {post.readingTime}
        </span>
      </div>
    </Link>
  );
}
