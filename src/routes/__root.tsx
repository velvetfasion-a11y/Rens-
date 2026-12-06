import { createRootRoute, HeadContent, Outlet, Scripts } from "@tanstack/react-router";
import { AuthProvider } from "@/lib/auth/provider";
import { getMetaPixelId, metaPixelBootstrapScript, MetaPixelNoscript, MetaPixelRouteTracker, StatsRouteTracker } from "@/components/meta-pixel";
import { PreviewHostBridge } from "@/components/preview-host-bridge";
import { SEO_DESCRIPTION, SEO_TITLE, SHARE_IMAGE, SITE_NAME, SITE_URL } from "@/lib/seo";
import appCss from "../styles.css?url";

const APP_NAME = "RENSÉ";

export const Route = createRootRoute({
  head: () => {
    const pixelId = getMetaPixelId();
    return {
    scripts: pixelId ? [{ children: metaPixelBootstrapScript(pixelId) }] : [],
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { title: SEO_TITLE },
      { name: "description", content: SEO_DESCRIPTION },
      { name: "theme-color", content: "#ffffff" },
      { name: "google-site-verification", content: "9uYLAQ0898q-Gi5gSKKl8bR3Y2umYPhQF6lo-Bbo-eE" },
      { property: "og:locale", content: "en_GB" },
      { property: "og:url", content: SITE_URL },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: SITE_NAME },
      { name: "twitter:title", content: SEO_TITLE },
      { name: "twitter:description", content: SEO_DESCRIPTION },
      { name: "twitter:image", content: SHARE_IMAGE },
    ],
    links: [
      { rel: "icon", type: "image/svg+xml", href: "/favicon.svg?v=2" },
      { rel: "icon", type: "image/png", sizes: "32x32", href: "/favicon-32.png?v=2" },
      { rel: "icon", type: "image/png", sizes: "16x16", href: "/favicon-16.png?v=2" },
      { rel: "shortcut icon", href: "/favicon.ico?v=2" },
      { rel: "apple-touch-icon", sizes: "180x180", href: "/apple-touch-icon.png?v=2" },
      { rel: "stylesheet", href: appCss },
      { rel: "manifest", href: "/__grok/manifest.webmanifest" },
      {
        rel: "preload",
        as: "font",
        type: "font/woff2",
        href: "/fonts/jost.woff2",
        crossOrigin: "anonymous",
      },
      {
        rel: "preload",
        as: "font",
        type: "font/woff2",
        href: "/fonts/cormorant-garamond.woff2",
        crossOrigin: "anonymous",
      },
    ],
    };
  },
  component: () => (
    <html lang="en" className="antialiased" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body>
        <PreviewHostBridge />
        <MetaPixelNoscript />
        <MetaPixelRouteTracker />
        <StatsRouteTracker />
        <AuthProvider>
          <Outlet />
        </AuthProvider>
        <Scripts />
      </body>
    </html>
  ),
});

export { APP_NAME };
