import { parsePosts } from "@/lib/blog";

// Todos os .md de content/blog entram no bundle em build; sem banco e sem migration.
const files = import.meta.glob("../../content/blog/*.md", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

export const allPosts = parsePosts(files);
