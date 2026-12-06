import { useEffect } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { BagDialog } from "@/components/bag-dialog";
import { HomePage } from "@/components/home-page";
import { PayDialog } from "@/components/pay-dialog";
import { readAtelier, useAtelier } from "@/lib/atelier";

export const Route = createFileRoute("/")({
  head: () => ({
    links: [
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
