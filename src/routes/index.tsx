import { useEffect } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { BagDialog } from "@/components/bag-dialog";
import { HomePage } from "@/components/home-page";
import { PayDialog } from "@/components/pay-dialog";
import { readAtelier, useAtelier } from "@/lib/atelier";
import { canonicalLink, homeJsonLd, SITE_URL } from "@/lib/seo";

export const Route = createFileRoute("/")({
  head: () => ({
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify(homeJsonLd),
      },
    ],
    links: [
      canonicalLink("/"),
      { rel: "alternate", hrefLang: "en", href: SITE_URL },
      { rel: "alternate", hrefLang: "x-default", href: SITE_URL },
      {
        rel: "preload",
        as: "image",
        type: "image/avif",
        href: "/images/hero-cover-1368.avif",
        imageSrcSet: "/images/hero-cover-640.avif 640w, /images/hero-cover-1024.avif 1024w, /images/hero-cover-1368.avif 1368w",
        imageSizes: "100vw",
        fetchPriority: "high",
      },
    ],
  }),
  component: Home,
});

function Home() {
  const hydrate = useAtelier((state) => state.hydrate);

  useEffect(() => {
    const stored = readAtelier();
    if (stored) hydrate(stored.qty, stored.saved);
    else hydrate(0, false);
  }, [hydrate]);

  return (
    <>
      <HomePage />
      <BagDialog />
      <PayDialog />
    </>
  );
}
