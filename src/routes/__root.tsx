import { createRootRoute, HeadContent, Outlet, Scripts } from "@tanstack/react-router";
import { AuthProvider } from "@/lib/auth/provider";
import { getMetaPixelId, metaPixelBootstrapScript, MetaPixelNoscript, MetaPixelRouteTracker, StatsRouteTracker } from "@/components/meta-pixel";
import { PreviewHostBridge } from "@/components/preview-host-bridge";
import appCss from "../styles.css?url";

const APP_NAME = "RENSÉ";

export const Route = createRootRoute({
  head: () => {
    const pixelId = getMetaPixelId();
    return {
    scripts: pixelId ? [{ children: metaPixelBootstrapScript(pixelId) }] : [],
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "RENSÉ — Guided Healing Journal" },
      {
        name: "description",
        content:
          "RENSÉ. A private transformation. The Guided Healing Journal, kept for the hour that belongs only to you.",
      },
      { name: "theme-color", content: "#ffffff" },
    ],
    links: [
      { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
      { rel: "stylesheet", href: appCss },
      { rel: "manifest", href: "/__grok/manifest.webmanifest" },
      { rel: "apple-touch-icon", href: "/__grok/icon-180.png" },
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
