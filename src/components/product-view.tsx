import { Link } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, Star } from "lucide-react";
import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { PayMarks, Steps } from "@/components/site-chrome";
import { REVIEWS } from "@/data/reviews";
import { JOURNAL, SHIPPING } from "@/data/journal";
import { trackViewContent } from "@/components/meta-pixel";
import { useAtelier } from "@/lib/atelier";

const IMAGES = [
  {
    src: "/images/journal-real.webp",
    w: 640,
    h: 980,
    alt: "The Guided Healing Journal, a pale cover with watercolor peonies and lilac.",
  },
  {
    src: "/images/journal-welcome-2.webp",
    w: 900,
    h: 1200,
    alt: "The welcome page of the journal, open on marble.",
  },
  {
    src: "/images/journal-pages-2.webp",
    w: 900,
    h: 1200,
    alt: "A lined journal page titled New Event, with space to write what happened.",
  },
  {
    src: "/images/cover.webp",
    w: 1200,
    h: 1600,
    alt: "Close view of the watercolor peony, ranunculus, and violet on the journal cover.",
  },
] as const;

export function ProductView({ bagLabel }: { bagLabel: string }) {
  const add = useAtelier((s) => s.add);
  const [review, setReview] = useState(0);
  const section = useRef<HTMLElement>(null);

  // One ViewContent per visit, when the product section is actually seen.
  useEffect(() => {
    const el = section.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          trackViewContent();
          observer.disconnect();
        }
      },
      { threshold: 0.15 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      ref={section}
      id="product"
      className="scroll-mt-16 bg-white"
    >
      <div className="lg:mx-auto lg:grid lg:max-w-6xl lg:grid-cols-[1.1fr_1fr] lg:items-center lg:gap-x-20 lg:px-10 lg:py-24">
        <Gallery />
        <div className="mx-auto w-full max-w-sm px-8 pt-12 pb-20 text-center lg:mx-0 lg:max-w-md lg:px-0 lg:py-0 lg:text-left">
          <p className="eyebrow">Rensé</p>
          <h2 className="mt-5 text-[2.75rem] leading-[1.02] font-light text-ink lg:text-6xl">
            The Guided Healing Journal
          </h2>
          <p className="mx-auto mt-5 max-w-[19rem] font-serif text-xl leading-snug text-mute italic lg:mx-0">
            A guided journal, to break patterns, and live a better life.
          </p>
          <div className="mt-8 flex items-center justify-center gap-4 lg:justify-start">
            <p className="text-lg font-normal text-ink tabular-nums">{JOURNAL.price} kr</p>
            <span className="h-4 w-px bg-ink/15" aria-hidden="true" />
            <p className="inline-flex items-center gap-2 text-[11px] tracking-[0.2em] text-mute uppercase">
              <span className="inline-flex gap-0.5 text-gold" aria-hidden="true">
                {Array.from({ length: 5 }, (_, star) => (
                  <Star key={star} className="size-2.5 fill-gold" strokeWidth={0} />
                ))}
              </span>
              {REVIEWS.length} reviews
            </p>
          </div>
          <button
            type="button"
            data-buy-button
            className="btn-primary press mt-9 w-full"
            onClick={add}
          >
            {bagLabel}
          </button>
          <p className="mt-6 text-[13px] leading-relaxed text-mute">
            Shipping {SHIPPING.sweden} kr Sweden · {SHIPPING.international} kr Europe
            <br />
            Free shipping from {SHIPPING.freeFrom} journals
            <br />
            <Link to="/returns" className="underline decoration-ink/20 underline-offset-4">
              14-day returns
            </Link>{" "}
            · Ships in 1–7 days
          </p>
          <PayMarks className="mt-8 lg:items-start" />
        </div>
      </div>
      <div className="bg-cream">
        <Steps />
      </div>
      <Reviews index={review} setIndex={setReview} />
      <div className="section-y bg-blush px-8 text-center">
        <p className="eyebrow">Is this you?</p>
        <ul className="mx-auto mt-8 max-w-sm space-y-4 font-serif text-[1.65rem] leading-snug font-light text-ink lg:text-3xl">
          <li className="rise">Not seeing growth in your life?</li>
          <li className="rise">Stuck with limiting beliefs?</li>
          <li className="rise">Desire a better life?</li>
        </ul>
        <button
          type="button"
          data-buy-button
          className="btn-primary press mt-12 w-full max-w-xs"
          onClick={add}
        >
          {bagLabel}
        </button>
        <p className="mt-5 text-[13px] text-mute">
          <Link to="/returns" className="underline decoration-ink/20 underline-offset-4">
            14-day returns
          </Link>
          <span className="mx-2" aria-hidden="true">
            ·
          </span>
          Ships in 1–7 days
        </p>
      </div>
    </section>
  );
}

function Gallery() {
  const scroller = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);

  const go = (next: number) => {
    const el = scroller.current;
    if (!el) return;
    el.scrollTo({ left: next * el.clientWidth, behavior: "smooth" });
  };

  return (
    <div className="bg-cream lg:rounded-[2px]">
      <div className="relative">
        <button
          type="button"
          aria-label="Previous image"
          onClick={() => go((index - 1 + IMAGES.length) % IMAGES.length)}
          className="absolute top-1/2 left-1 z-10 hidden size-11 -translate-y-1/2 place-items-center text-ink lg:grid"
        >
          <ChevronLeft className="size-7" strokeWidth={1} />
        </button>
        <button
          type="button"
          aria-label="Next image"
          onClick={() => go((index + 1) % IMAGES.length)}
          className="absolute top-1/2 right-1 z-10 hidden size-11 -translate-y-1/2 place-items-center text-ink lg:grid"
        >
          <ChevronRight className="size-7" strokeWidth={1} />
        </button>
        <div
          ref={scroller}
          onScroll={(event) => {
            const el = event.currentTarget;
            setIndex(Math.round(el.scrollLeft / el.clientWidth));
          }}
          className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {IMAGES.map((item, imageIndex) => (
            <div
              key={item.src}
              className="relative aspect-[4/5] w-full shrink-0 snap-center overflow-hidden bg-cream"
            >
              <img
                src={item.src}
                alt={item.alt}
                draggable={false}
                width={item.w}
                height={item.h}
                loading="lazy"
                decoding="async"
                className="absolute inset-0 h-full w-full object-contain p-12 mix-blend-multiply sm:p-16 lg:p-16"
              />
              {imageIndex === 0 && (
                <div className="pointer-events-none absolute inset-10 flex items-center justify-center sm:inset-16 lg:inset-12">
                  <div className="relative h-full aspect-[842/1289]">
                    <span className="absolute -top-5 -left-6 block size-20 sm:size-24">
                      <img
                        src="/images/limited-seal.webp"
                        width={400}
                        height={410}
                        loading="lazy"
                        decoding="async"
                        alt="Limited edition"
                        className="h-auto w-full"
                        draggable={false}
                      />
                    </span>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
      <div className="relative z-10 flex justify-center gap-0.5 pb-4">
        {IMAGES.map((item, imageIndex) => (
          <button
            key={item.src}
            type="button"
            aria-label={`Show image ${imageIndex + 1}`}
            onClick={() => go(imageIndex)}
            className="group grid size-6 place-items-center"
          >
            <span
              className={`size-1.5 rounded-full transition-colors ${imageIndex === index ? "bg-ink/70" : "bg-ink/15"}`}
            />
          </button>
        ))}
      </div>
    </div>
  );
}

function Reviews({ index, setIndex }: { index: number; setIndex: Dispatch<SetStateAction<number>> }) {
  const step = (dir: number) => setIndex((i) => (i + dir + REVIEWS.length) % REVIEWS.length);
  const item = REVIEWS[index];

  useEffect(() => {
    const id = window.setInterval(() => step(1), 10000);
    return () => window.clearInterval(id);
  }, [index]);

  return (
    <section className="section-y bg-white px-8" aria-label="Reviews">
      <p className="eyebrow text-center">In their words</p>
      <div className="relative mx-auto mt-10 flex w-full max-w-xl items-center justify-center">
        <button
          type="button"
          className="press absolute -left-4 z-10 grid size-10 place-items-center text-ink/50 hover:text-ink"
          aria-label="Previous review"
          onClick={() => step(-1)}
        >
          <ChevronLeft className="size-5" strokeWidth={1} />
        </button>
        <figure className="mx-8 flex min-h-64 w-full flex-col items-center justify-center text-center">
          <span className="inline-flex gap-1 text-gold" aria-hidden="true">
            {Array.from({ length: 5 }, (_, star) => (
              <Star key={star} className="size-3 fill-gold" strokeWidth={0} />
            ))}
          </span>
          <blockquote className="mt-7 font-serif text-[1.5rem] leading-snug font-light text-ink italic lg:text-[1.9rem]">
            “{item.quote}”
          </blockquote>
          <figcaption className="mt-7 text-[11px] tracking-[0.28em] text-mute uppercase">
            {item.name} · {item.city}
          </figcaption>
        </figure>
        <button
          type="button"
          className="press absolute -right-4 z-10 grid size-10 place-items-center text-ink/50 hover:text-ink"
          aria-label="Next review"
          onClick={() => step(1)}
        >
          <ChevronRight className="size-5" strokeWidth={1} />
        </button>
      </div>
    </section>
  );
}
