/**
 * Re-adds Open Graph / Twitter tags that the Grok PWA middleware strips
 * from the document head, so share previews and crawlers see a complete set.
 * This file is named to run as the outer Nitro middleware (before grok-pwa),
 * then transform the already-injected HTML returned from `next()`.
 */
import {
  SEO_DESCRIPTION,
  SEO_TITLE,
  SHARE_IMAGE,
  SITE_NAME,
  absoluteUrl,
} from "../../src/lib/seo";

interface SeoHeadEvent {
  url: URL;
  req: { method: string; headers: Headers };
}

function escapeAttr(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function unescapeHtml(value: string): string {
  return value
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replaceAll("&#39;", "'")
    .replaceAll("&amp;", "&");
}

function hasMeta(html: string, key: string): boolean {
  const pattern = new RegExp(
    `<meta\\b[^>]*(?:property|name)\\s*=\\s*["']${key}["']`,
    "i",
  );
  return pattern.test(html);
}

function metaContent(html: string, name: string): string {
  const named = html.match(
    new RegExp(`<meta\\b[^>]*name\\s*=\\s*["']${name}["'][^>]*>`, "i"),
  )?.[0];
  const content = named?.match(/content\s*=\s*["']([^"']*)["']/i)?.[1];
  return content ? unescapeHtml(content) : "";
}

function injectMissingShareTags(html: string, pathname: string): string {
  if (pathname === "/dispatch" || pathname.startsWith("/order/")) return html;

  const title =
    unescapeHtml(html.match(/<title\b[^>]*>([^<]*)<\/title>/i)?.[1] ?? "") ||
    SEO_TITLE;
  const description = metaContent(html, "description") || SEO_DESCRIPTION;
  const url = absoluteUrl(pathname);

  const tags: string[] = [];
  const add = (attr: "property" | "name", key: string, value: string) => {
    if (!hasMeta(html, key)) {
      tags.push(`<meta ${attr}="${key}" content="${escapeAttr(value)}">`);
    }
  };

  add("property", "og:url", url);
  add("property", "og:type", "website");
  add("property", "og:site_name", SITE_NAME);
  add("name", "twitter:title", title);
  add("name", "twitter:description", description);
  add("name", "twitter:image", SHARE_IMAGE);

  if (tags.length === 0) return html;
  const snippet = tags.join("");
  if (/<\/head>/i.test(html)) return html.replace(/<\/head>/i, `${snippet}</head>`);
  return html;
}

export default async function seoHeadMiddleware(
  event: SeoHeadEvent,
  next: () => unknown | Promise<unknown>,
): Promise<unknown> {
  const method = (event.req.method ?? "GET").toUpperCase();
  if (method !== "GET" && method !== "HEAD") return next();

  const result = await next();
  if (
    !(result instanceof Response) ||
    !result.body ||
    !String(result.headers.get("content-type") ?? "").includes("text/html") ||
    result.headers.get("content-encoding")
  ) {
    return result;
  }

  const html = injectMissingShareTags(await result.text(), event.url.pathname);
  const headers = new Headers(result.headers);
  headers.delete("content-length");
  return new Response(html, {
    status: result.status,
    statusText: result.statusText,
    headers,
  });
}
