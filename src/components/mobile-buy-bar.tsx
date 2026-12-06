import { useEffect, useState } from "react";
import { JOURNAL, SHIPPING } from "@/data/journal";
import { useAtelier } from "@/lib/atelier";

/**
 * Sticky buy bar for phones: price, shipping and Add to bag are on screen from the first view.
 * It hides while a real Add to bag button is already visible, so there is never a double button.
 */
export function MobileBuyBar({ label }: { label: string }) {
  const add = useAtelier((s) => s.add);
  const dialogOpen = useAtelier((s) => s.bagOpen || s.payOpen);
  const [buyVisible, setBuyVisible] = useState(false);

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const visible = new Set<Element>();
    const buyObserver = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) visible.add(entry.target);
        else visible.delete(entry.target);
      }
      setBuyVisible(visible.size > 0);
    });
    document
      .querySelectorAll("[data-buy-button]")
      .forEach((el) => buyObserver.observe(el));

    return () => {
      buyObserver.disconnect();
    };
  }, []);

  const show = !buyVisible && !dialogOpen;

  return (
    <>
      <div className="h-[72px] lg:hidden" aria-hidden="true" />
      <div
        aria-hidden={!show}
        className={`fixed inset-x-0 bottom-0 z-30 border-t border-ink/10 bg-white/95 backdrop-blur transition-transform duration-200 lg:hidden ${
          show ? "translate-y-0" : "pointer-events-none translate-y-full"
        }`}
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <div className="mx-auto flex max-w-md items-center justify-between gap-3 px-4 py-2.5">
          <div className="min-w-0">
            <p className="font-display text-xl leading-none text-ink tabular-nums">
              {JOURNAL.price} kr
            </p>
            <p className="mt-1 truncate text-[11px] tracking-wide text-mute">
              Shipping {SHIPPING.sweden} kr Sweden · {SHIPPING.international} kr
              Europe
            </p>
          </div>
          <button
            type="button"
            tabIndex={show ? 0 : -1}
            onClick={add}
            className="press h-11 shrink-0 rounded-full border border-gold px-6 text-[11px] tracking-label text-ink uppercase"
          >
            {label}
          </button>
        </div>
      </div>
    </>
  );
}
