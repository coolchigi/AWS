import { useEffect } from "react";

// The site name that follows every page title.
export const SITE_NAME = "Chigozirim Eke";

// "Projects" -> "Projects | Chigozirim Eke"
export function withSiteName(title: string): string {
  return `${title} | ${SITE_NAME}`;
}

// The home page leads with the name, every other page puts it at the end.
export const HOME_TITLE = SITE_NAME;

// The description from index.html. It is read while this module loads, before
// any page has had a chance to change the tag, so the fallback text stays the
// one from index.html for the whole session.
export const DEFAULT_DESCRIPTION =
  typeof document === "undefined"
    ? ""
    : document.head
        .querySelector<HTMLMetaElement>('meta[name="description"]')
        ?.getAttribute("content") ?? "";

// The tags themselves live in index.html, so crawlers and link previews read
// them without running the app. This finds one by name or property and swaps
// its content. A tag that is missing gets added, so a page works even if the
// head of index.html changes.
export function setMetaContent(
  attribute: "name" | "property",
  key: string,
  content: string
): void {
  const tag = document.head.querySelector<HTMLMetaElement>(
    `meta[${attribute}="${key}"]`
  );

  if (tag) {
    tag.setAttribute("content", content);
    return;
  }

  const created = document.createElement("meta");
  created.setAttribute(attribute, key);
  created.setAttribute("content", content);
  document.head.appendChild(created);
}

export interface DocumentMeta {
  // The page title. Pages add the site name with withSiteName.
  title: string;
  // The page description. Falls back to the one from index.html.
  description?: string;
  // og:type for the page. Blog posts are articles, every other page a website.
  type?: "website" | "article";
}

// Writes the title and the description tags for a page. The tags live in
// index.html, so crawlers and link previews read them without running the app.
export function applyDocumentMeta({
  title,
  description,
  type,
}: DocumentMeta): void {
  if (title) {
    document.title = title;
    setMetaContent("property", "og:title", title);
    setMetaContent("name", "twitter:title", title);
  }

  if (type) {
    setMetaContent("property", "og:type", type);
  }

  const text = description || DEFAULT_DESCRIPTION;
  if (!text) return;

  setMetaContent("name", "description", text);
  setMetaContent("property", "og:description", text);
  setMetaContent("name", "twitter:description", text);
}

// Keeps the document title and the description tags in step with the page that
// is open, so the tags never go stale when moving between pages.
export function useDocumentTitle(meta: DocumentMeta): void {
  const { title, description, type } = meta;

  useEffect(() => {
    applyDocumentMeta({ title, description, type });
  }, [title, description, type]);
}
